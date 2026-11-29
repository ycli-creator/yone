export const WIDTH = 360;
export const CARD_HEIGHT = { text: 344, image: 240, video: 240 };
// Drafts saved before cards had headers used a single 216px footprint.
export const nodeHeight = n => n.height === CARD_HEIGHT[n.type] ? n.height : 216;
export const overlapsNode = (n, x, y, height, gap = 24) =>
  x < n.x + WIDTH + gap && x + WIDTH + gap > n.x && y < n.y + nodeHeight(n) + gap && y + height + gap > n.y;
export const GRID = 24;
export const INITIAL_ZOOM = .73;
export const MIN_ZOOM = .1;
export const TYPES = ["text", "image", "video"];
export const SAMPLES = ["bagel", "bloom", "ribbon"];
export const TEMPLATES = {
  textImage: [["text", "bakeryBrief", ""], ["image", "bakeryImage", "bagel"]],
  imageImage: [["image", "flowerImage", "bloom"], ["image", "flowerVariant", "petal"]],
  imageVideo: [["image", "ribbonImage", "ribbon"], ["video", "ribbonVideo", "still"]]
};
export const emptyGraph = () => ({ title: "", nodes: [], edges: [] });
export const defaultView = () => ({ x: 0, y: 0, zoom: INITIAL_ZOOM });
export const limitZoom = (n, minimum = MIN_ZOOM) => Math.max(minimum, Math.min(2, n));
export const nodeAt = (type, x, y, text = "", art = "") => ({
  id: crypto.randomUUID(), type, x, y, height: CARD_HEIGHT[type], text, art
});
export const edgeBetween = (from, to) => ({ id: crypto.randomUUID(), from, to });

export function connectionError(graph, from, to) {
  if (from === to) return "sameNode";
  if (graph.edges.some(e => e.from === from && e.to === to)) return "duplicateLink";
  const next = new Map();
  for (const edge of graph.edges) {
    if (!next.has(edge.from)) next.set(edge.from, []);
    next.get(edge.from).push(edge.to);
  }
  const pending = [to], seen = new Set();
  while (pending.length) {
    const id = pending.pop();
    if (id === from) return "cycle";
    if (seen.has(id)) continue;
    seen.add(id);
    pending.push(...(next.get(id) || []));
  }
  return "";
}

export function runOrder(graph) {
  const inputs = new Map(graph.nodes.map(n => [n.id, 0]));
  const outputs = new Map(graph.nodes.map(n => [n.id, []]));
  for (const { from, to } of graph.edges) {
    inputs.set(to, inputs.get(to) + 1);
    outputs.get(from).push(to);
  }
  const order = graph.nodes.filter(n => inputs.get(n.id) === 0).map(n => n.id);
  for (let i = 0; i < order.length; i++) {
    for (const id of outputs.get(order[i])) {
      inputs.set(id, inputs.get(id) - 1);
      if (!inputs.get(id)) order.push(id);
    }
  }
  return order;
}

export function bounds(nodes) {
  if (!nodes.length) return null;
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const n of nodes) {
    left = Math.min(left, n.x);
    top = Math.min(top, n.y);
    right = Math.max(right, n.x + WIDTH);
    bottom = Math.max(bottom, n.y + nodeHeight(n));
  }
  return { left, top, right, bottom };
}

export function arrangeNodes(nodes, layout) {
  if (nodes.length < 2) return;
  const { left, top } = bounds(nodes);
  const columns = layout === "row" ? nodes.length : layout === "column" ? 1 : Math.ceil(Math.sqrt(nodes.length));
  const ordered = [...nodes].sort((a, b) => layout === "row" ? a.x - b.x || a.y - b.y : a.y - b.y || a.x - b.x);
  let y = top;
  for (let i = 0; i < ordered.length; i += columns) {
    const row = ordered.slice(i, i + columns);
    const height = Math.max(...row.map(nodeHeight));
    row.forEach((n, col) => {
      n.x = left + col * (WIDTH + 96);
      n.y = y + (height - nodeHeight(n)) / 2;
    });
    y += height + 72;
  }
}

const DRAFT_KEY = "yone-workflow-canvas-v1";
export function savedFileIds() {
  const data = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{"version":1,"graph":{"nodes":[]}}');
  if (data.version !== 1 || !Array.isArray(data.graph?.nodes)) throw new Error("Unreadable canvas draft");
  return data.graph.nodes.map(n => n?.file?.id).filter(Boolean);
}
export function loadDraft() {
  const blank = { graph: emptyGraph(), view: defaultView(), grid: true, snap: false };
  try {
    const data = JSON.parse(localStorage.getItem(DRAFT_KEY));
    if (data?.version !== 1 || !Array.isArray(data.graph?.nodes) || !Array.isArray(data.graph.edges)) return blank;
    const ids = new Set();
    const nodes = data.graph.nodes.filter(n => {
      if (!n || typeof n.id !== "string" || ids.has(n.id) || !TYPES.includes(n.type) ||
          !Number.isFinite(n.x) || !Number.isFinite(n.y) || typeof n.text !== "string") return false;
      ids.add(n.id);
      return true;
    });
    const graph = { title: typeof data.graph.title === "string" ? data.graph.title : "", nodes, edges: [] };
    for (const e of data.graph.edges) {
      if (e && typeof e.id === "string" && ids.has(e.from) && ids.has(e.to) && !connectionError(graph, e.from, e.to)) graph.edges.push(e);
    }
    const v = data.view;
    const view = v && [v.x, v.y, v.zoom].every(Number.isFinite) && v.zoom > 0 ? { x: v.x, y: v.y, zoom: limitZoom(v.zoom, .000001) } : defaultView();
    return { graph, view, grid: data.grid !== false, snap: data.snap === true };
  } catch { return blank; }
}
export function saveDraft(graph, view, grid, snap) {
  localStorage.setItem(DRAFT_KEY, JSON.stringify({ version: 1, graph, view, grid, snap }));
}

// A drag or an editing session contributes one entry, regardless of pointer/input event count.
export class CanvasDocument {
  constructor(graph) {
    this.graph = graph;
    this.past = [];
    this.future = [];
  }
  snapshot() { return JSON.stringify(this.graph); }
  record(before) {
    if (before === this.snapshot()) return false;
    this.past.push(before);
    if (this.past.length > 60) this.past.shift();
    this.future = [];
    return true;
  }
  change(edit) {
    const before = this.snapshot();
    edit(this.graph);
    return this.record(before);
  }
  travel(direction) {
    const undo = direction === "undo";
    const from = undo ? this.past : this.future;
    if (!from.length) return false;
    (undo ? this.future : this.past).push(this.snapshot());
    this.graph = JSON.parse(from.pop());
    return true;
  }
}
