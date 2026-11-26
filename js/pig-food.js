import { placeFoodSpot } from "./pig-food-spot.js?v=20261123-pig-food";

const foods = {
  apple: {
    zh: "苹果", en: "an apple",
    lines: [
      "M31 24 C21 16 10 20 9 33 C7 45 17 57 24 56 Q29 56 32 53 Q37 57 42 55 C51 53 58 40 55 30 C52 20 42 18 31 24 Z",
      "M31 24 Q29 16 34 9 M33 17 C34 9 42 7 48 8 C46 15 40 19 33 17 Z",
      "M16 34 Q16 29 21 27"
    ]
  },
  carrot: {
    zh: "胡萝卜", en: "a carrot",
    lines: [
      "M46 22 C54 30 48 39 40 44 L15 58 Q9 61 11 54 L24 29 C30 17 39 16 46 22 Z",
      "M43 20 Q37 12 42 5 Q47 7 47 19 M47 21 Q51 9 59 9 Q60 17 49 25",
      "M26 27 L32 32 M35 38 L40 42 M17 46 L22 49"
    ]
  },
  pear: {
    zh: "梨", en: "a pear",
    lines: [
      "M32 17 C24 16 23 25 20 31 C17 36 11 40 12 48 C13 57 23 59 33 58 C46 58 54 52 51 43 C49 36 43 33 41 26 C39 19 36 17 32 17 Z",
      "M31 17 Q30 10 36 5 M34 13 C35 7 43 5 47 7 Q43 14 34 13 Z",
      "M19 46 Q18 42 22 39"
    ]
  },
  strawberry: {
    zh: "草莓", en: "a strawberry",
    lines: [
      "M21 20 C10 19 6 28 11 39 C16 49 25 58 32 58 C39 58 49 47 53 37 C57 27 51 18 41 20",
      "M32 17 Q28 10 32 6 Q36 11 35 17 M32 17 Q20 12 16 17 L23 24 L21 30 Q30 28 32 23 Q36 30 44 29 L40 23 L49 17 Q41 13 32 17 Z",
      "M19 36 l1 3 M29 34 l1 3 M42 36 l-1 3 M24 45 l1 3 M35 46 l-1 3"
    ]
  }
};

const svgNamespace = "http://www.w3.org/2000/svg";
const areaSelector = "[data-pig-food-area]";
const unavailable = "[hidden], [inert]";
const storageKey = "yone-pig-food";
const carrySize = 38;

function foodDrawing(food) {
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.setAttribute("viewBox", "0 0 64 64");
  svg.setAttribute("class", "pig-food-line");
  svg.setAttribute("aria-hidden", "true");
  for (const line of food.lines) {
    const path = document.createElementNS(svgNamespace, "path");
    path.setAttribute("d", line);
    svg.appendChild(path);
  }
  return svg;
}

function bindFoodHunt() {
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(any-hover: hover) and (any-pointer: fine)");
  const spots = new Map();
  const isChinese = () => root.lang.toLowerCase().startsWith("zh");
  let held = "";
  let cursor = null;
  let layoutFrame = 0;
  let carryFrame = 0;
  let noticeTimer;
  let flight;

  try {
    const saved = sessionStorage.getItem(storageKey);
    if (Object.hasOwn(foods, saved)) held = saved;
  } catch {}

  const carrier = document.createElement("div");
  carrier.className = "pig-food-carried";
  carrier.dataset.editIgnore = "";
  carrier.setAttribute("aria-hidden", "true");
  carrier.hidden = true;

  const notice = document.createElement("div");
  notice.className = "pig-food-notice";
  notice.dataset.editIgnore = "";
  const message = document.createElement("p");
  message.setAttribute("role", "status");
  message.setAttribute("aria-atomic", "true");
  const goHome = document.createElement("a");
  goHome.className = "ui-button ui-button-tinted";
  goHome.href = "index.html#top";
  goHome.dataset.door = "home";
  goHome.hidden = true;
  notice.append(message, goHome);
  document.body.append(carrier, notice);

  function findPig(source) {
    const pigs = [...document.querySelectorAll(".pig-button")].filter(button => !button.closest(unavailable));
    if (!source || pigs.length <= 1) return pigs[0];
    const y = source.getBoundingClientRect().top;
    return pigs.reduce((closest, button) => (
      Math.abs(button.getBoundingClientRect().top - y) < Math.abs(closest.getBoundingClientRect().top - y) ? button : closest
    ));
  }

  function hideNotice() {
    clearTimeout(noticeTimer);
    notice.removeAttribute("data-open");
    message.textContent = "";
    goHome.hidden = true;
  }

  function writeNotice() {
    const { zh, en } = foods[held];
    message.textContent = isChinese() ? `你发现了${zh}，喂给小猪吧～` : `You found ${en}! Feed it to the pig.`;
    goHome.textContent = isChinese() ? "去找小猪" : "Find the pig";
  }

  function showNotice(pig) {
    clearTimeout(noticeTimer);
    notice.setAttribute("data-open", "");
    goHome.hidden = Boolean(pig);
    writeNotice();
    if (pig) noticeTimer = setTimeout(hideNotice, 4600);
  }

  function syncHolding() {
    root.toggleAttribute("data-pig-food-held", Boolean(held));
    try {
      if (held) sessionStorage.setItem(storageKey, held);
      else sessionStorage.removeItem(storageKey);
    } catch {}
    document.dispatchEvent(new Event("yone:food-carry"));
  }

  function placeCarrier() {
    carryFrame = 0;
    if (!held) return;
    const width = root.clientWidth;
    const height = window.innerHeight;
    let x = width - carrySize - 16;
    let y = height - carrySize - 18;
    if (cursor && !reduced.matches) {
      x = cursor.x + 15;
      y = cursor.y + 17;
      if (x + carrySize > width - 6) x = cursor.x - carrySize - 12;
      if (y + carrySize > height - 6) y = cursor.y - carrySize - 12;
    }
    carrier.style.transform = `translate3d(${Math.max(6, x)}px, ${Math.max(6, y)}px, 0)`;
  }

  function pointerPosition(event) {
    const precise = event.pointerType === "mouse" || event.pointerType === "pen"
      || (!event.pointerType && fine.matches);
    return precise ? { x: event.clientX, y: event.clientY } : null;
  }

  function pickFood(event, spot) {
    if (held || root.hasAttribute("data-style-editing") || root.classList.contains("is-doored")) return;
    flight?.cancel();
    flight = null;
    const pig = findPig(spot.button);
    spot.picked = true;
    spot.button.hidden = true;
    held = spot.kind;
    cursor = event.detail ? pointerPosition(event) : null;
    carrier.replaceChildren(foodDrawing(foods[held]));
    carrier.hidden = false;
    placeCarrier();
    syncHolding();
    showNotice(pig);
    if (!event.detail) (pig || goHome).focus();
  }

  function labelSpot(spot) {
    const { zh, en } = foods[spot.kind];
    spot.button.setAttribute("aria-label", isChinese() ? `拾起${zh}` : `Pick up ${en}`);
  }

  const observer = "ResizeObserver" in window ? new ResizeObserver(scheduleLayout) : null;

  function layout() {
    layoutFrame = 0;
    for (const area of spots.keys()) {
      if (area.isConnected) continue;
      observer?.unobserve(area);
      spots.delete(area);
    }
    for (const area of document.querySelectorAll(areaSelector)) {
      const kind = area.dataset.pigFoodArea;
      if (!Object.hasOwn(foods, kind) || area.closest(unavailable)) continue;
      let spot = spots.get(area);
      if (!spot) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "pig-food-spot";
        button.dataset.editIgnore = "";
        button.hidden = true;
        button.appendChild(foodDrawing(foods[kind]));
        spot = { button, kind, picked: false, row: Math.random(), column: Math.random() };
        labelSpot(spot);
        button.addEventListener("click", (event) => pickFood(event, spot));
        area.appendChild(button);
        spots.set(area, spot);
        observer?.observe(area);
      }
      if (spot.picked) continue;
      const point = placeFoodSpot(area, spot.row, spot.column);
      spot.button.hidden = !point;
      if (point) {
        spot.button.style.left = `${point.x}px`;
        spot.button.style.top = `${point.y}px`;
      }
    }
  }

  function scheduleLayout() {
    if (!layoutFrame) layoutFrame = requestAnimationFrame(layout);
  }

  function offerFood(mouth) {
    if (!held) return;
    const from = carrier.getBoundingClientRect();
    const to = mouth?.getBoundingClientRect();
    held = "";
    syncHolding();
    hideNotice();
    if (reduced.matches || !carrier.animate || !from.width || !to?.width) {
      carrier.hidden = true;
      return;
    }
    const x = to.left + to.width / 2 - carrySize / 2;
    const y = to.top + to.height / 2 - carrySize / 2;
    const animation = carrier.animate([
      { transform: `translate3d(${from.left}px, ${from.top}px, 0)`, opacity: 1 },
      { transform: `translate3d(${x}px, ${y}px, 0) scale(.23)`, opacity: 0 }
    ], { duration: 230, easing: "cubic-bezier(.24,.7,.38,1)" });
    flight = animation;
    animation.finished.catch(() => {}).then(() => {
      if (flight !== animation) return;
      flight = null;
      carrier.hidden = true;
    });
  }

  window.yonePigFood = { get carrying() { return Boolean(held); }, offer: offerFood };

  window.addEventListener("pointermove", (event) => {
    if (!held || (event.pointerType === "touch" && !cursor)) return;
    cursor = pointerPosition(event);
    if (!carryFrame) carryFrame = requestAnimationFrame(placeCarrier);
  }, { passive: true });
  window.addEventListener("resize", () => {
    scheduleLayout();
    placeCarrier();
  });
  reduced.addEventListener("change", placeCarrier);
  document.fonts?.ready.then(scheduleLayout);
  document.addEventListener("yone:lang", () => {
    for (const spot of spots.values()) labelSpot(spot);
    if (held && notice.hasAttribute("data-open")) writeNotice();
    scheduleLayout();
  });
  document.addEventListener("yone:chamber", () => {
    scheduleLayout();
    if (held) showNotice(findPig());
  });
  document.addEventListener("yone:style-mode", scheduleLayout);
  scheduleLayout();

  if (held) {
    carrier.replaceChildren(foodDrawing(foods[held]));
    carrier.hidden = false;
    placeCarrier();
    syncHolding();
    showNotice(findPig());
  }
}

if (new URLSearchParams(location.search).get("edit") !== "1") bindFoodHunt();
