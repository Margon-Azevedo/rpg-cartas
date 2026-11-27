import { clear, el } from "./dom.js";

let activeModal = null;

function getRoot() {
  let root = document.getElementById("modal-root");
  if (!root) {
    root = el("div", { id: "modal-root" });
    document.body.appendChild(root);
  }
  return root;
}

function focusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((node) => node.getClientRects().length > 0);
}

function trapFocus(event, dialog) {
  const focusable = focusableElements(dialog);
  if (focusable.length === 0) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function closeActiveModal() {
  if (activeModal) {
    activeModal.settle(null);
  }
}

function openModal({ title, build, initialFocus }) {
  closeActiveModal();

  return new Promise((resolve) => {
    const previousFocus = document.activeElement;
    const overlay = el("div", { class: "modal-overlay" });
    const titleId = `modal-title-${Date.now()}`;

    const dialog = el("div", {
      class: "modal-dialog",
      attrs: {
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": titleId,
      },
    });

    let settled = false;

    const settle = (value) => {
      if (settled) return;
      settled = true;
      document.removeEventListener("keydown", onKeyDown, true);
      overlay.remove();
      document.body.classList.remove("modal-open");
      activeModal = null;
      if (previousFocus && typeof previousFocus.focus === "function") {
        previousFocus.focus();
      }
      resolve(value);
    };

    const closeButton = el("button", {
      class: "btn btn-ghost btn-sm",
      type: "button",
      text: "Fechar",
      attrs: { "aria-label": "Fechar" },
      onclick: () => settle(null),
    });

    const header = el(
      "div",
      { class: "modal-header" },
      el("h2", { class: "modal-title", id: titleId, text: title }),
      closeButton,
    );

    const body = build(settle);
    const dialogBody = el("div", { class: "modal-body" }, body);

    dialog.append(header, dialogBody);
    overlay.appendChild(dialog);

    overlay.addEventListener("mousedown", (event) => {
      if (event.target === overlay) settle(null);
    });

    function onKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        settle(null);
      } else if (event.key === "Tab") {
        trapFocus(event, dialog);
      }
    }

    document.addEventListener("keydown", onKeyDown, true);
    document.body.classList.add("modal-open");
    getRoot().appendChild(overlay);
    activeModal = { settle };

    requestAnimationFrame(() => {
      const target =
        (initialFocus && initialFocus()) ||
        dialog.querySelector("input, button, select");
      if (target) target.focus();
    });
  });
}

export function openConfirm({
  title,
  message,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  danger = false,
}) {
  let initialTarget = null;

  return openModal({
    title,
    build: (settle) => {
      const confirmButton = el("button", {
        class: `btn ${danger ? "btn-danger" : "btn-primary"}`,
        type: "button",
        text: confirmText,
        onclick: () => settle(true),
      });

      const cancelButton = el("button", {
        class: "btn btn-secondary",
        type: "button",
        text: cancelText,
        onclick: () => settle(false),
      });

      initialTarget = cancelButton;

      return el(
        "div",
        { class: "confirm-content" },
        el("p", { class: "confirm-message", text: message }),
        el("div", { class: "modal-actions" }, cancelButton, confirmButton),
      );
    },
    initialFocus: () => initialTarget,
  }).then((value) => value === true);
}

export function openPicker({
  title,
  groups,
  note = "",
  emptyMessage = "Nenhuma carta encontrada.",
  searchable = true,
}) {
  let initialTarget = null;

  return openModal({
    title,
    build: (settle) => {
      const allItems = groups.flatMap((group) => group.items);
      const types = [...new Set(allItems.map((item) => item.card.type))];

      const list = el("div", { class: "picker-list" });
      const search = el("input", {
        class: "field-input",
        type: "search",
        placeholder: "Buscar por nome, personagem, tipo ou efeito...",
        attrs: { "aria-label": "Buscar carta" },
      });

      const typeSelect = el(
        "select",
        {
          class: "field-input",
          attrs: { "aria-label": "Filtrar por tipo" },
        },
        el("option", { value: "all", text: "Todos os tipos" }),
        ...types.map((type) => el("option", { value: type, text: type })),
      );

      const renderList = () => {
        clear(list);
        const query = search.value.trim().toLowerCase();
        const type = typeSelect.value;
        let visible = 0;

        for (const group of groups) {
          const items = group.items.filter((item) => {
            if (type !== "all" && item.card.type !== type) return false;
            if (!query) return true;
            const haystack = [
              item.card.name,
              item.card.character,
              item.card.type,
              item.card.description,
              item.source || "",
            ]
              .join(" ")
              .toLowerCase();
            return haystack.includes(query);
          });

          if (items.length === 0) continue;
          visible += items.length;

          const groupNode = el("section", { class: "picker-group" });
          if (group.label) {
            groupNode.appendChild(
              el("h3", { class: "picker-group-title", text: group.label }),
            );
          }

          for (const item of items) {
            const sourceLabel = item.source
              ? el("span", { class: "copy-badge", text: `de ${item.source}` })
              : null;

            groupNode.appendChild(
              el(
                "button",
                {
                  class: "picker-item",
                  type: "button",
                  onclick: () => settle(item),
                },
                el(
                  "span",
                  { class: "picker-item-head" },
                  el("strong", {
                    text: `#${item.card.id} ${item.card.name}`,
                  }),
                  sourceLabel,
                ),
                el("span", {
                  class: "picker-item-meta",
                  text: `${item.card.character} • ${item.card.type}`,
                }),
                el("span", {
                  class: "picker-item-desc",
                  text: item.card.description,
                }),
              ),
            );
          }

          list.appendChild(groupNode);
        }

        if (visible === 0) {
          list.appendChild(
            el("p", { class: "empty-state", text: emptyMessage }),
          );
        }
      };

      search.addEventListener("input", renderList);
      typeSelect.addEventListener("change", renderList);
      renderList();

      initialTarget = search;

      const body = el(
        "div",
        { class: "picker-content" },
        note ? el("p", { class: "modal-note", text: note }) : null,
        searchable
          ? el(
              "div",
              { class: "picker-filters" },
              search,
              types.length > 1 ? typeSelect : null,
            )
          : null,
        list,
      );

      return body;
    },
    initialFocus: () => initialTarget,
  });
}
