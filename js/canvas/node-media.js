import { t, lang } from "./copy.js";
import { readFile } from "./asset-store.js";

const previews = new WeakMap();
export function releasePreview(box) {
  if (!box) return;
  delete box.dataset.preview;
  box.closest(".node-edit")?.removeAttribute("aria-description");
  box.querySelector("video")?.pause();
  box.replaceChildren();
  const url = previews.get(box);
  if (url) URL.revokeObjectURL(url);
  previews.delete(box);
}
export function paintMedia(box, node, icon, controls = false) {
  const id = node.file?.id, key = JSON.stringify([lang(), id, node.art, controls]);
  if (box.dataset.preview === key) return;
  releasePreview(box);
  box.dataset.preview = key;
  box.classList.toggle("has-file", !!id);
  box.classList.toggle("sample-art", !id && !!node.art);
  box.dataset.art = id ? "" : node.art || "";
  if (!id) {
    if (!node.art) {
      const empty = document.createElement("span");
      empty.className = "node-placeholder";
      empty.innerHTML = icon(node.type);
      box.append(empty);
    }
    return;
  }
  const opener = box.closest(".node-edit");
  function showStatus(key) {
    const status = document.createElement("span");
    if (controls) {
      status.className = "media-message";
      status.textContent = t(key);
    } else {
      status.className = "node-placeholder";
      status.innerHTML = icon(key === "fileLoading" ? "more" : "warning");
      status.title = t(key);
      opener.setAttribute("aria-description", t(key));
    }
    box.replaceChildren(status);
    return status;
  }
  const loading = showStatus("fileLoading");
  readFile(id).then(blob => {
    if (loading.parentNode !== box || !box.isConnected) return;
    const url = URL.createObjectURL(blob);
    previews.set(box, url);
    const preview = document.createElement(node.type === "image" ? "img" : "video");
    if (node.type === "image") {
      preview.alt = "";
      preview.draggable = false;
    } else {
      preview.controls = controls;
      preview.muted = !controls;
      preview.playsInline = true;
      preview.preload = "metadata";
      if (controls) preview.setAttribute("aria-label", node.file.name);
      else preview.setAttribute("aria-hidden", "true");
    }
    preview.onerror = () => {
      if (preview.parentNode === box) showStatus("previewError");
    };
    opener?.removeAttribute("aria-description");
    box.replaceChildren(preview);
    preview.src = url;
  }).catch(error => {
    if (loading.parentNode === box && box.isConnected) showStatus(error.message === "fileMissing" ? "fileMissing" : "fileStoreError");
  });
}
