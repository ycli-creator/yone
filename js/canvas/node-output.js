import { t } from "./copy.js";
import { readFile, storeFiles } from "./asset-store.js";
import { samplePNG } from "./file-transfer.js";

// These rates belong to the canvas demo and are independent of provider pricing.
export const models = {
  text: {
    "gpt-4.1-mini": { name: "GPT-4.1 mini", credits: 1 },
    "gpt-4.1": { name: "GPT-4.1", credits: 3 }
  },
  image: {
    "flux-schnell": { name: "FLUX.1 Schnell", credits: 2 },
    "flux-pro": { name: "FLUX.1 Pro", credits: 5 }
  },
  video: {
    "veo-3-fast": { name: "Veo 3 Fast", credits: 2 },
    "veo-3": { name: "Veo 3", credits: 4 }
  }
};
export const choices = {
  text: { format: ["plainText", "markdownText"], textLayout: ["paragraphs", "bullets"] },
  image: { format: ["pngCard", "jpegCard"], aspectRatio: ["16:9", "1:1", "9:16", "4:3"], resolution: ["2K", "1K"], imageCount: ["1", "2", "4"] },
  video: { format: ["frameSheet", "shotList"], duration: ["5", "3", "8"], frames: ["3", "4", "6"] }
};
export function settingsFor(node) {
  const available = Object.keys(models[node.type]);
  const saved = node.settings?.model;
  const settings = { model: available.includes(saved) ? saved : available[0] };
  for (const [key, values] of Object.entries(choices[node.type])) {
    const value = node.settings?.[key];
    settings[key] = values.includes(value) ? value : values[0];
  }
  return settings;
}
export function estimateCredits(type, settings) {
  const rate = models[type][settings.model].credits;
  if (type === "image") return rate * Number(settings.imageCount) * (settings.resolution === "2K" ? 2 : 1);
  if (type === "video") return Math.ceil(rate * Number(settings.duration) * Number(settings.frames) / 3);
  return rate;
}
export function displaySetting(key, value) {
  if (key === "format" || key === "textLayout") return t(value);
  if (key === "duration") return value + " s";
  if (key === "frames") return value + t("frameUnit");
  if (key === "imageCount") return value + t(value === "1" ? "imageUnit" : "imagesUnit");
  return value;
}
export function inputNodes(graph, id) {
  const sources = new Set(graph.edges.filter(e => e.to === id).map(e => e.from));
  return graph.nodes.filter(n => sources.has(n.id));
}
const hasVisual = n => !!(n.file?.id || n.art);
export const hasContent = n => !!(n.text.trim() || hasVisual(n));
function inputText(n) {
  return n.text.trim() || n.file?.name || (n.art && t(n.type));
}
export function resolvedText(node, inputs, includeOtherInputs = true) {
  const used = new Set();
  const prompt = node.text.replace(/@\[[^\]\n]+\]/g, token => {
    const id = node.mentions?.[token];
    if (!id) return token;
    const source = inputs.find(n => n.id === id);
    if (!source) return "";
    used.add(id);
    return inputText(source) || "";
  });
  if (!includeOtherInputs) return prompt;
  return [prompt.trim(), ...inputs.filter(n => !used.has(n.id)).map(n => n.text.trim())].filter(Boolean).join("\n\n");
}
// Resolve inline references through upstream prompts before taking an output snapshot.
export function resolvedInputs(graph, id) {
  const upstream = new Map(graph.nodes.map(n => [n.id, []]));
  const nodes = new Map(graph.nodes.map(n => [n.id, n]));
  for (const e of graph.edges) upstream.get(e.to).push(nodes.get(e.from));
  const cache = new Map();
  function resolve(n) {
    if (!n.mentions) return n;
    if (!cache.has(n.id)) {
      const inputs = upstream.get(n.id).map(resolve);
      cache.set(n.id, { ...n, text: resolvedText(n, inputs, false) });
    }
    return cache.get(n.id);
  }
  return upstream.get(id).map(resolve);
}

function textFile(name, text) { return { type: "text", text, file: { name } }; }
function imageBlob(canvas, mime) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("outputFailed")), mime, .92));
}
function createCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f7f5f0";
  ctx.fillRect(0, 0, width, height);
  return ctx;
}
function drawCover(ctx, media, x, y, w, h) {
  const sw = media.videoWidth || media.naturalWidth, sh = media.videoHeight || media.naturalHeight;
  const scale = Math.max(w / sw, h / sh);
  const cw = w / scale, ch = h / scale;
  ctx.drawImage(media, (sw - cw) / 2, (sh - ch) / 2, cw, ch, x, y, w, h);
}
function drawText(ctx, text, x, y, width, size, maxLines) {
  ctx.fillStyle = "#26221c";
  ctx.font = "500 " + size + "px system-ui, sans-serif";
  ctx.textBaseline = "top";
  let line = "", lineNumber = 0, lineWidth = 0;
  for (const char of text) {
    const charWidth = ctx.measureText(char).width;
    if (char === "\n" || (line && lineWidth + charWidth > width)) {
      const last = lineNumber + 1 === maxLines;
      ctx.fillText(last ? line.trimEnd() + "…" : line, x, y + lineNumber * size * 1.45, width);
      if (last) return;
      lineNumber++;
      line = "";
      lineWidth = 0;
      if (char === "\n") continue;
    }
    line += char;
    lineWidth += charWidth;
  }
  ctx.fillText(line, x, y + lineNumber * size * 1.45, width);
}
function waitForMedia(media, event, start) {
  return new Promise((resolve, reject) => {
    const finish = error => {
      clearTimeout(timer);
      media.removeEventListener(event, success);
      media.removeEventListener("error", failure);
      if (error) reject(new Error("outputFailed")); else resolve();
    };
    const success = () => finish(false), failure = () => finish(true);
    const timer = setTimeout(failure, 10000);
    media.addEventListener(event, success);
    media.addEventListener("error", failure);
    start();
  });
}
async function withVisual(source, draw) {
  if (!source) return draw(null);
  const blob = source.file?.id ? await readFile(source.file.id) : await samplePNG(source.art);
  const url = URL.createObjectURL(blob);
  const video = blob.type.startsWith("video/");
  const media = document.createElement(video ? "video" : "img");
  try {
    if (video) { media.muted = true; media.preload = "auto"; media.playsInline = true; }
    await waitForMedia(media, video ? "loadeddata" : "load", () => { media.src = url; });
    return await draw(media);
  } finally {
    if (video) { media.removeAttribute("src"); media.load(); }
    URL.revokeObjectURL(url);
  }
}
async function drawImageCard(text, settings, visual, variant) {
  const [a, b] = settings.aspectRatio.split(":").map(Number);
  const scale = (settings.resolution === "2K" ? 2048 : 1024) / Math.max(a, b);
  const w = Math.round(a * scale), h = Math.round(b * scale), ctx = createCanvas(w, h);
  const unit = Math.min(w, h), pad = Math.round(unit * .06);
  const size = Math.round(unit * (visual ? .041 : .066) * (variant % 2 ? 1.12 : 1));
  const caption = text ? Math.min(h * .35, 2 * pad + size * 2.7) : 0;
  const margin = variant > 1 ? pad : variant === 1 ? pad / 2 : 0;
  const captionFirst = variant % 2 === 1;
  const paper = ["#f7f5f0", "#eee9e0", "#e6eee7", "#f4e6dc"][variant];
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);
  if (visual) await withVisual(visual, media => drawCover(ctx, media, margin, (captionFirst ? caption : 0) + margin,
    w - 2 * margin, h - caption - 2 * margin));
  if (text) {
    const top = visual ? (captionFirst ? 0 : h - caption) + pad * .8 : captionFirst ? h * .36 : pad;
    const room = visual ? caption - pad : h - top - pad;
    drawText(ctx, text, pad + margin, top, w - 2 * (pad + margin), size, Math.max(1, Math.floor(room / (size * 1.45))));
  }
  return ctx.canvas;
}
function shots(text, settings) {
  const notes = text.split(/\n+/).map(line => line.trim()).filter(Boolean);
  const count = Number(settings.frames), duration = Number(settings.duration);
  return Array.from({ length: count }, (_, i) => {
    const start = duration * i / count, end = duration * (i + 1) / count;
    return { time: start, label: start.toFixed(1) + "–" + end.toFixed(1) + " s",
      note: i === count - 1 ? notes.slice(i).join(" ") : notes[i] || "" };
  });
}
async function drawStoryboard(frames, visual) {
  const cols = frames.length === 4 ? 2 : 3, w = 480, h = 270, gutter = 20, footer = 84;
  const ctx = createCanvas(cols * (w + gutter) + gutter, Math.ceil(frames.length / cols) * (h + footer + gutter) + gutter);
  await withVisual(visual, async media => {
    for (const [i, frame] of frames.entries()) {
      const x = gutter + i % cols * (w + gutter), y = gutter + Math.floor(i / cols) * (h + footer + gutter);
      if (media) {
        if (media.tagName === "VIDEO" && Number.isFinite(media.duration)) {
          const time = Math.min(frame.time, Math.max(0, media.duration - .05));
          if (Math.abs(media.currentTime - time) > .015) await waitForMedia(media, "seeked", () => { media.currentTime = time; });
        }
        drawCover(ctx, media, x, y, w, h);
      } else {
        ctx.fillStyle = "#ebe6dd";
        ctx.fillRect(x, y, w, h);
        drawText(ctx, frame.note, x + 24, y + 25, w - 48, 23, 5);
      }
      drawText(ctx, String(i + 1).padStart(2, "0") + "   /   " + frame.label, x, y + h + 10, w, 19, 1);
      if (media) drawText(ctx, frame.note, x, y + h + 39, w, 15, 2);
    }
  });
  return ctx.canvas;
}
export async function makeOutput(node, inputs, stem) {
  const settings = settingsFor(node);
  const visuals = [node, ...inputs].filter(hasVisual);
  const text = resolvedText(node, inputs) || (node.type === "text" && visuals.length ? inputText(visuals[0]) : "");
  if (node.type === "text") {
    const md = settings.format === "markdownText";
    const lines = text.split(/\n+/).map(s => s.trim()).filter(Boolean);
    const result = settings.textLayout === "bullets" ? lines.map(s => (md ? "- " : "• ") + s).join("\n") : text;
    return [textFile(stem + (md ? ".md" : ".txt"), result)];
  }
  const frames = node.type === "video" ? shots(text, settings) : null;
  if (settings.format === "shotList") return [textFile(stem + ".txt", frames.map(f => [f.label, f.note].filter(Boolean).join("  ")).join("\n"))];
  const jpeg = settings.format === "jpegCard";
  const count = Number(settings.imageCount || 1), entries = [];
  for (let i = 0; i < count; i++) {
    const visual = visuals.length ? visuals[i % visuals.length] : null;
    const canvas = frames ? await drawStoryboard(frames, visual) : await drawImageCard(text, settings, visual, i);
    const name = stem + (count > 1 ? "-" + (i + 1) : "") + (jpeg ? ".jpg" : ".png");
    const blob = await imageBlob(canvas, jpeg ? "image/jpeg" : "image/png");
    entries.push({ type: "image", file: { id: crypto.randomUUID(), name }, text, blob });
  }
  await storeFiles(entries);
  return entries;
}
