import { TEMPLATES } from "./model.js";
import { t } from "./copy.js";
import { $, icon } from "./board.js";

export function renderStarters() {
  const cards = Object.entries(TEMPLATES).map(([key, template]) => {
    const miniNodes = template.map(([type, , art]) => {
      const body = art ? `<span class="sample-art" data-art="${art}"></span>` : icon("note");
      const play = type === "video" ? `<span class="mini-playing">${icon("play")}</span>` : "";
      return `<span class="mini-node" data-type="${type}">${body}${play}</span>`;
    });
    const button = document.createElement("button");
    button.type = "button";
    button.className = "starter";
    button.dataset.template = key;
    button.innerHTML = `<span class="mini-flow" aria-hidden="true">
      <svg class="mini-wire" viewBox="0 0 180 90" preserveAspectRatio="none"><path d="M62 28C91 28 87 53 118 53"/></svg>
      ${miniNodes.join("")}</span>
      <strong>${t(key)}${icon("out")}</strong>`;
    return button;
  });
  $("starter-cards").replaceChildren(...cards);
}

export class Popover {
  constructor() {
    this.el = $("popover");
    this.opener = null;
    this.el.setAttribute("role", "dialog");
    this.el.setAttribute("aria-labelledby", "popover-title");
    document.addEventListener("pointerdown", e => {
      if (!this.el.hidden && !this.el.contains(e.target) && !this.opener?.contains(e.target)) this.close(false, e.target);
    }, true);
    document.addEventListener("focusin", e => {
      if (!this.el.hidden && !this.el.contains(e.target) && !this.opener?.contains(e.target)) this.close();
    });
    this.el.addEventListener("keydown", e => {
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) || e.target.matches("input,video")) return;
      const buttons = [...this.el.querySelectorAll("button:not(:disabled), a[href], input")];
      if (!buttons.length) return;
      e.preventDefault();
      const current = buttons.indexOf(document.activeElement);
      const next = e.key === "Home" ? 0 : e.key === "End" ? buttons.length - 1 :
        (current + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
      buttons[next].focus({ preventScroll: true });
    });
    window.addEventListener("resize", () => this.close());
  }
  close(restoreFocus = false, pointerTarget = null) {
    if (this.el.hidden) return;
    this.el.hidden = true;
    this.onClose?.(pointerTarget);
    this.onClose = null;
    const opener = this.opener;
    opener?.setAttribute("aria-expanded", "false");
    this.opener = null;
    if (restoreFocus) (opener?.isConnected ? opener : $("stage")).focus({ preventScroll: true });
  }
  item({ label, description, name, type, art, select, disabled, shortcut }) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "menu-item";
    button.disabled = !!disabled;
    const visual = document.createElement("span");
    visual.setAttribute("aria-hidden", "true");
    if (art) {
      visual.className = "sample-art";
      visual.dataset.art = art;
    } else {
      visual.className = "menu-icon";
      if (type) visual.dataset.type = type;
      visual.innerHTML = icon(name || type);
    }
    const copy = document.createElement("span");
    copy.className = "menu-text";
    copy.textContent = label;
    if (description) {
      const small = document.createElement("small");
      small.textContent = description;
      copy.append(small);
    }
    button.append(visual, copy);
    if (shortcut) {
      const key = document.createElement("kbd");
      key.textContent = shortcut;
      key.setAttribute("aria-hidden", "true");
      button.dataset.shortcut = shortcut.toLowerCase();
      button.setAttribute("aria-keyshortcuts", shortcut);
      button.append(key);
    }
    button.addEventListener("click", e => { this.close(true); select(e); });
    return button;
  }
  open(title, anchor, items, onClose) {
    this.close();
    this.onClose = onClose;
    this.opener = anchor instanceof Element ? anchor : null;
    const parent = this.opener?.closest('[role="dialog"][aria-modal="true"]') || document.body;
    if (this.el.parentElement !== parent) parent.append(this.el);
    const heading = document.createElement("h2");
    heading.id = "popover-title";
    heading.textContent = title;
    this.el.replaceChildren(heading, ...items.map(item => item instanceof Element ? item : this.item(item)));
    this.el.hidden = false;
    this.opener?.setAttribute("aria-expanded", "true");
    const box = this.opener?.getBoundingClientRect();
    const bar = this.opener?.closest(".tool-rail, .zoom-bar")?.getBoundingClientRect();
    this.el.style.maxHeight = bar ? Math.max(0, bar.top - 16) + "px" : "";
    if (this.opener?.matches(".project-button")) this.el.style.maxHeight = Math.max(0, window.innerHeight - box.bottom - 15) + "px";
    const width = this.el.offsetWidth, height = this.el.offsetHeight;
    let x = box ? box.left : anchor.x, y = box ? box.bottom + 7 : anchor.y + 4;
    if (bar) {
      x = box.left + (box.width - width) / 2;
      y = bar.top - height - 8;
    } else if (y + height > window.innerHeight - 8) {
      y = (box ? box.top : anchor.y) - height - 7;
    }
    const right = box && !bar ? window.innerWidth : $("stage").getBoundingClientRect().right;
    this.el.style.left = Math.max(8, Math.min(x, right - width - 8)) + "px";
    this.el.style.top = Math.max(8, Math.min(y, window.innerHeight - height - 8)) + "px";
    this.el.tabIndex = -1;
    const first = this.el.querySelector('.menu-item[aria-pressed="true"]') || this.el.querySelector("button:not(:disabled),input,a[href]");
    const focus = first?.matches("input") && matchMedia("(pointer: coarse)").matches ? this.el : first;
    (focus || this.el).focus({ preventScroll: true });
  }
}
