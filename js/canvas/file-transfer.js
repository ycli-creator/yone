import { $, icon } from "./board.js";
import { t } from "./copy.js";
import { acceptedFiles, prepareFile, readFile, storeFiles } from "./asset-store.js";

const sampleColumns = { bagel: 0, bloom: 1, petal: 1, ribbon: 2, still: 2, "flower-ink": 0, "flower-flat": 1, "flower-clay": 2 };
const sheets = new Map();
export async function samplePNG(art, filter = art === "petal" ? "hue-rotate(-28deg) saturate(.82) brightness(1.08)" : "none") {
  const file = art.startsWith("flower-") ? "flower-process.webp" : "studies.webp";
  if (!sheets.has(file)) {
    const image = new Image();
    image.src = new URL("../../img/canvas/" + file, import.meta.url);
    sheets.set(file, image.decode().then(() => image).catch(error => { sheets.delete(file); throw error; }));
  }
  const image = await sheets.get(file), size = image.naturalWidth / 3;
  const crop = art === "still" ? size * 3 / 3.8 : size;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.filter = filter;
  ctx.drawImage(image, size * (sampleColumns[art] + 1) - crop, (image.naturalHeight - crop) / 2, crop, crop, 0, 0, size, size);
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("downloadError")), "image/png"));
}
function download(blob, name) {
  const url = URL.createObjectURL(blob), link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function bindFileTransfers({ board, menu, notice, commit }) {
  const input = $("file-input");
  let picker = {}, queue = Promise.resolve(), latest = null;

  function feedbackLine() {
    const row = document.createElement("div");
    row.className = "transfer-feedback";
    row.hidden = !latest;
    if (latest) {
      row.classList.toggle("has-errors", latest.warning);
      row.innerHTML = icon(latest.warning ? "warning" : "check");
      const text = document.createElement("span");
      text.textContent = latest.describe();
      row.append(text);
    }
    return row;
  }
  function report(describe, warning = false) {
    latest = { describe, warning };
    menu.el.querySelector(".transfer-feedback")?.replaceWith(feedbackLine());
    notice(describe(true), warning ? 7000 : 3600);
  }
  async function importBatch(files, point, targetId) {
    const target = targetId && board.node(targetId);
    if (targetId && !target) { report(() => t("targetRemoved"), true); return; }
    notice(t("importing"), 0);
    const errors = [], entries = [];
    for (const file of files) {
      try { entries.push(await prepareFile(file, target?.type)); }
      catch (e) {
        const known = ["unsupportedFile", "wrongImage", "wrongVideo", "utf8Error", "emptyFile"];
        errors.push({ name: file.name, key: known.includes(e.message) ? e.message : "fileReadError" });
      }
    }
    let valid = entries;
    try { await storeFiles(entries); }
    catch (e) {
      const key = e.name === "QuotaExceededError" ? "fileQuota" : "fileStoreError";
      valid = entries.filter(entry => !entry.blob);
      for (const entry of entries) if (entry.blob) errors.push({ name: entry.file.name, key });
    }
    if (targetId && !board.node(targetId)) { report(() => t("targetRemoved"), true); return; }
    const saved = valid.length ? commit(valid, point, targetId) : true;
    const names = valid.map(entry => entry.file.name);
    report(short => {
      const lines = [];
      if (names.length === 1) lines.push(t(targetId ? "placedInNode" : "imported") + " · " + names[0]);
      if (names.length > 1) lines.push(names.length + " " + t("importedCount"));
      const issues = short ? errors.slice(0, 1) : errors;
      for (const issue of issues) lines.push(t("skippedFile") + " " + issue.name + " · " + t(issue.key));
      if (short && errors.length > 1) lines.push(t("skippedFile") + " × " + errors.length);
      if (!saved) lines.push(t("storageError"));
      return lines.join("\n");
    }, !!errors.length || !saved);
  }
  function enqueue(list, point, targetId) {
    const files = Array.from(list);
    if (!files.length) return;
    queue = queue.then(() => importBatch(files, point, targetId)).catch(() => report(() => t("fileReadError"), true));
  }
  function pick({ targetId, type, point } = {}) {
    picker = { targetId, point };
    input.multiple = !targetId;
    input.accept = acceptedFiles(type);
    input.value = "";
    input.click();
  }
  input.addEventListener("change", () => {
    enqueue(input.files, picker.point, picker.targetId);
    picker = {};
    input.value = "";
  });
  input.addEventListener("cancel", () => { picker = {}; });

  const workspace = board.stage.parentElement;
  let dragDepth = 0;
  const hasFiles = e => Array.from(e.dataTransfer?.types || []).includes("Files");
  const hideDrop = () => { dragDepth = 0; $("drop-guide").hidden = true; };
  workspace.addEventListener("dragenter", e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth++;
    $("drop-guide").hidden = false;
  });
  workspace.addEventListener("dragleave", () => { if (--dragDepth <= 0) hideDrop(); });
  document.addEventListener("dragover", e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = workspace.contains(e.target) ? "copy" : "none";
  });
  document.addEventListener("drop", e => {
    hideDrop();
    if (!hasFiles(e) && !e.dataTransfer?.files?.length) return;
    e.preventDefault();
    if (workspace.contains(e.target)) {
      menu.close();
      enqueue(e.dataTransfer.files, board.worldPoint({ x: e.clientX, y: e.clientY }));
    }
  });
  window.addEventListener("dragend", hideDrop);
  window.addEventListener("blur", hideDrop);

  function exportChoice(key, filename, getBlob) {
    return { name: "export", label: t(key), description: filename, async select() {
      notice(t("preparingDownload"), 0);
      try {
        download(await getBlob(), filename);
        report(() => t("downloadStarted") + " · " + filename);
      } catch (e) { report(() => t(e.message === "fileMissing" ? "fileMissing" : "downloadError"), true); }
    } };
  }
  function exportChoices(n) {
    const items = [];
    if (n?.file?.id) items.push(exportChoice("exportOriginal", n.file.name, () => readFile(n.file.id)));
    else if (n && Object.hasOwn(sampleColumns, n.art)) {
      const filter = getComputedStyle(board.cards.get(n.id).querySelector(".node-media")).filter;
      items.push(exportChoice(n.type === "video" ? "exportStill" : "exportImage", "Yone-" + n.art + ".png", () => samplePNG(n.art, filter)));
    }
    if (n && (n.text.length || (n.type === "text" && n.file))) {
      const stem = n.file?.name?.replace(/\.[^.]+$/, "") || "Yone-" + n.type + "-" + (board.graph.nodes.indexOf(n) + 1);
      const name = n.type === "text" && n.file ? n.file.name : stem + (n.type === "text" ? "" : "-notes") + ".txt";
      const markdown = n.type === "text" && /\.md$/i.test(name);
      items.push(exportChoice(markdown ? "exportMarkdown" : "exportText", name,
        () => new Blob([n.text], { type: (markdown ? "text/markdown" : "text/plain") + ";charset=utf-8" })));
    }
    if (!items.length) items.push({ name: "export", label: t("exportNode"), description: t(n ? "emptyForExport" : "chooseForExport"), disabled: true });
    return items;
  }
  function open(anchor, nodeOnly = false) {
    const items = exportChoices(board.node(board.selected));
    if (!nodeOnly) items.unshift({ name: "import", label: t("chooseFiles"), description: t("localFormats"), select: () => pick() });
    menu.open(t(nodeOnly ? "exportNode" : "fileTools"), anchor, [...items, feedbackLine()]);
  }
  return { pick, open };
}
