import { WIDTH, CARD_HEIGHT, GRID, INITIAL_ZOOM, TYPES, SAMPLES, TEMPLATES, CanvasDocument, bounds, nodeAt, nodeHeight,
  overlapsNode, arrangeNodes, edgeBetween, connectionError, runOrder, loadDraft, saveDraft } from "./model.js";
import { t, lang, countLabel, toggleLanguage, translate } from "./copy.js";
import { $, Board, icon } from "./board.js";
import { bindGestures } from "./gestures.js";
import { Popover, renderStarters } from "./menus.js";
import { startFileSession } from "./asset-store.js";
import { bindFileTransfers } from "./file-transfer.js";
import { NodeEditor } from "./node-editor.js";
import { CanvasAssistant } from "./assistant-demo.js";
import { paintMedia, releasePreview } from "./node-media.js";
import { inputNodes, resolvedText } from "./node-output.js";

const draft = loadDraft();
const doc = new CanvasDocument(draft.graph);
const board = new Board(doc, draft, scheduleSave);
const menu = new Popover();
const runCommand = menu.item({ name: "play", label: t("run"), select: rehearse });
const saveState = document.createElement("small");
saveState.className = "save-state";
const compact = matchMedia("(max-width: 980px)");
const actionButton = name => document.querySelector(`[data-action="${name}"]`);
const toolShortcuts = new Map(Array.from(document.querySelectorAll(".tool-rail [aria-keyshortcuts]"),
  button => [button.getAttribute("aria-keyshortcuts"), button]));
startFileSession(draft.graph.nodes);
const transfers = bindFileTransfers({ board, menu, notice, commit: placeFiles });
const editor = new NodeEditor(board, menu, { change, finishEditing, notice, openSamples, placeOutput });
const assistant = new CanvasAssistant(board, menu, change, showBoard);
let editing = null, running = null;
let dirty = false, saveTimer = 0, toastTimer = 0;
let saveStatus = draft.graph.nodes.length || draft.graph.title ? "saved" : "localDraft";

function notice(message, duration = 2300) {
  clearTimeout(toastTimer);
  $("notice").textContent = message;
  $("notice").classList.toggle("visible", !!message);
  if (duration && message) toastTimer = setTimeout(() => notice(""), duration);
}
function flushSave() {
  if (!dirty) return;
  clearTimeout(saveTimer);
  try {
    saveDraft(doc.graph, board.view, board.grid, board.snap);
    dirty = false;
    saveStatus = "saved";
  } catch {
    if (saveStatus !== "unsaved") notice(t("storageError"));
    saveStatus = "unsaved";
  }
  saveState.textContent = t(saveStatus);
  saveState.classList.toggle("is-error", saveStatus === "unsaved");
}
function scheduleSave() {
  dirty = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 220);
}
window.addEventListener("pagehide", flushSave);
document.addEventListener("visibilitychange", () => { if (document.hidden) flushSave(); });

function updateControls() {
  $("project-title").textContent = doc.graph.title.trim() || t("untitled");
  actionButton("project").setAttribute("aria-label", $("project-title").textContent + " · " + t("project"));
  actionButton("undo").disabled = !doc.past.length && !editing?.changed;
  actionButton("redo").disabled = !doc.future.length || !!editing?.changed;
  runCommand.disabled = !doc.graph.nodes.length;
  runCommand.querySelector("use").setAttribute("href", "#yone-canvas-" + (running ? "stop" : "play"));
  runCommand.querySelector(".menu-text").textContent = t(running ? "stop" : "run");
  actionButton("grid").setAttribute("aria-pressed", String(board.grid));
  actionButton("snap").setAttribute("aria-pressed", String(board.snap));
}
function refresh() { board.render(); editor.render(); assistant.refreshResults(); updateControls(); }
function stopRun() {
  if (!running) return;
  clearTimeout(running.timer);
  board.cards.get(running.current)?.classList.remove("is-running");
  running = null;
  notice("");
  updateControls();
}
function rehearse() {
  if (running) { stopRun(); return; }
  const queue = runOrder(doc.graph);
  if (!queue.length) return;
  running = { current: "", timer: 0 };
  updateControls();
  let index = 0;
  function step() {
    board.cards.get(running.current)?.classList.remove("is-running");
    if (index === queue.length) {
      stopRun();
      notice(t("finished") + " · " + countLabel("nodeCount", queue.length));
      return;
    }
    running.current = queue[index++];
    board.cards.get(running.current)?.classList.add("is-running");
    notice(t("runStep") + " " + index + " / " + queue.length, 0);
    running.timer = setTimeout(step, 620);
  }
  step();
}
function finishEditing() {
  if (!editing) return;
  const before = editing.before;
  editing = null;
  if (doc.record(before)) scheduleSave();
  updateControls();
}
function change(edit) {
  finishEditing();
  stopRun();
  board.clearWire();
  if (doc.change(edit)) { refresh(); scheduleSave(); }
}
function travel(direction) {
  finishEditing();
  assistant.cancel();
  gestures.cancel();
  stopRun();
  if (doc.travel(direction)) {
    refresh();
    scheduleSave();
    if (doc.graph.nodes.length && !doc.graph.nodes.some(inView)) board.fit();
  }
}
function inView(n) {
  const v = board.view;
  return Math.abs(n.x + WIDTH / 2 - v.x) * v.zoom < board.stage.clientWidth / 2 - 28 &&
    Math.abs(n.y + nodeHeight(n) / 2 - v.y) * v.zoom < board.stage.clientHeight / 2 - 48;
}
function setPanel(open, focus = false) {
  const opener = actionButton("assistant-open");
  const moveFocus = focus || (open ? document.activeElement === opener : $("assistant").contains(document.activeElement));
  $("assistant").hidden = !open;
  opener.hidden = open;
  opener.setAttribute("aria-expanded", String(open));
  document.querySelector(".panel-scrim").hidden = !(open && compact.matches);
  board.stage.parentElement.inert = open && compact.matches;
  if (open && compact.matches) {
    $("assistant").setAttribute("role", "dialog");
    $("assistant").setAttribute("aria-modal", "true");
  } else {
    $("assistant").removeAttribute("role");
    $("assistant").removeAttribute("aria-modal");
  }
  if (moveFocus) {
    const target = open ? $("assistant").querySelector('[data-action="assistant-close"]') : opener;
    target.focus({ preventScroll: true });
  }
}
compact.addEventListener("change", e => setPanel(!e.matches));
function showBoard() {
  if (compact.matches && !$("assistant").hidden) setPanel(false);
}
function freeCenter(height) {
  let x = board.view.x, y = board.view.y;
  while (doc.graph.nodes.some(n => overlapsNode(n, x - WIDTH / 2, y - height / 2, height))) x += WIDTH + 80;
  return { x, y };
}
function addNode(type, options = {}) {
  showBoard();
  const height = CARD_HEIGHT[type];
  const center = options.point || freeCenter(height);
  const origin = options.origin;
  let x = center.x - WIDTH / 2;
  if (origin) x = center.x - (origin.side === "in" ? WIDTH : 0);
  const n = nodeAt(type, x, center.y - height / 2, options.text || "", options.art || "");
  change(graph => {
    graph.nodes.push(n);
    if (origin && board.node(origin.id)) graph.edges.push(origin.side === "out" ? edgeBetween(origin.id, n.id) : edgeBetween(n.id, origin.id));
  });
  const focusNew = !options.point && board.view.zoom < .55;
  if (focusNew || !inView(n)) {
    board.view.x = n.x + WIDTH / 2;
    board.view.y = n.y + height / 2;
    if (focusNew) board.view.zoom = Math.min(INITIAL_ZOOM, (board.stage.clientWidth - 48) / WIDTH);
    board.updateView(true);
  }
  board.select(n.id, true);
}
function placeOutput(source, entries, credits) {
  const stacked = board.stage.clientWidth <= 650;
  const cols = stacked ? 1 : Math.min(2, entries.length);
  const rowHeight = Math.max(...entries.map(e => CARD_HEIGHT[e.type]));
  const added = [];
  let slot = 0;
  change(graph => {
    for (const entry of entries) {
      let x, y;
      do {
        x = source.x + ((stacked ? 0 : 1) + slot % cols) * (WIDTH + 96);
        y = source.y + (stacked ? nodeHeight(source) + 76 : 0) + Math.floor(slot++ / cols) * (rowHeight + 76);
      } while (graph.nodes.some(n => overlapsNode(n, x, y, CARD_HEIGHT[entry.type])));
      const result = nodeAt(entry.type, x, y, entry.text);
      result.file = entry.file;
      graph.nodes.push(result);
      graph.edges.push(edgeBetween(source.id, result.id));
      added.push(result);
    }
  });
  if (board.selected === source.id) {
    board.select(added[0].id, true);
    board.fit([source, ...added]);
  }
  const result = added.length === 1 ? entries[0].file.name : countLabel("nodeCount", added.length);
  notice([t("outputReady"), result, t("demoUsage") + " " + countLabel("credits", credits)].join(" · "));
}
function placeFiles(entries, point, targetId) {
  showBoard();
  const target = board.node(targetId);
  let added;
  if (target) {
    change(() => { target.file = entries[0].file; target.art = ""; });
    added = [target];
  } else {
    const rowHeight = Math.max(...entries.map(e => CARD_HEIGHT[e.type]));
    const center = point || freeCenter(rowHeight);
    const cols = board.stage.clientWidth < 650 ? 1 : Math.min(3, Math.ceil(Math.sqrt(entries.length)));
    added = entries.map((entry, i) => {
      const x = center.x - WIDTH / 2 + (i % cols) * (WIDTH + 60);
      const y = center.y - rowHeight / 2 + Math.floor(i / cols) * (rowHeight + 60);
      const node = nodeAt(entry.type, x, y, entry.text || "");
      node.file = entry.file;
      return node;
    });
    change(graph => graph.nodes.push(...added));
  }
  if (added.length > 1 || !inView(added[0]) || board.view.zoom < .5) board.fit(added);
  board.select(added[0].id, true);
  flushSave();
  return saveStatus !== "unsaved";
}
function addTemplate(key) {
  const template = TEMPLATES[key];
  if (!template) return;
  showBoard();
  const box = bounds(doc.graph.nodes);
  const start = box ? box.right + 155 : -WIDTH - 60;
  const firstHeight = CARD_HEIGHT[template[0][0]];
  const stacked = board.stage.clientWidth <= 650;
  const pair = template.map(([type, prompt, art], i) => {
    const x = start + i * (stacked ? 48 : WIDTH + 120);
    const top = stacked ? board.view.y - firstHeight / 2 + i * (firstHeight + 74) :
      board.view.y - CARD_HEIGHT[type] / 2 + (i ? -12 : 12);
    return nodeAt(type, x, top, t(prompt), art);
  });
  change(graph => { graph.nodes.push(...pair); graph.edges.push(edgeBetween(pair[0].id, pair[1].id)); });
  board.select(pair[0].id, true);
  board.fit(pair);
}
function connect(from, to) {
  if (!board.node(from) || !board.node(to)) return;
  const error = connectionError(doc.graph, from, to);
  if (error) { notice(t(error)); return; }
  const edge = edgeBetween(from, to);
  change(graph => graph.edges.push(edge));
  board.select(edge.id, true);
  notice("");
}
function remove(id) {
  const ids = id ? new Set([id]) : board.selection;
  if (!ids.size) return;
  assistant.cancel();
  change(graph => {
    for (const e of graph.edges.filter(edge => ids.has(edge.id) || ids.has(edge.from))) {
      const target = board.node(e.to);
      if (!target?.mentions) continue;
      for (const [token, source] of Object.entries(target.mentions)) {
        if (source !== e.from) continue;
        target.text = target.text.replaceAll(token, "");
        delete target.mentions[token];
      }
    }
    graph.nodes = graph.nodes.filter(n => !ids.has(n.id));
    graph.edges = graph.edges.filter(e => !ids.has(e.id) && !ids.has(e.from) && !ids.has(e.to));
  });
  board.select("", true);
}
function duplicate(id) {
  const n = board.node(id);
  if (!n) return;
  const copy = nodeAt(n.type, n.x + 48, n.y + 52, n.text, n.art);
  copy.height = nodeHeight(n);
  if (n.file) copy.file = { ...n.file };
  if (n.settings) copy.settings = { ...n.settings };
  if (n.mentions) copy.text = resolvedText(n, inputNodes(doc.graph, n.id), false);
  change(graph => graph.nodes.push(copy));
  board.select(copy.id, true);
}
function openPicker(anchor, origin, atPort = false) {
  const point = anchor instanceof Element ? null : board.worldPoint(anchor);
  menu.close();
  if (origin) {
    if (!board.origin) board.startWire(origin);
    board.wirePinned = true;
    board.paintWire(atPort ? board.portPoint(origin.id, origin.side) : point, null, false);
  }
  const items = TYPES.map(type => ({
    type, label: t(type), shortcut: type[0].toUpperCase(),
    select() {
      let placement = point;
      if (atPort) {
        const source = board.node(origin.id);
        if (!source) return;
        const out = origin.side === "out", x = out ? source.x + WIDTH + 96 : source.x - 96;
        let y = source.y + nodeHeight(source) / 2;
        const height = CARD_HEIGHT[type];
        while (doc.graph.nodes.some(n => overlapsNode(n, out ? x : x - WIDTH, y - height / 2, height))) y += height + 72;
        placement = { x, y };
      }
      addNode(type, { point: placement, origin });
    }
  }));
  if (!origin) items.push({ name: "import", label: t("importAssets"), select: () => transfers.pick({ point }) });
  menu.open(t("addNode"), anchor, items, target => {
    if (!origin) return;
    // A second pointer press on a node completes a two-tap connection in the stage handler.
    if (target?.closest("[data-node]") && board.stage.contains(target)) board.wirePinned = false;
    else board.clearWire();
  });
}
function openZoom(anchor) {
  const input = document.createElement("input");
  input.className = "zoom-input";
  input.inputMode = "decimal";
  input.value = Math.round(board.view.zoom * 100) + "%";
  input.setAttribute("aria-label", t("zoomPercent"));
  input.addEventListener("focus", () => input.select());
  input.addEventListener("input", () => input.setCustomValidity(""));
  input.addEventListener("keydown", e => {
    if (e.key !== "Enter" || e.isComposing) return;
    e.preventDefault();
    const value = input.value.trim().replace(/[%％]$/, "").trim().replace(",", ".");
    const percent = Number(value);
    if (!/^\d+(?:\.\d+)?$/.test(value) || percent < 10 || percent > 200) {
      input.setCustomValidity(t("zoomRange"));
      input.reportValidity();
      return;
    }
    menu.close(true);
    board.zoomTo(percent / 100);
  });
  const steps = [10, 25, 50, 100, 200].map(n => ({
    label: n + "%", select: e => board.zoomTo(n / 100, e.detail > 0)
  }));
  menu.open(t("zoomMenu"), anchor, [input, { label: t("fit"), select: () => board.fit() }, ...steps]);
}
function fitSelection() {
  const nodes = board.selectedNodes;
  if (nodes.length) board.fit(nodes);
}
function openArrangement(anchor) {
  const layouts = [["grid", "arrangeGrid", "arrange"], ["row", "arrangeRow", "row"], ["column", "arrangeColumn", "column"]];
  menu.open(t("arrange"), anchor, layouts.map(([layout, label, name]) => ({
    label: t(label), name, select: () => change(() => arrangeNodes(board.selectedNodes, layout))
  })));
}
function openTemplates(anchor) {
  menu.open(t("templates"), anchor, Object.keys(TEMPLATES).map(key => ({
    label: t(key), art: TEMPLATES[key][1][2], select: () => addTemplate(key)
  })));
}
function openSamples(anchor, n) {
  const set = art => {
    if (!n) { addNode("image", { art }); return; }
    change(() => { n.art = art; delete n.file; });
    board.select(n.id, true);
  };
  const items = SAMPLES.map(art => ({ art, label: t(art), select: () => set(art) }));
  const type = n?.type || "image";
  items.unshift({ name: "import", label: t("chooseFiles"), description: type === "video" ? "MP4 · WebM" : "JPG · PNG · WebP · GIF",
    select: () => transfers.pick({ type, targetId: n?.id }) });
  if (n?.art || n?.file) items.push({ name: "close", label: t(n.file ? "removeFile" : "noSample"), select: () => set("") });
  menu.open(t(type === "video" ? "pickVideo" : "pickImage"), anchor, items);
}
function openOutline(anchor) {
  const items = doc.graph.nodes.map((n, i) => ({
    type: n.type, label: t(n.type) + " " + (i + 1), description: n.text.slice(0, 55),
    select() { board.fit([n]); board.select(n.id, true); }
  }));
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "menu-empty";
    empty.textContent = t("emptyList");
    items.push(empty);
  }
  menu.open(t("outline"), anchor, items);
}
function openNodeOptions(anchor) {
  const n = editor.node;
  if (!n) return;
  const title = n.file?.name || editor.label(n);
  const items = [];
  if (n.type === "video" && n.file?.id) {
    items.push({ name: "play", label: t("playVideo"), select() {
      const player = document.createElement("div");
      player.className = "video-player";
      menu.open(title, anchor, [player], () => releasePreview(player));
      paintMedia(player, n, icon, true);
    } });
  }
  if (n.type !== "text") items.push({ name: "import", label: t(n.file || n.art ? "replaceFile" : "addMedia"), select: () => openSamples(anchor, n) });
  items.push(
    { name: "export", label: t("exportNode"), select: () => transfers.open(anchor, true) },
    { name: "copy", label: t("duplicate"), select: () => duplicate(n.id) },
    { name: "trash", label: t("removeNode"), select: () => remove(n.id) }
  );
  menu.open(title, anchor, items);
}
function openProject(anchor) {
  const field = document.createElement("label");
  field.className = "project-name";
  const name = document.createElement("input");
  name.className = "project-input";
  name.maxLength = 72;
  name.value = doc.graph.title;
  name.placeholder = t("untitled");
  field.append(t("projectName"), name);
  name.addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing) menu.close(true); });
  const back = document.createElement("a");
  back.href = document.querySelector(".home-mark").href;
  back.className = "menu-item";
  back.innerHTML = '<span class="menu-icon" aria-hidden="true">' + icon("back") + "</span>" + t("backHome");
  menu.open(t("project"), anchor, [
    { name: "files", label: t("fileTools"), select: () => transfers.open(anchor) },
    runCommand,
    { name: "templates", label: t("templates"), select: () => openTemplates(anchor) },
    field, { name: "language", label: lang() === "en" ? "切换到中文" : "Switch to English", select() { toggleLanguage(); localize(); } },
    { name: "trash", label: t("clear"), disabled: !doc.graph.nodes.length, select() {
      assistant.cancel();
      change(graph => { graph.nodes = []; graph.edges = []; });
      board.fit();
      board.select("", true);
    } }, back, saveState
  ]);
}
function openHelp(anchor) {
  const rows = [...TYPES.map(type => [type, type[0].toUpperCase()]),
    ...Array.from(toolShortcuts, ([key, button]) => [button.dataset.tip, key]),
    ["boxSelect", t("drag")], ["pan", t("panDrag")], ["zoom", t("wheel")],
    ["fit", "F / Shift+1"], ["fitSelected", "Ctrl / ⌘ 2"], ["undo", "Ctrl / ⌘ Z"], ["removeNode", "Delete"]];
  const notes = rows.map(([label, shortcut]) => {
    const row = document.createElement("div");
    row.className = "key-row";
    row.innerHTML = `<span>${t(label)}</span><kbd>${shortcut}</kbd>`;
    return row;
  });
  for (const key of ["helpConnect", "helpFiles", "helpRun"]) {
    const line = document.createElement("p");
    line.className = "help-line";
    line.textContent = t(key);
    notes.push(line);
  }
  menu.open(t("help"), anchor, notes);
}

const gestures = bindGestures(board, {
  openPicker, connect, notice, finishEditing, closeMenu: () => menu.close(),
  openEditor: id => editor.open(id), closeEditor: () => editor.close(),
  finishMove(before) { if (doc.record(before)) { stopRun(); updateControls(); scheduleSave(); } }
});
function toolMode(mode) {
  gestures.cancel();
  if (mode === "hand") editor.close();
  board.mode = mode;
  board.stage.classList.toggle("is-hand", mode === "hand");
  for (const name of ["select", "hand"]) actionButton(name).setAttribute("aria-pressed", String(name === mode));
}
const actions = {
  import: () => transfers.pick(),
  "node-options": openNodeOptions,
  add: anchor => openPicker(anchor), project: openProject, outline: openOutline, help: openHelp,
  "demo-presets": anchor => assistant.presets(anchor),
  "edit-node": (_, id) => editor.open(id),
  remove: () => remove(),
  undo: () => travel("undo"), redo: () => travel("redo"),
  select: () => toolMode("select"), hand: () => toolMode("hand"),
  fit: () => board.fit(), "fit-selected": fitSelection, arrange: openArrangement,
  "zoom-in": (_, id, e) => board.stepZoom(1.2, e.detail > 0),
  "zoom-out": (_, id, e) => board.stepZoom(1 / 1.2, e.detail > 0), "zoom-menu": openZoom,
  minimap: button => board.minimap.toggle(button),
  grid() { board.grid = !board.grid; board.updateView(); updateControls(); },
  snap() { board.snap = !board.snap; scheduleSave(); updateControls(); },
  "assistant-open": () => setPanel(true, true), "assistant-close": () => setPanel(false, true),
  "assistant-expand"() { const wide = $("studio").classList.toggle("panel-wide"); actionButton("assistant-expand").setAttribute("aria-pressed", String(wide)); },
  "compose-expand"() { const wide = $("composer").classList.toggle("is-expanded"); actionButton("compose-expand").setAttribute("aria-pressed", String(wide)); $("idea").focus(); }
};
document.addEventListener("click", e => {
  const starter = e.target.closest("[data-template]");
  if (starter) { addTemplate(starter.dataset.template); return; }
  const button = e.target.closest("[data-action]");
  if (!button || button.disabled) return;
  if (!menu.el.hidden && menu.opener === button) { menu.close(true); return; }
  board.clearWire();
  actions[button.dataset.action]?.(button, button.closest("[data-node]")?.dataset.node, e);
});
document.addEventListener("focusin", e => {
  const card = e.target.closest("[data-node]");
  if (card) board.select(card.dataset.node);
  if (e.target.dataset.edge) board.select(e.target.dataset.edge);
  if (e.target.matches("#node-prompt,.project-input")) editing = { el: e.target, before: doc.snapshot() };
});
document.addEventListener("focusout", e => { if (editing?.el === e.target) finishEditing(); });
document.addEventListener("input", e => {
  if (!e.target.matches("#node-prompt,.project-input")) return;
  stopRun();
  if (!editing) editing = { el: e.target, before: doc.snapshot() };
  editing.changed = true;
  if (e.target.matches(".project-input")) doc.graph.title = e.target.value;
  else if (editor.node) {
    editor.node.text = e.target.value;
    if (editor.node.type === "text") board.paintText(editor.node);
    editor.updateSubmit();
    editor.maybeMention(e);
  }
  updateControls();
  scheduleSave();
});
// A pointer action can transfer focus to a menu or card and still match :focus-visible.
document.addEventListener("pointerdown", () => document.body.classList.add("using-pointer"), true);
document.addEventListener("keydown", e => {
  if (e.isComposing || e.keyCode === 229) return;
  if (["Tab", "Escape", "Enter", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) document.body.classList.remove("using-pointer");
  const input = e.target.closest("textarea,input,select,video,[contenteditable]:not([contenteditable=false])");
  if (e.key === "Escape") {
    if (!menu.el.hidden) menu.close(true);
    else if (gestures.active || board.origin) { gestures.cancel(); notice(""); }
    else if (compact.matches && !$("assistant").hidden) setPanel(false);
    else if (editor.id) editor.close(true);
    else if (input?.closest("[data-node]")) board.select(board.selected, true);
    else { stopRun(); board.select("", true); }
    return;
  }
  if (e.key === "Tab" && compact.matches && !$("assistant").hidden && menu.el.hidden) {
    const controls = [...$("assistant").querySelectorAll("button:not(:disabled), textarea")].filter(el => el.getClientRects().length);
    const first = controls[0], last = controls.at(-1);
    if (e.shiftKey && e.target === first) { e.preventDefault(); last.focus(); }
    if (!e.shiftKey && e.target === last) { e.preventDefault(); first.focus(); }
    return;
  }
  if (!menu.el.hidden) {
    if (!input && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const option = [...menu.el.querySelectorAll("[data-shortcut]")].find(el => el.dataset.shortcut === e.key.toLowerCase());
      if (option) { e.preventDefault(); option.click(); }
    }
    return;
  }
  if (compact.matches && !$("assistant").hidden) return;
  if (e.key === " " && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (!input && !e.target.closest("button,a")) e.preventDefault();
    gestures.setSpace(true, input?.matches("textarea") ? input : null);
    return;
  }
  if (input || editor.form.contains(e.target) || e.target.closest("#assistant")) return;
  const key = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (key === "a") { e.preventDefault(); board.selectMany(doc.graph.nodes.map(n => n.id), true); }
    if (["+", "=", "-", "0", "2"].includes(key)) {
      e.preventDefault();
      if (key === "2") fitSelection();
      else if (key === "0") board.zoomTo(1);
      else board.stepZoom(key === "-" ? 1 / 1.2 : 1.2);
    }
    if (key === "z" || key === "y") { e.preventDefault(); travel(key === "y" || e.shiftKey ? "redo" : "undo"); }
    if (key === "d" && board.node(board.selected)) { e.preventDefault(); duplicate(board.selected); }
    return;
  }
  if (e.altKey) return;
  if (key === "enter" && e.target === board.cards.get(board.selected)) {
    e.preventDefault();
    const id = board.selected;
    if (board.origin) {
      const { id: origin, side } = board.origin;
      board.clearWire();
      connect(side === "out" ? origin : id, side === "out" ? id : origin);
    } else editor.open(id);
    return;
  }
  if (key === "delete" || key === "backspace") { if (board.selection.size) { e.preventDefault(); remove(); } return; }
  const tool = toolShortcuts.get(key.toUpperCase());
  const type = TYPES.find(type => type[0] === key);
  if (tool || type) {
    e.preventDefault();
    if (e.repeat) return;
    document.body.classList.remove("using-pointer");
    if (tool) tool.click();
    else addNode(type);
    return;
  }
  if (key === "f" || (e.shiftKey && (e.code === "Digit1" || key === "!"))) { e.preventDefault(); board.fit(); }
  if (key === "+" || key === "=") board.stepZoom(1.2);
  if (key === "-") board.stepZoom(1 / 1.2);
  const offset = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  const node = board.node(board.selected);
  if (offset && (e.target === board.stage || (node && e.target === board.cards.get(node.id))) && board.selection.size) {
    const origins = board.moveOrigins();
    if (!origins.length) return;
    e.preventDefault();
    const step = board.snap ? GRID : e.shiftKey ? 32 : 8;
    change(() => board.moveNodes(origins, offset[0] * step, offset[1] * step));
  }
});
document.addEventListener("keyup", e => { if (e.code === "Space" || e.key === " ") gestures.setSpace(false); });
function localize() {
  translate();
  document.documentElement.lang = lang() === "zh" ? "zh-CN" : "en";
  document.title = t("page") + " · Yone";
  saveState.textContent = t(saveStatus);
  $("wires").setAttribute("aria-label", t("connection"));
  renderStarters();
  assistant.localize();
  refresh();
  board.paintView();
}
setPanel(!compact.matches);
localize();
