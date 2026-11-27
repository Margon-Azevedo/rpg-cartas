import {
  CARD_BY_ID,
  CARD_IDS,
  TOTAL_CARDS,
  getCard,
} from "../data/cards.js";
import {
  CLASS_BY_ID,
  DEFAULT_CLASS_ID,
} from "../data/classes.js";

const RUTH_CARD_ID = 26;

export function shuffle(items, rng = Math.random) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createDeck(rng = Math.random) {
  return shuffle(CARD_IDS, rng);
}

export function clampPlayerCount(value) {
  const number = Number(value);
  if (!Number.isInteger(number)) return 1;
  return Math.min(4, Math.max(1, number));
}

export function createPlayer(index, overrides = {}) {
  return {
    id: `p${index + 1}`,
    name: `Jogador ${index + 1}`,
    classId: DEFAULT_CLASS_ID,
    hand: [],
    irimeUses: 0,
    usedThisRound: 0,
    ...overrides,
  };
}

export function createInitialState({ playerCount = 1, rng = Math.random } = {}) {
  const count = clampPlayerCount(playerCount);
  return {
    version: 1,
    playerCount: count,
    players: Array.from({ length: count }, (_, index) => createPlayer(index)),
    deck: createDeck(rng),
    uid: 0,
  };
}

export function getPlayer(state, playerId) {
  return state.players.find((player) => player.id === playerId) || null;
}

export function getInstance(state, playerId, uid) {
  const player = getPlayer(state, playerId);
  if (!player) return null;
  return player.hand.find((instance) => instance.uid === uid) || null;
}

export function makeInstance(state, cardId, overrides = {}) {
  return {
    uid: (state.uid += 1),
    cardId,
    kept: false,
    copied: false,
    source: null,
    ...overrides,
  };
}

export function returnToDeck(state, cardId, rng = Math.random) {
  if (!CARD_BY_ID.has(cardId)) return false;
  if (state.deck.includes(cardId)) return false;
  state.deck.push(cardId);
  state.deck = shuffle(state.deck, rng);
  return true;
}

export function drawCards(state, playerId, count, rng = Math.random) {
  const player = getPlayer(state, playerId);
  if (!player || count <= 0) {
    return { drawn: [], empty: state.deck.length === 0 };
  }

  const drawn = [];
  for (let i = 0; i < count; i += 1) {
    if (state.deck.length === 0) break;
    const cardId = state.deck.pop();
    const instance = makeInstance(state, cardId);
    player.hand.push(instance);
    drawn.push(instance);
  }

  return { drawn, empty: state.deck.length === 0 };
}

export function startRound(state, playerId, count, rng = Math.random) {
  const player = getPlayer(state, playerId);
  if (!player) {
    return {
      returned: 0,
      removedCopies: 0,
      drawn: [],
      empty: state.deck.length === 0,
    };
  }

  const kept = [];
  const returnIds = [];
  let returned = 0;
  let removedCopies = 0;

  for (const instance of player.hand) {
    if (instance.copied) {
      removedCopies += 1;
      continue;
    }
    if (instance.kept) {
      kept.push(instance);
      continue;
    }
    returnIds.push(instance.cardId);
    returned += 1;
  }

  player.hand = kept;

  for (const cardId of returnIds) {
    if (!state.deck.includes(cardId)) state.deck.push(cardId);
  }
  if (returnIds.length > 0) {
    state.deck = shuffle(state.deck, rng);
  }

  player.irimeUses = 0;
  player.usedThisRound = 0;

  const drawResult = drawCards(state, playerId, count, rng);
  return {
    returned,
    removedCopies,
    drawn: drawResult.drawn,
    empty: drawResult.empty,
  };
}

export function canUseCard(state, playerId, instance) {
  const player = getPlayer(state, playerId);
  if (!player || !instance) {
    return { ok: false, reason: "invalid" };
  }

  if (instance.cardId === RUTH_CARD_ID && player.usedThisRound > 0) {
    return { ok: false, reason: "ruth-not-first" };
  }

  return { ok: true };
}

export function useCard(state, playerId, uid, rng = Math.random) {
  const player = getPlayer(state, playerId);
  if (!player) return null;

  const index = player.hand.findIndex((instance) => instance.uid === uid);
  if (index === -1) return null;

  const instance = player.hand[index];
  const card = getCard(instance.cardId);
  const permission = canUseCard(state, playerId, instance);

  if (!permission.ok) {
    return {
      blocked: true,
      reason: permission.reason,
      card,
      instance,
    };
  }

  player.hand.splice(index, 1);
  let returnedToDeck = false;

  if (!instance.copied) {
    returnedToDeck = returnToDeck(state, instance.cardId, rng);
  }

  player.usedThisRound += 1;

  return { blocked: false, card, instance, returnedToDeck };
}

export function discardCard(state, playerId, uid, rng = Math.random) {
  const player = getPlayer(state, playerId);
  if (!player) return null;

  const index = player.hand.findIndex((instance) => instance.uid === uid);
  if (index === -1) return null;

  const [instance] = player.hand.splice(index, 1);
  const card = getCard(instance.cardId);

  if (!instance.copied) {
    returnToDeck(state, instance.cardId, rng);
  }

  return { card, instance };
}

export function copyCard(state, playerId, cardId, { source = null } = {}) {
  const player = getPlayer(state, playerId);
  if (!player || !CARD_BY_ID.has(cardId)) return null;

  const instance = makeInstance(state, cardId, {
    copied: true,
    source,
  });
  player.hand.push(instance);
  return instance;
}

export function discardAllHand(state, playerId, rng = Math.random) {
  const player = getPlayer(state, playerId);
  if (!player) return 0;

  const count = player.hand.length;
  const returnIds = [];

  for (const instance of player.hand) {
    if (!instance.copied) returnIds.push(instance.cardId);
  }

  player.hand = [];

  for (const cardId of returnIds) {
    if (!state.deck.includes(cardId)) state.deck.push(cardId);
  }
  if (returnIds.length > 0) {
    state.deck = shuffle(state.deck, rng);
  }

  return count;
}

export function toggleKeep(state, playerId, uid) {
  const instance = getInstance(state, playerId, uid);
  if (!instance || instance.copied) return null;
  instance.kept = !instance.kept;
  return instance;
}

export function renamePlayer(state, playerId, name) {
  const player = getPlayer(state, playerId);
  if (!player) return false;
  const index = state.players.indexOf(player);
  const clean = String(name).trim().slice(0, 40);
  player.name = clean || `Jogador ${index + 1}`;
  return true;
}

export function setPlayerClass(state, playerId, classId) {
  const player = getPlayer(state, playerId);
  if (!player || !CLASS_BY_ID.has(classId)) return false;
  player.classId = classId;
  return true;
}

export function setPlayerCount(state, count, rng = Math.random) {
  const target = clampPlayerCount(count);
  const removed = [];

  if (target < state.players.length) {
    while (state.players.length > target) {
      const player = state.players.pop();
      removed.push(player);
      for (const instance of player.hand) {
        if (!instance.copied && !state.deck.includes(instance.cardId)) {
          state.deck.push(instance.cardId);
        }
      }
    }
    state.deck = shuffle(state.deck, rng);
  } else if (target > state.players.length) {
    while (state.players.length < target) {
      state.players.push(createPlayer(state.players.length));
    }
  }

  state.playerCount = state.players.length;
  return { removed };
}

export function resetGame(state, rng = Math.random) {
  state.deck = createDeck(rng);
  state.uid = 0;
  state.players = state.players.map((player) => ({
    ...player,
    hand: [],
    irimeUses: 0,
    usedThisRound: 0,
  }));
  state.playerCount = state.players.length;
  return state;
}

export function countHandCards(state) {
  return state.players.reduce((total, player) => total + player.hand.length, 0);
}

export function countCopies(state) {
  return state.players.reduce(
    (total, player) =>
      total + player.hand.filter((instance) => instance.copied).length,
    0,
  );
}

export function totalNormalCards(state) {
  const inDeck = state.deck.length;
  const inHands = state.players.reduce(
    (total, player) =>
      total +
      player.hand.filter((instance) => !instance.copied).length,
    0,
  );
  return inDeck + inHands;
}

export { TOTAL_CARDS };
