import { WIDTH, GRID, INITIAL_ZOOM, MIN_ZOOM, limitZoom, bounds, nodeHeight } from "./model.js";
import { t, countLabel } from "./copy.js";
import { paintMedia, releasePreview } from "./node-media.js";
import { Minimap } from "./minimap.js";

export const icon = name => `<svg class="icon" aria-hidden="true"><use href="#yone-canvas-${name}"></use></svg>`;
export const $ = id => document.getElementById(id);
const SVG = "http://www.w3.org/2000/svg";
const PORT_FOLLOW_MS = 78;
const WIRE_SNAP_MS = 180;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function curve(a, b) {
  if (a.x === b.x && a.y === b.y) return `M${a.x} ${a.y}`;
  // Route around the card edges when the destination sits on the next row.
  if (a.x >= b.x && Math.abs(b.y - a.y) >= 240) {
    const direction = Math.sign(b.y - a.y), middle = (a.y + b.y) / 2;
    const exit = a.x + 24, entry = b.x - 24, radius = 12, ry = direction * radius;
    return `M${a.x} ${a.y} Q${exit} ${a.y} ${exit} ${a.y + direction * 24}
      V${middle - ry} Q${exit} ${middle} ${exit - radius} ${middle}
      H${entry + radius} Q${entry} ${middle} ${entry} ${middle + ry}
      V${b.y - direction * 24} Q${entry} ${b.y} ${b.x} ${b.y}`;
  }
  const bend = Math.max(68, Math.min(270, Math.abs(b.x - a.x) * .48));
  return `M${a.x} ${a.y}C${a.x + bend} ${a.y} ${b.x - bend} ${b.y} ${b.x} ${b.y}`;
}
function makeCard(n) {
  const card = document.createElement("article");
  card.className = "node";
  card.tabIndex = 0;
  card.dataset.node = n.id;
  card.dataset.type = n.type;
  card.style.width = WIDTH + "px";
  card.style.height = nodeHeight(n) + "px";
  const preview = n.type === "text" ? '<span class="node-text"></span>' : '<span class="node-media"></span>';
  const videoMark = n.type === "video" ? `<span class="node-video-mark">${icon("video")}</span>` : "";
  card.innerHTML = `<button type="button" class="node-edit" data-action="edit-node" aria-haspopup="dialog" aria-controls="node-editor" aria-expanded="false">
      <span class="node-head"><span class="node-kind"></span><span class="node-source"></span></span>${preview}${videoMark}</button>
    <button type="button" class="port" data-port="in"></button>
    <button type="button" class="port" data-port="out"></button>`;
  return card;
}

export class Board {
  constructor(doc, draft, onView) {
    this.doc = doc;
    this.stage = $("stage");
    this.view = draft.view;
    this.minimumZoom = Math.min(MIN_ZOOM, draft.view.zoom);
    this.grid = draft.grid;
    this.snap = draft.snap;
    this.mode = "select";
    this.selection = new Set();
    this.selectionBox = $("selection-box");
    this.hull = $("selection-hull");
    this.selectionTools = $("selection-tools");
    this.origin = null;
    this.connectedPorts = { in: new Set(), out: new Set() };
    this.portOffsets = new Map();
    this.motionFrame = 0;
    this.cards = new Map();
    this.paths = new Map();
    this.wireVisibility = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.classList.toggle("wire-in-view", entry.isIntersecting);
    }, { root: this.stage });
    this.changedView = onView;
    this.frame = 0;
    this.minimap = new Minimap(this, $("minimap"));
    new ResizeObserver(() => this.paintView(true)).observe(this.stage);
    reducedMotion.addEventListener("change", () => {
      if (reducedMotion.matches) {
        this.followPort(null);
        if (this.zoomGoal != null) this.zoomTo(this.zoomGoal);
      }
    });
  }
  get graph() { return this.doc.graph; }
  get selected() { return this.selection.size === 1 ? this.selection.values().next().value : ""; }
  get selectedNodes() { return this.graph.nodes.filter(n => this.selection.has(n.id)); }
  node(id) { return this.graph.nodes.find(n => n.id === id); }
  get center() {
    const box = this.stage.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  }
  worldPoint(point) {
    const c = this.center, v = this.view;
    return { x: (point.x - c.x) / v.zoom + v.x, y: (point.y - c.y) / v.zoom + v.y };
  }
  anchorView(worldPoint, screenPoint, zoom) {
    this.stopZoom();
    const c = this.center;
    this.view.zoom = limitZoom(zoom, this.minimumZoom);
    this.view.x = worldPoint.x - (screenPoint.x - c.x) / this.view.zoom;
    this.view.y = worldPoint.y - (screenPoint.y - c.y) / this.view.zoom;
    this.updateView();
  }
  zoomAt(zoom, point = this.center) { this.anchorView(this.worldPoint(point), point, zoom); }
  stopZoom() {
    cancelAnimationFrame(this.zoomFrame);
    this.zoomFrame = 0;
    this.zoomGoal = null;
  }
  zoomTo(value, animate = false) {
    this.stopZoom();
    const start = this.view.zoom, end = limitZoom(value, this.minimumZoom);
    if (end === start) return;
    if (!animate || reducedMotion.matches) { this.zoomAt(end); return; }
    const began = performance.now();
    this.zoomGoal = end;
    const frame = now => {
      const elapsed = Math.max(0, Math.min(1, (now - began) / 160));
      this.view.zoom = elapsed === 1 ? end : start * (end / start) ** (1 - (1 - elapsed) ** 3);
      this.updateView(true);
      if (elapsed < 1) this.zoomFrame = requestAnimationFrame(frame);
      else this.stopZoom();
    };
    this.zoomFrame = requestAnimationFrame(frame);
  }
  stepZoom(factor, animate = false) { this.zoomTo((this.zoomGoal ?? this.view.zoom) * factor, animate); }
  updateView(immediate = false) {
    if (immediate) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.paintView();
    } else if (!this.frame) this.frame = requestAnimationFrame(() => { this.frame = 0; this.paintView(); });
    this.changedView();
  }
  paintView(reveal = false) {
    const v = this.view, x = this.stage.clientWidth / 2 - v.x * v.zoom, y = this.stage.clientHeight / 2 - v.y * v.zoom;
    $("world").style.transform = `translate(${x}px,${y}px) scale(${v.zoom})`;
    if (this.paintedZoom !== v.zoom) {
      this.stage.style.setProperty("--world-pixel", 1 / v.zoom + "px");
      this.stage.style.setProperty("--port-gap", this.portGap + "px");
      this.stage.style.setProperty("--port-size", Math.min(18 / v.zoom, WIDTH * .22) + "px");
      this.stage.style.setProperty("--port-width", Math.min(WIDTH * .4, Math.max(23, 44 / v.zoom)) + "px");
      this.paintedZoom = v.zoom;
    }
    let pitch = GRID * v.zoom;
    while (pitch < 16) pitch *= 2;
    this.stage.style.backgroundSize = `${pitch}px ${pitch}px`;
    this.stage.style.backgroundPosition = `${x - pitch / 2}px ${y - pitch / 2}px`;
    this.stage.classList.toggle("no-grid", !this.grid);
    const zoomLabel = v.zoom < .01 ? "<1%" : Math.round(v.zoom * 100) + "%";
    const zoomButton = document.querySelector('[data-action="zoom-menu"]');
    if (zoomButton.textContent !== zoomLabel) zoomButton.textContent = zoomLabel;
    zoomButton.setAttribute("aria-label", t("zoomMenu") + " · " + zoomLabel);
    document.querySelector('[data-action="zoom-out"]').disabled = v.zoom <= this.minimumZoom;
    document.querySelector('[data-action="zoom-in"]').disabled = v.zoom >= 2;
    this.placeSelectionTools();
    this.minimap.paint();
    this.onLayout?.(reveal);
  }
  fit(nodes = this.graph.nodes) {
    this.stopZoom();
    const box = bounds(nodes);
    if (!box) { Object.assign(this.view, { x: 0, y: 0, zoom: INITIAL_ZOOM }); }
    else {
      const width = this.stage.clientWidth, height = this.stage.clientHeight;
      const usableW = width - (width < 650 ? 54 : 154);
      const usableH = height - (width < 650 ? 204 : 158);
      this.view.x = (box.left + box.right) / 2;
      this.view.y = (box.top + box.bottom) / 2;
      this.view.zoom = limitZoom(Math.min(1, usableW / (box.right - box.left), usableH / (box.bottom - box.top)), .000001);
    }
    this.minimumZoom = Math.min(MIN_ZOOM, this.view.zoom);
    this.updateView(true);
  }
  get portRadius() { return Math.min(36 / this.view.zoom, WIDTH * .2); }
  get portGap() { return Math.min(15 / this.view.zoom, WIDTH * .14); }
  portAnchor(n, side) {
    const gap = this.connectedPorts[side].has(n.id) ? this.portGap : 0;
    return { x: n.x + (side === "out" ? WIDTH + gap : -gap), y: n.y + nodeHeight(n) / 2 };
  }
  portPoint(id, side) {
    const n = this.node(id);
    if (!n) return null;
    const p = this.portAnchor(n, side);
    const offset = this.portOffsets.get(side + ":" + id);
    return offset ? { x: p.x + offset.x, y: p.y + offset.y } : p;
  }
  followPort(port, pointer) {
    const near = port && this.cards.get(port.id)?.querySelector(`[data-port="${port.side}"]`);
    if (near !== this.nearPort) {
      this.nearPort?.classList.remove("is-near");
      near?.classList.add("is-near");
      this.nearPort = near;
    }
    let active;
    if (port && pointer && !reducedMotion.matches) {
      const anchor = this.portAnchor(this.node(port.id), port.side);
      const dx = pointer.x - anchor.x, dy = pointer.y - anchor.y;
      const weight = 1 - (dx * dx + dy * dy) / (this.portRadius ** 2);
      if (weight > 0) {
        const key = port.side + ":" + port.id;
        active = this.portOffsets.get(key);
        if (!active) {
          const el = this.cards.get(port.id).querySelector(`[data-port="${port.side}"]`);
          active = { id: port.id, el, x: 0, y: 0 };
          this.portOffsets.set(key, active);
        }
        const pull = .78 * weight ** 2;
        active.toX = dx * pull;
        active.toY = dy * pull;
      }
    }
    for (const offset of this.portOffsets.values()) {
      if (offset !== active) { offset.toX = 0; offset.toY = 0; }
    }
    if (this.portOffsets.size) this.queueMotion();
  }
  queueMotion() {
    if (this.motionFrame) return;
    let last = performance.now();
    const frame = now => {
      const fraction = 1 - Math.exp(-Math.max(0, now - last) / PORT_FOLLOW_MS);
      last = now;
      const moving = this.advancePorts(fraction);
      const snapping = this.drawWire(now);
      this.motionFrame = moving || snapping ? requestAnimationFrame(frame) : 0;
    };
    this.motionFrame = requestAnimationFrame(frame);
  }
  advancePorts(fraction) {
    let moving = false;
    for (const [key, offset] of this.portOffsets) {
      if (!offset.el.isConnected) { this.portOffsets.delete(key); continue; }
      const dx = offset.toX - offset.x, dy = offset.toY - offset.y;
      const settled = reducedMotion.matches || Math.hypot(dx, dy) * this.view.zoom < .15;
      if (dx || dy) {
        offset.x = settled ? offset.toX : offset.x + dx * fraction;
        offset.y = settled ? offset.toY : offset.y + dy * fraction;
        offset.el.style.setProperty("--port-pull", `translate(${offset.x}px, ${offset.y}px)`);
      }
      if (settled && !offset.toX && !offset.toY) {
        offset.el.style.removeProperty("--port-pull");
        this.portOffsets.delete(key);
      }
      if (!settled) moving = true;
    }
    return moving;
  }
  startWire(origin, pointer) {
    this.clearWire();
    this.origin = origin;
    this.stage.dataset.toPort = origin.side === "out" ? "in" : "out";
    this.cards.get(origin.id)?.querySelector(`[data-port="${origin.side}"]`).classList.add("is-origin");
    this.stage.classList.add("is-connecting");
    this.followPort(origin, pointer);
    this.paintWire(null);
  }
  paintWire(point, target = null, animate = true) {
    if (!this.origin) return;
    const now = performance.now();
    if (target?.id !== this.wireTarget?.id) {
      this.cards.get(this.wireTarget?.id)?.classList.remove("is-wire-target");
      this.snapStarted = now;
    }
    if (!animate || reducedMotion.matches) this.snapStarted = -Infinity;
    this.wirePointer = point;
    this.wireTarget = target;
    $("wire-preview").removeAttribute("hidden");
    if (this.drawWire(now)) this.queueMotion();
  }
  drawWire(now) {
    if (!this.origin) return false;
    const fixed = this.portPoint(this.origin.id, this.origin.side);
    if (!fixed) { this.clearWire(); return false; }
    const target = this.wireTarget, path = $("wire-preview");
    let tip = this.wirePointer || fixed, progress = 1;
    if (target) {
      const port = this.portPoint(target.id, target.side);
      progress = reducedMotion.matches ? 1 : Math.max(0, Math.min(1, (now - this.snapStarted) / WIRE_SNAP_MS));
      const mix = progress * progress * (3 - 2 * progress);
      tip = { x: tip.x + (port.x - tip.x) * mix, y: tip.y + (port.y - tip.y) * mix };
      this.cards.get(target.id).classList.toggle("is-wire-target", progress >= .5);
    }
    path.classList.toggle("is-snapped", !!target && progress >= .5);
    path.setAttribute("d", this.origin.side === "out" ? curve(fixed, tip) : curve(tip, fixed));
    return progress < 1;
  }
  clearWire() {
    this.followPort(null);
    this.cards.get(this.wireTarget?.id)?.classList.remove("is-wire-target");
    this.wireTarget = null;
    this.wirePointer = null;
    this.wirePinned = false;
    this.origin = null;
    delete this.stage.dataset.toPort;
    this.stage.classList.remove("is-connecting");
    this.stage.querySelector(".is-origin")?.classList.remove("is-origin");
    const preview = $("wire-preview");
    preview.classList.remove("is-snapped");
    preview.setAttribute("hidden", "");
  }
  select(id = "", focus = false) {
    this.selectMany(id ? [id] : [], focus);
  }
  selectMany(ids, focus = false) {
    const previous = this.selected;
    const next = new Set(ids);
    for (const id of this.selection) {
      if (!next.has(id)) (this.cards.get(id) || this.paths.get(id))?.classList.remove("is-selected");
    }
    for (const id of next) {
      if (!this.selection.has(id)) (this.cards.get(id) || this.paths.get(id))?.classList.add("is-selected");
    }
    const countChanged = this.selection.size !== next.size;
    const changed = countChanged || [...next].some(id => !this.selection.has(id));
    this.selection = next;
    const id = this.selected, node = this.cards.get(id), path = this.paths.get(id);
    this.stage.classList.toggle("has-multiselection", next.size > 1);
    $("edge-tools").hidden = !path;
    if (countChanged) this.updateCount();
    if (changed) {
      this.updateSelectionBounds();
      for (const edge of this.graph.edges) this.markRelated(edge);
      this.minimap.sync();
    }
    if (id !== previous) this.onSelect?.(id);
    if (focus) (node || path?.firstElementChild || this.stage).focus({ preventScroll: true });
  }
  updateSelectionBounds() {
    const box = this.selection.size > 1 ? bounds(this.selectedNodes) : null;
    this.selectionBounds = box;
    this.hull.hidden = !box;
    if (box) Object.assign(this.hull.style, {
      transform: `translate(${box.left}px, ${box.top}px)`,
      width: box.right - box.left + "px", height: box.bottom - box.top + "px"
    });
    this.placeSelectionTools();
  }
  placeSelectionTools() {
    const box = this.selectionBounds, { x, y, zoom } = this.view;
    const width = this.stage.clientWidth, height = this.stage.clientHeight;
    const visible = box && box.right >= x - width / (2 * zoom) && box.left <= x + width / (2 * zoom) &&
      box.bottom >= y - height / (2 * zoom) && box.top <= y + height / (2 * zoom);
    this.selectionTools.hidden = !visible;
    if (!visible) return;
    const center = width / 2 + ((box.left + box.right) / 2 - x) * zoom;
    const above = height / 2 + (box.top - y) * zoom - this.selectionTools.offsetHeight - 12;
    const left = Math.max(8, Math.min(center - this.selectionTools.offsetWidth / 2, width - this.selectionTools.offsetWidth - 8));
    const limit = $("canvas-footer").offsetTop - this.selectionTools.offsetHeight - 8;
    this.selectionTools.style.transform = `translate(${left}px, ${Math.max(62, Math.min(above, limit))}px)`;
  }
  selectBox(start, pointer, base = []) {
    const stage = this.stage.getBoundingClientRect();
    const x = Math.max(stage.left, Math.min(stage.right, pointer.x));
    const y = Math.max(stage.top, Math.min(stage.bottom, pointer.y));
    const left = Math.min(start.x, x), top = Math.min(start.y, y);
    const width = Math.abs(x - start.x), height = Math.abs(y - start.y);
    Object.assign(this.selectionBox.style, {
      left: left - stage.left + "px", top: top - stage.top + "px", width: width + "px", height: height + "px"
    });
    this.selectionBox.hidden = false;
    const from = this.worldPoint({ x: left, y: top });
    const right = from.x + width / this.view.zoom, bottom = from.y + height / this.view.zoom;
    const hits = this.graph.nodes.filter(n => n.x <= right && n.x + WIDTH >= from.x && n.y <= bottom && n.y + nodeHeight(n) >= from.y);
    this.selectMany([...base, ...hits.map(n => n.id)]);
  }
  updateCount() {
    const count = $("graph-count");
    count.hidden = !this.graph.nodes.length;
    count.textContent = this.selection.size > 1 ? t("selectedCount").replace("{n}", this.selection.size) :
      countLabel("nodeCount", this.graph.nodes.length) + " · " + countLabel("linkCount", this.graph.edges.length);
  }
  paintPosition(n) {
    this.cards.get(n.id).style.transform = `translate(${n.x}px,${n.y}px)`;
    if (n.id === this.selected) this.onLayout?.();
  }
  moveOrigins(anchor) {
    const nodes = this.graph.nodes.filter(n => n !== anchor && this.selection.has(n.id));
    if (anchor) nodes.unshift(anchor);
    return nodes.map(node => ({ node, x: node.x, y: node.y }));
  }
  moveNodes(origins, dx, dy, snap = this.snap) {
    if (!origins.length) return;
    if (snap) {
      const { x, y } = origins[0];
      dx = Math.round((x + dx) / GRID) * GRID - x;
      dy = Math.round((y + dy) / GRID) * GRID - y;
    }
    for (const { node, x, y } of origins) {
      node.x = x + dx;
      node.y = y + dy;
      this.paintPosition(node);
    }
    this.paintLinks(...origins.map(({ node }) => node.id));
    if (this.selection.size > 1) this.updateSelectionBounds();
    this.minimap.sync();
  }
  paintLinks(...ids) {
    for (const edge of this.graph.edges) {
      if (ids.includes(edge.from) || ids.includes(edge.to)) this.positionEdge(edge, this.paths.get(edge.id));
    }
  }
  paintCard(n, index) {
    let card = this.cards.get(n.id);
    if (!card) {
      card = makeCard(n);
      this.cards.set(n.id, card);
      $("nodes").append(card);
    }
    this.paintPosition(n);
    const label = t(n.type) + " " + (index + 1);
    card.querySelector(".node-kind").textContent = t(n.type);
    card.querySelector(".node-source").textContent = n.file?.name || (n.art ? t("sample") : "");
    if (n.type === "text") this.paintText(n);
    card.setAttribute("aria-label", label);
    card.querySelector(".node-edit").setAttribute("aria-label", label + " · " + t("edit" + n.type));
    card.querySelectorAll(".port").forEach(el => {
      el.classList.toggle("is-connected", this.connectedPorts[el.dataset.port].has(n.id));
      el.title = label + " · " + t(el.dataset.port);
      el.setAttribute("aria-label", el.title);
    });
    const media = card.querySelector(".node-media");
    if (media) paintMedia(media, n, icon);
  }
  paintText(n) {
    const body = this.cards.get(n.id)?.querySelector(".node-text");
    if (!body) return;
    const empty = !n.text.trim();
    const text = empty ? t("textHint") : n.text;
    if (body.textContent !== text) body.textContent = text;
    body.classList.toggle("is-empty", empty);
  }
  markRelated(edge) {
    this.paths.get(edge.id)?.classList.toggle("is-related", this.selection.has(edge.from) || this.selection.has(edge.to));
  }
  paintEdge(edge) {
    let group = this.paths.get(edge.id);
    if (!group) {
      group = document.createElementNS(SVG, "g");
      const routeId = "wire-route-" + crypto.randomUUID();
      // One route keeps the hit area, visible line and moving gradient aligned through bends.
      group.innerHTML = `<use class="wire-hit" href="#${routeId}" role="button" tabindex="0"/>
        <use class="wire-path" href="#${routeId}" aria-hidden="true"/>
        <defs>
          <path id="${routeId}"/>
          <mask id="${routeId}-mask"><use class="wire-mask-stroke" href="#${routeId}"/></mask>
        </defs>
        <g class="wire-flow" mask="url(#${routeId}-mask)" aria-hidden="true">
          <ellipse class="wire-pulse" cx="-12" cy="0" rx="44" ry="30"
            fill="url(#wire-current-gradient)" style="offset-path: url(#${routeId})"/>
        </g>`;
      group.firstElementChild.dataset.edge = edge.id;
      group.style.setProperty("--wire-delay", -(this.paths.size % 7) * .65 + "s");
      $("edge-list").append(group);
      this.paths.set(edge.id, group);
      this.wireVisibility.observe(group);
    }
    this.positionEdge(edge, group);
    this.markRelated(edge);
    group.firstElementChild.setAttribute("aria-label", t("connection") + " · " +
      this.cards.get(edge.from).getAttribute("aria-label") + " → " + this.cards.get(edge.to).getAttribute("aria-label"));
  }
  positionEdge(edge, group) {
    const from = this.node(edge.from), to = this.node(edge.to);
    const start = { x: from.x + WIDTH, y: from.y + nodeHeight(from) / 2 };
    const end = { x: to.x, y: to.y + nodeHeight(to) / 2 };
    const route = group.querySelector("defs > path");
    const d = curve(start, end);
    if (route.getAttribute("d") === d) return;
    route.setAttribute("d", d);
    const distance = Math.hypot(end.x - start.x, end.y - start.y);
    group.style.setProperty("--wire-duration", Math.max(6.5, distance / 46) + "s");
  }
  render() {
    const removeMissing = (map, items) => {
      const ids = new Set(items.map(item => item.id));
      for (const [id, el] of map) if (!ids.has(id)) {
        if (map === this.cards) releasePreview(el.querySelector(".node-media"));
        else this.wireVisibility.unobserve(el);
        el.remove();
        map.delete(id);
      }
    };
    removeMissing(this.cards, this.graph.nodes);
    removeMissing(this.paths, this.graph.edges);
    const connectedPorts = this.connectedPorts;
    connectedPorts.in.clear();
    connectedPorts.out.clear();
    for (const edge of this.graph.edges) {
      connectedPorts.out.add(edge.from);
      connectedPorts.in.add(edge.to);
    }
    this.graph.nodes.forEach((n, i) => this.paintCard(n, i));
    this.graph.edges.forEach(e => this.paintEdge(e));
    this.selectMany([...this.selection].filter(id => this.cards.has(id) || this.paths.has(id)));
    this.updateSelectionBounds();
    this.minimap.sync();
    $("welcome").hidden = this.graph.nodes.length > 0;
    this.updateCount();
  }
}
