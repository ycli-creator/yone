import { WIDTH, nodeHeight, connectionError, edgeBetween } from "./model.js";
import { $, icon } from "./board.js";
import { t, countLabel } from "./copy.js";
import { models, choices, displaySetting, settingsFor, estimateCredits, inputNodes, resolvedInputs, hasContent, makeOutput } from "./node-output.js";

const extensions = { plainText: "TXT", markdownText: "MD", pngCard: "PNG", jpegCard: "JPEG", frameSheet: "PNG", shotList: "TXT" };

export class NodeEditor {
  constructor(board, menu, actions) {
    this.board = board;
    this.menu = menu;
    this.actions = actions;
    this.form = $("node-editor");
    this.prompt = $("node-prompt");
    this.id = "";
    this.busy = new Set();
    this.form.addEventListener("submit", e => { e.preventDefault(); this.output(); });
    $("editor-close").addEventListener("click", () => this.close(true));
    $("editor-expand").addEventListener("click", () => {
      const expanded = this.form.classList.toggle("is-expanded");
      $("editor-expand").setAttribute("aria-pressed", String(expanded));
      this.place(true);
      this.prompt.focus({ preventScroll: true });
    });
    for (const [id, open] of [
      ["editor-add", () => this.sources()], ["editor-format", () => this.formats()],
      ["editor-model", () => this.chooseModel()], ["editor-settings", () => this.parameters()]
    ]) {
      const button = $(id);
      button.addEventListener("click", () => { if (this.menu.opener === button) this.menu.close(true); else open(); });
    }
    this.prompt.addEventListener("keydown", e => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        this.form.requestSubmit();
      }
    });
    board.onSelect = id => { if (this.id && this.id !== id) this.close(); };
    board.onLayout = reveal => this.place(reveal);
    window.visualViewport?.addEventListener("resize", () => this.place(true));
    window.visualViewport?.addEventListener("scroll", () => this.place());
  }
  get node() { return this.board.node(this.id); }
  get inputs() { return inputNodes(this.board.graph, this.id); }
  label(node) { return t(node.type) + " " + (this.board.graph.nodes.indexOf(node) + 1); }
  open(id) {
    const n = this.board.node(id);
    if (!n) return;
    this.board.select(id);
    this.id = id;
    this.form.hidden = false;
    this.form.parentElement.classList.add("editing-node");
    this.board.cards.get(id).querySelector(".node-edit").setAttribute("aria-expanded", "true");
    this.render();
    this.place(true);
    this.prompt.focus({ preventScroll: true });
  }
  close(restore = false) {
    if (!this.id) return;
    const card = this.board.cards.get(this.id);
    if (this.form.contains(this.menu.opener)) this.menu.close();
    this.actions.finishEditing();
    this.id = "";
    this.form.hidden = true;
    this.form.classList.remove("is-expanded");
    this.form.parentElement.classList.remove("editing-node");
    $("editor-expand").setAttribute("aria-pressed", "false");
    card?.querySelector(".node-edit").setAttribute("aria-expanded", "false");
    if (restore) (card || this.board.stage).focus({ preventScroll: true });
  }
  place(reveal = false) {
    const n = this.id && this.node;
    if (!n) return;
    const { stage, view } = this.board;
    const width = stage.clientWidth, height = stage.clientHeight;
    const mobile = matchMedia("(max-width: 650px)").matches;
    const zoom = reveal && mobile ? Math.min(view.zoom, (width - 32) / WIDTH) : view.zoom;
    const vv = window.visualViewport;
    const keyboardInset = mobile && vv ? Math.max(0, height - vv.height - vv.offsetTop) : 0;
    this.form.style.setProperty("--keyboard-inset", keyboardInset + "px");
    const screenX = width / 2 + (n.x + WIDTH / 2 - view.x) * zoom;
    const cardHeight = nodeHeight(n);
    const below = height / 2 + (n.y + cardHeight - view.y) * zoom + 12;
    const gutter = 12;
    const limit = mobile ? this.form.offsetTop : $("canvas-footer").offsetTop - this.form.offsetHeight - gutter;
    if (reveal) {
      const half = Math.min(WIDTH * zoom / 2, width / 2 - gutter);
      const visibleX = Math.max(gutter + half, Math.min(width - gutter - half, screenX));
      const visibleY = Math.min(limit, Math.max(84 + cardHeight * zoom, below));
      if (view.zoom !== zoom || Math.abs(screenX - visibleX) > .5 || Math.abs(below - visibleY) > .5) {
        view.zoom = zoom;
        view.x += (screenX - visibleX) / zoom;
        view.y += (below - visibleY) / zoom;
        this.board.updateView(true);
        return;
      }
    }
    if (mobile) return;
    // Keep the editor in screen pixels while its anchor follows the zoomed card.
    this.form.style.setProperty("--editor-left", Math.max(gutter, Math.min(width - this.form.offsetWidth - gutter, screenX - this.form.offsetWidth / 2)) + "px");
    this.form.style.setProperty("--editor-top", Math.max(64, Math.min(below, limit)) + "px");
  }
  updateSubmit() {
    if (!this.id) return;
    const n = this.node, busy = this.busy.has(this.id);
    this.form.querySelector("[type=submit]").disabled = busy || !n || !(hasContent(n) || this.inputs.some(hasContent));
    this.form.setAttribute("aria-busy", String(busy));
  }
  render() {
    const n = this.node;
    if (!n) return;
    const label = this.label(n);
    this.form.setAttribute("aria-label", label + " · " + t("nodeEditor"));
    this.prompt.setAttribute("aria-label", label + " · " + t("idea"));
    this.prompt.placeholder = t(n.type + "Prompt");
    if (this.prompt.value !== n.text) this.prompt.value = n.text;
    const chips = this.inputs.map(source => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "input-chip";
      button.innerHTML = icon(source.type) + "<span></span>";
      button.lastElementChild.textContent = source.file?.name || this.label(source);
      button.title = t("referenceNode") + " · " + this.label(source);
      button.setAttribute("aria-label", button.title);
      button.addEventListener("click", () => this.reference(source));
      return button;
    });
    $("editor-inputs").replaceChildren(...chips);
    const settings = settingsFor(n), { model, format, ...params } = settings;
    const modelName = models[n.type][model].name;
    $("editor-model-name").textContent = modelName;
    const modelButton = $("editor-model");
    modelButton.title = t("chooseModel") + " · " + modelName;
    modelButton.setAttribute("aria-label", modelButton.title);
    const cost = $("editor-credits");
    const estimate = t("estimate") + " " + countLabel("credits", estimateCredits(n.type, settings));
    if (cost.value !== estimate) cost.value = estimate;
    cost.parentElement.title = t("demoEstimate");
    const summary = Object.entries(params).map(([k, v]) => displaySetting(k, v)).join(" · ");
    for (const [id, symbol, key, value, description] of [
      ["editor-format", n.type, "outputFormat", extensions[format], t(format)],
      ["editor-settings", "sliders", "outputParams", summary, summary]
    ]) {
      const button = $(id);
      button.innerHTML = icon(symbol) + "<span></span>" + icon("down");
      button.querySelector("span").textContent = value;
      button.title = t(key) + " · " + description;
      button.setAttribute("aria-label", button.title);
    }
    this.updateSubmit();
  }
  set(key, value) {
    const n = this.node;
    if (n && settingsFor(n)[key] !== value) this.actions.change(() => { n.settings = { ...settingsFor(n), [key]: value }; });
  }
  chooseModel() {
    const n = this.node, current = settingsFor(n);
    const items = Object.entries(models[n.type]).map(([id, model]) => {
      const selected = id === current.model;
      const item = this.menu.item({ label: model.name, name: selected ? "check" : "cube", select: () => this.set("model", id) });
      item.setAttribute("aria-pressed", String(selected));
      const price = document.createElement("span");
      price.className = "model-price";
      price.textContent = countLabel("credits", estimateCredits(n.type, { ...current, model: id }));
      item.append(price);
      return item;
    });
    const note = document.createElement("p");
    note.className = "model-estimate-note";
    note.textContent = t("demoEstimate");
    this.menu.open(t("chooseModel"), $("editor-model"), [...items, note]);
  }
  formats() {
    const n = this.node, current = settingsFor(n);
    this.menu.open(t("outputFormat"), $("editor-format"), choices[n.type].format.map(value => ({
      label: t(value), name: value === current.format ? "check" : n.type, select: () => this.set("format", value)
    })));
  }
  parameters() {
    const n = this.node, current = settingsFor(n), { format, ...params } = choices[n.type];
    const groups = Object.entries(params).map(([key, values]) => {
      const group = document.createElement("fieldset");
      group.className = "parameter-group";
      group.innerHTML = '<legend></legend><div class="parameter-options"></div>';
      group.firstElementChild.textContent = t(key);
      for (const value of values) {
        const option = document.createElement("button");
        option.type = "button";
        option.textContent = displaySetting(key, value);
        option.setAttribute("aria-pressed", String(value === current[key]));
        option.addEventListener("click", () => {
          this.set(key, value);
          for (const other of group.querySelectorAll("button")) other.setAttribute("aria-pressed", String(other === option));
        });
        group.lastElementChild.append(option);
      }
      return group;
    });
    this.menu.open(t("outputParams"), $("editor-settings"), groups);
  }
  maybeMention(event) {
    const end = this.prompt.selectionStart;
    if (!event.isComposing && event.data === "@" && /(?:^|[^a-z0-9._%+-])@$/i.test(this.prompt.value.slice(0, end))) {
      this.sources({ start: end - 1, end });
    }
  }
  sources(range) {
    const n = this.node, connected = this.inputs;
    const others = range ? [] : this.board.graph.nodes.filter(source => source.id !== n.id && !connectionError(this.board.graph, source.id, n.id));
    const items = [...connected, ...others].map(source => ({
      type: source.type, label: this.label(source), description: t(connected.includes(source) ? "currentInput" : "newInput") +
        (source.text ? " · " + source.text.slice(0, 36) : ""), select: () => this.reference(source, range)
    }));
    if (!range && n.type !== "text") items.unshift({ name: "image", label: t(n.type === "image" ? "pickImage" : "pickVideo"),
      select: () => this.actions.openSamples($("editor-add"), n) });
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "menu-empty";
      empty.textContent = t("noInputYet");
      items.push(empty);
    }
    this.menu.open(t(range ? "referenceNode" : "addInput"), range ? this.prompt : $("editor-add"), items);
  }
  reference(source, range) {
    const n = this.node, connected = this.inputs.some(s => s.id === source.id);
    if (!connected && connectionError(this.board.graph, source.id, n.id)) return;
    const mentions = { ...n.mentions };
    let token = Object.keys(mentions).find(key => mentions[key] === source.id);
    if (!token) {
      const name = this.label(source);
      token = "@[" + name + "]";
      let suffix = 2;
      while (mentions[token]) token = "@[" + name + " · " + suffix++ + "]";
    }
    const start = range?.start ?? this.prompt.selectionStart, end = range?.end ?? this.prompt.selectionEnd;
    this.actions.change(graph => {
      if (!connected) graph.edges.push(edgeBetween(source.id, n.id));
      n.mentions = { ...mentions, [token]: source.id };
      n.text = n.text.slice(0, start) + token + " " + n.text.slice(end);
    });
    this.prompt.focus({ preventScroll: true });
    this.prompt.setSelectionRange(start + token.length + 1, start + token.length + 1);
  }
  async output() {
    const n = this.node;
    if (!n || this.form.querySelector("[type=submit]").disabled) return;
    this.actions.finishEditing();
    const inputs = resolvedInputs(this.board.graph, n.id);
    this.busy.add(n.id);
    this.updateSubmit();
    this.actions.notice(t("makingOutput"), 0);
    try {
      const stem = "Yone-" + n.type + "-" + (this.board.graph.nodes.indexOf(n) + 1);
      const credits = estimateCredits(n.type, settingsFor(n));
      const entries = await makeOutput(structuredClone(n), structuredClone(inputs), stem);
      const source = this.board.node(n.id);
      if (!source) { this.actions.notice(t("targetRemoved")); return; }
      this.actions.placeOutput(source, entries, credits);
    } catch (err) {
      this.actions.notice(t(err.name === "QuotaExceededError" ? "fileQuota" : err.message === "fileMissing" ? "fileMissing" : "outputFailed"));
    } finally {
      this.busy.delete(n.id);
      this.updateSubmit();
    }
  }
}
