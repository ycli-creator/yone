import { $, icon } from "./board.js";
import { t } from "./copy.js";
import { WIDTH, CARD_HEIGHT, bounds, nodeAt, nodeHeight, overlapsNode, edgeBetween } from "./model.js";

const stages = [
  { type: "text", art: "", prompt: "demoBriefText", name: "demoBriefStage" },
  { type: "image", art: "flower-ink", prompt: "demoSketchText", name: "demoSketchStage", preset: "demoSketch", plan: "sketchPlan", reply: "sketchReply" },
  { type: "image", art: "flower-flat", prompt: "demoFlatText", name: "demoFlatStage", preset: "demoFlat", plan: "flatPlan", reply: "flatReply" },
  { type: "image", art: "flower-clay", prompt: "demoClayText", name: "demoClayStage", preset: "demoClay", plan: "clayPlan", reply: "clayReply" }
];
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function requestedStage(text) {
  if (/三维|立体|黏土|粘土|3\s*d|clay/i.test(text)) return 3;
  if (/二维|平面|上色|色块|2\s*d|flat|colou?r/i.test(text)) return 2;
  if (/线稿|简笔|素描|花朵?|sketch|ink|flower|daisy/i.test(text)) return 1;
  return 0;
}

function planNodes(board, existing, depth) {
  const result = [...existing], occupied = [...board.graph.nodes];
  const vertical = board.stage.clientWidth <= 650;
  const far = bounds(occupied);
  while (result.length <= depth) {
    const prev = result.at(-1), stage = stages[result.length];
    const height = CARD_HEIGHT[stage.type];
    const dx = vertical ? 0 : WIDTH + 104, dy = vertical ? (prev ? nodeHeight(prev) : height) + 78 : 0;
    let x = prev ? prev.x + dx : far ? far.right + 155 : board.view.x - WIDTH / 2;
    let y = prev ? (vertical ? prev.y + dy : prev.y + (nodeHeight(prev) - height) / 2) : board.view.y - height / 2;
    while (occupied.some(n => overlapsNode(n, x, y, height))) {
      x += dx;
      y += dy;
    }
    const node = nodeAt(stage.type, x, y, t(stage.prompt), stage.art);
    result.push(node);
    occupied.push(node);
  }
  return result;
}

export class CanvasAssistant {
  constructor(board, menu, change, showBoard) {
    this.board = board;
    this.menu = menu;
    this.change = change;
    this.showBoard = showBoard;
    this.log = $("assistant-chat");
    this.turns = [];
    this.chain = [];
    this.active = null;
    $("assistant").addEventListener("click", e => {
      const preset = e.target.closest("[data-demo]");
      if (preset) this.start(Number(preset.dataset.demo));
    });
    $("composer").addEventListener("submit", e => {
      e.preventDefault();
      const input = $("idea"), text = input.value.trim();
      if (!text || this.active) return;
      input.value = "";
      this.start(requestedStage(text), text);
    });
    $("idea").addEventListener("input", () => this.controls());
    $("idea").addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        $("composer").requestSubmit();
      }
    });
  }
  controls() {
    $("composer").querySelector("[type=submit]").disabled = !!this.active || !$("idea").value.trim();
    $("assistant").querySelectorAll("[data-demo], [data-action=demo-presets]").forEach(el => { el.disabled = !!this.active; });
  }
  presets(anchor) {
    this.menu.open(t("demoPresets"), anchor, stages.slice(1).map((stage, index) => ({
      name: ["note", "image", "cube"][index], label: t(stage.preset), select: () => this.start(index + 1)
    })));
  }
  makeTurn(depth, message) {
    const el = document.createElement("article");
    el.className = "chat-turn";
    el.innerHTML = '<p class="chat-user"></p><div class="chat-answer"><div class="chat-byline">' + icon("spark") +
      '<strong></strong></div><details class="chat-plan" open><summary></summary><p></p></details>' +
      '<p class="chat-reply"></p><div class="chat-progress"></div><div class="chat-actions"></div></div>';
    const turn = { el, depth, message, phase: "thinking", ids: [], step: 0 };
    this.turns.push(turn);
    this.log.append(el);
    return turn;
  }
  render(turn) {
    const { el, depth, phase } = turn, stage = stages[depth];
    el.dataset.phase = phase;
    el.querySelector(".chat-user").textContent = turn.message || t(stage.preset);
    el.querySelector(".chat-byline strong").textContent = t("assistantTitle");
    const plan = el.querySelector("details");
    plan.hidden = !depth && phase !== "thinking";
    plan.querySelector("summary").textContent = t(phase === "thinking" ? "demoThinking" : "demoPlan");
    plan.querySelector("p").textContent = depth ? t(stage.plan) : "";
    const reply = el.querySelector(".chat-reply");
    reply.hidden = phase === "thinking" || (!depth && phase === "stopped");
    reply.textContent = !reply.hidden ? t(turn.reuse ? "demoReuse" : depth ? stage.reply : "demoGuide") : "";
    const progress = el.querySelector(".chat-progress");
    progress.hidden = !["placing", "done", "stopped"].includes(phase);
    progress.textContent = phase === "done" ? t("demoReady").replace("{n}", turn.ids.length) :
      phase === "placing" ? t("demoPlacing").replace("{step}", t(stages[turn.step].name)) :
      phase === "stopped" ? t("demoStopped") : "";
    const actions = el.querySelector(".chat-actions");
    actions.replaceChildren();
    if (phase === "done") {
      const view = document.createElement("button");
      view.type = "button";
      view.dataset.viewResult = "";
      view.textContent = t("demoView");
      view.disabled = !turn.ids.some(id => this.board.node(id));
      view.addEventListener("click", () => {
        const nodes = turn.ids.map(id => this.board.node(id)).filter(Boolean);
        if (!nodes.length) return;
        this.showBoard();
        this.board.fit(nodes);
        this.board.select(nodes.at(-1).id, true);
      });
      actions.append(view);
    }
    if ((phase === "done" && depth < 3) || phase === "guide") {
      const next = document.createElement("button");
      next.type = "button";
      next.dataset.demo = String(depth + 1);
      next.textContent = t(["demoSketch", "demoNextFlat", "demoNextClay"][depth]);
      actions.append(next);
    }
  }
  update(turn) {
    this.render(turn);
    this.controls();
    const scroller = this.log.parentElement;
    scroller.scrollTop = scroller.scrollHeight;
  }
  localize() { this.turns.forEach(turn => this.render(turn)); this.controls(); }
  refreshResults() {
    for (const turn of this.turns) {
      const button = turn.el.querySelector("[data-view-result]");
      if (button) button.disabled = !turn.ids.some(id => this.board.node(id));
    }
  }
  existingChain() {
    const nodes = [];
    for (const id of this.chain) {
      const n = this.board.node(id), stage = stages[nodes.length], prev = nodes.at(-1);
      if (!n || n.type !== stage.type || (stage.art && n.art !== stage.art)) break;
      if (prev && !this.board.graph.edges.some(e => e.from === prev.id && e.to === id)) break;
      nodes.push(n);
    }
    return nodes;
  }
  cancel() {
    if (!this.active) return;
    const turn = this.active;
    this.active = null;
    turn.phase = "stopped";
    this.update(turn);
  }
  async start(depth, message = "") {
    if (this.active || !stages[depth]) return;
    const turn = this.makeTurn(depth, message);
    this.active = turn;
    $("assistant-welcome").hidden = true;
    this.update(turn);
    if (!$("assistant").hidden) this.log.focus({ preventScroll: true });
    await wait(1050);
    if (this.active !== turn) return;
    turn.phase = depth ? "reply" : "guide";
    turn.reuse = depth > 0 && this.existingChain().length > depth;
    if (!depth) this.active = null;
    this.update(turn);
    if (!depth) return;
    await wait(650);
    if (this.active !== turn) return;

    const existing = this.existingChain();
    this.chain = existing.map(n => n.id);
    const nodes = planNodes(this.board, existing.slice(0, depth + 1), depth);
    this.board.select("");
    this.board.fit(nodes);
    for (let i = existing.length; i < nodes.length; i++) {
      const prev = nodes[i - 1], node = nodes[i];
      if (prev && !this.board.node(prev.id)) { this.cancel(); return; }
      this.change(graph => {
        graph.nodes.push(node);
        if (prev) graph.edges.push(edgeBetween(prev.id, node.id));
      });
      this.chain.push(node.id);
      turn.phase = "placing";
      turn.step = i;
      this.update(turn);
      await wait(460);
      if (this.active !== turn) return;
    }
    turn.ids = nodes.map(n => n.id);
    turn.phase = "done";
    this.active = null;
    this.update(turn);
  }
}
