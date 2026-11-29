import { t } from "./copy.js";
import { WIDTH, nodeHeight, connectionError } from "./model.js";
const point = e => ({ x: e.clientX, y: e.clientY });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
function endpoint(el) {
  const port = el?.closest("[data-port]");
  return port && { id: port.closest("[data-node]").dataset.node, side: port.dataset.port };
}

export function bindGestures(board, actions) {
  const { stage } = board;
  const touches = new Map();
  let gesture = null, space = false, lastTap = null, consumeClick = false, blankClick = false;
  let spaceInput = null;
  const errors = new Map();
  function discardPanSpace() {
    if (!spaceInput) return;
    const { field, before, after, selected, direction } = spaceInput;
    spaceInput = null;
    const end = field.value.length - after.length;
    if (!field.value.startsWith(before) || !field.value.endsWith(after) || !/^ +$/.test(field.value.slice(before.length, end))) return;
    // Only restore spaces typed by the held pan key. A normal Space in the editor stays native.
    field.setRangeText(selected, before.length, end, "select");
    field.setSelectionRange(before.length, before.length + selected.length, direction);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function startWire(port, pointer) {
    actions.closeEditor();
    errors.clear();
    board.startWire(port, pointer);
  }
  function targetError(id) {
    if (!errors.has(id)) {
      const { origin } = board;
      errors.set(id, origin.side === "out" ? connectionError(board.graph, origin.id, id) : connectionError(board.graph, id, origin.id));
    }
    return errors.get(id);
  }
  function nearbyPort(world, hit, pointerType, acceptCard = false) {
    if (!hit || !stage.contains(hit)) return null;
    const port = endpoint(hit);
    if (port) return port;
    const card = hit.closest("[data-node]");
    const requiredSide = stage.dataset.toPort;
    const touchWire = requiredSide && pointerType === "touch";
    if (card && requiredSide && (acceptCard || touchWire)) return { id: card.dataset.node, side: requiredSide };
    if (hit.closest("button:not(.node-edit), video")) return null;
    const zoom = board.view.zoom;
    const reach = touchWire ? 52 / zoom : board.portRadius;
    const nodes = card ? [board.node(card.dataset.node)] : board.graph.nodes;
    let closest = null, best = Infinity;
    for (const n of nodes) {
      if (n.id === board.origin?.id) continue;
      const side = requiredSide || (world.x < n.x + WIDTH / 2 ? "in" : "out");
      const anchor = board.portAnchor(n, side);
      const dx = world.x - anchor.x;
      const dy = Math.max(0, Math.abs(world.y - anchor.y) - (touchWire ? nodeHeight(n) * .30 : 0));
      const gap = Math.hypot(dx, dy) - (n.id === board.wireTarget?.id ? 6 / zoom : 0);
      if (gap <= reach && gap < best && (!requiredSide || !targetError(n.id))) {
        closest = { id: n.id, side };
        best = gap;
      }
    }
    return closest;
  }
  function reset(rollback = false) {
    if (rollback && gesture?.kind === "move" && gesture.moved) {
      board.moveNodes(gesture.origins, 0, 0, false);
    }
    if (rollback && gesture?.kind === "marquee") board.selectMany(gesture.previous);
    board.selectionBox.hidden = true;
    gesture = null;
    stage.classList.remove("is-panning", "is-dragging", "is-selecting");
  }
  function join(origin, target) {
    board.clearWire();
    if (origin.side === target.side) { actions.notice(t("needOpposite")); return; }
    const from = origin.side === "out" ? origin.id : target.id;
    const to = origin.side === "out" ? target.id : origin.id;
    actions.connect(from, to);
  }
  function down(e) {
    if (e.button !== 0 && e.button !== 1) return;
    board.stopZoom();
    consumeClick = false;
    blankClick = false;
    const p = point(e);
    if (e.pointerType === "touch") {
      if (touches.size >= 2) return;
      touches.set(e.pointerId, p);
      if (touches.size === 2) {
        e.preventDefault();
        reset(true);
        board.clearWire();
        lastTap = null;
        const [a, b] = touches.values();
        gesture = { kind: "pinch", fixed: board.worldPoint(midpoint(a, b)), distance: Math.max(1, distance(a, b)), zoom: board.view.zoom };
        for (const id of touches.keys()) stage.setPointerCapture(id);
        return;
      }
    }
    if (gesture) return;
    const card = e.target.closest("[data-node]");
    const port = endpoint(e.target);
    const edge = e.target.closest("[data-edge]");
    const pan = space || board.mode === "hand" || e.button === 1;
    if (space && e.button === 0) discardPanSpace();
    if (!pan && board.origin) {
      e.preventDefault();
      consumeClick = true;
      const origin = board.origin;
      const target = nearbyPort(board.worldPoint(p), e.target, e.pointerType, true);
      if (target && target.id !== origin.id) join(origin, target);
      else {
        board.clearWire();
        actions.notice("");
        if (!target) actions.openPicker(p, origin);
      }
      return;
    }
    if (!pan && port) {
      e.preventDefault();
      actions.finishEditing();
      board.select(port.id, true);
      startWire(port, e.pointerType === "touch" ? null : board.worldPoint(p));
      gesture = { kind: "wire", origin: port };
    } else if (!pan && edge) {
      actions.finishEditing();
      board.clearWire();
      board.select(edge.dataset.edge, true);
      return;
    } else if (!pan && (card || e.target === board.hull)) {
      board.clearWire();
      if (card && e.target.closest("textarea, button:not(.node-edit), video")) {
        board.select(card.dataset.node);
        return;
      }
      actions.finishEditing();
      const node = card && board.node(card.dataset.node);
      if (node && e.shiftKey) {
        const selected = new Set(board.selectedNodes.map(n => n.id));
        if (selected.has(node.id)) selected.delete(node.id);
        else selected.add(node.id);
        board.selectMany(selected);
        stage.focus({ preventScroll: true });
        gesture = { kind: "toggle" };
      } else {
        if (!node || (board.selection.size > 1 && board.selection.has(node.id))) stage.focus({ preventScroll: true });
        else board.select(node.id, true);
        gesture = { kind: "move", node, origins: board.moveOrigins(node), before: board.doc.snapshot() };
      }
    } else {
      actions.finishEditing();
      board.clearWire();
      stage.focus({ preventScroll: true });
      if (pan || e.pointerType === "touch") {
        gesture = { kind: "pan", x: board.view.x, y: board.view.y, touchOnBlank: !pan };
      } else {
        actions.closeEditor();
        gesture = { kind: "marquee", previous: board.selection, base: e.shiftKey ? board.selectedNodes.map(n => n.id) : [] };
      }
    }
    e.preventDefault();
    Object.assign(gesture, { start: p, id: e.pointerId, moved: false });
    stage.setPointerCapture(e.pointerId);
  }
  function move(e) {
    const p = point(e);
    if (touches.has(e.pointerId)) touches.set(e.pointerId, p);
    if (gesture?.kind === "pinch") {
      const [a, b] = touches.values();
      if (a && b) board.anchorView(gesture.fixed, midpoint(a, b), gesture.zoom * distance(a, b) / gesture.distance);
      return;
    }
    if (board.origin && !board.wirePinned) {
      const world = board.worldPoint(p);
      const hit = document.elementFromPoint(p.x, p.y);
      const candidate = nearbyPort(world, hit, e.pointerType);
      const target = candidate && candidate.side !== board.origin.side && !targetError(candidate.id) ? candidate : null;
      board.followPort(target || board.origin, e.pointerType === "touch" || !stage.contains(hit) ? null : world);
      board.paintWire(world, target, e.pointerType !== "touch");
    } else if (!board.origin && !gesture && !space && board.mode === "select" && e.pointerType !== "touch") {
      const world = board.worldPoint(p);
      board.followPort(nearbyPort(world, e.target, e.pointerType), world);
    }
    if (!gesture || gesture.id !== e.pointerId) return;
    if (!gesture.moved && distance(gesture.start, p) < (e.pointerType === "touch" ? 8 : 4)) return;
    gesture.moved = true;
    const dx = (p.x - gesture.start.x) / board.view.zoom, dy = (p.y - gesture.start.y) / board.view.zoom;
    if (gesture.kind === "move") {
      stage.classList.add("is-dragging");
      board.moveNodes(gesture.origins, dx, dy);
    } else if (gesture.kind === "pan") {
      stage.classList.add("is-panning");
      board.view.x = gesture.x - dx;
      board.view.y = gesture.y - dy;
      board.updateView();
    } else if (gesture.kind === "marquee") {
      stage.classList.add("is-selecting");
      board.selectBox(gesture.start, p, gesture.base);
    }
  }
  function up(e) {
    const p = point(e);
    if (e.pointerType === "touch" && !touches.has(e.pointerId)) return;
    touches.delete(e.pointerId);
    if (!gesture) return;
    if (gesture.kind === "pinch") {
      if (touches.size === 1) {
        const [id, start] = touches.entries().next().value;
        gesture = { kind: "pan", id, start, moved: true, x: board.view.x, y: board.view.y };
      } else if (!touches.size) reset();
      return;
    }
    if (e.pointerId !== gesture.id) return;
    move(e);
    const ending = gesture;
    reset();
    consumeClick = true;
    if (ending.kind === "wire") {
      if (!ending.moved) { actions.openPicker(p, ending.origin, true); return; }
      const hit = document.elementFromPoint(p.x, p.y), target = nearbyPort(board.worldPoint(p), hit, e.pointerType, true);
      if (target) join(ending.origin, target);
      else if (hit && stage.contains(hit) && !hit.closest("[data-node]")) actions.openPicker(p, ending.origin);
      else board.clearWire();
    }
    if (ending.kind === "move") {
      if (ending.moved) actions.finishMove(ending.before);
      else if (ending.node) actions.openEditor(ending.node.id);
    }
    if (ending.kind === "marquee" && !ending.moved) {
      if (!e.shiftKey) board.select("");
      blankClick = true;
    }
    if (ending.kind === "pan" && ending.touchOnBlank && !ending.moved) {
      board.select("");
      const now = performance.now();
      if (lastTap && now - lastTap.time < 360 && distance(p, lastTap.point) < 22) {
        lastTap = null;
        actions.openPicker(p);
      } else lastTap = { time: now, point: p };
    }
  }
  function cancel() {
    if (gesture) consumeClick = true;
    blankClick = false;
    reset(true);
    touches.clear();
    board.clearWire();
    space = false;
    spaceInput = null;
    stage.classList.remove("space-down");
  }
  stage.addEventListener("pointerdown", down);
  stage.addEventListener("pointermove", move);
  stage.addEventListener("pointerleave", e => {
    board.followPort(null);
    if (board.origin && !board.wirePinned) board.paintWire(board.worldPoint(point(e)));
  });
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", e => { if (e.pointerType !== "touch" || touches.has(e.pointerId)) cancel(); });
  stage.addEventListener("lostpointercapture", e => {
    if (e.target !== stage || stage.hasPointerCapture(e.pointerId)) return;
    if (gesture && (gesture.id === e.pointerId || (gesture.kind === "pinch" && touches.has(e.pointerId)))) cancel();
  });
  window.addEventListener("blur", () => {
    if (board.wirePinned) actions.closeMenu();
    cancel();
  });
  stage.addEventListener("dblclick", e => {
    if (!blankClick || space || board.mode === "hand") return;
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    if (hit && stage.contains(hit) && !hit.closest("[data-node], [data-edge]")) actions.openPicker(point(e));
  });
  stage.addEventListener("contextmenu", e => {
    if (e.target.closest("textarea")) return;
    e.preventDefault();
    if (!e.target.closest("[data-node], [data-edge]")) actions.openPicker(point(e));
  });
  stage.addEventListener("wheel", e => {
    const zoom = e.ctrlKey || e.metaKey;
    const input = e.target.closest("textarea,.node-text");
    if (input && !zoom && !e.shiftKey && input.scrollHeight > input.clientHeight && Math.abs(e.deltaY) > Math.abs(e.deltaX)) return;
    e.preventDefault();
    if (gesture) return;
    actions.closeMenu();
    board.stopZoom();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? stage.clientHeight : 1;
    if (zoom) {
      board.zoomAt(board.view.zoom * Math.exp(-e.deltaY * unit * .002), point(e));
      return;
    }
    const sideways = e.shiftKey && !e.deltaX;
    board.view.x += (sideways ? e.deltaY : e.deltaX) * unit / board.view.zoom;
    board.view.y += (sideways ? 0 : e.deltaY) * unit / board.view.zoom;
    board.updateView();
  }, { passive: false });
  stage.addEventListener("click", e => {
    if (consumeClick && e.detail) {
      consumeClick = false;
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    const port = endpoint(e.target);
    if (!port || e.detail !== 0) return;
    if (board.origin) join(board.origin, port);
    else {
      startWire(port);
      const r = e.target.closest("[data-port]").getBoundingClientRect();
      actions.openPicker({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, port, true);
    }
  }, true);
  return {
    cancel,
    get active() { return !!gesture; },
    setSpace(held, field) {
      if (held && !space && field) {
        const { value, selectionStart, selectionEnd, selectionDirection } = field;
        spaceInput = { field, before: value.slice(0, selectionStart), after: value.slice(selectionEnd),
          selected: value.slice(selectionStart, selectionEnd), direction: selectionDirection };
      }
      if (!held) spaceInput = null;
      space = held;
      if (held && !board.origin) board.followPort(null);
      stage.classList.toggle("space-down", held);
    }
  };
}
