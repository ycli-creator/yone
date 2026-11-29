import { fields, labelOf, makeField, normalize, propertyDeclaration, textProperties, ui } from "./style-editor-fields.js?v=20261129-height";
import { bindTextPanel, createTextPreview } from "./style-editor-text.js?v=20261129-practice";
import { bindSectionHeight } from "./style-editor-height.js?v=20261129-height";
import {
  bindingsOf, boundProperties, designRules, emptyDesign, mergeDesign, mergeProperties,
  readDesign, renderBindings, renderDesignPanel, targetSelector
} from "./style-design-system.js?v=20261129-screens";

const query = new URL(location.href).searchParams;
const localEditor = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const publishedPath = document.querySelector('meta[name="yone-style-config"]')?.content
  ?? new URL("../css/yone-styles.json", import.meta.url).href;
const draftKey = "yone-style-draft-v1";
const page = document.body.dataset.page;
const pages = new Map([
  ["home", { file: "index.html", label: "首页" }],
  ["resume", { file: "resume.html", label: "简历" }],
  ["thinking", { file: "thinking.html", label: "Design Thinking" }],
  ["practice", { file: "practice.html", label: "交互动效" }],
  ["ink-library", { file: "ink-library.html", label: "线条漫画库" }],
  ["stills", { file: "stills.html", label: "静帧" }],
  ["video", { file: "video.html", label: "影像" }],
  ["studio", { file: "ae.html", label: "动效工作室" }],
  ["promo", { file: "promo.html", label: "介绍页" }]
]);
const layoutWrappers = ".pin-spacer, [data-edit-wrapper]";
const skipped = `script, style, template, br, source, track, [data-edit-ignore], ${layoutWrappers}`;
const idPattern = /^[a-z][a-z0-9_:@/-]{0,319}$/i;
const textSelector = "h1,h2,h3,h4,h5,h6,p,button,a,span,label,legend,li,small,b,strong,em,figcaption,time";
const mediaSelector = "img,video,picture,canvas,svg,[data-character]";
const sectionSelector = "main > section, .dt-experiments > .lab";

if (pages.has(page)) {
  const enableEditor = initialize();
  if (localEditor) {
    if (query.get("edit") === "1") {
      enableEditor(query.get("panel") === "design");
    } else {
      bindEditorShortcut(() => {
        const url = new URL(location.href);
        url.searchParams.set("edit", "1");
        history.replaceState(history.state, "", url);
        enableEditor(false);
      });
    }
  }
}

function bindEditorShortcut(open) {
  const shortcut = new Set(["KeyQ", "KeyW", "KeyE"]);
  const pressed = new Set();
  const listeners = new AbortController();
  const options = { capture: true, signal: listeners.signal };
  const keyCode = (event) => event.code && event.code !== "Unidentified"
    ? event.code : `Key${event.key.toUpperCase()}`;
  window.addEventListener("keydown", (event) => {
    const target = event.target;
    const typing = target?.isContentEditable || target?.closest?.("textarea, select, [role='textbox']")
      || (target instanceof HTMLInputElement && target.type !== "range");
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey
      || typing) {
      pressed.clear();
      return;
    }
    const code = keyCode(event);
    if (event.repeat || !shortcut.has(code)) return;
    pressed.add(code);
    if (pressed.size !== shortcut.size) return;
    event.preventDefault();
    listeners.abort();
    open();
  }, options);
  window.addEventListener("keyup", (event) => pressed.delete(keyCode(event)), options);
  window.addEventListener("blur", () => pressed.clear(), options);
  document.addEventListener("visibilitychange", () => pressed.clear(), options);
}

function emptyConfig() {
  return { version: 1, pages: Object.create(null), design: emptyDesign(), copy: Object.create(null) };
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readConfig(input) {
  const source = JSON.parse(input);
  if (!isRecord(source) || source.version !== 1 || !isRecord(source.pages)) {
    throw new Error("需要有效的 Yone v1 样式配置");
  }
  const config = emptyConfig();
  config.design = readDesign(source.design, pages, idPattern);
  if (source.copy !== undefined && !isRecord(source.copy)) throw new Error("文字配置格式无效");
  for (const [route, entries] of Object.entries(source.copy ?? {})) {
    if (!pages.has(route) || !isRecord(entries)) throw new Error("文字配置含有未知页面");
    const group = config.copy[route] = Object.create(null);
    for (const [key, translations] of Object.entries(entries)) {
      const [id, slot, extra] = key.split("#");
      if (!idPattern.test(id) || !/^[1-9]\d*$/.test(slot) || extra !== undefined || !isRecord(translations)) {
        throw new Error("文字配置含有无效位置");
      }
      const text = Object.create(null);
      for (const [lang, value] of Object.entries(translations)) {
        if (!["en", "zh"].includes(lang) || typeof value !== "string") throw new Error("文字配置含有无效文案");
        text[lang] = value;
      }
      group[key] = text;
    }
  }
  for (const [route, elements] of Object.entries(source.pages)) {
    if (!pages.has(route) || !isRecord(elements)) throw new Error("配置含有未知页面");
    config.pages[route] = Object.create(null);
    for (const [id, props] of Object.entries(elements)) {
      if (!idPattern.test(id) || !isRecord(props)) throw new Error("配置含有无效元素");
      const sanitized = Object.create(null);
      for (const [property, value] of Object.entries(props)) {
        const clean = normalize(property, value);
        if (clean === null) throw new Error(`配置含有无效样式 ${property}`);
        sanitized[property] = clean;
      }
      if (Object.keys(sanitized).length) config.pages[route][id] = sanitized;
    }
  }
  return config;
}

function mergeConfig(target, source) {
  for (const [route, entries] of Object.entries(source.copy)) {
    mergeProperties(target.copy[route] ??= Object.create(null), entries);
  }
  for (const [route, elements] of Object.entries(source.pages)) {
    mergeProperties(target.pages[route] ??= Object.create(null), elements);
  }
  mergeDesign(target.design, source.design);
  return target;
}

function readDraft() {
  try {
    const raw = localStorage.getItem(draftKey);
    return raw ? readConfig(raw) : emptyConfig();
  } catch {
    return emptyConfig();
  }
}

function stableChildren(parent) {
  const children = [...parent.children].flatMap((child) =>
    child.matches(layoutWrappers) ? stableChildren(child) : [child]
  );
  // The shared header moves inside the open dialog for accessible navigation.
  // Its editing address stays at the page level in both views.
  if (parent === document.body) {
    const header = document.querySelector("#chamber > .bar-cover");
    if (header) children.unshift(header);
  }
  if (parent.id === "chamber") return children.filter(child => !child.classList.contains("bar-cover"));
  return children;
}

function stableParent(element) {
  if (element.matches?.("#chamber > .bar-cover")) return document.body;
  let parent = element.parentNode;
  while (parent?.matches?.(layoutWrappers)) parent = parent.parentNode;
  return parent;
}

function selectorKey(element, root = element.closest("[data-edit-scope]") || document.body,
  route = root.dataset?.editScope || "page") {
  const path = [];
  let node = element;
  while (node && node !== root) {
    // Moved sections keep the addresses used in existing layout and copy drafts.
    if (node.dataset.editPath) {
      path.unshift(node.dataset.editPath);
      break;
    }
    const named = node.dataset.editKey || node.id;
    if (named && /^[a-z][a-z0-9_-]*$/i.test(named)) {
      path.unshift(`@${named}`);
      break;
    }
    const parent = stableParent(node);
    if (!parent) return null;
    const siblings = stableChildren(parent).filter((sibling) => sibling.localName === node.localName);
    path.unshift(`${node.localName}:${siblings.indexOf(node) + 1}`);
    node = parent;
  }
  const id = `${route}/${path.join("/") || "root"}`;
  return idPattern.test(id) ? id : null;
}

function editable(element) {
  return element instanceof Element
    && (element instanceof HTMLElement || element.matches("svg"))
    && !element.matches(skipped)
    && !element.closest("[data-edit-ignore], template");
}

function visible(element) {
  return element.ownerDocument === document && element.isConnected && element.getClientRects().length > 0
    && !element.closest("[hidden], [inert], [aria-hidden=true], .visually-hidden")
    && getComputedStyle(element).visibility === "visible";
}

function componentPart(element) {
  return [...element.classList].find((name) => !/^(?:is-|has-|tone-)/.test(name)) ?? `:${element.localName}`;
}

function matchingChildren(parent, part) {
  return stableChildren(parent).filter((child) => editable(child) && componentPart(child) === part);
}

function followParts(root, path) {
  let matches = [root];
  for (const { part, position } of path) {
    matches = matches.flatMap((parent) => {
      const siblings = matchingChildren(parent, part);
      return position === null ? siblings : siblings.slice(position, position + 1);
    });
  }
  return matches;
}

function matchStructure(element, root, index) {
  const path = [];
  let local = [element];
  let node = element;
  while (node !== root) {
    const parent = stableParent(node);
    if (!parent) break;
    const part = componentPart(node);
    const siblings = matchingChildren(parent, part);
    const step = { part, position: siblings.indexOf(node) };
    if (local.length === 1 && siblings.length > 1) {
      const candidates = followParts(parent, [{ part, position: null }, ...path]);
      const related = candidates.filter((match) => match !== element
        && index.get(match.dataset.yoneStyleId) === match
        && match.closest("[data-edit-scope]") === element.closest("[data-edit-scope]"));
      if (related.length) {
        local = [element, ...related];
        step.position = null;
      }
    }
    path.unshift(step);
    node = parent;
  }
  return { local, path };
}

function projectCases() {
  return [...document.querySelectorAll("template[data-chamber]")].flatMap((template) => {
    const title = template.content.querySelector(".case-head h1");
    if (!title) return [];
    return [{ page, root: template.content, route: `case-${template.dataset.chamber}`, label: title.textContent.trim() }];
  });
}

async function loadPageSources() {
  return Promise.all([...pages].filter(([key]) => key !== page).map(async ([key, { file, label }]) => {
    try {
      const response = await fetch(new URL(`../${file}`, import.meta.url), {
        mode: "same-origin",
        signal: AbortSignal.timeout(6000)
      });
      if (!response.ok) return null;
      const { body } = new DOMParser().parseFromString(await response.text(), "text/html");
      return body.dataset.page === key ? { page: key, root: body, route: "page", label } : null;
    } catch {
      return null;
    }
  }));
}

function relatedTargets(element, index, cases, pageSources) {
  if (!element) return [];
  const scope = element.closest("[data-edit-scope]");
  const caseRoute = scope?.dataset.editScope;
  const project = cases.find(({ route }) => route === caseRoute);
  const { local, path } = matchStructure(element, scope || document.body, index);
  const label = project?.label || pages.get(page).label;
  const targets = new Map(local.map((item) => [
    `${page}:${item.dataset.yoneStyleId}`, { element: item, page, id: item.dataset.yoneStyleId, label }
  ]));
  if (path.some(({ position }) => position === -1)) return [...targets.values()];

  // Across pages, require a shared component class along the structural path.
  let sources = [];
  if (project) sources = cases.filter((item) => item !== project);
  else if (!scope && path.some(({ part }) => !part.startsWith(":"))) sources = pageSources ?? [];
  for (const source of sources) {
    if (!source) continue;
    for (const match of followParts(source.root, path)) {
      const id = selectorKey(match, source.root, source.route);
      const counterpart = match === source.root ? element : match;
      if (id) targets.set(`${source.page}:${id}`, { element: counterpart, page: source.page, id, label: source.label });
    }
  }
  return [...targets.values()];
}

function mountedTarget({ element, id }) {
  return element.ownerDocument === document && element.isConnected && element.dataset.yoneStyleId === id;
}

function nameOf(element) {
  const heading = element.dataset.editKey || element.id;
  const content = element.matches(textSelector)
    ? element.textContent.trim().replace(/\s+/g, " ").slice(0, 42)
    : element.getAttribute("alt");
  const name = heading || content || [...element.classList][0]?.replace(/^style-/, "") || "";
  return name ? `${element.localName} · ${name}` : element.localName;
}

function applicableProperties(element) {
  const hasText = element.matches(textSelector) || [...element.childNodes].some(
    (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim()
  );
  const media = element.matches(mediaSelector);
  return Object.keys(fields).filter((property) => {
    if (property === "min-height") return false;
    if (textProperties.has(property)) return hasText;
    if (property === "object-fit") return element.matches("img,video,canvas");
    if (property === "saturation") return media;
    return true;
  });
}

function rulesFor(config) {
  const elements = config.pages[page] || {};
  const direct = Object.entries(elements).map(([id, props]) => {
    const declarations = Object.entries(props).map(([property, saved]) => propertyDeclaration(property, saved));
    return `${targetSelector(id)}{${declarations.join(";")}}`;
  });
  const { foundation, assignments } = designRules(config.design, page);
  const textLines = "[data-yone-text-lines]{white-space:pre-line;overflow-wrap:anywhere}";
  return [...foundation, ...direct, ...assignments, textLines].join("\n");
}

function initialize() {
  const textPreview = createTextPreview();
  const styles = document.createElement("style");
  styles.dataset.editIgnore = "";
  document.head.append(styles);
  let published;
  let preview;
  let current = emptyConfig();
  let editor;
  let index = new Map();
  let pending = false;
  let tracking = false;

  function applyConfig(draft = preview) {
    preview = draft;
    current = published && preview ? mergeConfig(mergeConfig(emptyConfig(), published), preview)
      : preview ?? published ?? emptyConfig();
    const rules = rulesFor(current);
    if (styles.textContent !== rules) styles.textContent = rules;
    textPreview.apply(index, current.copy[page]);
  }

  function scan() {
    index = new Map();
    for (const element of [document.body, ...document.body.querySelectorAll("*")]) {
      if (!editable(element)) continue;
      const id = selectorKey(element);
      if (!id || index.has(id)) continue;
      element.dataset.yoneStyleId = id;
      index.set(id, element);
    }
    textPreview.apply(index, current.copy[page]);
    editor?.refresh();
  }

  function invalidate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      scan();
    });
  }

  function trackElements() {
    if (tracking) return;
    tracking = true;
    scan();
    document.addEventListener("yone:lang", invalidate);
    new MutationObserver((records) => {
      if (records.some((record) => !record.target.closest?.("[data-edit-ignore]"))) invalidate();
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (publishedPath) {
    fetch(new URL(publishedPath, document.baseURI)).then((response) => {
      if (!response.ok) throw new Error("Published style configuration unavailable");
      return response.text();
    }).then((raw) => {
      published = readConfig(raw);
      if (published.pages[page] || published.design.bindings[page] || published.copy[page]
        || Object.keys(published.design.typography).length) trackElements();
      applyConfig();
      editor?.refreshPanel();
    }).catch(() => {});
  }

  return (showDesign) => {
    trackElements();
    editor = openEditor(applyConfig, () => index, () => current.design, textPreview, showDesign);
    editor.refresh();
  };
}

function openEditor(applyConfig, index, design, textPreview, showDesign) {
  document.documentElement.setAttribute("data-style-editing", "");
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../css/style-editor.css?v=20261129-height", import.meta.url).href;
  document.head.append(stylesheet);

  const panel = document.createElement("aside");
  panel.className = "style-console";
  panel.dataset.editIgnore = "";
  panel.setAttribute("aria-labelledby", "style-console-title");
  panel.innerHTML = `
    <div class="style-console-head">
      <h2 id="style-console-title" data-editor-zh="样式编辑台" data-editor-en="Page editor"></h2>
      <button type="button" data-action="dock" data-editor-zh="换边" data-editor-en="Move"></button>
      <button type="button" data-action="collapse" aria-expanded="true" aria-controls="style-console-content"></button>
      <button type="button" data-action="exit" data-editor-zh="退出" data-editor-en="Exit"></button>
    </div>
    <div id="style-console-content">
      <div class="style-console-tabs">
        <button type="button" data-action="elements" aria-pressed="true" data-editor-zh="文字与元素" data-editor-en="Text and elements"></button>
        <button type="button" data-action="design" aria-pressed="false" data-editor-zh="全局样式" data-editor-en="Global styles"></button>
      </div>
      <div class="style-console-elements">
        <div class="style-console-modes">
          <button type="button" data-action="pick" aria-pressed="true" data-editor-zh="点选" data-editor-en="Pick"></button>
          <button type="button" data-action="browse" aria-pressed="false" data-editor-zh="浏览" data-editor-en="Browse"></button>
        </div>
        <label class="style-console-select">
          <span data-editor-zh="页面元素" data-editor-en="Page element"></span>
          <select></select>
        </label>
        <div class="style-console-identity">
          <strong></strong>
          <button type="button" data-action="parent" data-editor-zh="选父级" data-editor-en="Select parent" hidden></button>
        </div>
        <fieldset class="style-console-height" hidden>
          <legend data-editor-zh="版块高度" data-editor-en="Section height"></legend>
          <div data-height-field></div>
          <p data-editor-zh="拖动页面上的 ↕ 手柄。dvh 随屏幕高度缩放，内容较多时会撑开版块。" data-editor-en="Drag the ↕ handle. dvh scales with the screen height. Content can grow past the minimum."></p>
        </fieldset>
        <fieldset class="style-console-copy" hidden>
          <legend></legend>
          <div class="style-copy-fields"></div>
          <button type="button" data-editor-zh="恢复原文" data-editor-en="Reset text"></button>
        </fieldset>
        <div class="style-console-scope" hidden>
          <div class="style-console-scope-actions">
            <button type="button" data-action="single" aria-pressed="true" data-editor-zh="当前元素" data-editor-en="This element"></button>
            <button type="button" data-action="similar" aria-pressed="false"></button>
          </div>
          <p class="style-console-scope-note" aria-live="polite" hidden></p>
        </div>
        <fieldset class="style-console-bindings" hidden></fieldset>
        <div class="style-console-fields"></div>
      </div>
      <div class="style-console-design" hidden></div>
      <div class="style-console-actions">
        <button type="button" data-action="element-reset" disabled></button>
        <button type="button" data-action="import" data-editor-zh="导入" data-editor-en="Import"></button>
        <button type="button" data-action="export" data-editor-zh="导出" data-editor-en="Export"></button>
        <input type="file" accept=".json,application/json" hidden />
      </div>
      <p class="style-console-status" role="status"></p>
    </div>`;
  const outlines = document.createElement("div");
  outlines.dataset.editIgnore = "";
  outlines.setAttribute("aria-hidden", "true");
  document.body.append(panel, outlines);

  const button = (action) => panel.querySelector(`[data-action="${action}"]`);
  const body = panel.querySelector("#style-console-content");
  const chooser = panel.querySelector("select");
  const status = panel.querySelector(".style-console-status");
  const title = panel.querySelector("strong");
  const scope = panel.querySelector(".style-console-scope");
  const scopeNote = panel.querySelector(".style-console-scope-note");
  const elementPanel = panel.querySelector(".style-console-elements");
  const designPanel = panel.querySelector(".style-console-design");
  const bindingPanel = panel.querySelector(".style-console-bindings");
  const propertyList = panel.querySelector(".style-console-fields");
  const fileInput = panel.querySelector('input[type="file"]');
  const cases = projectCases();
  let draft = readDraft();
  let pageSources;
  let picking = true;
  let editingDesign = false;
  let selected;
  let selectedId;
  let related = [];
  let editingSimilar = false;
  let hover;
  let outlineFrame;
  let refreshTimer;
  const showText = bindTextPanel(panel.querySelector(".style-console-copy"), changeText);
  const sectionHeight = bindSectionHeight(panel, panel.querySelector(".style-console-height"), (element, value) => {
    const id = element.dataset.yoneStyleId;
    writeStyle(page, id, "min-height", value);
    button("element-reset").disabled = !activeTargets().some(hasEdits);
    save();
  });
  applyConfig(draft);
  translatePanel();
  document.addEventListener("yone:lang", () => {
    translatePanel();
    refreshPanel();
  });

  function translatePanel() {
    for (const item of panel.querySelectorAll("[data-editor-zh]")) {
      item.textContent = ui(item.dataset.editorZh, item.dataset.editorEn);
    }
    button("dock").setAttribute("aria-label", ui("切换面板位置", "Move editor to the opposite edge"));
    status.textContent = ui("草稿保存在此浏览器。", "Drafts are saved in this browser.");
    syncCollapse();
  }

  function refreshText() {
    showText(editingSimilar ? [] : textPreview.parts(selected), draft.copy[page]);
    const label = selected ? nameOf(selected) : ui("点选想改的文字或元素", "Pick the text or element you want to edit");
    if (title.textContent !== label) title.textContent = label;
  }

  function changeText(keys, lang, value) {
    const entries = draft.copy[page] ??= Object.create(null);
    for (const key of keys) {
      if (value !== undefined) {
        (entries[key] ??= Object.create(null))[lang] = value;
      } else if (entries[key]) {
        delete entries[key][lang];
        if (!Object.keys(entries[key]).length) delete entries[key];
      }
    }
    save(value === undefined ? ui("已恢复当前语言的原文。", "Original text restored.") : ui("文字草稿已保存。", "Text draft saved."));
    refreshText();
    if (chooser.selectedOptions[0]) chooser.selectedOptions[0].textContent = title.textContent;
  }

  function setMode(next) {
    picking = next;
    document.documentElement.toggleAttribute("data-style-picking", next);
    button("pick").setAttribute("aria-pressed", String(next));
    button("browse").setAttribute("aria-pressed", String(!next));
    document.dispatchEvent(new CustomEvent("yone:style-mode", { detail: { picking: next } }));
    hover = undefined;
    syncSectionHeight();
    scheduleOutline();
  }

  function save(message = ui("本地草稿已保存。", "Draft saved in this browser.")) {
    applyConfig(draft);
    try {
      localStorage.setItem(draftKey, JSON.stringify(draft));
      status.textContent = message;
    } catch {
      status.textContent = ui("浏览器暂时无法保存，导出可保留本次改动。", "Browser storage is unavailable. Export to keep your changes.");
    }
    if (refreshTimer) clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => window.ScrollTrigger?.refresh(), 180);
    scheduleOutline();
  }

  function scheduleOutline() {
    if (outlineFrame) return;
    outlineFrame = requestAnimationFrame(() => {
      outlineFrame = undefined;
      sectionHeight.layout();
      let boxes = [];
      if (picking && !body.hidden) {
        const targets = editingSimilar ? related.filter(mountedTarget).map(({ element }) => element).filter(visible)
          : [hover, selected].filter((item) => item && visible(item)).slice(0, 1);
        boxes = targets.map((item) => item.getBoundingClientRect());
      }
      while (outlines.children.length < boxes.length) {
        const marker = document.createElement("div");
        marker.className = "style-console-outline";
        outlines.append(marker);
      }
      for (const [i, marker] of [...outlines.children].entries()) {
        const rect = boxes[i];
        marker.hidden = !rect;
        if (rect) marker.style.cssText = `left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px`;
      }
    });
  }

  function refreshRelated() {
    const matches = relatedTargets(selected, index(), cases, pageSources);
    const changed = matches.length !== related.length || matches.some((match, i) =>
      match.element !== related[i]?.element || match.page !== related[i].page || match.id !== related[i].id);
    related = matches;
    if (related.length < 2) editingSimilar = false;
    return changed;
  }

  function activeTargets() {
    return editingSimilar ? related : related.slice(0, 1);
  }

  function stylesOf(target) {
    return draft.pages[target.page]?.[target.id];
  }

  function writeStyle(route, id, property, value) {
    const group = draft.pages[route];
    if (value) {
      const entries = group ?? (draft.pages[route] = Object.create(null));
      (entries[id] ??= Object.create(null))[property] = value;
    } else if (group?.[id]) {
      delete group[id][property];
      if (!Object.keys(group[id]).length) delete group[id];
    }
  }

  function syncSectionHeight() {
    const section = picking && !body.hidden ? selected?.closest(sectionSelector) : undefined;
    const id = section?.dataset.yoneStyleId;
    sectionHeight.show(id ? section : undefined, draft.pages[page]?.[id]?.["min-height"]);
  }

  function hasEdits(target) {
    return Boolean(stylesOf(target) || bindingsOf(draft.design, target));
  }

  function refreshPanel() {
    if (editingDesign) {
      renderDesignPanel(designPanel, draft.design, design,
        () => save(), (message) => { status.textContent = message; });
    } else {
      renderFields();
    }
  }

  function setTab(showDesign) {
    editingDesign = showDesign;
    elementPanel.hidden = showDesign;
    designPanel.hidden = !showDesign;
    button("elements").setAttribute("aria-pressed", String(!showDesign));
    button("design").setAttribute("aria-pressed", String(showDesign));
    button("element-reset").hidden = showDesign;
    setMode(!showDesign);
    refreshPanel();
  }

  function syncCollapse() {
    button("collapse").textContent = body.hidden ? ui("展开", "Expand") : ui("收起", "Collapse");
    button("collapse").setAttribute("aria-expanded", String(!body.hidden));
  }

  function setScope(similar) {
    editingSimilar = similar;
    hover = undefined;
    renderFields();
    scheduleOutline();
  }

  function pick(element, preserveScope = false) {
    selected = element;
    selectedId = element?.dataset.yoneStyleId;
    if (!preserveScope) editingSimilar = false;
    refreshRelated();
    chooser.value = selectedId || "";
    renderFields();
    scheduleOutline();
  }

  function nearestEditable(element) {
    let node = element?.closest?.("svg") || element;
    while (node && !(editable(node) && visible(node) && node.dataset.yoneStyleId)) node = node.parentElement;
    return node || undefined;
  }

  function renderScope() {
    const acrossPages = selected && selected !== document.body && !selected.closest("[data-edit-scope]");
    const waiting = acrossPages && !pageSources;
    const incomplete = acrossPages && pageSources?.includes(null);
    const labels = [...new Set(related.map(({ label }) => label))];
    scope.hidden = related.length < 2 && !waiting && !incomplete;
    button("single").setAttribute("aria-pressed", String(!editingSimilar));
    const similar = button("similar");
    similar.setAttribute("aria-pressed", String(editingSimilar));
    similar.disabled = Boolean(waiting) || related.length < 2;
    const similarLabel = ui("同类元素", "Matching elements");
    similar.textContent = related.length > 1 && !waiting ? `${similarLabel} (${related.length})` : similarLabel;
    const notes = [];
    if (waiting) notes.push(ui("正在查找其他页面。", "Looking for matches on other pages."));
    if (labels.length > 1) notes.push(ui(`范围包括 ${labels.join("、")}。`, `Matches on ${labels.join(", ")}.`));
    if (incomplete) notes.push(ui("部分页面暂时无法读取。", "Some pages are currently unavailable."));
    scopeNote.textContent = notes.join(" ");
    scopeNote.hidden = notes.length === 0;
  }

  function renderFields() {
    propertyList.replaceChildren();
    syncSectionHeight();
    refreshText();
    button("parent").hidden = !selected || selected === document.body;
    renderScope();

    const targets = activeTargets();
    const reset = button("element-reset");
    reset.textContent = editingSimilar ? ui("恢复同类样式", "Reset matching styles") : ui("恢复样式", "Reset styles");
    reset.disabled = !targets.some(hasEdits);
    const supported = targets.map(({ element }) => applicableProperties(element));
    const shared = (supported[0] ?? []).filter((key) => supported.every((props) => props.includes(key)));
    const appliedDesign = design();
    renderBindings(bindingPanel, targets, shared, appliedDesign, changeBinding);
    if (!selected) return;

    const values = targets.map(stylesOf);
    const computed = targets.filter(mountedTarget)
      .map(({ element }) => getComputedStyle(element));
    const linked = new Set(targets.flatMap((target) => boundProperties(bindingsOf(appliedDesign, target))));
    for (const property of shared.filter((key) => !linked.has(key))) {
      const value = values[0]?.[property] ?? "";
      const current = computed[0].getPropertyValue(property);
      const mixed = values.some((item) => (item?.[property] ?? "") !== value)
        || (!value && computed.some((item) => item.getPropertyValue(property) !== current));
      propertyList.append(makeField(property, mixed ? "" : value, current, update, mixed));
    }

    function changeBinding(kind, choice) {
      for (const target of targets) {
        if (choice) {
          const group = draft.design.bindings[target.page] ??= Object.create(null);
          (group[target.id] ??= Object.create(null))[kind] = choice;
        } else {
          const binding = bindingsOf(draft.design, target);
          if (!binding) continue;
          delete binding[kind];
          if (!Object.keys(binding).length) delete draft.design.bindings[target.page][target.id];
        }
      }
      save();
      renderFields();
      bindingPanel.querySelector(`[data-design-binding="${kind}"]`)?.focus({ preventScroll: true });
    }

    function update(property, value) {
      const clean = value === "" ? "" : normalize(property, value);
      if (clean === null) {
        const label = labelOf(fields[property]);
        status.textContent = ui(`请检查${label}的值。`, `Enter a valid value for ${label.toLowerCase()}.`);
        return false;
      }
      for (const { page: route, id } of targets) {
        writeStyle(route, id, property, clean);
      }
      reset.disabled = !targets.some(hasEdits);
      save(editingSimilar ? ui(`已保存 ${targets.length} 个元素的草稿。`, `Saved changes to ${targets.length} elements.`) : undefined);
      return true;
    }
  }

  function refresh() {
    const current = index().get(selectedId);
    if (selectedId && current !== selected) pick(current, true);
    else if (selected && refreshRelated()) renderFields();
    else if (selected) refreshText();
    const blank = new Option(ui("点选元素或从列表选择", "Pick on the page or choose here"), "");
    chooser.replaceChildren(blank);
    for (const [id, element] of index()) {
      if (!visible(element)) continue;
      chooser.add(new Option(nameOf(element), id));
    }
    chooser.value = selectedId || "";
    scheduleOutline();
  }

  function preserveEditorLink(event) {
    const link = event.target.closest?.("a[href]");
    if (!link || link.matches("[download], [data-style-preview]") || link.target === "_blank") return;
    const href = link.getAttribute("href");
    if (href.startsWith("#")) return;
    const url = new URL(href, location.href);
    const file = url.pathname.slice(url.pathname.lastIndexOf("/") + 1) || "index.html";
    if (url.origin !== location.origin || ![...pages.values()].some((entry) => entry.file === file)) return;
    url.searchParams.set("edit", "1");
    link.href = url.href;
  }

  window.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || event.target.closest("[data-edit-ignore]")) return;
    if (event.target.closest("button[data-lang], button[data-language]")) return;
    if (!picking || body.hidden) {
      preserveEditorLink(event);
      return;
    }
    const element = nearestEditable(event.target);
    if (!element) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    pick(element);
    if (event.detail === 2) panel.querySelector(".style-console-copy:not([hidden]) textarea")?.focus();
  }, true);

  window.addEventListener("pointermove", (event) => {
    if (!picking || body.hidden || editingSimilar) return;
    hover = event.target.closest?.("[data-edit-ignore]") ? undefined : nearestEditable(event.target);
    scheduleOutline();
  }, { passive: true });
  window.addEventListener("resize", scheduleOutline);
  window.addEventListener("scroll", scheduleOutline, { capture: true, passive: true });
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !picking) return;
    event.preventDefault();
    event.stopPropagation();
    setMode(false);
  }, true);
  chooser.addEventListener("change", () => {
    setMode(true);
    pick(index().get(chooser.value));
    selected?.scrollIntoView({ block: "nearest" });
  });
  button("elements").addEventListener("click", () => setTab(false));
  button("design").addEventListener("click", () => setTab(true));
  button("pick").addEventListener("click", () => setMode(true));
  button("browse").addEventListener("click", () => setMode(false));
  button("single").addEventListener("click", () => setScope(false));
  button("similar").addEventListener("click", () => setScope(true));
  button("parent").addEventListener("click", () => pick(nearestEditable(selected?.parentElement)));
  button("dock").addEventListener("click", () => {
    panel.toggleAttribute("data-dock-opposite");
    scheduleOutline();
  });
  button("collapse").addEventListener("click", () => {
    body.hidden = !body.hidden;
    syncCollapse();
    syncSectionHeight();
    scheduleOutline();
  });
  button("exit").addEventListener("click", () => {
    const url = new URL(location.href);
    url.searchParams.delete("edit");
    url.searchParams.delete("panel");
    location.assign(url.href);
  });
  button("element-reset").addEventListener("click", () => {
    for (const target of activeTargets()) {
      if (stylesOf(target)) delete draft.pages[target.page][target.id];
      if (bindingsOf(draft.design, target)) delete draft.design.bindings[target.page][target.id];
    }
    save();
    renderFields();
  });
  button("export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "yone-style-draft-v1.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = ui("已导出本地草稿。", "Draft exported.");
  });
  button("import").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    try {
      if (file.size > 16 * 1024 * 1024) throw new Error(ui("配置文件超过 16 MB", "The file exceeds 16 MB."));
      const config = readConfig(await file.text());
      mergeConfig(draft, config);
      save(ui("已导入草稿。", "Draft imported."));
      refreshPanel();
    } catch (error) {
      status.textContent = ui(`导入失败：${error.message}`, `Could not import the draft. ${error.message}`);
    }
  });

  window.addEventListener("storage", event => {
    if (event.key !== draftKey && event.key !== null) return;
    draft = readDraft();
    applyConfig(draft);
    refreshPanel();
  });

  loadPageSources().then((sources) => {
    pageSources = sources;
    if (selected && !selected.closest("[data-edit-scope]")) {
      refreshRelated();
      renderScope();
    }
  });
  setTab(showDesign);
  return { refresh, refreshPanel };
}
