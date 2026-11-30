const hover = matchMedia("(min-width: 701px) and (any-hover: hover)");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const closeDelay = 400;
const edge = 20;
const gap = 24;
const mounted = new WeakSet();
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
let active;
let closeTimer;
let layoutFrame;

function isFullscreen({ panel, video }) {
  return panel.contains(document.fullscreenElement) || video.webkitDisplayingFullscreen;
}

function canOpen({ root }) {
  return root.isConnected && !document.hidden && !root.closest("[inert], [hidden]") &&
    !document.documentElement.hasAttribute("data-style-picking");
}

function positionPanel({ trigger, toggle, panel, ratio }) {
  const { clientWidth, clientHeight } = document.documentElement;
  const headerBottom = document.querySelector(".bar-cover")?.getBoundingClientRect().bottom ?? 0;
  const top = Math.max(edge, headerBottom + 12);
  const bottom = clientHeight - edge;
  const anchor = (clientWidth < 701 ? toggle : trigger).getBoundingClientRect();
  if (bottom <= top || anchor.bottom <= Math.max(0, headerBottom) || anchor.top >= clientHeight ||
      anchor.right <= 0 || anchor.left >= clientWidth) return false;

  const right = clientWidth - edge - anchor.right - gap;
  const left = anchor.left - edge - gap;
  const maxSideWidth = Math.min(840, clientWidth * .46, (bottom - top) * ratio);
  const sideRoom = Math.max(right, left);
  let side, width, x, y;

  if (clientWidth >= 701 && sideRoom >= Math.min(320, maxSideWidth)) {
    side = right >= Math.min(maxSideWidth, sideRoom) ? "right" : "left";
    width = Math.min(maxSideWidth, sideRoom);
    x = side === "right" ? anchor.right + gap : anchor.left - gap - width;
    y = anchor.top;
  } else {
    const maxWidth = Math.min(640, clientWidth - 2 * edge, (bottom - top) * ratio);
    const below = bottom - anchor.bottom - gap;
    const above = anchor.top - gap - top;
    side = below >= Math.min(maxWidth / ratio, above) ? "below" : "above";
    const fit = Math.min(maxWidth, Math.max(below, above) * ratio);
    width = fit >= Math.min(maxWidth, 300) ? fit : maxWidth;
    x = clamp(anchor.left + (anchor.width - width) / 2, edge, clientWidth - edge - width);
    y = side === "below" ? anchor.bottom + gap : anchor.top - gap - width / ratio;
  }

  const height = width / ratio;
  panel.dataset.side = side;
  panel.style.left = `${x}px`;
  panel.style.top = `${clamp(y, top, bottom - height)}px`;
  panel.style.width = `${width}px`;
  panel.style.height = `${height}px`;
  return true;
}

function setOpen({ root, panel, toggle }, open) {
  panel.hidden = !open;
  toggle.setAttribute("aria-expanded", String(open));
  root.toggleAttribute("data-hover-video-open", open);
  root.dispatchEvent(new Event("yone:hover-video", { bubbles: true }));
}

function close({ dismiss = false, restoreFocus = false } = {}) {
  if (!active) return;
  const preview = active;
  active = undefined;
  clearTimeout(closeTimer);
  preview.dismissed = dismiss;
  preview.video.pause();
  setOpen(preview, false);
  if (restoreFocus) preview.toggle.focus({ preventScroll: true });
}

function open(preview, manual) {
  if (!canOpen(preview) || !positionPanel(preview) || (active && isFullscreen(active))) return;
  close();
  active = preview;
  preview.manual = manual;
  setOpen(preview, true);
  queueLayout();
  if (manual || !reducedMotion.matches) {
    if (!manual) preview.video.muted = true;
    preview.video.play().catch(() => {});
  }
}

function scheduleClose(preview) {
  if (active !== preview) return;
  clearTimeout(closeTimer);
  if (preview.hovered || preview.manual || isFullscreen(preview)) return;
  closeTimer = setTimeout(() => {
    if (!isFullscreen(preview)) close();
  }, closeDelay);
}

function queueLayout() {
  if (!active || layoutFrame) return;
  layoutFrame = requestAnimationFrame(() => {
    layoutFrame = 0;
    if (active && (!canOpen(active) || (!isFullscreen(active) && !positionPanel(active)))) close();
  });
}

function mountHoverVideos() {
  for (const root of document.querySelectorAll("[data-hover-video]")) {
    if (mounted.has(root)) continue;
    const trigger = root.querySelector("[data-hover-video-trigger]");
    const toggle = root.querySelector("[data-hover-video-toggle]");
    const panel = root.querySelector("[data-hover-video-panel]");
    const video = panel?.querySelector("video");
    if (!trigger || !toggle || !video) continue;
    mounted.add(root);
    const preview = { root, trigger, toggle, panel, video, ratio: video.width / video.height || 16 / 9 };
    const fallback = panel.querySelector("[data-hover-video-fallback]");
    panel.style.setProperty("--hover-video-gap", `${gap}px`);
    toggle.hidden = false;

    root.addEventListener("pointerenter", event => {
      if (!hover.matches || !["mouse", "pen"].includes(event.pointerType) || event.buttons) return;
      preview.hovered = true;
      if (active === preview) clearTimeout(closeTimer);
      else if (!preview.dismissed) open(preview, false);
    });
    root.addEventListener("pointerleave", event => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      preview.hovered = false;
      preview.dismissed = false;
      scheduleClose(preview);
    });
    toggle.addEventListener("click", () => {
      if (active === preview) close({ dismiss: true });
      else open(preview, true);
    });
    // Keep native playback and scrubbing independent of a draggable gallery.
    panel.addEventListener("pointerdown", event => event.stopPropagation());
    video.addEventListener("webkitendfullscreen", () => scheduleClose(preview));
    video.addEventListener("error", () => { if (fallback) fallback.hidden = false; });
  }
}

mountHoverVideos();
hover.addEventListener("change", () => {
  if (active && !active.manual && !hover.matches) close();
});
reducedMotion.addEventListener("change", () => {
  if (active && !active.manual && reducedMotion.matches) active.video.pause();
});
window.addEventListener("scroll", queueLayout, { capture: true, passive: true });
window.addEventListener("resize", queueLayout);
document.addEventListener("yone:lang", queueLayout);
document.addEventListener("yone:chamber", () => {
  if (active && !canOpen(active)) close();
  mountHoverVideos();
});
document.addEventListener("yone:style-mode", () => { if (active && !canOpen(active)) close(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) close(); });
document.addEventListener("fullscreenchange", () => { if (active) scheduleClose(active); });
document.addEventListener("pointerdown", event => {
  if (active?.manual && !active.root.contains(event.target)) close();
}, true);
document.addEventListener("focusin", event => {
  if (!active || !event.target.matches(":focus-visible")) return;
  if (active.panel.contains(event.target)) {
    active.manual = true;
    clearTimeout(closeTimer);
  } else if (!active.root.contains(event.target)) {
    active.manual = false;
    scheduleClose(active);
  }
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !active || isFullscreen(active)) return;
  event.preventDefault();
  event.stopPropagation();
  close({ dismiss: true, restoreFocus: active.panel.contains(document.activeElement) });
}, true);
