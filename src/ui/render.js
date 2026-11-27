import { TOTAL_CARDS, getCard } from "../data/cards.js";
import { CLASSES, getClass } from "../data/classes.js";
import { canUseCard } from "../core/deck.js";
import { clear, el } from "./dom.js";

function typeClass(type) {
  if (type === "Reação") return "type-reaction";
  if (type === "Ação / Reação") return "type-both";
  return "type-action";
}

export function getRefs() {
  return {
    deckCount: document.getElementById("deck-count"),
    deckTotal: document.getElementById("deck-total"),
    handCount: document.getElementById("hand-count"),
    copyBadge: document.getElementById("copy-badge"),
    copyCount: document.getElementById("copy-count"),
    resetButton: document.getElementById("reset-btn"),
    playerCountSelect: document.getElementById("player-count"),
    setupList: document.getElementById("setup-list"),
    playersGrid: document.getElementById("players"),
    setupSignature: undefined,
    setupControls: new Map(),
  };
}

export function render(state, handlers, refs) {
  const allHandCards = state.players.flatMap((player) => player.hand);
  const copies = allHandCards.filter((instance) => instance.copied).length;

  refs.deckCount.textContent = String(state.deck.length);
  refs.deckTotal.textContent = String(TOTAL_CARDS);
  refs.handCount.textContent = String(allHandCards.length);
  refs.copyCount.textContent = String(copies);
  refs.copyBadge.hidden = copies === 0;

  if (document.activeElement !== refs.playerCountSelect) {
    refs.playerCountSelect.value = String(state.playerCount);
  }

  renderSetup(state, handlers, refs);
  renderPlayers(state, handlers, refs);
}

function renderSetup(state, handlers, refs) {
  const signature = state.players.map((player) => player.id).join("|");

  if (refs.setupSignature !== signature) {
    refs.setupSignature = signature;
    refs.setupControls = new Map();
    clear(refs.setupList);

    for (const player of state.players) {
      const nameInput = el("input", {
        class: "field-input",
        type: "text",
        value: player.name,
        maxlength: 40,
        autocomplete: "off",
        spellcheck: "false",
        attrs: { "aria-label": `Nome do jogador ${player.name}` },
        onkeydown: (event) => {
          if (event.key === "Enter") event.target.blur();
        },
        onchange: (event) => handlers.onRename(player.id, event.target.value),
      });

      const classSelect = el(
        "select",
        {
          class: "field-input",
          attrs: { "aria-label": `Classe de ${player.name}` },
          onchange: (event) =>
            handlers.onClassChange(player.id, event.target.value),
        },
        ...CLASSES.map((item) =>
          el("option", { value: item.id, text: item.name }),
        ),
      );
      classSelect.value = player.classId;

      const title = el("strong", { text: player.name });
      const passive = el("p", { class: "passive" });

      const config = el(
        "div",
        { class: "player-config" },
        el(
          "div",
          { class: "player-config-title" },
          el("span", { class: "player-dot" }),
          title,
        ),
        el(
          "div",
          { class: "player-config-fields" },
          el(
            "label",
            { class: "field" },
            el("span", { class: "field-label", text: "Nome" }),
            nameInput,
          ),
          el(
            "label",
            { class: "field" },
            el("span", { class: "field-label", text: "Classe" }),
            classSelect,
          ),
        ),
        passive,
      );

      refs.setupControls.set(player.id, {
        nameInput,
        classSelect,
        title,
        passive,
      });
      refs.setupList.appendChild(config);
    }
  }

  for (const player of state.players) {
    const controls = refs.setupControls.get(player.id);
    if (!controls) continue;

    if (document.activeElement !== controls.nameInput) {
      controls.nameInput.value = player.name;
    }
    controls.classSelect.value = player.classId;
    controls.title.textContent = player.name;
    controls.passive.textContent = getClass(player.classId).passive;
  }
}

function renderPlayers(state, handlers, refs) {
  const active = document.activeElement;
  const focusKey =
    active &&
    active.dataset &&
    active.dataset.action &&
    refs.playersGrid.contains(active)
      ? {
          action: active.dataset.action,
          playerId: active.dataset.playerId || "",
          uid: active.dataset.uid || "",
          count: active.dataset.count || "",
        }
      : null;

  clear(refs.playersGrid);

  for (const player of state.players) {
    const cls = getClass(player.classId);

    const panel = el("section", {
      class: "player-panel",
      attrs: {
        "aria-label": `Jogador ${player.name}, classe ${cls.name}`,
      },
    });

    const header = el(
      "div",
      { class: "player-panel-head" },
      el(
        "div",
        { class: "player-identity" },
        el("h2", { class: "player-name", text: player.name }),
        el("span", { class: "class-badge", text: cls.name }),
      ),
      el("span", {
        class: "hand-badge",
        text: `${player.hand.length} carta${player.hand.length === 1 ? "" : "s"}`,
      }),
    );

    const drawBar = el(
      "div",
      { class: "draw-bar" },
      ...[1, 2, 3].map((count) =>
        el("button", {
          class: "btn btn-primary btn-sm",
          type: "button",
          text: `Puxar ${count}`,
          dataset: {
            action: "draw",
            playerId: player.id,
            count: String(count),
          },
          onclick: () => handlers.onDraw(player.id, count),
        }),
      ),
      el("button", {
        class: "btn btn-secondary btn-sm",
        type: "button",
        text: "+1",
        dataset: { action: "draw-extra", playerId: player.id },
        onclick: () => handlers.onDrawExtra(player.id),
      }),
    );

    const hand = el("div", { class: "hand" });

    if (player.hand.length === 0) {
      hand.appendChild(
        el("p", {
          class: "empty-state",
          text: "Mão vazia. Use Puxar 1, 2 ou 3 para começar a rodada.",
        }),
      );
    } else {
      for (const instance of player.hand) {
        hand.appendChild(renderCard(instance, player, handlers, state));
      }
    }

    panel.append(header, drawBar, hand);
    refs.playersGrid.appendChild(panel);
  }

  if (focusKey) {
    const selector = [
      `[data-action="${focusKey.action}"]`,
      focusKey.playerId
        ? `[data-player-id="${focusKey.playerId}"]`
        : "",
      focusKey.uid ? `[data-uid="${focusKey.uid}"]` : "",
      focusKey.count ? `[data-count="${focusKey.count}"]` : "",
    ].join("");

    const target = refs.playersGrid.querySelector(selector);
    if (target) target.focus();
  }
}

function renderCard(instance, player, handlers, state) {
  const card = getCard(instance.cardId);
  if (!card) return el("p", { class: "empty-state", text: "Carta inválida." });

  const permission = canUseCard(state, player.id, instance);
  const ruthBlocked = !permission.ok && permission.reason === "ruth-not-first";

  const classes = ["card"];
  if (instance.kept) classes.push("kept");
  if (instance.copied) classes.push("copied");

  const meta = el(
    "div",
    { class: "card-meta" },
    el("span", { class: "card-id", text: `#${card.id}` }),
    el("span", {
      class: `type-badge ${typeClass(card.type)}`,
      text: card.type,
    }),
  );

  if (instance.copied) {
    meta.appendChild(
      el("span", {
        class: "copy-badge",
        text: instance.source ? `copiada de ${instance.source}` : "copiada",
      }),
    );
  }

  const useButton = el("button", {
    class: "btn btn-use",
    type: "button",
    text: ruthBlocked ? "Bloqueada" : "Usar",
    disabled: ruthBlocked,
    dataset: {
      action: "use",
      playerId: player.id,
      uid: String(instance.uid),
    },
    onclick: () => handlers.onUse(player.id, instance.uid),
  });

  if (card.id === 26) {
    useButton.title = ruthBlocked
      ? "Ruth só pode ser a primeira carta usada na rodada."
      : "Ruth só pode ser usada como a primeira carta da rodada.";
  }

  const keepButton = el("button", {
    class: `btn btn-keep${instance.kept ? " on" : ""}`,
    type: "button",
    text: instance.copied
      ? "Temporária"
      : instance.kept
        ? "Mantida"
        : "Manter",
    disabled: instance.copied,
    dataset: {
      action: "keep",
      playerId: player.id,
      uid: String(instance.uid),
    },
    attrs: { "aria-pressed": String(instance.kept) },
    onclick: () => handlers.onToggleKeep(player.id, instance.uid),
  });

  if (instance.copied) {
    keepButton.title = "Cópias são temporárias e somem no fim da rodada.";
  }

  const discardButton = el("button", {
    class: "btn btn-discard",
    type: "button",
    text: "Descartar",
    dataset: {
      action: "discard",
      playerId: player.id,
      uid: String(instance.uid),
    },
    onclick: () => handlers.onDiscard(player.id, instance.uid),
  });

  return el(
    "article",
    {
      class: classes.join(" "),
      attrs: { "aria-label": `Carta ${card.name}` },
    },
    meta,
    el("h3", { class: "card-name", text: card.name }),
    el("p", { class: "card-character", text: card.character }),
    el("p", { class: "card-desc", text: card.description }),
    ruthBlocked
      ? el("p", {
          class: "card-hint",
          text: "Ruth só pode ser a primeira carta usada na rodada.",
        })
      : null,
    el("div", { class: "card-actions" }, useButton, keepButton, discardButton),
  );
}
