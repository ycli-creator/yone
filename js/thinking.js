const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const isChinese = () => document.documentElement.lang === "zh-CN";
const localize = (en, zh) => isChinese() ? zh : en;

function paintRange(range) {
  const min = Number(range.min || 0);
  const max = Number(range.max || 100);
  const value = Number(range.value);
  const position = max === min ? 0 : ((value - min) / (max - min)) * 100;
  range.style.setProperty("--range-position", `${position}%`);
}

function bindRangePaint() {
  $$('input[type="range"]').forEach((range) => {
    range.addEventListener("input", () => paintRange(range));
    paintRange(range);
  });
}

function bindRangeReset() {
  $$('input[type="range"]').forEach((range) => {
    if (range.closest(".range-row")) return;

    const row = document.createElement("div");
    row.className = "range-row";
    range.parentNode.insertBefore(row, range);
    row.appendChild(range);

    const label = range.id ? document.querySelector('label[for="' + range.id + '"]') : null;
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "range-reset ui-button ui-button-icon";
    reset.innerHTML = '<svg class="ui-icon" aria-hidden="true" focusable="false"><use href="#yone-ui-refresh-1"></use></svg>';
    row.appendChild(reset);

    const syncResetState = () => {
      const controlName = label?.querySelector("span")?.textContent || localize("value", "数值");
      reset.setAttribute("aria-label", localize(`Reset ${controlName} to ${range.defaultValue}`, `将${controlName}重置为 ${range.defaultValue}`));
      reset.title = localize(`Reset to ${range.defaultValue}`, `重置为 ${range.defaultValue}`);
      reset.disabled = range.value === range.defaultValue;
    };

    reset.addEventListener("click", () => {
      range.value = range.defaultValue;
      range.dispatchEvent(new Event("input", { bubbles: true }));
      range.focus({ preventScroll: true });
    });
    range.addEventListener("input", syncResetState);
    document.addEventListener("yone:lang", syncResetState);
    syncResetState();
  });
}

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
  const heightRange = $("[data-radius-height]");
  const widthRange = $("[data-radius-width]");
  if (!range || !sample || !heightRange || !widthRange) return;

  const update = () => {
    const value = Number(range.value);
    const height = Number(heightRange.value);
    const width = Number(widthRange.value);
    sample.style.borderRadius = `${value}px`;
    sample.style.height = `${height}px`;
    sample.style.width = `${width}px`;
    sample.style.setProperty("--radius-preview-limit", `${width / Number(widthRange.max) * 100}%`);
    output.textContent = `${value} px`;
    $("[data-radius-height-output]").textContent = `${height} px`;
    $("[data-radius-width-output]").textContent = `${width} px`;
    setVerdict(
      verdict,
      value >= 10 && value <= 16,
      localize("Balanced for a medium primary action.", "适合中等尺寸的主要操作。"),
      localize("Sharper geometry feels more technical and strict.", "小圆角显得更利落、严谨。"),
      localize("A softer shape begins to read as friendly or playful.", "大圆角显得更柔和、轻松。"),
      value,
      10,
      16
    );
  };

  [range, heightRange, widthRange].forEach((control) => control.addEventListener("input", update));
  document.addEventListener("yone:lang", update);
  update();
}

function classTogglePressed(button, active) {
  button.classList.toggle("is-on", active);
  button.setAttribute("aria-pressed", String(active));
}

function bindTypeLab() {
  const stage = $("[data-type-stage]");
  const title = $("[data-type-title]");
  const body = $("[data-type-body]");
  const titleRange = $("[data-title-size]");
  const bodyRange = $("[data-body-size]");
  const leadingRange = $("[data-body-leading]");
  if (!stage || !title || !body || !titleRange || !bodyRange || !leadingRange) return;

  const fonts = {
    satoshi: '"Satoshi", "PingFang SC", sans-serif',
    cabinet: '"Cabinet Grotesk", "Satoshi", sans-serif',
    system: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    arial: 'Arial, "PingFang SC", sans-serif'
  };

  const applyFont = (fontKey, persist = true) => {
    const selectedKey = fonts[fontKey] ? fontKey : "satoshi";
    $$('[data-font]').forEach((item) => classTogglePressed(item, item.dataset.font === selectedKey));
    document.body.style.setProperty("--thinking-font", fonts[selectedKey]);
    document.body.dataset.fontChoice = selectedKey;
    if (persist) localStorage.setItem("yoneThinkingFont", selectedKey);
  };

  const updateSize = () => {
    const titleSize = Number(titleRange.value);
    const bodySize = Number(bodyRange.value);
    const leading = Number(leadingRange.value);
    title.style.fontSize = `${titleSize}px`;
    body.style.fontSize = `${bodySize}px`;
    body.style.lineHeight = String(leading);
    $("[data-title-output]").textContent = `${titleSize} px`;
    $("[data-body-output]").textContent = `${bodySize} px`;
    $("[data-leading-output]").textContent = `${leading.toFixed(2)}×`;
  };

  $$('[data-font]').forEach((button) => {
    button.addEventListener("click", () => {
      applyFont(button.dataset.font);
    });
  });
  const storedFont = localStorage.getItem("yoneThinkingFont");
  applyFont(storedFont && fonts[storedFont] ? storedFont : "satoshi", false);
  [titleRange, bodyRange, leadingRange].forEach((control) => control.addEventListener("input", updateSize));
  updateSize();
}

function bindSpacingLab() {
  const range = $("[data-spacing]");
  const stage = $("[data-spacing-stage]");
  const output = $("[data-spacing-output]");
  const verdict = $("[data-spacing-verdict]");
  const rowPaddingRange = $("[data-row-padding]");
  const itemSizeRange = $("[data-item-size]");
  if (!range || !stage || !rowPaddingRange || !itemSizeRange) return;

  const update = () => {
    const value = Number(range.value);
    const rowPadding = Number(rowPaddingRange.value);
    const itemSize = Number(itemSizeRange.value);
    stage.style.gap = `${value}px`;
    stage.style.setProperty("--row-padding", `${rowPadding}px`);
    stage.style.setProperty("--item-size", `${itemSize}px`);
    output.textContent = `${value} px`;
    $("[data-row-padding-output]").textContent = `${rowPadding} px`;
    $("[data-item-size-output]").textContent = `${itemSize} px`;
    setVerdict(
      verdict,
      value >= 20 && value <= 32,
      localize("Related items still read as one group.", "相关项目仍然容易识别为同一组。"),
      localize("The rows begin to merge and scanning slows down.", "相邻两行开始混在一起，扫读时更难分辨。"),
      localize("The list loses continuity and starts to feel fragmented.", "各行距离太远，列表失去连贯性。"),
      value,
      20,
      32
    );
  };

  [range, rowPaddingRange, itemSizeRange].forEach((control) => control.addEventListener("input", update));
  document.addEventListener("yone:lang", update);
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
  const sizeRange = $("[data-contrast-size]");
  if (!range || !stage || !sizeRange) return;
  const foreground = $$('h4, p:not(.sample-kicker)', stage);
  const body = $("p:last-child", stage);
  const bg = [245, 242, 236];

  const update = () => {
    const value = Number(range.value);
    const size = Number(sizeRange.value);
    const gray = Math.round(230 * (1 - value / 100));
    const color = `rgb(${gray}, ${gray}, ${gray})`;
    foreground.forEach((el) => { el.style.color = color; });
    body.style.fontSize = `${size}px`;
    const ratio = (luminance(bg) + 0.05) / (luminance([gray, gray, gray]) + 0.05);
    $("[data-contrast-output]").textContent = `${value}%`;
    $("[data-contrast-size-output]").textContent = `${size} px`;
    $("[data-contrast-ratio]").textContent = `${ratio.toFixed(1)}:1`;
    const grade = $("[data-contrast-grade]");
    if (ratio >= 7) grade.textContent = localize("AAA for normal text", "普通文字达到 AAA");
    else if (ratio >= 4.5) grade.textContent = localize("AA for normal text", "普通文字达到 AA");
    else if (ratio >= 3) grade.textContent = localize("Large text only", "仅大号文字达到 AA");
    else grade.textContent = localize("Below accessible contrast", "低于可读性对比度要求");
  };

  [range, sizeRange].forEach((control) => control.addEventListener("input", update));
  document.addEventListener("yone:lang", update);
  update();
}

function bindStateLab() {
  const root = $("[data-button-lab]");
  const sample = $("[data-state-sample]");
  const label = $("[data-state-label]");
  const note = $("[data-state-note]");
  const single = $("[data-single-preview]");
  const stateMap = $("[data-state-map]");
  const stateSwitch = $("[data-state-switch]");
  if (!root || !sample || !label || !note || !single || !stateMap || !stateSwitch) return;

  const notes = {
    default: () => localize("Ready, legible and clearly actionable.", "文字清楚，可以立即操作。"),
    hover: () => localize("A visible invitation for pointer users, without moving the layout.", "指针悬停时给出提示，布局保持稳定。"),
    pressed: () => localize("A short compression confirms that the input was received.", "短暂收缩，确认按钮收到了操作。"),
    loading: () => localize("The action stays in place while duplicate input is prevented.", "加载时保留按钮位置，并阻止重复提交。"),
    disabled: () => localize("Unavailable is visible, but the interface should also explain why.", "禁用时应让人看出按钮不可用，并说明原因。")
  };

  const controls = [
    ["[data-button-margin-y]", "--button-margin-y", "[data-button-margin-y-output]"],
    ["[data-button-margin-x]", "--button-margin-x", "[data-button-margin-x-output]"],
    ["[data-button-radius]", "--button-radius", "[data-button-radius-output]"],
    ["[data-button-padding-y]", "--button-padding-y", "[data-button-padding-y-output]"],
    ["[data-button-padding-x]", "--button-padding-x", "[data-button-padding-x-output]"],
    ["[data-button-gap]", "--button-gap", "[data-button-gap-output]"]
  ];

  const updateGeometry = () => {
    controls.forEach(([rangeSelector, property, outputSelector]) => {
      const range = $(rangeSelector);
      const output = $(outputSelector);
      if (!range || !output) return;
      root.style.setProperty(property, `${range.value}px`);
      output.textContent = `${range.value} px`;
    });
  };

  controls.forEach(([rangeSelector]) => $(rangeSelector)?.addEventListener("input", updateGeometry));
  $$('[data-preview-mode]').forEach((button) => {
    button.addEventListener("click", () => {
      const isMap = button.dataset.previewMode === "map";
      $$('[data-preview-mode]').forEach((item) => classTogglePressed(item, item === button));
      single.hidden = isMap;
      stateMap.hidden = !isMap;
      stateSwitch.hidden = isMap;
      renderStateCopy();
    });
  });

  $$('[data-button-state]').forEach((button) => {
    button.addEventListener("click", () => {
      const state = button.dataset.buttonState;
      $$('[data-button-state]').forEach((item) => classTogglePressed(item, item === button));
      sample.className = `state-sample${state === "default" ? "" : ` is-${state}`}`;
      sample.disabled = state === "disabled";
      renderStateCopy();
    });
  });
  function renderStateCopy() {
    const state = root.querySelector("[data-button-state].is-on")?.dataset.buttonState || "default";
    label.textContent = localize("Save changes", "保存更改");
    if (state === "loading") sample.setAttribute("aria-label", localize("Working", "处理中"));
    else sample.removeAttribute("aria-label");
    note.textContent = single.hidden
      ? localize("All states share one geometry, so the component never jumps when its status changes.", "不同状态共用尺寸，切换时组件位置保持稳定。")
      : notes[state]();
  }

  document.addEventListener("yone:lang", renderStateCopy);
  renderStateCopy();
  updateGeometry();
}

function bindViewportLab() {
  const range = $("[data-viewport]");
  const frame = $("[data-viewport-frame]");
  const output = $("[data-viewport-output]");
  const verdict = $("[data-viewport-verdict]");
  const gutterRange = $("[data-viewport-gutter]");
  if (!range || !frame || !gutterRange) return;

  const shell = frame.parentElement;
  const fitPreview = () => {
    // Preserve the selected CSS viewport, even on a phone narrower than the demo.
    frame.style.zoom = Math.min(1, (shell.clientWidth - 32) / Number(range.value));
  };
  const update = () => {
    const value = Number(range.value);
    const gutter = Number(gutterRange.value);
    frame.style.width = `${value}px`;
    fitPreview();
    frame.style.setProperty("--viewport-gutter", `${gutter}px`);
    frame.classList.toggle("is-wide", value >= 560);
    output.textContent = `${value} px`;
    $("[data-viewport-gutter-output]").textContent = `${gutter} px`;
    verdict.textContent = value >= 560
      ? localize("Wide: expose navigation and give the message more breathing room.", "宽屏：展开导航，给正文留出更多空间。")
      : localize("Mobile: one action, one column, shorter labels.", "窄屏：保留一个操作、一列内容，缩短标签。");
  };

  [range, gutterRange].forEach((control) => control.addEventListener("input", update));
  new ResizeObserver(fitPreview).observe(shell);
  document.addEventListener("yone:lang", update);
  update();
}

function bindInteractionShelf() {
  const magneticCard = $("[data-magnetic-card]");
  const magneticButton = $("[data-magnetic-button]");
  if (magneticCard && magneticButton) {
    magneticCard.addEventListener("pointermove", (event) => {
      const bounds = magneticCard.getBoundingClientRect();
      const x = Math.max(-11, Math.min(11, (event.clientX - bounds.left - bounds.width / 2) * 0.08));
      const y = Math.max(-9, Math.min(9, (event.clientY - bounds.top - bounds.height / 2) * 0.06));
      magneticButton.style.setProperty("--magnetic-x", `${x}px`);
      magneticButton.style.setProperty("--magnetic-y", `${y}px`);
    });
    magneticCard.addEventListener("pointerleave", () => {
      magneticButton.style.setProperty("--magnetic-x", "0px");
      magneticButton.style.setProperty("--magnetic-y", "0px");
    });
  }

  const spotlight = $("[data-spotlight-button]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  spotlight?.addEventListener("pointermove", (event) => {
    if (reduceMotion.matches || event.pointerType === "touch") return;
    const bounds = spotlight.getBoundingClientRect();
    spotlight.style.setProperty("--pointer-x", `${event.clientX - bounds.left}px`);
    spotlight.style.setProperty("--pointer-y", `${event.clientY - bounds.top}px`);
  });
  spotlight?.addEventListener("pointerleave", () => {
    spotlight.style.removeProperty("--pointer-x");
    spotlight.style.removeProperty("--pointer-y");
  });

  $$('[data-ripple-button]').forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const bounds = button.getBoundingClientRect();
      const ripple = document.createElement("i");
      ripple.className = "ripple-ink";
      ripple.style.left = `${event.clientX - bounds.left}px`;
      ripple.style.top = `${event.clientY - bounds.top}px`;
      ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
      button.appendChild(ripple);
    });
  });
}

function bindThinkingMotion() {
  if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.from(".dt-hero > *", { y: 12, duration: 0.38, stagger: 0.05, ease: "power3.out", clearProps: "transform" });
  ScrollTrigger.batch(".dt-principle-list article, .lab-head", {
    once: true,
    start: "top 95%",
    onEnter: (batch) => gsap.from(batch, { y: 12, duration: 0.36, stagger: 0.04, ease: "power3.out", clearProps: "transform" })
  });
}

bindRangeReset();
bindRangePaint();
bindRadiusLab();
bindTypeLab();
bindSpacingLab();
bindContrastLab();
bindStateLab();
bindViewportLab();
bindInteractionShelf();
bindThinkingMotion();
