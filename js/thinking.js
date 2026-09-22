const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

function setVerdict(el, good, goodCopy, lowCopy, highCopy, value, min, max) {
  if (!el) return;
  el.classList.toggle("is-good", good);
  el.textContent = good ? goodCopy : (value < min ? lowCopy : highCopy);
}

function bindRadiusLab() {
  const range = $("[data-radius]");
  const sample = $("[data-radius-sample]");
  const output = $("[data-radius-output]");
  const verdict = $("[data-radius-verdict]");
  if (!range || !sample) return;
  const update = () => {
    const value = Number(range.value);
    sample.style.borderRadius = `${value}px`;
    output.textContent = `${value} px`;
    setVerdict(
      verdict,
      value >= 10 && value <= 16,
      "Balanced for a medium primary action.",
      "Sharper geometry feels more technical and strict.",
      "A softer shape begins to read as friendly or playful.",
      value,
      10,
      16
    );
  };
  range.addEventListener("input", update);
  update();
}

function bindTypeLab() {
  const stage = $("[data-type-stage]");
  const title = $("[data-type-title]");
  const body = $("[data-type-body]");
  const titleRange = $("[data-title-size]");
  const bodyRange = $("[data-body-size]");
  if (!stage || !title || !body || !titleRange || !bodyRange) return;

  const fonts = {
    satoshi: '"Satoshi", "PingFang SC", sans-serif',
    cabinet: '"Cabinet Grotesk", "Satoshi", sans-serif',
    system: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    arial: 'Arial, "PingFang SC", sans-serif'
  };

  const updateSize = () => {
    const titleSize = Number(titleRange.value);
    const bodySize = Number(bodyRange.value);
    title.style.fontSize = `${titleSize}px`;
    body.style.fontSize = `${bodySize}px`;
    $("[data-title-output]").textContent = `${titleSize} px`;
    $("[data-body-output]").textContent = `${bodySize} px`;
  };

  $$("[data-font]").forEach((button) => {
    button.addEventListener("click", () => {
      $$("[data-font]").forEach((item) => item.classList.toggle("is-on", item === button));
      stage.style.fontFamily = fonts[button.dataset.font] || fonts.satoshi;
    });
  });
  titleRange.addEventListener("input", updateSize);
  bodyRange.addEventListener("input", updateSize);
  updateSize();
}

function bindSpacingLab() {
  const range = $("[data-spacing]");
  const stage = $("[data-spacing-stage]");
  const output = $("[data-spacing-output]");
  const verdict = $("[data-spacing-verdict]");
  if (!range || !stage) return;
  const update = () => {
    const value = Number(range.value);
    stage.style.gap = `${value}px`;
    output.textContent = `${value} px`;
    setVerdict(
      verdict,
      value >= 20 && value <= 32,
      "Related items still read as one group.",
      "The rows begin to merge and scanning slows down.",
      "The list loses continuity and starts to feel fragmented.",
      value,
      20,
      32
    );
  };
  range.addEventListener("input", update);
  update();
}

function channelLuminance(value) {
  const channel = value / 255;
  return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function luminance(rgb) {
  return 0.2126 * channelLuminance(rgb[0]) + 0.7152 * channelLuminance(rgb[1]) + 0.0722 * channelLuminance(rgb[2]);
}

function bindContrastLab() {
  const range = $("[data-contrast]");
  const stage = $("[data-contrast-stage]");
  if (!range || !stage) return;
  const foreground = $$('h4, p:not(.sample-kicker)', stage);
  const bg = [245, 242, 236];
  const update = () => {
    const value = Number(range.value);
    const gray = Math.round(230 * (1 - value / 100));
    const color = `rgb(${gray}, ${gray}, ${gray})`;
    foreground.forEach((el) => { el.style.color = color; });
    const ratio = (luminance(bg) + 0.05) / (luminance([gray, gray, gray]) + 0.05);
    $("[data-contrast-output]").textContent = `${value}%`;
    $("[data-contrast-ratio]").textContent = `${ratio.toFixed(1)}:1`;
    const grade = $("[data-contrast-grade]");
    if (ratio >= 7) grade.textContent = "AAA for normal text";
    else if (ratio >= 4.5) grade.textContent = "AA for normal text";
    else if (ratio >= 3) grade.textContent = "Large text only";
    else grade.textContent = "Below accessible contrast";
  };
  range.addEventListener("input", update);
  update();
}

function bindStateLab() {
  const sample = $("[data-state-sample]");
  const label = $("[data-state-label]");
  const note = $("[data-state-note]");
  if (!sample || !label || !note) return;
  const notes = {
    default: "Ready, legible and clearly actionable.",
    hover: "A visible invitation for pointer users, without moving the layout.",
    pressed: "A short compression confirms that the input was received.",
    loading: "The action stays in place while duplicate input is prevented.",
    disabled: "Unavailable is visible, but the interface should also explain why."
  };
  $$("[data-button-state]").forEach((button) => {
    button.addEventListener("click", () => {
      const state = button.dataset.buttonState;
      $$("[data-button-state]").forEach((item) => item.classList.toggle("is-on", item === button));
      sample.className = `state-sample${state === "default" ? "" : ` is-${state}`}`;
      sample.disabled = state === "disabled";
      label.textContent = state === "loading" ? "Working" : "Save changes";
      note.textContent = notes[state];
    });
  });
}

function bindViewportLab() {
  const range = $("[data-viewport]");
  const frame = $("[data-viewport-frame]");
  const output = $("[data-viewport-output]");
  const verdict = $("[data-viewport-verdict]");
  if (!range || !frame) return;
  const update = () => {
    const value = Number(range.value);
    frame.style.width = `${value}px`;
    frame.classList.toggle("is-wide", value >= 560);
    output.textContent = `${value} px`;
    verdict.textContent = value >= 560
      ? "Wide: expose navigation and give the message more breathing room."
      : "Mobile: one action, one column, shorter labels.";
  };
  range.addEventListener("input", update);
  update();
}

function bindThinkingMotion() {
  if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.from(".dt-hero > *", { y: 22, autoAlpha: 0, duration: 0.8, stagger: 0.07, ease: "power3.out" });
  ScrollTrigger.batch(".dt-principle-list article, .lab", {
    start: "top 88%",
    onEnter: (batch) => gsap.fromTo(batch, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.65, stagger: 0.06, ease: "power3.out", overwrite: true })
  });
}

bindRadiusLab();
bindTypeLab();
bindSpacingLab();
bindContrastLab();
bindStateLab();
bindViewportLab();
bindThinkingMotion();
