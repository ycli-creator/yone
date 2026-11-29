import { bindTrack } from "./gallery-track.js?v=20261128-prints";

const motion = matchMedia("(prefers-reduced-motion: reduce)");
const translate = (en, zh) => document.documentElement.lang.startsWith("zh") ? zh : en;
const keyIndex = (key, current, total) => {
  switch (key) {
    case "ArrowLeft": return Math.max(0, current - 1);
    case "ArrowRight": return Math.min(total - 1, current + 1);
    case "Home": return 0;
    case "End": return total - 1;
    default: return null;
  }
};

function bindWorkTrack(track) {
  const cards = [...track.querySelectorAll(".work-card")];
  const controls = track.nextElementSibling;
  const previous = controls.querySelector("[data-work-prev]");
  const next = controls.querySelector("[data-work-next]");
  const toggle = controls.querySelector("[data-work-play]");
  const pixelsPerSecond = 14;
  let playing = true;
  let visible = false;
  let hovered = false;
  let frame = 0;
  let direction = 1;
  let position = 0;
  let lastTime = 0;
  let end = -1;

  function advance(now) {
    const elapsed = Math.min(now - lastTime, 64) / 1000;
    // Ease into each end so the row reverses without a jump or duplicate cards.
    const edgeSpeed = Math.max(.35, Math.min(1, position / 24, (end - position) / 24));
    position = Math.max(0, Math.min(end, position + direction * pixelsPerSecond * edgeSpeed * elapsed));
    track.scrollLeft = position;
    if (position === 0) direction = 1;
    if (position === end) direction = -1;
    lastTime = now;
    frame = requestAnimationFrame(advance);
  }

  function syncPlayback() {
    const overflows = end > 1;
    track.classList.toggle("has-overflow", overflows);
    controls.hidden = !overflows && motion.matches;
    previous.hidden = next.hidden = !overflows;
    toggle.hidden = motion.matches;
    toggle.dataset.workPlay = playing ? "playing" : "paused";
    const label = playing ? translate("Pause photo motion", "暂停照片移动")
      : translate("Resume photo motion", "继续照片移动");
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
    cancelAnimationFrame(frame);
    const running = playing && !motion.matches && visible && !hovered && !document.hidden &&
      !track.querySelector("[data-hover-video-open]") &&
      !track.closest("[inert]") && !document.documentElement.hasAttribute("data-style-picking");
    track.classList.toggle("is-playing", running);
    if (!running || !overflows) return;
    position = track.scrollLeft;
    lastTime = performance.now();
    frame = requestAnimationFrame(advance);
  }

  function pause() {
    playing = false;
    syncPlayback();
  }

  function paint() {
    if (end !== rail.maxScroll) {
      end = rail.maxScroll;
      syncPlayback();
    }
    previous.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= end - 1;
  }

  const rail = bindTrack(track, {
    change: paint,
    interact: pause,
    items: cards.map(card => card.parentElement),
    signal: new AbortController().signal,
    snapOnResize: false
  });
  paint();
  previous.addEventListener("click", event => rail.step(-1, event.detail === 0));
  next.addEventListener("click", event => rail.step(1, event.detail === 0));
  toggle.addEventListener("click", () => {
    playing = !playing;
    syncPlayback();
  });
  for (const card of cards) {
    card.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse" || event.pointerType === "pen") { hovered = true; syncPlayback(); }
    });
    card.addEventListener("pointerleave", event => {
      if (event.pointerType === "mouse" || event.pointerType === "pen") { hovered = false; syncPlayback(); }
    });
  }
  track.addEventListener("yone:hover-video", syncPlayback);
  track.addEventListener("focusin", event => {
    if (event.target.matches(":focus-visible")) pause();
  });
  track.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest("[data-hover-video-panel], [data-hover-video-toggle]")) return;
    const index = keyIndex(event.key, cards.indexOf(event.target.closest(".work-card")), cards.length);
    if (index === null) return;
    event.preventDefault();
    pause();
    rail.go(index, true);
    cards[index].focus({ preventScroll: true });
  });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .15;
    syncPlayback();
  }, { threshold: .15 });
  observer.observe(track);
  document.addEventListener("yone:show-project", event => {
    const index = cards.findIndex(card => card.dataset.chamber === event.detail);
    if (index >= 0) { pause(); rail.go(index, true); }
  });
  document.addEventListener("visibilitychange", syncPlayback);
  document.addEventListener("yone:chamber", syncPlayback);
  document.addEventListener("yone:style-mode", syncPlayback);
  document.addEventListener("yone:lang", syncPlayback);
  motion.addEventListener("change", syncPlayback);
}

const workTrack = document.getElementById("work-track");
if (workTrack) bindWorkTrack(workTrack);
