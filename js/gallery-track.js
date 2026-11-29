const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Native scrolling owns touch and trackpad momentum. Paddles, keys and mouse
// drags use the same measured snap positions, including the shorter last step.
export function bindTrack(track, { change, interact, signal, items = [...track.children], snapOnResize = true }) {
  const events = { signal };
  let offsets = [];
  let maxScroll = 0;
  let selected = 0;
  let destination = null;
  let settleTimer;
  let drag = null;
  let suppressClickUntil = 0;

  function measure() {
    const start = items[0]?.getBoundingClientRect().left ?? 0;
    maxScroll = track.scrollWidth - track.clientWidth;
    offsets = items.map(item => Math.min(maxScroll, Math.max(0,
      item.getBoundingClientRect().left - start)));
  }

  function nearest() {
    const x = track.scrollLeft;
    if (x > 1 && x >= offsets.at(-1) - 1) return items.length - 1;
    return offsets.reduce((best, left, i) =>
      Math.abs(left - x) < Math.abs(offsets[best] - x) ? i : best, 0);
  }

  function announce(index) {
    selected = index;
    change(index);
  }

  function go(index, instant = false) {
    measure();
    const next = Math.min(items.length - 1, Math.max(0, index));
    destination = next;
    track.scrollTo({ left: offsets[next], behavior: instant || motion.matches ? "instant" : "smooth" });
    announce(next);
    if (Math.abs(track.scrollLeft - offsets[next]) < 1) destination = null;
  }

  function settled() {
    clearTimeout(settleTimer);
    destination = null;
    if (!drag) announce(nearest());
  }

  function step(direction, instant = false) {
    const base = destination === null ? track.scrollLeft : offsets[destination];
    const next = direction > 0
      ? offsets.findIndex(left => left > base + 1)
      : offsets.findLastIndex(left => left < base - 1);
    if (next < 0) return;
    interact();
    go(next, instant);
  }

  track.addEventListener("scroll", () => {
    if (destination === null && !drag) announce(nearest());
    clearTimeout(settleTimer);
    settleTimer = setTimeout(settled, 150);
  }, { passive: true, signal });
  track.addEventListener("wheel", event => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey) {
      destination = null;
      interact();
    }
  }, { passive: true, signal });
  track.addEventListener("dragstart", event => event.preventDefault(), events);
  track.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    destination = null;
    suppressClickUntil = 0;
    interact();
    if (event.pointerType !== "mouse") return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: track.scrollLeft, moved: false };
  }, events);
  window.addEventListener("pointermove", event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
      drag.moved = true;
      track.classList.add("is-dragging");
      track.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
    track.scrollLeft = drag.left - dx;
  }, events);

  function finishDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const { moved, left, id } = drag;
    drag = null;
    if (!moved) return;
    const dx = track.scrollLeft - left;
    let next = nearest();
    // A short, deliberate pull turns one card even on a very wide desktop.
    if (event.type === "pointerup" && next === selected && Math.abs(dx) > Math.min(72, track.clientWidth * .12)) {
      next += Math.sign(dx);
    }
    suppressClickUntil = performance.now() + 400;
    if (track.hasPointerCapture(id)) track.releasePointerCapture(id);
    track.classList.remove("is-dragging");
    go(next);
  }
  window.addEventListener("pointerup", finishDrag, events);
  window.addEventListener("pointercancel", finishDrag, events);
  track.addEventListener("lostpointercapture", finishDrag, events);
  window.addEventListener("click", event => {
    if (event.detail && track.contains(event.target) && performance.now() < suppressClickUntil) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, { capture: true, signal });

  function resize() {
    if (snapOnResize) go(selected, true);
    else {
      measure();
      settled();
    }
  }
  const observer = new ResizeObserver(resize);
  observer.observe(track);
  signal.addEventListener("abort", () => {
    observer.disconnect();
    clearTimeout(settleTimer);
  }, { once: true });
  measure();
  return {
    go,
    step,
    get index() { return selected; },
    get maxScroll() { return maxScroll; },
    get atStart() { return offsets[selected] <= 1; },
    get atEnd() { return offsets[selected] >= offsets.at(-1) - 1; }
  };
}
