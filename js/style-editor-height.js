import { fields, makeField, normalize, ui } from "./style-editor-fields.js?v=20261129-height";

const property = "min-height";
const limit = fields[property].viewportMax;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const viewportPercent = (pixels) => clamp(Math.round(1000 * pixels / innerHeight) / 10, 0, limit);

export function bindSectionHeight(panel, container, onChange) {
  const handle = document.createElement("button");
  handle.type = "button";
  handle.className = "style-height-handle";
  handle.dataset.editIgnore = "";
  handle.hidden = true;
  handle.setAttribute("role", "slider");
  handle.setAttribute("aria-orientation", "vertical");
  handle.setAttribute("aria-valuemin", "0");
  handle.setAttribute("aria-valuemax", String(limit));
  document.body.append(handle);

  const field = container.querySelector("[data-height-field]");
  let target;
  let fieldLanguage;
  let saved = "";
  let drag;

  function layout() {
    if (!target?.isConnected) {
      handle.hidden = true;
      return;
    }
    const rect = target.getBoundingClientRect();
    const header = document.querySelector(".bar-cover")?.getBoundingClientRect().bottom ?? 0;
    if (!drag && (rect.bottom <= header || rect.top >= innerHeight)) {
      handle.hidden = true;
      return;
    }

    const editor = panel.getBoundingClientRect();
    const screen = document.documentElement.clientWidth;
    let left = 0, right = screen, top = header, bottom = innerHeight;
    if (editor.width < screen * .7) {
      if (editor.left > screen - editor.right) right = editor.left;
      else left = editor.right;
    } else if (editor.top - header >= innerHeight - editor.bottom) {
      bottom = editor.top;
    } else {
      top = editor.bottom;
    }
    if (right - left < 112 || bottom - top < 68) {
      handle.hidden = true;
      return;
    }

    const middle = (Math.max(left, rect.left) + Math.min(right, rect.right)) / 2;
    handle.style.left = `${clamp(middle, left + 56, right - 56)}px`;
    const clearance = Math.min(80, (bottom - top) * .22);
    handle.style.top = `${clamp(rect.bottom - 18, top + 24, bottom - clearance)}px`;
    const pixels = Math.round(rect.height);
    const current = drag?.preview || saved;
    const ratio = current.endsWith("dvh") ? Number.parseFloat(current)
      : viewportPercent(current ? Number.parseFloat(current) : pixels);
    const caption = `↕ ${pixels} px`;
    if (handle.textContent !== caption) handle.textContent = caption;
    handle.setAttribute("aria-valuenow", String(ratio));
    handle.setAttribute("aria-valuetext", ui(`实际高度 ${pixels} 像素`, `Rendered height ${pixels} pixels`));
    handle.hidden = false;
  }

  function show(element, value = "") {
    const language = document.documentElement.lang;
    const changed = target !== element || fieldLanguage !== language;
    if (target !== element) finish(false);
    target = element;
    container.hidden = !target;
    if (!target) {
      handle.hidden = true;
      return;
    }
    if (changed) {
      fieldLanguage = language;
      const label = ui("拖动调整版块高度", "Drag to resize this section");
      handle.setAttribute("aria-label", label);
      handle.title = label;
      field.replaceChildren(makeField(property, value, "", (_property, input) => {
        const clean = input === "" ? "" : normalize(property, input);
        if (clean === null) return false;
        commit(clean);
        return true;
      }, false, { id: "style-section-min-height" }));
    } else if (saved !== value) {
      field.querySelector("input").value = value;
    }
    saved = value;
    field.querySelector("input").placeholder = `${Math.round(target.getBoundingClientRect().height)}px`;
    layout();
  }

  function commit(value) {
    saved = value;
    onChange(target, value);
    field.querySelector("input").placeholder = `${Math.round(target.getBoundingClientRect().height)}px`;
    layout();
  }

  function finish(save) {
    if (!drag) return;
    const { preview, original, priority } = drag;
    drag = undefined;
    if (original) target.style.setProperty(property, original, priority);
    else target.style.removeProperty(property);
    document.documentElement.removeAttribute("data-style-resizing");
    if (save && preview) {
      const input = field.querySelector("input");
      input.value = preview;
      input.removeAttribute("aria-invalid");
      commit(preview);
    }
    layout();
  }

  handle.addEventListener("pointerdown", (event) => {
    if (!target || drag || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    handle.focus({ preventScroll: true });
    handle.setPointerCapture(event.pointerId);
    drag = {
      pointer: event.pointerId,
      y: event.clientY,
      scroll: scrollY,
      height: target.getBoundingClientRect().height,
      original: target.style.getPropertyValue(property),
      priority: target.style.getPropertyPriority(property)
    };
    document.documentElement.setAttribute("data-style-resizing", "");
  });
  handle.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const delta = event.clientY - drag.y + scrollY - drag.scroll;
    if (!drag.preview && Math.abs(delta) < 2) return;
    drag.preview = `${viewportPercent(drag.height + delta)}dvh`;
    target.style.setProperty(property, drag.preview, "important");
    layout();
  });
  handle.addEventListener("pointerup", (event) => { if (event.pointerId === drag?.pointer) finish(true); });
  handle.addEventListener("lostpointercapture", (event) => { if (event.pointerId === drag?.pointer) finish(false); });
  handle.addEventListener("keydown", (event) => {
    if (!target || !["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const current = Number(handle.getAttribute("aria-valuenow"));
    const step = (event.key === "ArrowUp" ? 1 : -1) * (event.shiftKey ? 10 : 1);
    const ratio = event.key === "Home" ? 0 : event.key === "End" ? limit : clamp(current + step, 0, limit);
    const value = `${Math.round(ratio * 10) / 10}dvh`;
    const input = field.querySelector("input");
    input.value = value;
    input.removeAttribute("aria-invalid");
    commit(value);
  });

  return { show, layout };
}
