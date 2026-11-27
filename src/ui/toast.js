import { el } from "./dom.js";

function getRoot() {
  let root = document.getElementById("toast-root");
  if (!root) {
    root = el("div", {
      id: "toast-root",
      class: "toast-container",
      attrs: { "aria-live": "polite", "aria-atomic": "false" },
    });
    document.body.appendChild(root);
  }
  return root;
}

export function toast(message, type = "info", duration = 4500) {
  const root = getRoot();

  while (root.children.length >= 4) {
    root.firstElementChild.remove();
  }

  const node = el("div", {
    class: `toast toast-${type}`,
    attrs: { role: "status" },
    text: message,
  });

  root.appendChild(node);
  requestAnimationFrame(() => node.classList.add("show"));

  let removed = false;
  const remove = () => {
    if (removed) return;
    removed = true;
    node.classList.remove("show");
    window.setTimeout(() => node.remove(), 220);
  };

  const timer = window.setTimeout(remove, duration);
  node.addEventListener("click", () => {
    window.clearTimeout(timer);
    remove();
  });
}
