import { WIDTH, bounds, nodeHeight } from "./model.js";

export class Minimap {
  constructor(board, el) {
    this.board = board;
    this.el = el;
    this.nodes = el.querySelector(".map-nodes");
    this.viewport = el.querySelector(".map-viewport");
    this.rects = new Map();
    this.drag = null;
    el.addEventListener("pointerdown", e => this.start(e));
    el.addEventListener("pointermove", e => this.move(e));
    for (const event of ["pointerup", "lostpointercapture", "pointercancel"]) {
      el.addEventListener(event, e => {
        if (this.drag?.id !== e.pointerId) return;
        if (e.type === "pointerup") this.move(e);
        this.drag = null;
        this.paint();
      });
    }
    el.addEventListener("keydown", e => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!step) return;
      e.preventDefault();
      e.stopPropagation();
      board.stopZoom();
      board.view.x += step[0] * board.stage.clientWidth / (4 * board.view.zoom);
      board.view.y += step[1] * board.stage.clientHeight / (4 * board.view.zoom);
      board.updateView();
    });
  }
  toggle(button) {
    const open = this.el.hasAttribute("hidden");
    this.el.toggleAttribute("hidden", !open);
    button.setAttribute("aria-pressed", String(open));
    if (open) this.sync();
  }
  sync() {
    if (this.el.hasAttribute("hidden")) return;
    const nodes = this.board.graph.nodes;
    this.extent = bounds(nodes);
    for (const [id, rect] of this.rects) if (!this.board.cards.has(id)) {
      rect.remove();
      this.rects.delete(id);
    }
    for (const n of nodes) {
      let rect = this.rects.get(n.id);
      if (!rect) {
        rect = document.createElementNS(this.el.namespaceURI, "rect");
        rect.setAttribute("width", WIDTH);
        rect.setAttribute("rx", 8);
        rect.dataset.type = n.type;
        this.rects.set(n.id, rect);
        this.nodes.append(rect);
      }
      rect.setAttribute("x", n.x);
      rect.setAttribute("y", n.y);
      rect.setAttribute("height", nodeHeight(n));
      rect.classList.toggle("is-selected", this.board.selection.has(n.id));
    }
    this.paint();
  }
  paint() {
    if (this.el.hasAttribute("hidden")) return;
    const { stage, view } = this.board;
    const w = stage.clientWidth / view.zoom, h = stage.clientHeight / view.zoom;
    const x = view.x - w / 2, y = view.y - h / 2;
    if (!w || !h) return;
    if (!this.drag) {
      const box = this.extent;
      const left = Math.min(x, box?.left ?? x), top = Math.min(y, box?.top ?? y);
      const width = Math.max(x + w, box?.right ?? x + w) - left;
      const height = Math.max(y + h, box?.bottom ?? y + h) - top;
      const pad = Math.max(width, height) * .06;
      this.el.setAttribute("viewBox", [left - pad, top - pad, width + pad * 2, height + pad * 2].join(" "));
    }
    for (const [key, value] of Object.entries({ x, y, width: w, height: h })) this.viewport.setAttribute(key, value);
  }
  start(e) {
    if (e.button !== 0 || this.drag) return;
    const matrix = this.el.getScreenCTM()?.inverse();
    if (!matrix) return;
    e.preventDefault();
    this.board.stopZoom();
    this.el.focus({ preventScroll: true });
    this.el.setPointerCapture(e.pointerId);
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix);
    const inside = this.viewport.isPointInFill(point);
    const { x, y } = this.board.view;
    // Keep this projection until release so the map cannot slide beneath the pointer.
    this.drag = { id: e.pointerId, matrix, dx: inside ? x - point.x : 0, dy: inside ? y - point.y : 0 };
    this.move(e);
  }
  move(e) {
    if (this.drag?.id !== e.pointerId) return;
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(this.drag.matrix);
    this.board.view.x = this.drag.dx + point.x;
    this.board.view.y = this.drag.dy + point.y;
    this.board.updateView();
  }
}
