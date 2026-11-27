import {
  CARDS,
  CARD_BY_ID,
  TOTAL_CARDS,
  getCard,
} from "../src/data/cards.js";
import {
  canUseCard,
  copyCard,
  createInitialState,
  discardCard,
  drawCards,
  renamePlayer,
  resetGame,
  setPlayerClass,
  setPlayerCount,
  startRound,
  toggleKeep,
  useCard,
} from "../src/core/deck.js";
import { resolveEffect, rollDice } from "../src/core/effects.js";
import { validateState } from "../src/core/state.js";
import { clearState, loadState, saveState } from "../src/core/storage.js";

const tests = [];

function test(name, fn) {
  tests.push({ name, fn });
}

function assert(condition, message = "assertiva falhou") {
  if (!condition) throw new Error(message);
}

function assertEqual(actual, expected, message = "valores diferentes") {
  if (actual !== expected) {
    throw new Error(`${message}: esperado ${expected}, recebido ${actual}`);
  }
}

function assertDeepEqual(actual, expected, message = "objetos diferentes") {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);
  if (actualJson !== expectedJson) {
    throw new Error(`${message}: esperado ${expectedJson}, recebido ${actualJson}`);
  }
}

function mulberry32(seed) {
  let value = seed >>> 0;
  return function random() {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), 1 | result);
    result ^= result + Math.imul(result ^ (result >>> 7), 61 | result);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function assertInvariant(state) {
  assertEqual(
    new Set(state.deck).size,
    state.deck.length,
    "monte não pode ter IDs duplicados",
  );

  const normalHandIds = state.players
    .flatMap((player) => player.hand)
    .filter((instance) => !instance.copied)
    .map((instance) => instance.cardId);

  const allNormalIds = [...state.deck, ...normalHandIds];

  assertEqual(
    allNormalIds.length,
    TOTAL_CARDS,
    "todas as cartas normais devem estar no monte ou nas mãos",
  );
  assertEqual(
    new Set(allNormalIds).size,
    TOTAL_CARDS,
    "cada carta normal deve aparecer exatamente uma vez",
  );

  for (const cardId of allNormalIds) {
    assert(CARD_BY_ID.has(cardId), `carta ${cardId} deve existir no catálogo`);
  }
}

test("estado inicial tem 30 cartas únicas e 1 jogador", () => {
  const state = createInitialState({ playerCount: 1, rng: mulberry32(1) });
  assertEqual(state.deck.length, TOTAL_CARDS);
  assertEqual(new Set(state.deck).size, TOTAL_CARDS);
  assertEqual(state.players.length, 1);
  assertEqual(state.players[0].hand.length, 0);
  assertInvariant(state);
});

test("comprar cartas move do monte para a mão", () => {
  const state = createInitialState({ rng: mulberry32(2) });
  const result = drawCards(state, "p1", 3);

  assertEqual(result.drawn.length, 3);
  assertEqual(state.deck.length, 27);
  assertEqual(state.players[0].hand.length, 3);
  assertEqual(new Set(state.players[0].hand.map((item) => item.uid)).size, 3);
  assertInvariant(state);
});

test("usar carta normal devolve ao monte", () => {
  const state = createInitialState({ rng: mulberry32(3) });
  const draw = drawCards(state, "p1", 1);
  const cardId = draw.drawn[0].cardId;

  const used = useCard(state, "p1", draw.drawn[0].uid, mulberry32(4));
  assert(used);
  assertEqual(state.players[0].hand.length, 0);
  assert(state.deck.includes(cardId), "carta deve voltar ao monte");
  assertEqual(state.deck.length, TOTAL_CARDS);
  assertInvariant(state);
});

test("descartar carta normal devolve ao monte", () => {
  const state = createInitialState({ rng: mulberry32(5) });
  const draw = drawCards(state, "p1", 1);
  const cardId = draw.drawn[0].cardId;

  const discarded = discardCard(state, "p1", draw.drawn[0].uid, mulberry32(6));
  assert(discarded);
  assertEqual(state.players[0].hand.length, 0);
  assert(state.deck.includes(cardId), "carta deve voltar ao monte");
  assertEqual(state.deck.length, TOTAL_CARDS);
  assertInvariant(state);
});

test("iniciar rodada mantém cartas marcadas e devolve as demais", () => {
  const state = createInitialState({ rng: mulberry32(7) });
  const draw = drawCards(state, "p1", 3);
  const kept = draw.drawn[0];

  toggleKeep(state, "p1", kept.uid);
  const result = startRound(state, "p1", 2, mulberry32(8));

  assertEqual(result.returned, 2);
  assertEqual(state.players[0].hand.length, 3);

  const keptAfter = state.players[0].hand.find((item) => item.uid === kept.uid);
  assert(keptAfter, "carta mantida deve continuar na mão");
  assertEqual(keptAfter.kept, true, "marcação de manter deve persistir");
  assertInvariant(state);
});

test("carta mantida sobrevive a várias rodadas", () => {
  const state = createInitialState({ rng: mulberry32(39) });
  const draw = drawCards(state, "p1", 2);
  const kept = draw.drawn[0];

  toggleKeep(state, "p1", kept.uid);
  startRound(state, "p1", 1, mulberry32(40));
  startRound(state, "p1", 1, mulberry32(41));

  const keptAfter = state.players[0].hand.find((item) => item.uid === kept.uid);
  assert(keptAfter, "carta mantida deve continuar na mão após várias rodadas");
  assertEqual(keptAfter.kept, true);
  assertInvariant(state);
});

test("desmarcar carta mantida devolve ao monte na próxima rodada", () => {
  const state = createInitialState({ rng: mulberry32(42) });
  const draw = drawCards(state, "p1", 1);
  const card = draw.drawn[0];

  toggleKeep(state, "p1", card.uid);
  toggleKeep(state, "p1", card.uid);
  startRound(state, "p1", 0, mulberry32(43));

  assertEqual(state.players[0].hand.length, 0);
  assert(state.deck.includes(card.cardId), "carta deve voltar ao monte");
  assertInvariant(state);
});

test("toggleKeep recusa cópias", () => {
  const state = createInitialState({ rng: mulberry32(44) });
  const copy = copyCard(state, "p1", 5, { source: "Jogador 2" });

  assert(copy);
  assertEqual(toggleKeep(state, "p1", copy.uid), null);
  assertEqual(copy.kept, false);
});

test("cópias temporárias somem ao iniciar a rodada", () => {
  const state = createInitialState({ rng: mulberry32(9) });
  const draw = drawCards(state, "p1", 1);
  const original = draw.drawn[0];
  const copy = copyCard(state, "p1", 1, { source: "Jogador 2" });

  assert(copy);
  assertEqual(toggleKeep(state, "p1", copy.uid), null);
  assertEqual(copy.kept, false, "cópia não pode ser marcada como mantida");

  const result = startRound(state, "p1", 0, mulberry32(10));

  assertEqual(result.removedCopies, 1);
  assertEqual(state.players[0].hand.length, 0);
  assert(state.deck.includes(original.cardId), "carta original deve voltar ao monte");
  assertInvariant(state);
});

test("usar cópia não devolve carta ao monte", () => {
  const state = createInitialState({ rng: mulberry32(11) });
  const deckBefore = state.deck.length;
  const copy = copyCard(state, "p1", 5, { source: "Jogador 2" });

  assert(copy);
  const used = useCard(state, "p1", copy.uid, mulberry32(12));

  assert(used);
  assertEqual(state.deck.length, deckBefore, "monte não deve mudar");
  assertEqual(state.players[0].hand.length, 0);
  assertInvariant(state);
});

test("Compre 2 compra duas cartas", () => {
  const state = createInitialState({ rng: mulberry32(13) });
  state.deck = state.deck.filter((cardId) => cardId !== 11);
  state.deck.push(11);

  const draw = drawCards(state, "p1", 1, mulberry32(14));
  assertEqual(draw.drawn[0].cardId, 11);

  const used = useCard(state, "p1", draw.drawn[0].uid, mulberry32(15));
  assert(used);

  const effect = resolveEffect(state, "p1", getCard(11), {
    rng: mulberry32(16),
  });

  assertEqual(effect.type, "draw");
  assertEqual(state.players[0].hand.length, 2);
  assertInvariant(state);
});

test("Sincronia e Joker pedem seletor de carta", () => {
  const state = createInitialState({ playerCount: 2, rng: mulberry32(17) });

  assertEqual(resolveEffect(state, "p1", getCard(12)).type, "picker");
  assertEqual(resolveEffect(state, "p1", getCard(19)).type, "picker");
});

test("Sincronia cria cópia com origem", () => {
  const state = createInitialState({ playerCount: 2, rng: mulberry32(18) });
  const draw = drawCards(state, "p2", 1);
  const copy = copyCard(state, "p1", draw.drawn[0].cardId, {
    source: "Jogador 2",
  });

  assert(copy);
  assertEqual(copy.copied, true);
  assertEqual(copy.source, "Jogador 2");
  assertInvariant(state);
});

test("Ruth descarta toda a mão e devolve as cartas normais", () => {
  const state = createInitialState({ rng: mulberry32(19) });
  state.deck = state.deck.filter((cardId) => cardId !== 26);
  state.deck.push(26);

  const ruthDraw = drawCards(state, "p1", 1, mulberry32(20));
  assertEqual(ruthDraw.drawn[0].cardId, 26);
  drawCards(state, "p1", 2, mulberry32(21));

  const used = useCard(state, "p1", ruthDraw.drawn[0].uid, mulberry32(22));
  assert(used);

  const effect = resolveEffect(state, "p1", getCard(26), {
    rng: mulberry32(23),
  });

  assertEqual(effect.type, "warning");
  assertEqual(state.players[0].hand.length, 0);
  assertEqual(state.deck.length, TOTAL_CARDS);
  assertInvariant(state);
});

test("Ruth só pode ser a primeira carta usada na rodada", () => {
  const state = createInitialState({ rng: mulberry32(45) });
  state.deck = state.deck.filter((cardId) => cardId !== 26 && cardId !== 1);
  state.deck.push(26, 1);

  const otherDraw = drawCards(state, "p1", 1, mulberry32(46));
  const ruthDraw = drawCards(state, "p1", 1, mulberry32(47));
  const other = otherDraw.drawn[0];
  const ruth = ruthDraw.drawn[0];

  assertEqual(other.cardId, 1);
  assertEqual(ruth.cardId, 26);
  assert(canUseCard(state, "p1", ruth).ok, "Ruth deve ser permitida primeiro");

  const used = useCard(state, "p1", other.uid, mulberry32(48));
  assert(used && !used.blocked);
  assertEqual(state.players[0].usedThisRound, 1);

  const permission = canUseCard(state, "p1", ruth);
  assertEqual(permission.ok, false);
  assertEqual(permission.reason, "ruth-not-first");

  const blocked = useCard(state, "p1", ruth.uid, mulberry32(49));
  assert(blocked && blocked.blocked);
  assertEqual(blocked.reason, "ruth-not-first");
  assert(
    state.players[0].hand.some((item) => item.uid === ruth.uid),
    "Ruth deve continuar na mão quando bloqueada",
  );
  assertInvariant(state);
});

test("iniciar rodada reseta usedThisRound", () => {
  const state = createInitialState({ rng: mulberry32(50) });
  const draw = drawCards(state, "p1", 1);
  const used = useCard(state, "p1", draw.drawn[0].uid);

  assert(used && !used.blocked);
  assertEqual(state.players[0].usedThisRound, 1);

  startRound(state, "p1", 0, mulberry32(51));
  assertEqual(state.players[0].usedThisRound, 0);
});

test("reiniciar reseta usedThisRound", () => {
  const state = createInitialState({ rng: mulberry32(52) });
  const draw = drawCards(state, "p1", 1);

  useCard(state, "p1", draw.drawn[0].uid);
  assertEqual(state.players[0].usedThisRound, 1);

  resetGame(state, mulberry32(53));
  assertEqual(state.players[0].usedThisRound, 0);
});

test("validateState assume usedThisRound 0 quando ausente", () => {
  const state = createInitialState({ rng: mulberry32(54) });
  drawCards(state, "p1", 1);

  const raw = JSON.parse(JSON.stringify(state));
  delete raw.players[0].usedThisRound;

  const valid = validateState(raw);
  assert(valid);
  assertEqual(valid.players[0].usedThisRound, 0);
});

test("Irime conta usos por rodada e reseta na rodada seguinte", () => {
  const state = createInitialState({ rng: mulberry32(24) });
  const card = getCard(21);

  let effect;
  for (let index = 0; index < 3; index += 1) {
    effect = resolveEffect(state, "p1", card);
  }

  assertEqual(state.players[0].irimeUses, 3);
  assert(
    effect.message.includes("perde uma habilidade permanentemente"),
    "terceiro uso deve avisar sobre a perda permanente",
  );

  startRound(state, "p1", 0, mulberry32(25));
  assertEqual(state.players[0].irimeUses, 0);
});

test("rolagem de dados respeita a notação", () => {
  const roll = rollDice("2d8", () => 0.5);
  assertDeepEqual(roll.rolls, [5, 5]);
  assertEqual(roll.total, 10);

  const state = createInitialState({ rng: mulberry32(26) });
  const sarafiel = resolveEffect(state, "p1", getCard(27), {
    rng: () => 0.9,
  });

  assertEqual(sarafiel.type, "dice");
  assert(sarafiel.message.includes("Par"), "resultado 4 deve ser par");
});

test("mudar quantidade de jogadores conserva as cartas", () => {
  const state = createInitialState({ playerCount: 1, rng: mulberry32(27) });
  drawCards(state, "p1", 2);

  setPlayerCount(state, 3, mulberry32(28));
  assertEqual(state.players.length, 3);
  assertEqual(state.playerCount, 3);
  assertInvariant(state);

  setPlayerCount(state, 1, mulberry32(29));
  assertEqual(state.players.length, 1);
  assertEqual(state.players[0].hand.length, 2);
  assertInvariant(state);
});

test("remover jogador devolve as cartas dele ao monte", () => {
  const state = createInitialState({ playerCount: 2, rng: mulberry32(30) });
  drawCards(state, "p2", 2);

  setPlayerCount(state, 1, mulberry32(31));

  assertEqual(state.players.length, 1);
  assertEqual(state.deck.length, TOTAL_CARDS);
  assertInvariant(state);
});

test("validateState aceita estado válido e rejeita inválido", () => {
  const state = createInitialState({ playerCount: 2, rng: mulberry32(32) });
  drawCards(state, "p1", 2);
  copyCard(state, "p1", 5, { source: "Jogador 2" });

  const valid = validateState(JSON.parse(JSON.stringify(state)));
  assert(valid);
  assertEqual(valid.players.length, 2);

  assertEqual(validateState({ ...state, version: 99 }), null);

  const duplicatedDeck = {
    ...state,
    deck: [...state.deck, state.deck[0]],
  };
  assertEqual(validateState(duplicatedDeck), null);

  const invalidCard = {
    ...state,
    deck: [...state.deck.slice(1), 999],
  };
  assertEqual(validateState(invalidCard), null);

  const missingCard = {
    ...state,
    deck: state.deck.slice(1),
  };
  assertEqual(validateState(missingCard), null);
});

test("storage salva, carrega e limpa o estado", () => {
  const key = "rpg-cartas:test";
  const state = createInitialState({ playerCount: 2, rng: mulberry32(33) });
  drawCards(state, "p1", 2);

  try {
    localStorage.setItem("__rpg_cartas_probe__", "1");
    localStorage.removeItem("__rpg_cartas_probe__");
  } catch {
    return;
  }

  assertEqual(saveState(state, key), true);
  const loaded = loadState(key);
  assert(loaded);
  assertEqual(loaded.players.length, 2);
  assertEqual(loaded.players[0].hand.length, 2);

  clearState(key);
  assertEqual(loadState(key), null);
});

test("reiniciar preserva nomes/classes e reembaralha", () => {
  const state = createInitialState({ playerCount: 2, rng: mulberry32(34) });
  renamePlayer(state, "p1", "Ana");
  setPlayerClass(state, "p1", "militar");
  drawCards(state, "p1", 3);

  resetGame(state, mulberry32(35));

  assertEqual(state.players[0].name, "Ana");
  assertEqual(state.players[0].classId, "militar");
  assertEqual(state.players[0].hand.length, 0);
  assertEqual(state.deck.length, TOTAL_CARDS);
  assertEqual(state.uid, 0);
  assertInvariant(state);
});

test("renomear e trocar classe validam entradas", () => {
  const state = createInitialState({ rng: mulberry32(36) });

  renamePlayer(state, "p1", "  Ana  ");
  assertEqual(state.players[0].name, "Ana");

  renamePlayer(state, "p1", "   ");
  assertEqual(state.players[0].name, "Jogador 1");

  setPlayerClass(state, "p1", "militar");
  assertEqual(state.players[0].classId, "militar");

  setPlayerClass(state, "p1", "invalida");
  assertEqual(state.players[0].classId, "militar");
});

test("comprar com monte vazio não quebra", () => {
  const state = createInitialState({ rng: mulberry32(37) });
  state.deck = [];

  const result = drawCards(state, "p1", 3);

  assertEqual(result.drawn.length, 0);
  assertEqual(result.empty, true);
  assertEqual(state.players[0].hand.length, 0);
});

test("operações aleatórias mantêm o invariante de 30 cartas", () => {
  const rng = mulberry32(38);
  const state = createInitialState({ playerCount: 3, rng });

  for (let step = 0; step < 250; step += 1) {
    const player = state.players[Math.floor(rng() * state.players.length)];
    const action = Math.floor(rng() * 6);

    if (action === 0) {
      drawCards(state, player.id, 1 + Math.floor(rng() * 3), rng);
    } else if (action === 1) {
      startRound(state, player.id, 1 + Math.floor(rng() * 3), rng);
    } else if (action === 2 && player.hand.length > 0) {
      const instance = player.hand[Math.floor(rng() * player.hand.length)];
      useCard(state, player.id, instance.uid, rng);
    } else if (action === 3 && player.hand.length > 0) {
      const instance = player.hand[Math.floor(rng() * player.hand.length)];
      discardCard(state, player.id, instance.uid, rng);
    } else if (action === 4) {
      const card = CARDS[Math.floor(rng() * CARDS.length)];
      copyCard(state, player.id, card.id, { source: "teste" });
    } else {
      setPlayerCount(state, 1 + Math.floor(rng() * 4), rng);
    }

    assertInvariant(state);
  }
});

export function runTests() {
  const lines = [];
  let passed = 0;
  let failed = 0;

  for (const { name, fn } of tests) {
    try {
      fn();
      passed += 1;
      lines.push(`✔ ${name}`);
    } catch (error) {
      failed += 1;
      lines.push(`✘ ${name}`);
      lines.push(`    ${error.message}`);
    }
  }

  lines.push("");
  lines.push(`Resultado: ${passed} passaram, ${failed} falharam.`);

  return { passed, failed, lines };
}
