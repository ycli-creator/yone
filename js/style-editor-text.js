import { ui } from "./style-editor-fields.js?v=20261129-practice";

const textGroups = "h1,h2,h3,h4,h5,h6,p,a,button,label,summary,legend,figcaption,dt,dd,li,blockquote,span,strong,b,em,i,small,time,td,th,[data-zh],[data-i]";
const ignored = "svg,script,style,template,select,textarea,[data-edit-ignore],[data-lang],[data-language],[aria-live],[role=status],[data-pig-slot],.clock";

export const copyLanguage = () => document.documentElement.lang.startsWith("zh") ? "zh" : "en";

export function createTextPreview() {
  const applied = new Map();
  let multiline = new Set();

  function ownText(element) {
    if (!element?.dataset.yoneStyleId || element.closest(ignored)) return [];
    return [...element.childNodes].filter(node =>
      node.nodeType === Node.TEXT_NODE && (node.data.trim() || applied.has(node)));
  }

  // A saved address names a text node, so links, inline emphasis and drawings keep their DOM.
  function parts(element) {
    if (!element || element.closest(ignored)) return [];
    let nodes = ownText(element);
    if (element.matches(textGroups) && element.childElementCount) {
      nodes = [];
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (ownText(node.parentElement).includes(node)) nodes.push(node);
      }
    }
    return nodes.map(node => {
      const owner = node.parentElement;
      const slot = ownText(owner).indexOf(node) + 1;
      const value = applied.has(node) ? node.data : node.data.replace(/^\s*\n\s*|\s*\n\s*$/g, "");
      return { key: owner.dataset.yoneStyleId + "#" + slot, value };
    });
  }

  function apply(index, entries) {
    const lang = copyLanguage();
    const stale = new Set(applied.keys());
    const nextMultiline = new Set();
    for (const [key, translations] of Object.entries(entries || {})) {
      const value = translations[lang];
      if (value === undefined) continue;
      const [id, slot] = key.split("#");
      const owner = index.get(id);
      const node = ownText(owner)[Number(slot) - 1];
      if (!node) continue;
      const previous = applied.get(node);
      const original = previous?.value === node.data ? previous.original : node.data;
      applied.set(node, { original, value });
      if (node.data !== value) node.data = value;
      if (value.includes("\n")) nextMultiline.add(owner);
      stale.delete(node);
    }
    for (const node of stale) {
      const { original, value } = applied.get(node);
      if (node.isConnected && node.data === value) node.data = original;
      applied.delete(node);
    }
    for (const owner of multiline) {
      if (!nextMultiline.has(owner)) owner.removeAttribute("data-yone-text-lines");
    }
    for (const owner of nextMultiline) {
      if (!multiline.has(owner)) owner.setAttribute("data-yone-text-lines", "");
    }
    multiline = nextMultiline;
  }
  return { parts, apply };
}

export function bindTextPanel(panel, change) {
  const legend = panel.querySelector("legend");
  const fields = panel.querySelector(".style-copy-fields");
  const restore = panel.querySelector("button");
  let keys = [];
  let language;
  fields.addEventListener("input", event => {
    const field = event.target;
    if (field instanceof HTMLTextAreaElement) change([field.dataset.copyKey], language, field.value);
  });
  restore.addEventListener("click", () => change(keys, language));

  return function render(parts, draftEntries) {
    const lang = copyLanguage();
    const title = ui("文字内容（中文）", "Text content (English)");
    panel.hidden = !parts.length;
    if (language !== lang || keys.length !== parts.length || parts.some((p, i) => p.key !== keys[i])) {
      language = lang;
      keys = parts.map(part => part.key);
      legend.textContent = title;
      fields.replaceChildren(...parts.map(({ key, value }, i) => {
        const input = document.createElement("textarea");
        input.rows = value.length > 64 ? 3 : 2;
        input.lang = lang;
        input.dataset.copyKey = key;
        if (parts.length === 1) {
          input.setAttribute("aria-label", title);
          return input;
        }
        const label = document.createElement("label");
        label.textContent = ui("文字片段 ", "Text segment ") + (i + 1);
        label.append(input);
        return label;
      }));
    }
    // Keep the native undo history, caret and Chinese IME composition while the preview updates.
    fields.querySelectorAll("textarea").forEach((field, i) => {
      if (field.value !== parts[i].value) field.value = parts[i].value;
    });
    restore.disabled = !keys.some(key => Object.hasOwn(draftEntries?.[key] || {}, lang));
  };
}

