const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const isChinese = () => document.documentElement.lang.startsWith("zh");

function bindAlbumRail(rail) {
  const stage = rail.querySelector("[data-album-stage]");
  const display = rail.querySelector(".album-rail");
  const slides = [...stage.querySelectorAll(".album-item")].map((item) => ({
    item,
    button: item.querySelector(".album-sleeve"),
    title: item.querySelector(".album-cover-name")
  }));
  const name = rail.querySelector("[data-album-name]");
  const note = rail.querySelector("[data-album-note]");
  const count = rail.querySelector("[data-album-count]");
  const caseLink = rail.querySelector("[data-album-case]");
  let current = 0;
  let recordOut = false;
  let drag = null;
  let suppressClick = false;

  const writeCaption = () => {
    const slide = slides[current];
    name.textContent = slide.title.textContent;
    note.textContent = isChinese() ? slide.item.dataset.noteZh : slide.item.dataset.noteEn;
  };

  const showRecord = (out) => {
    recordOut = out;
    display.toggleAttribute("data-record-out", out);
    slides[current].button.setAttribute("aria-pressed", String(out));
  };

  const select = (index, { focus = false } = {}) => {
    current = (index + slides.length) % slides.length;
    slides.forEach(({ item, button }, i) => {
      const offset = (i - current + slides.length) % slides.length;
      const position = offset === slides.length - 1 ? -1 : Math.min(offset, 2);
      item.dataset.position = position;
      button.tabIndex = i === current ? 0 : -1;
      if (position === 2) item.setAttribute("aria-hidden", "true");
      else item.removeAttribute("aria-hidden");
      if (i === current) {
        button.setAttribute("aria-current", "true");
        button.setAttribute("aria-describedby", "album-help");
      } else {
        button.removeAttribute("aria-current");
        button.removeAttribute("aria-describedby");
        button.removeAttribute("aria-pressed");
      }
    });
    showRecord(false);
    writeCaption();
    count.textContent = [current + 1, slides.length].map((n) => String(n).padStart(2, "0")).join(" / ");

    const { case: id, routeName } = slides[current].item.dataset;
    caseLink.href = `#work/${id}`;
    caseLink.dataset.chamber = id;
    caseLink.dataset.door = routeName;
    if (focus) slides[current].button.focus({ preventScroll: true });
  };

  slides.forEach(({ button }, index) => {
    button.addEventListener("click", (event) => {
      if (suppressClick && event.detail > 0) return;
      stage.toggleAttribute("data-keyboard-step", event.detail === 0);
      if (index === current) showRecord(!recordOut);
      else select(index);
    });
  });

  for (const button of rail.querySelectorAll("[data-album-step]")) {
    button.addEventListener("click", (event) => {
      stage.toggleAttribute("data-keyboard-step", event.detail === 0);
      select(current + Number(button.dataset.albumStep));
    });
  }

  rail.addEventListener("keydown", (event) => {
    if (!event.target.closest(".album-sleeve, [data-album-step]")) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    stage.setAttribute("data-keyboard-step", "");
    select(current + (event.key === "ArrowLeft" ? -1 : 1), { focus: stage.contains(event.target) });
  });

  stage.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    stage.removeAttribute("data-keyboard-step");
    suppressClick = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moving: false };
  });

  stage.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moving) {
      if (Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(dx)) {
        drag = null;
        return;
      }
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy)) return;
      drag.moving = true;
      drag.limit = Math.min(100, stage.clientWidth * 0.24);
      stage.setPointerCapture(event.pointerId);
      stage.setAttribute("data-dragging", "");
    }

    if (!reducedMotion.matches) {
      const shift = Math.min(Math.abs(dx) * 0.66, drag.limit) * Math.sign(dx);
      stage.style.setProperty("--album-drag", `${shift}px`);
    }
  });

  const endDrag = (event) => {
    if (drag?.id !== event.pointerId) return;
    const { moving, x, limit } = drag;
    drag = null;
    if (!moving) return;
    suppressClick = true;
    stage.removeAttribute("data-dragging");
    stage.style.removeProperty("--album-drag");

    const dx = event.clientX - x;
    if (event.type === "pointerup" && Math.abs(dx) >= limit * 0.6) {
      select(current - Math.sign(dx), { focus: stage.contains(document.activeElement) });
    }
  };

  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);
  stage.addEventListener("lostpointercapture", (event) => {
    // On touchscreens the sleeve can lose its implicit capture to the stage.
    if (event.target === stage) endDrag(event);
  });
  document.addEventListener("yone:lang", writeCaption);
  select(0);
}

const curves = {
  linear: {
    points: [0, 0, 1, 1],
    en: "Keeps an even speed from start to finish.",
    zh: "从起点到终点保持同样的速度。"
  },
  "ease-out": {
    points: [0.22, 1, 0.36, 1],
    en: "Moves right away, then slows as it settles.",
    zh: "起步快，接近终点时慢慢停下。"
  },
  "ease-in-out": {
    points: [0.42, 0, 0.58, 1],
    en: "Starts and ends gently, with more speed halfway through.",
    zh: "起步和收尾都慢，在中段提速。"
  }
};

function cubicAt(t, first, second) {
  const rest = 1 - t;
  return 3 * rest * rest * t * first + 3 * rest * t * t * second + t * t * t;
}

function progressAt(time, [x1, y1, x2, y2]) {
  if (time === 0 || time === 1) return time;
  // Invert the curve’s time coordinate before reading its progress coordinate.
  let low = 0;
  let high = 1;
  for (let i = 0; i < 16; i++) {
    const mid = (low + high) / 2;
    if (cubicAt(mid, x1, x2) < time) low = mid;
    else high = mid;
  }
  return cubicAt((low + high) / 2, y1, y2);
}

function bindMotionLab(lab) {
  const options = [...lab.querySelectorAll("[data-curve]")];
  const path = lab.querySelector("[data-motion-curve]");
  const dot = lab.querySelector("[data-motion-dot]");
  const marker = lab.querySelector("[data-motion-marker]");
  const slider = lab.querySelector("[data-motion-scrub]");
  const timeLabel = lab.querySelector("[data-motion-time]");
  const note = lab.querySelector("[data-motion-note]");
  const duration = Number(slider.max);
  const plotX = (value) => 28 + value * 304;
  const plotY = (value) => 152 - value * 128;
  let active = "ease-out";
  let frame = 0;

  const describe = () => { note.textContent = curves[active][isChinese() ? "zh" : "en"]; };

  const draw = (elapsed) => {
    const time = elapsed / duration;
    const progress = progressAt(time, curves[active].points);
    dot.setAttribute("cx", plotX(time));
    dot.setAttribute("cy", plotY(progress));
    marker.style.setProperty("--motion-progress", `${progress * 100}%`);
    slider.value = Math.round(elapsed);
    timeLabel.textContent = `${slider.value} ms`;
    slider.setAttribute("aria-valuetext", timeLabel.textContent);
  };

  const cancel = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  for (const option of options) {
    option.addEventListener("click", () => {
      cancel();
      active = option.dataset.curve;
      for (const button of options) button.setAttribute("aria-pressed", String(button === option));
      const [x1, y1, x2, y2] = curves[active].points;
      path.setAttribute("d", `M28 152C${plotX(x1)} ${plotY(y1)} ${plotX(x2)} ${plotY(y2)} 332 24`);
      describe();
      draw(Number(slider.value));
    });
  }

  slider.addEventListener("input", () => {
    cancel();
    draw(Number(slider.value));
  });

  lab.querySelector("[data-motion-replay]").addEventListener("click", () => {
    cancel();
    if (reducedMotion.matches) {
      draw(duration);
      return;
    }
    draw(0);
    const start = performance.now();
    const tick = (now) => {
      const elapsed = Math.min(duration, Math.max(0, now - start));
      draw(elapsed);
      frame = elapsed < duration ? requestAnimationFrame(tick) : 0;
    };
    frame = requestAnimationFrame(tick);
  });

  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches && frame) {
      cancel();
      draw(duration);
    }
  });
  document.addEventListener("yone:lang", describe);
  describe();
  draw(0);
}

document.querySelectorAll("[data-album-rail]").forEach(bindAlbumRail);
document.querySelectorAll("[data-motion-lab]").forEach(bindMotionLab);
