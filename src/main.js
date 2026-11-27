import { CARDS, getCard } from "./data/cards.js";
import {
  canUseCard,
  clampPlayerCount,
  copyCard,
  createInitialState,
  discardCard,
  drawCards,
  getPlayer,
  renamePlayer,
  resetGame,
  setPlayerClass,
  setPlayerCount,
  startRound,
  toggleKeep,
  useCard,
} from "./core/deck.js";
import { resolveEffect } from "./core/effects.js";
import { loadState, saveState } from "./core/storage.js";
import { getRefs, render } from "./ui/render.js";
import { openConfirm, openPicker } from "./ui/modal.js";
import { toast } from "./ui/toast.js";

const refs = getRefs();

let state = loadState();
if (!state) {
  state = createInitialState({ playerCount: 1 });
  saveState(state);
}

let saveWarningShown = false;

function commit() {
  if (!saveState(state) && !saveWarningShown) {
    saveWarningShown = true;
    toast("Não foi possível salvar o estado neste navegador.", "warning");
  }
  render(state, handlers, refs);
}

async function openEffectPicker(card, currentState, playerId) {
  if (card.effect === "joker") {
    return openPicker({
      title: "Joker: escolha qualquer carta do jogo",
      groups: [
        {
          label: "Catálogo completo",
          items: CARDS.map((item) => ({ card: item })),
        },
      ],
      note: "A carta copiada é temporária e some no fim da rodada.",
    });
  }

  const others = currentState.players.filter((player) => player.id !== playerId);
  const groups = others.map((player) => ({
    label: player.name,
    items: player.hand
      .filter((instance) => !instance.copied)
      .map((instance) => ({
        card: getCard(instance.cardId),
        source: player.name,
      }))
      .filter((item) => item.card),
  }));

  const hasItems = groups.some((group) => group.items.length > 0);

  if (!hasItems) {
    return openPicker({
      title: "Sincronia: escolha uma carta",
      groups: [
        {
          label: "Catálogo completo",
          items: CARDS.map((item) => ({ card: item })),
        },
      ],
      note:
        others.length === 0
          ? "Você joga sozinho nesta partida; escolha uma carta do catálogo."
          : "Não há cartas nas mãos dos outros jogadores; escolha uma carta do catálogo.",
    });
  }

  return openPicker({
    title: "Sincronia: escolha uma carta de outro jogador",
    groups,
    note: "A carta copiada é temporária e some no fim da rodada.",
  });
}

const handlers = {
  async onPlayerCountChange(nextCount) {
    const target = clampPlayerCount(nextCount);
    if (target === state.playerCount) {
      render(state, handlers, refs);
      return;
    }

    if (target < state.playerCount) {
      const removed = state.players.slice(target);
      const normalCards = removed.reduce(
        (total, player) =>
          total + player.hand.filter((instance) => !instance.copied).length,
        0,
      );
      const copies = removed.reduce(
        (total, player) =>
          total + player.hand.filter((instance) => instance.copied).length,
        0,
      );

      if (normalCards > 0 || copies > 0) {
        const parts = [];
        if (normalCards > 0) {
          parts.push(`${normalCards} carta(s) voltarão ao monte`);
        }
        if (copies > 0) {
          parts.push(`${copies} cópia(s) temporária(s) serão descartadas`);
        }

        const ok = await openConfirm({
          title: "Reduzir jogadores?",
          message: `${parts.join(" e ")}. Continuar?`,
          confirmText: "Reduzir",
          danger: true,
        });
        if (!ok) {
          render(state, handlers, refs);
          return;
        }
      }
    }

    const result = setPlayerCount(state, target);
    commit();

    if (result.removed.length > 0) {
      toast(
        `${result.removed.length} jogador(es) removido(s).`,
        "info",
        2500,
      );
    }
  },

  onRename(playerId, name) {
    renamePlayer(state, playerId, name);
    commit();
  },

  onClassChange(playerId, classId) {
    setPlayerClass(state, playerId, classId);
    commit();
  },

  onDraw(playerId, count) {
    const result = startRound(state, playerId, count);
    commit();

    if (result.removedCopies > 0) {
      toast(
        `${result.removedCopies} cópia(s) temporária(s) removida(s) da mão.`,
        "info",
        3000,
      );
    }
    if (result.drawn.length < count) {
      toast("O monte não tinha cartas suficientes.", "warning");
    }
  },

  onDrawExtra(playerId) {
    const result = drawCards(state, playerId, 1);
    commit();
    if (result.drawn.length === 0) {
      toast("O monte está vazio.", "warning");
    }
  },

  onToggleKeep(playerId, uid) {
    toggleKeep(state, playerId, uid);
    commit();
  },

  onDiscard(playerId, uid) {
    const result = discardCard(state, playerId, uid);
    if (!result) return;
    commit();
    toast(`${result.card.name} descartada.`, "info", 2200);
  },

  async onUse(playerId, uid) {
    const player = getPlayer(state, playerId);
    const instance = player?.hand.find((item) => item.uid === uid);
    if (!instance) return;

    const card = getCard(instance.cardId);
    if (!card) return;

    const permission = canUseCard(state, playerId, instance);
    if (!permission.ok) {
      toast(
        "Ruth só pode ser usada como primeira carta da rodada.",
        "warning",
        3200,
      );
      return;
    }

    if (card.effect === "ruth") {
      const ok = await openConfirm({
        title: "Usar Ruth?",
        message:
          "Ruth só pode ser usada como a primeira carta usada na rodada. Ela descarta todas as cartas da sua mão. Continuar?",
        confirmText: "Usar Ruth",
        danger: true,
      });
      if (!ok) return;
    }

    if (card.effect === "sincronia" || card.effect === "joker") {
      const selection = await openEffectPicker(card, state, playerId);
      if (!selection) return;

      const used = useCard(state, playerId, uid);
      if (!used || used.blocked) {
        if (used?.blocked) {
          toast(
            "Ruth só pode ser usada como primeira carta da rodada.",
            "warning",
            3200,
          );
        }
        return;
      }

      copyCard(state, playerId, selection.card.id, {
        source: selection.source || null,
      });
      commit();

      toast(
        selection.source
          ? `${card.name}: "${selection.card.name}" copiada da mão de ${selection.source}.`
          : `${card.name}: "${selection.card.name}" copiada do catálogo.`,
        "success",
      );
      return;
    }

    const used = useCard(state, playerId, uid);
    if (!used || used.blocked) {
      if (used?.blocked) {
        toast(
          "Ruth só pode ser usada como primeira carta da rodada.",
          "warning",
          3200,
        );
      }
      return;
    }

    const effect = resolveEffect(state, playerId, card);
    commit();

    toast(effect.message, effect.type === "picker" ? "info" : effect.type);
  },

  async onReset() {
    const ok = await openConfirm({
      title: "Reiniciar partida?",
      message:
        "Todas as mãos serão esvaziadas e o monte será reembaralhado. Nomes e classes dos jogadores serão mantidos.",
      confirmText: "Reiniciar",
      danger: true,
    });
    if (!ok) return;

    resetGame(state);
    commit();
    toast("Partida reiniciada.", "success");
  },
};

refs.resetButton.addEventListener("click", handlers.onReset);
refs.playerCountSelect.addEventListener("change", (event) => {
  handlers.onPlayerCountChange(Number(event.target.value));
});

render(state, handlers, refs);
