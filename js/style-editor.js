import { fields, makeField, normalize, propertyDeclaration, textProperties } from "./style-editor-fields.js";
import {
  bindingsOf, boundProperties, designRules, emptyDesign, mergeDesign, mergeProperties,
  readDesign, renderBindings, renderDesignPanel, targetSelector
} from "./style-design-system.js?v=20261124-white";

const query = new URL(location.href).searchParams;
const editing = query.get("edit") === "1";
const publishedPath = document.querySelector('meta[name="yone-style-config"]')?.content;
const draftKey = "yone-style-draft-v1";
const page = document.body.dataset.page;
const pages = new Map([
  ["home", { file: "index.html", label: "首页" }],
  ["resume", { file: "resume.html", label: "简历" }],
  ["thinking", { file: "thinking.html", label: "Design Thinking" }],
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

if (pages.has(page)) {
  const enableEditor = (editing || publishedPath) ? initialize() : null;
  if (editing) {
    enableEditor();
  } else {
    bindEditorShortcut(() => {
      const url = new URL(location.href);
      url.searchParams.set("edit", "1");
      history.replaceState(history.state, "", url);
      (enableEditor ?? initialize())();
    });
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
  return { version: 1, pages: Object.create(null), design: emptyDesign() };
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readConfig(input) {
  if (input.length > 256_000) throw new Error("配置文件超过 256 KB");
  const source = JSON.parse(input);
  if (!isRecord(source) || source.version !== 1 || !isRecord(source.pages)) {
    throw new Error("需要有效的 Yone v1 样式配置");
  }
  const config = emptyConfig();
  config.design = readDesign(source.design, pages, idPattern);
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
  return [...foundation, ...direct, ...assignments].join("\n");
}

function initialize() {
  const styles = document.createElement("style");
  styles.dataset.editIgnore = "";
  document.head.append(styles);
  let published;
  let preview;
  let current = emptyConfig();
  let editor;
  let index = new Map();
  let pending = false;

  function applyStyles(draft = preview) {
    preview = draft;
    current = published && preview ? mergeConfig(mergeConfig(emptyConfig(), published), preview)
      : preview ?? published ?? emptyConfig();
    styles.textContent = rulesFor(current);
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

  scan();
  document.addEventListener("yone:lang", invalidate);
  new MutationObserver((records) => {
    if (records.some((record) => !record.target.closest?.("[data-edit-ignore]"))) invalidate();
  }).observe(document.body, { childList: true, subtree: true });

  if (publishedPath) {
    fetch(new URL(publishedPath, document.baseURI)).then((response) => {
      if (!response.ok) throw new Error("Published style configuration unavailable");
      return response.text();
    }).then((raw) => {
      published = readConfig(raw);
      applyStyles();
      editor?.refreshPanel();
    }).catch(() => {});
  }

  return () => {
    editor = openEditor(applyStyles, () => index, () => current.design);
    editor.refresh();
  };
}

function openEditor(applyStyles, index, design) {
  document.documentElement.setAttribute("data-style-editing", "");
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../css/style-editor.css?v=20261120-trace", import.meta.url).href;
  document.head.append(stylesheet);

  const panel = document.createElement("aside");
  panel.className = "style-console";
  panel.dataset.editIgnore = "";
  panel.setAttribute("aria-label", "样式编辑台");
  panel.innerHTML = `
    <div class="style-console-head">
      <h2>样式编辑台</h2>
      <button type="button" data-action="dock" aria-label="切换面板位置">换边</button>
      <button type="button" data-action="collapse" aria-expanded="true" aria-controls="style-console-content">收起</button>
      <button type="button" data-action="exit">退出</button>
    </div>
    <div id="style-console-content">
      <div class="style-console-tabs" role="group" aria-label="编辑面板">
        <button type="button" data-action="elements" aria-pressed="true">元素</button>
        <button type="button" data-action="design" aria-pressed="false">设计规范</button>
      </div>
      <div class="style-console-elements">
        <div class="style-console-modes" role="group" aria-label="编辑模式">
          <button type="button" data-action="pick" aria-pressed="true">点选</button>
          <button type="button" data-action="browse" aria-pressed="false">浏览</button>
        </div>
        <label class="style-console-select">页面元素 <select aria-label="页面元素"></select></label>
        <div class="style-console-identity">
          <strong>点选页面元素</strong>
          <button type="button" data-action="parent" hidden>选父级</button>
        </div>
        <div class="style-console-scope" hidden>
          <div class="style-console-scope-actions" role="group" aria-label="编辑范围">
            <button type="button" data-action="single" aria-pressed="true">当前元素</button>
            <button type="button" data-action="similar" aria-pressed="false">同类元素</button>
          </div>
          <p class="style-console-scope-note" aria-live="polite" hidden></p>
        </div>
        <fieldset class="style-console-bindings" hidden></fieldset>
        <div class="style-console-fields"></div>
      </div>
      <div class="style-console-design" hidden></div>
      <div class="style-console-actions">
        <button type="button" data-action="element-reset" disabled>恢复元素</button>
        <button type="button" data-action="import">导入</button>
        <button type="button" data-action="export">导出</button>
        <input type="file" accept=".json,application/json" hidden />
      </div>
      <p class="style-console-status" role="status">草稿保存在此浏览器。</p>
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
  const draft = readDraft();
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
  applyStyles(draft);

  function setMode(next) {
    picking = next;
    document.documentElement.toggleAttribute("data-style-picking", next);
    button("pick").setAttribute("aria-pressed", String(next));
    button("browse").setAttribute("aria-pressed", String(!next));
    document.dispatchEvent(new CustomEvent("yone:style-mode", { detail: { picking: next } }));
    hover = undefined;
    scheduleOutline();
  }

  function save(message = "本地草稿已保存。") {
    applyStyles(draft);
    try {
      localStorage.setItem(draftKey, JSON.stringify(draft));
      status.textContent = message;
    } catch {
      status.textContent = "浏览器暂时无法保存，导出可保留本次改动。";
    }
    if (refreshTimer) clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => window.ScrollTrigger?.refresh(), 180);
    scheduleOutline();
  }

  function scheduleOutline() {
    if (outlineFrame) return;
    outlineFrame = requestAnimationFrame(() => {
      outlineFrame = undefined;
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

  function hasEdits(target) {
    return Boolean(stylesOf(target) || bindingsOf(draft.design, target));
  }

  function refreshPanel() {
    if (editingDesign) {
      renderDesignPanel(designPanel, draft.design, design,
        () => save("设计规范已保存到草稿。"), (message) => { status.textContent = message; });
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
    similar.textContent = related.length > 1 && !waiting ? `同类元素（${related.length}）` : "同类元素";
    const notes = [];
    if (waiting) notes.push("正在查找其他页面…");
    if (labels.length > 1) notes.push(`同类范围 ${labels.join("、")}`);
    if (incomplete) notes.push("部分页面暂时无法读取");
    scopeNote.textContent = notes.join("。 ");
    scopeNote.hidden = notes.length === 0;
  }

  function renderFields() {
    propertyList.replaceChildren();
    title.textContent = selected ? nameOf(selected) : "点选页面元素";
    button("parent").hidden = !selected || selected === document.body;
    renderScope();

    const targets = activeTargets();
    const reset = button("element-reset");
    reset.textContent = editingSimilar ? "恢复同类" : "恢复元素";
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
      save("规范绑定已保存到草稿。");
      renderFields();
      bindingPanel.querySelector(`[data-design-binding="${kind}"]`)?.focus({ preventScroll: true });
    }

    function update(property, value) {
      const clean = value === "" ? "" : normalize(property, value);
      if (clean === null) {
        status.textContent = `请检查${fields[property].label}的值。`;
        return false;
      }
      for (const { page: route, id } of targets) {
        if (clean) {
          const group = draft.pages[route] ??= Object.create(null);
          (group[id] ??= Object.create(null))[property] = clean;
        } else {
          const group = draft.pages[route];
          if (!group?.[id]) continue;
          delete group[id][property];
          if (!Object.keys(group[id]).length) delete group[id];
        }
      }
      reset.disabled = !targets.some(hasEdits);
      save(editingSimilar ? `已保存 ${targets.length} 个元素的草稿。` : undefined);
      return true;
    }
  }

  function refresh() {
    const current = index().get(selectedId);
    if (selectedId && current !== selected) pick(current, true);
    else if (selected && refreshRelated()) renderFields();
    const blank = new Option("点选元素或从列表选择", "");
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
    if (!link || link.hasAttribute("download") || link.target === "_blank") return;
    const href = link.getAttribute("href");
    if (href.startsWith("#")) return;
    const url = new URL(href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
    url.searchParams.set("edit", "1");
    link.href = url.href;
  }

  window.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || event.target.closest("[data-edit-ignore]")) return;
    if (!picking || body.hidden) {
      preserveEditorLink(event);
      return;
    }
    const element = nearestEditable(event.target);
    if (!element) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    pick(element);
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
  button("dock").addEventListener("click", () => panel.toggleAttribute("data-dock-opposite"));
  button("collapse").addEventListener("click", () => {
    body.hidden = !body.hidden;
    button("collapse").textContent = body.hidden ? "展开" : "收起";
    button("collapse").setAttribute("aria-expanded", String(!body.hidden));
    setMode(!body.hidden && picking);
  });
  button("exit").addEventListener("click", () => {
    const url = new URL(location.href);
    url.searchParams.delete("edit");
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
    status.textContent = "已导出本地草稿。";
  });
  button("import").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    try {
      if (file.size > 256_000) throw new Error("配置文件超过 256 KB");
      const config = readConfig(await file.text());
      mergeConfig(draft, config);
      save("已导入草稿并覆盖文件内同名样式。");
      refreshPanel();
    } catch (error) {
      status.textContent = `导入失败：${error.message}`;
    }
  });

  loadPageSources().then((sources) => {
    pageSources = sources;
    if (selected && !selected.closest("[data-edit-scope]")) {
      refreshRelated();
      renderScope();
    }
  });
  setMode(true);
  return { refresh, refreshPanel };
}
