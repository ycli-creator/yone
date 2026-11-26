export const typographyProperties = ["font-family", "font-size", "font-weight", "line-height", "letter-spacing"];
export const textProperties = new Set([...typographyProperties, "color"]);
const fonts = {
  cabinet: { label: "Cabinet Grotesk", stack: '"Cabinet Grotesk", "Satoshi", system-ui, sans-serif' },
  satoshi: { label: "Satoshi", stack: '"Satoshi", "PingFang SC", system-ui, sans-serif' },
  plex: { label: "IBM Plex Mono", stack: '"IBM Plex Mono", ui-monospace, monospace' },
  system: { label: "系统无衬线", stack: "system-ui, sans-serif" }
};

export const fields = {
  "font-family": { label: "字体", kind: "option", values: Object.keys(fonts) },
  "font-size": { label: "字号", kind: "size", max: 320 },
  "font-weight": { label: "字重", kind: "number", min: 100, max: 900 },
  "line-height": { label: "行高", kind: "line", max: 360 },
  "letter-spacing": { label: "字距", kind: "length", min: -60, max: 100 },
  "color": { label: "文字颜色", kind: "color" },
  "width": { label: "宽度", kind: "size", max: 2000, flexible: true },
  "height": { label: "高度", kind: "size", max: 2000, flexible: true },
  "border-radius": { label: "圆角", kind: "size", max: 1000, flexible: true },
  "background-color": { label: "背景色", kind: "color" },
  "object-fit": { label: "图片裁切", kind: "option", values: ["contain", "cover", "fill", "none", "scale-down"] },
  "saturation": { label: "饱和度 %", kind: "number", min: 0, max: 250 }
};

export function normalize(property, value) {
  const field = Object.hasOwn(fields, property) && fields[property];
  if (!field || typeof value !== "string" || value.length > 32) return null;
  const clean = value.trim().toLowerCase();
  if (field.kind === "color") return /^(?:#[0-9a-f]{6}|transparent)$/.test(clean) ? clean : null;
  if (field.kind === "option") return field.values.includes(clean) ? clean : null;
  if (field.flexible && clean === "auto" && property !== "border-radius") return clean;

  const number = clean.match(/^(-?(?:\d+\.?\d*|\.\d+))(px|%)?$/);
  if (!number) return null;
  const amount = Number(number[1]);
  const unit = number[2] || "";
  if (field.kind === "number") {
    if (unit || !Number.isInteger(amount) || amount < field.min || amount > field.max) return null;
    return String(amount);
  }
  if (field.kind === "line" && !unit) {
    return amount >= 0.5 && amount <= 5 ? String(amount) : null;
  }
  if (unit === "%" && !field.flexible) return null;
  if (amount < (field.min ?? (property === "font-size" ? 8 : 0))
    || amount > (unit === "%" ? 100 : field.max)) return null;
  return `${amount}${unit || "px"}`;
}

export function propertyDeclaration(property, saved) {
  if (property === "saturation") return `filter:saturate(${saved}%) !important`;
  const value = property === "font-family" ? fonts[saved].stack : saved;
  return `${property}:${value} !important`;
}

export function makeField(property, value, current, update, mixed = false, options = {}) {
  const field = fields[property];
  const fieldLabel = options.label ?? field.label;
  const row = document.createElement("div");
  row.className = "style-console-field";
  const label = document.createElement("label");
  label.textContent = fieldLabel;
  const container = document.createElement("div");
  container.className = "style-console-values";
  const input = document.createElement(field.kind === "option" ? "select" : "input");
  input.id = options.id ?? `style-field-${property}`;
  label.htmlFor = input.id;
  input.dataset.styleProperty = property;
  if (field.kind === "option") {
    const defaultValue = property === "font-family" ? fonts[current]?.label ?? current : current;
    input.add(new Option(mixed ? "多种值" : `默认 · ${defaultValue}`, ""));
    for (const option of field.values) input.add(new Option(property === "font-family" ? fonts[option].label : option, option));
  } else {
    input.type = "text";
    input.spellcheck = false;
    input.placeholder = mixed ? "多种值" : property === "saturation" ? "100" : current;
  }
  input.value = value || "";
  container.append(input);
  if (field.kind === "color") {
    const swatch = document.createElement("input");
    swatch.type = "color";
    swatch.setAttribute("aria-label", `选择${fieldLabel}`);
    swatch.value = displayHex(value || current);
    swatch.addEventListener("input", () => {
      input.value = swatch.value;
      input.dispatchEvent(new Event("input"));
    });
    input.addEventListener("input", () => { swatch.value = displayHex(input.value || current); });
    container.append(swatch);
  }
  input.addEventListener("input", () => {
    input.toggleAttribute("aria-invalid", !update(property, input.value.trim()));
  });

  const reset = document.createElement("button");
  reset.type = "button";
  reset.textContent = "恢复";
  reset.setAttribute("aria-label", `恢复${fieldLabel}`);
  reset.addEventListener("click", () => {
    input.value = "";
    input.dispatchEvent(new Event("input"));
    options.onReset?.(input.id);
  });
  row.append(label, container, reset);
  return row;
}

function displayHex(value) {
  if (/^#[0-9a-f]{6}$/i.test(value)) return value;
  const rgb = value.match(/^rgba?\((\d+)[, ]+\s*(\d+)[, ]+\s*(\d+)/);
  return rgb ? "#" + rgb.slice(1).map((channel) => Number(channel).toString(16).padStart(2, "0")).join("") : "#000000";
}
