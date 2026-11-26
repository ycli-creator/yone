import { createCssSpriteRenderer, createFrameAnimator } from "./oil-motion-frames.js";

const character = document.querySelector("[data-character]");
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const keyboardLanes = new Map([
  ["ArrowUp", "joy"],
  ["ArrowRight", "laughter"],
  ["ArrowDown", "anger"],
  ["ArrowLeft", "sadness"]
]);
const manifestURL = new URL("../img/clay/frames.json", import.meta.url);

if (character) bindCharacter(character);

function bindCharacter(figure) {
  const hero = figure.closest(".hero");
  const poster = figure.querySelector("img");
  const sprite = figure.querySelector(".hero-character-atlas");
  let assets;
  let pendingAssets;
  let animator;
  let currentLane;
  let nextLane;
  let intensity = 0;
  let touchStart;
  let contact;

  function steer(lane, progress = 0) {
    nextLane = lane;
    intensity = progress;
    if (!animator) return;
    if (currentLane && currentLane !== nextLane && animator.getCurrentFrame() >= 0.5) {
      animator.setTarget(0);
      return;
    }
    currentLane = nextLane;
    animator.setProgress(intensity);
  }

  function pointerTarget(x, y) {
    const center = figure.getBoundingClientRect();
    const bounds = hero.getBoundingClientRect();
    const relativeX = (x - (center.left + center.width / 2)) / (bounds.width * 0.40);
    const relativeY = (y - (center.top + center.height * 0.44)) / (bounds.height * 0.35);
    const radius = Math.hypot(relativeX, relativeY);
    if (radius < 0.13) {
      steer(null);
      return;
    }
    // A little hysteresis keeps small movements around an axis from flipping poses.
    const useLeft = Math.abs(relativeX) < 0.055 && currentLane
      ? currentLane === "joy" || currentLane === "sadness"
      : relativeX < 0;
    const useTop = Math.abs(relativeY) < 0.055 && currentLane
      ? currentLane === "joy" || currentLane === "laughter"
      : relativeY < 0;
    const lane = useTop
      ? (useLeft ? "joy" : "laughter")
      : (useLeft ? "sadness" : "anger");
    steer(lane, Math.min(1, (radius - 0.13) / 0.76));
  }

  async function loadAssets() {
    const response = await fetch(manifestURL);
    if (!response.ok) throw new Error("Missing clay frame manifest");
    const manifest = await response.json();
    const image = new Image();
    image.src = new URL(manifest.image, manifestURL).href;
    await image.decode();
    if (image.naturalWidth !== manifest.columns * manifest.cellSize
      || image.naturalHeight !== manifest.rows * manifest.cellSize) {
      throw new Error("Clay atlas does not match its frame manifest");
    }
    return { manifest, image };
  }

  function activate() {
    if (animator || motionPreference.matches || !assets) return;
    const { manifest, image } = assets;
    sprite.style.backgroundImage = `url("${image.src}")`;
    const renderSprite = createCssSpriteRenderer(sprite, manifest.columns, manifest.rows);
    animator = createFrameAnimator({
      frameCount: manifest.framesPerDirection + 1,
      smoothTime: 0.105,
      maxSpeed: 52,
      render(frame) {
        if (frame === 0 && currentLane !== nextLane) {
          currentLane = nextLane;
          if (currentLane) queueMicrotask(() => {
            if (currentLane === nextLane) animator?.setProgress(intensity);
          });
        }
        const tile = currentLane && frame > 0
          ? manifest.directions[currentLane][frame - 1]
          : manifest.neutral;
        renderSprite(tile);
      }
    });
    figure.tabIndex = 0;
    figure.dataset.motionReady = "";
    if (contact) pointerTarget(contact.x, contact.y);
  }

  async function enable() {
    if (motionPreference.matches) return;
    try {
      pendingAssets ??= poster.decode().catch(() => {}).then(loadAssets);
      assets ??= await pendingAssets;
      activate();
    } catch {
      pendingAssets = undefined;
    }
  }

  hero.addEventListener("pointermove", (event) => {
    if (document.documentElement.hasAttribute("data-style-picking")) return;
    if (event.pointerType === "touch") {
      if (touchStart?.id !== event.pointerId) return;
      const dx = event.clientX - touchStart.x;
      const dy = event.clientY - touchStart.y;
      if (!touchStart.dragging && (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy))) return;
      touchStart.dragging = true;
    }
    contact = { x: event.clientX, y: event.clientY };
    pointerTarget(contact.x, contact.y);
  });

  function reset() {
    contact = undefined;
    touchStart = undefined;
    steer(null);
  }

  figure.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch" || !animator
      || document.documentElement.hasAttribute("data-style-picking")) return;
    touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
    figure.setPointerCapture(event.pointerId);
  });
  figure.addEventListener("pointerup", (event) => {
    if (touchStart?.id === event.pointerId) reset();
  });
  figure.addEventListener("pointercancel", reset);
  hero.addEventListener("pointerleave", reset);
  figure.addEventListener("blur", reset);
  figure.addEventListener("keydown", (event) => {
    if (event.key === "Escape") reset();
    const lane = keyboardLanes.get(event.key);
    if (!lane) return;
    event.preventDefault();
    steer(lane, 1);
  });
  document.addEventListener("yone:style-mode", (event) => {
    if (event.detail.picking) reset();
  });

  motionPreference.addEventListener("change", () => {
    if (!motionPreference.matches) {
      enable();
      return;
    }
    animator?.destroy();
    animator = undefined;
    currentLane = undefined;
    reset();
    figure.removeAttribute("data-motion-ready");
    figure.removeAttribute("tabindex");
  });

  if ("requestIdleCallback" in window) requestIdleCallback(enable, { timeout: 600 });
  else setTimeout(enable, 0);
}
