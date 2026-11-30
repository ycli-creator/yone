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
  const compact = matchMedia("(max-width: 700px), (hover: none)");
  const pixelsPerSecond = 14;
  let playPreference;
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
    const playing = playPreference ?? !compact.matches;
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
    playPreference = false;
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
    playPreference = !(playPreference ?? !compact.matches);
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
  compact.addEventListener("change", syncPlayback);
}

function bindHighlights(root) {
  const track = root.querySelector(".highlight-track");
  const cards = [...track.querySelectorAll(".highlight-card")];
  const controls = root.querySelector(".highlight-controls");
  const dotGroup = controls.querySelector(".highlight-dots");
  const toggle = controls.querySelector(".highlight-play");
  track.setAttribute("role", "presentation");
  const dots = cards.map(card => {
    const panel = card.parentElement;
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "highlight-dot";
    dot.id = panel.id + "-tab";
    dot.setAttribute("role", "tab");
    dot.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", dot.id);
    dot.innerHTML = '<span class="dot-track" aria-hidden="true"><i class="dot-fill"></i></span>';
    dotGroup.append(dot);
    return dot;
  });
  let current = -1;
  let clock;
  let preview;
  let visible = false;
  let wantsPlay = !motion.matches;
  let ended = false;

  function sync() {
    const running = wantsPlay && visible && !document.hidden && !root.closest("[inert]") &&
      !document.documentElement.hasAttribute("data-style-picking");
    for (const animation of [clock, preview]) {
      if (!animation || ended) continue;
      if (running && animation.playState !== "running") animation.play();
      if (!running && animation.playState === "running") animation.pause();
    }
    const state = ended ? "ended" : running ? "playing" : "paused";
    toggle.dataset.state = state;
    const label = {
      paused: translate("Play project highlights", "播放精选项目"),
      playing: translate("Pause project highlights", "暂停精选项目"),
      ended: translate("Replay project highlights", "重播精选项目")
    }[state];
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }

  function pause() {
    wantsPlay = false;
    sync();
  }

  function keepStageInView(instant) {
    const rect = track.getBoundingClientRect();
    const header = document.querySelector(".bar-cover").getBoundingClientRect().bottom;
    const exposed = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, header);
    if (exposed < Math.min(rect.height, innerHeight - header) * .5) {
      track.scrollIntoView({ block: "center", inline: "nearest", behavior: instant || motion.matches ? "instant" : "smooth" });
    }
  }

  function select(index) {
    if (current === index) return;
    current = index;
    ended = false;
    if (clock) {
      clock.onfinish = null;
      clock.cancel();
    }
    preview?.cancel();
    preview = null;
    dots.forEach((dot, i) => {
      const active = i === index;
      dot.setAttribute("aria-selected", String(active));
      if (active) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
      dot.tabIndex = active ? 0 : -1;
      cards[i].tabIndex = active ? 0 : -1;
    });
    const timing = { duration: 6000, fill: "forwards", easing: "linear" };
    clock = dots[index].querySelector(".dot-fill").animate(
      [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
      timing
    );
    clock.pause();
    const countdown = cards[index].querySelector(".run-sequence");
    if (countdown) {
      preview = countdown.animate([
        { opacity: 1 }, { opacity: 1, offset: .32 },
        { opacity: 0, offset: .38 }, { opacity: 0 }
      ], timing);
      preview.pause();
    }
    clock.onfinish = () => {
      if (current < cards.length - 1) rail.go(current + 1);
      else {
        wantsPlay = false;
        ended = true;
        sync();
      }
    };
    sync();
  }
  const lifetime = new AbortController();
  const rail = bindTrack(track, { change: select, interact: pause, signal: lifetime.signal });
  select(0);

  function labels() {
    root.setAttribute("aria-roledescription", translate("carousel", "轮播"));
    dotGroup.setAttribute("aria-label", translate("Choose a project", "选择项目"));
    dots.forEach((dot, i) => {
      const name = cards[i].querySelector("b").textContent;
      const label = translate("Show " + name, "查看" + name);
      dot.setAttribute("aria-label", name);
      dot.title = label;
    });
    sync();
  }
  labels();
  controls.hidden = false;
  dots.forEach((dot, i) => dot.addEventListener("click", event => {
    pause();
    keepStageInView(event.detail === 0);
    rail.go(i, event.detail === 0);
  }));
  toggle.addEventListener("click", event => {
    if (toggle.dataset.state === "playing") {
      pause();
      return;
    }
    if (ended) rail.go(0);
    wantsPlay = true;
    keepStageInView(event.detail === 0);
    sync();
  });
  root.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const next = keyIndex(event.key, current, cards.length);
    if (next === null || event.target === toggle) return;
    event.preventDefault();
    pause();
    keepStageInView(true);
    rail.go(next, true);
    (dotGroup.contains(event.target) ? dots[next] : cards[next]).focus({ preventScroll: true });
  });
  root.addEventListener("focusin", event => {
    if (event.target !== toggle && event.target.matches(":focus-visible")) pause();
  });
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].intersectionRatio >= .45;
    controls.toggleAttribute("data-visible", visible);
    sync();
  }, { threshold: [0, .45] });
  observer.observe(track);
  document.addEventListener("visibilitychange", sync);
  document.addEventListener("yone:chamber", sync);
  document.addEventListener("yone:show-project", event => {
    const index = cards.findIndex(card => card.dataset.chamber === event.detail);
    if (index >= 0) { pause(); rail.go(index, true); }
  });
  document.addEventListener("yone:lang", labels);
  motion.addEventListener("change", () => { if (motion.matches) pause(); });
  document.addEventListener("yone:style-mode", sync);
}

function bindBoards(gallery, signal) {
  if (gallery.classList.contains("portfolio-pages")) {
    for (const jump of gallery.querySelectorAll(".portfolio-jumps button")) {
      jump.addEventListener("click", () => {
        const heading = document.getElementById(jump.getAttribute("aria-controls"));
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({ block: "start", behavior: "instant" });
      }, { signal });
    }
    return;
  }
  const track = gallery.querySelector(".board-track");
  const links = [...track.querySelectorAll(".board-link")];
  const bar = document.createElement("div");
  bar.className = "board-controls";
  bar.innerHTML = '<span class="board-count" role="status" aria-atomic="true"></span>';
  const count = bar.firstElementChild;
  const buttons = ["left", "right"].map(icon => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "board-button";
    button.setAttribute("aria-controls", track.id);
    button.innerHTML = '<svg class="ui-icon" aria-hidden="true"><use href="#yone-ui-' + icon + '"></use></svg>';
    bar.append(button);
    return button;
  });
  gallery.append(bar);
  const [previous, next] = buttons;

  function paint(index) {
    const text = (index + 1) + " / " + links.length;
    if (count.textContent !== text) count.textContent = text;
    previous.disabled = rail.atStart;
    next.disabled = rail.atEnd;
    bar.hidden = rail.atStart && rail.atEnd;
  }
  const rail = bindTrack(track, { change: paint, interact() {}, signal });
  function labels() {
    previous.setAttribute("aria-label", translate("Previous board", "上一张原稿"));
    next.setAttribute("aria-label", translate("Next board", "下一张原稿"));
  }
  labels();
  paint(0);
  document.addEventListener("yone:lang", labels, { signal });
  buttons.forEach((button, index) => {
    button.addEventListener("click", event => rail.step(index === 0 ? -1 : 1, event.detail === 0), { signal });
  });
  track.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const focused = links.indexOf(event.target.closest("a"));
    const index = keyIndex(event.key, focused < 0 ? rail.index : focused, links.length);
    if (index === null) return;
    event.preventDefault();
    rail.go(index, true);
    links[index].focus({ preventScroll: true });
  }, { signal });
}

function bindDirectory() {
  const compact = matchMedia("(max-width: 734px)");
  const groups = document.querySelectorAll(".footer-directory details");
  function layout() {
    for (const group of groups) {
      group.open = !compact.matches;
      const summary = group.querySelector("summary");
      summary.tabIndex = compact.matches ? 0 : -1;
      if (compact.matches) summary.removeAttribute("aria-disabled");
      else summary.setAttribute("aria-disabled", "true");
    }
  }
  groups.forEach(group => group.querySelector("summary").addEventListener("click", event => {
    if (!compact.matches) event.preventDefault();
  }));
  compact.addEventListener("change", layout);
  layout();
}

function revealSections() {
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (!motion.matches) target.classList.add("section-enter");
    }
  }, { threshold: .15 });
  for (const group of document.querySelectorAll(".section-head, .practice-module-head, .lab-section .lab-body, .practice-links, .about-spread, .reach-spread")) {
    const elements = group.querySelectorAll(":scope > h2, :scope > h3, :scope > p, :scope > li, :scope > article");
    elements.forEach((element, index) => {
      element.style.setProperty("--enter-delay", Math.min(index, 3) * 60 + "ms");
      observer.observe(element);
    });
  }
}

const workTrack = document.getElementById("work-track");
if (workTrack) bindWorkTrack(workTrack);
const highlights = document.querySelector("[data-highlights]");
if (highlights) bindHighlights(highlights);
let boardSession;
function mountBoards() {
  boardSession?.abort();
  const gallery = document.querySelector("#chamber:not([hidden]) .case-gallery");
  if (!gallery) return;
  boardSession = new AbortController();
  bindBoards(gallery, boardSession.signal);
}
document.addEventListener("yone:chamber", mountBoards);
mountBoards();
bindDirectory();
revealSections();
