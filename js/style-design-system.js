import { fields, labelOf, makeField, normalize, propertyDeclaration, typographyProperties, ui } from "./style-editor-fields.js?v=20261129-practice";

const levels = {
  display: {
    label: "大标题",
    en: "Display",
    selector: ".hero-title, .inner-hero h1, .dt-hero h1, .studio-head h1, .cv-name, .ink-intro h1, .practice-hero h1",
    defaults: { "font-family": "cabinet", "font-size": "80px", "font-weight": "800", "line-height": "0.96", "letter-spacing": "-3px" },
    mobileSize: 32
  },
  title: {
    label: "标题",
    en: "Heading",
    selector: ".section-head h2, .case-notes h2, .work-title-row h3, .lab-body h2, .highlight-copy > b, .case-gallery figcaption strong, .practice-module-head h3, .dt-section-head h2, .lab-head h3, .dt-principle-list h2, .cv-sec h2, .cv-job h3, .reach h2, .portfolio-pages-head h2, .portfolio-extra h2, .ink-wrap h2",
    defaults: { "font-family": "cabinet", "font-size": "36px", "font-weight": "800", "line-height": "1.12", "letter-spacing": "-1px" },
    mobileSize: 22
  },
  body: {
    label: "正文",
    en: "Body",
    selector: ".hero-lead, .section-lead, .intro-copy p, .about-bio, .case-notes p, .inner-hero .lead, .work-summary, .lab-body p, .highlight-copy > span, .practice-hero p, .practice-module-head > p, .album-description > p, .practice-links p, .motion-note, .dt-lead, .lab-head > p, .cv-main p:not(.kicker), .reach-lead, .ink-intro p",
    defaults: { "font-family": "satoshi", "font-size": "16px", "font-weight": "400", "line-height": "1.55", "letter-spacing": "0px" }
  },
  support: {
    label: "辅助文字",
    en: "Supporting text",
    selector: ".kicker, .section-kicker, .hero-eyebrow, .clock, .jump > a, .case-meta dt, .case-notes article > span, .board-label > b, .cv-edu time, .cv-job time, .portfolio-sheet-caption",
    defaults: { "font-family": "satoshi", "font-size": "13px", "font-weight": "500", "line-height": "1.4", "letter-spacing": "0px" }
  }
};

const colors = {
  paper: { label: "主背景色", en: "Page color", value: "#e6e6e2", variable: "--paper" },
  surface: { label: "辅助底色", en: "Surface color", value: "#d8d8d2", variable: "--soft" },
  ink: { label: "主文字色", en: "Text color", value: "#101010", variable: "--ink" },
  muted: { label: "辅助文字色", en: "Muted text", value: "#5e5e59", variable: "--mute" },
  accent: { label: "强调色", en: "Accent", value: "#ff3d00", variable: "--signal" }
};

const layoutFields = {
  buttonSize: { label: "按钮高度", en: "Button height", property: "height", value: "44px", min: 36, max: 72, variable: "--yone-button-size" },
  buttonPadding: { label: "按钮内边距", en: "Button padding", property: "width", value: "16px", min: 8, max: 32, variable: "--yone-button-padding" },
  gutter: { label: "页面边距", en: "Page margins", property: "width", value: "200px", min: 0, max: 280, variable: "--yone-page-margin" },
  gap: { label: "组件间距", en: "Component gap", property: "width", value: "24px", min: 0, max: 48, variable: "--yone-component-gap" },
  radius: { label: "组件圆角", en: "Corner radius", property: "border-radius", value: "18px", min: 0, max: 36, variable: "--yone-corner-radius" }
};

const bindingKinds = {
  typography: { label: "文字等级", en: "Text role", options: levels, property: "font-family" },
  text: { label: "文字配色", en: "Text color", options: colors, property: "color" },
  background: { label: "背景配色", en: "Background", options: colors, property: "background-color" }
};

export function emptyDesign() {
  return {
    typography: Object.create(null),
    colors: Object.create(null),
    layout: Object.create(null),
    bindings: Object.create(null)
  };
}

function record(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("设计规范配置格式无效");
  return value;
}

function paletteColor(value) {
  const clean = normalize("background-color", value);
  return clean?.startsWith("#") ? clean : null;
}

function layoutValue(field, value) {
  const clean = normalize(field.property, value);
  const amount = Number.parseFloat(clean);
  return clean?.endsWith("px") && amount >= field.min && amount <= field.max ? clean : null;
}

export function readDesign(input, pages, idPattern) {
  const design = emptyDesign();
  if (input === undefined) return design;
  for (const key of Object.keys(record(input))) {
    if (!Object.hasOwn(design, key)) throw new Error("设计规范含有未知选项");
    record(input[key]);
  }
  for (const [role, values] of Object.entries(input.typography ?? {})) {
    if (!Object.hasOwn(levels, role)) throw new Error("设计规范含有未知文字等级");
    const overrides = Object.create(null);
    for (const [property, value] of Object.entries(record(values))) {
      const clean = typographyProperties.includes(property) && normalize(property, value);
      if (!clean) throw new Error("设计规范含有无效文字样式");
      overrides[property] = clean;
    }
    if (Object.keys(overrides).length) design.typography[role] = overrides;
  }
  for (const [key, value] of Object.entries(input.colors ?? {})) {
    const clean = Object.hasOwn(colors, key) && paletteColor(value);
    if (!clean) throw new Error("设计规范含有无效色值");
    design.colors[key] = clean;
  }
  for (const [key, value] of Object.entries(input.layout ?? {})) {
    const clean = Object.hasOwn(layoutFields, key) && layoutValue(layoutFields[key], value);
    if (!clean) throw new Error("设计规范含有无效布局值");
    design.layout[key] = clean;
  }
  for (const [page, elements] of Object.entries(input.bindings ?? {})) {
    if (!pages.has(page)) throw new Error("设计规范含有未知页面");
    const bindings = design.bindings[page] = Object.create(null);
    for (const [id, values] of Object.entries(record(elements))) {
      if (!idPattern.test(id)) throw new Error("设计规范含有无效元素");
      const saved = Object.create(null);
      for (const [kind, choice] of Object.entries(record(values))) {
        const field = Object.hasOwn(bindingKinds, kind) && bindingKinds[kind];
        if (!field || typeof choice !== "string" || (choice !== "custom" && !Object.hasOwn(field.options, choice))) {
          throw new Error("设计规范含有无效绑定");
        }
        saved[kind] = choice;
      }
      if (Object.keys(saved).length) bindings[id] = saved;
    }
  }
  return design;
}

export function mergeProperties(target, source) {
  for (const [key, overrides] of Object.entries(source)) {
    Object.assign(target[key] ??= Object.create(null), overrides);
  }
}

export function mergeDesign(target, source) {
  mergeProperties(target.typography, source.typography);
  Object.assign(target.colors, source.colors);
  Object.assign(target.layout, source.layout);
  for (const [route, bindings] of Object.entries(source.bindings)) {
    mergeProperties(target.bindings[route] ??= Object.create(null), bindings);
  }
}

export function targetSelector(id) {
  return `[data-yone-style-id="${id}"]:not([data-edit-ignore])`;
}

function typographyDeclarations(level, values) {
  return Object.entries(values).map(([property, value]) => {
    if (property === "font-size" && level.mobileSize) {
      const max = Number.parseFloat(value);
      const min = Math.min(max, level.mobileSize);
      return propertyDeclaration(property, `clamp(${min}px, ${max / 10}vw, ${value})`);
    }
    return propertyDeclaration(property, value);
  });
}

export function designRules(design, page) {
  const foundation = [];
  const assignments = [];
  const variables = [];
  for (const [role, value] of Object.entries(design.colors)) {
    variables.push(`${colors[role].variable}:${value}`, `--yone-color-${role}:${value}`);
  }
  for (const [key, value] of Object.entries(design.layout)) {
    variables.push(`${layoutFields[key].variable}:${value}`);
  }
  if (variables.length) foundation.push(`:root{${variables.join(";")}}`);
  const accent = design.colors.accent;
  if (accent) {
    foundation.push(`:root{--yone-accent-ink:color-mix(in srgb, ${accent} 68%, black);--yone-accent-tint:color-mix(in srgb, ${accent} 12%, white)}`);
    foundation.push(`:root:is([data-swatch="signal"], :not([data-swatch])){--mark:${accent} !important;--mark-ink:color-mix(in srgb, ${accent} 88%, black) !important}`);
    foundation.push(`.mark-menu [data-swatch="signal"]{--swatch:${accent}}`);
  }

  const bindings = Object.entries(design.bindings[page] ?? {});
  const explicitType = bindings.filter(([, binding]) => binding.typography).map(([id]) => targetSelector(id));
  const exceptions = explicitType.length ? `:not(:where(${explicitType.join(",")}))` : "";
  for (const [role, values] of Object.entries(design.typography)) {
    const level = levels[role];
    const declarations = typographyDeclarations(level, values);
    if (declarations.length) {
      foundation.push(`:root [data-yone-style-id]:where(${level.selector})${exceptions}{${declarations.join(";")}}`);
    }
  }

  for (const [id, binding] of bindings) {
    const declarations = [];
    const level = levels[binding.typography];
    if (level) {
      const values = { ...level.defaults };
      if (binding.typography === "body") values["font-size"] = `var(--bound-body-size, ${values["font-size"]})`;
      Object.assign(values, design.typography[binding.typography]);
      declarations.push(...typographyDeclarations(level, values));
    }
    for (const [kind, property] of [["text", "color"], ["background", "background-color"]]) {
      const key = binding[kind];
      if (key && key !== "custom") {
        declarations.push(propertyDeclaration(property, design.colors[key] ?? colors[key].value));
      }
    }
    if (declarations.length) assignments.push(`${targetSelector(id)}{${declarations.join(";")}}`);
  }
  return { foundation, assignments };
}

export function bindingsOf(design, target) {
  return design.bindings[target.page]?.[target.id];
}

export function boundProperties(binding) {
  const properties = [];
  if (binding?.typography && binding.typography !== "custom") properties.push(...typographyProperties);
  if (binding?.text && binding.text !== "custom") properties.push("color");
  if (binding?.background && binding.background !== "custom") properties.push("background-color");
  return properties;
}

function inferredLevel(element) {
  return Object.keys(levels).find((role) => element.matches(levels[role].selector));
}

export function renderBindings(container, targets, properties, design, update) {
  container.replaceChildren();
  container.hidden = targets.length === 0;
  if (!targets.length) return;

  const legend = document.createElement("legend");
  legend.textContent = ui("绑定规范", "Design tokens");
  container.append(legend);
  for (const [kind, field] of Object.entries(bindingKinds)) {
    if (!properties.includes(field.property)) continue;
    const row = document.createElement("label");
    row.className = "style-console-binding";
    row.append(labelOf(field));
    const select = document.createElement("select");
    select.dataset.designBinding = kind;
    const inferred = kind === "typography" && inferredLevel(targets[0].element);
    const automatic = ui("自动", "Auto");
    const defaultLabel = inferred && targets.every(({ element }) => inferredLevel(element) === inferred)
      ? `${automatic} · ${labelOf(levels[inferred])}` : automatic;
    select.add(new Option(defaultLabel, ""));
    select.add(new Option(ui("独立样式", "Custom style"), "custom"));
    for (const [key, option] of Object.entries(field.options)) select.add(new Option(labelOf(option), key));
    const values = targets.map((target) => bindingsOf(design, target)?.[kind] ?? "");
    const mixed = values.some((value) => value !== values[0]);
    if (mixed) {
      const different = new Option(ui("多种绑定", "Mixed"), "mixed");
      different.disabled = true;
      select.add(different);
    }
    select.value = mixed ? "mixed" : values[0];
    select.addEventListener("change", () => update(kind, select.value));
    row.append(select);
    container.append(row);
  }
}

export function renderDesignPanel(panel, draft, effective, save, report) {
  const selected = panel.querySelector("#style-design-level")?.value ?? "display";
  panel.innerHTML = `
    <fieldset>
      <legend>${ui("布局与组件", "Layout and components")}</legend>
      <div class="style-console-fields" data-design-layout-fields></div>
    </fieldset>
    <fieldset>
      <legend>${ui("文字规范", "Typography")}</legend>
      <label class="style-console-design-select">${ui("文字等级", "Text role")} <select id="style-design-level"></select></label>
      <div class="style-console-fields" data-design-type-fields></div>
    </fieldset>
    <fieldset>
      <legend>${ui("色彩规范", "Colors")}</legend>
      <div class="style-console-fields" data-design-color-fields></div>
    </fieldset>`;
  const choice = panel.querySelector("#style-design-level");
  for (const [key, level] of Object.entries(levels)) choice.add(new Option(labelOf(level), key));
  choice.value = selected;
  const typeFields = panel.querySelector("[data-design-type-fields]");
  const colorFields = panel.querySelector("[data-design-color-fields]");
  const layout = panel.querySelector("[data-design-layout-fields]");
  const pageStyles = getComputedStyle(document.body);

  function refreshAfterReset(id) {
    renderDesignPanel(panel, draft, effective, save, report);
    panel.querySelector(`#${id}`)?.focus({ preventScroll: true });
  }

  function writeType(property, value) {
    const clean = value === "" ? "" : normalize(property, value);
    if (clean === null) {
      report(ui(`请检查${labelOf(fields[property])}的值。`, `Enter a valid value for ${labelOf(fields[property]).toLowerCase()}.`));
      return false;
    }
    const key = choice.value;
    const values = draft.typography[key] ??= Object.create(null);
    if (clean) values[property] = clean;
    else delete values[property];
    if (!Object.keys(values).length) delete draft.typography[key];
    save();
    return true;
  }

  function renderType() {
    const key = choice.value;
    const level = levels[key];
    typeFields.replaceChildren(...typographyProperties.map((property) => makeField(
      property,
      draft.typography[key]?.[property],
      effective().typography[key]?.[property] ?? level.defaults[property],
      writeType,
      false,
      { id: `style-design-${property}`, onReset: refreshAfterReset }
    )));
  }

  for (const [key, field] of Object.entries(layoutFields)) {
    layout.append(makeField(
      field.property, draft.layout[key], effective().layout[key] ?? field.value,
      (_property, value) => {
        const clean = value === "" ? "" : layoutValue(field, value);
        if (clean === null) {
          report(ui(`${field.label}请输入 ${field.min}–${field.max} px。`, `${field.en} accepts ${field.min}–${field.max} px.`));
          return false;
        }
        if (clean) draft.layout[key] = clean;
        else delete draft.layout[key];
        save();
        return true;
      },
      false,
      { label: labelOf(field), id: `style-design-layout-${key}`, onReset: refreshAfterReset }
    ));
  }

  for (const [key, color] of Object.entries(colors)) {
    const variable = key === "paper" ? "--sheet"
      : key === "surface" ? "--surface-card" : color.variable;
    const fallback = pageStyles.getPropertyValue(variable).trim() || color.value;
    colorFields.append(makeField(
      "background-color", draft.colors[key], effective().colors[key] ?? fallback,
      (_property, value) => {
        const clean = value === "" ? "" : paletteColor(value);
        if (clean === null) {
          report(ui("请输入六位十六进制色值。", "Enter a six-digit hex color."));
          return false;
        }
        if (clean) draft.colors[key] = clean;
        else delete draft.colors[key];
        save();
        return true;
      },
      false,
      { label: labelOf(color), id: `style-design-color-${key}`, onReset: refreshAfterReset }
    ));
  }
  choice.addEventListener("change", renderType);
  renderType();
}
