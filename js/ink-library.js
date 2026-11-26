import { playInk } from "./ink-motion.js";

const categories = {
  pig: { en: "Pig", zh: "小猪" },
  person: { en: "People", zh: "人物" },
  food: { en: "Food", zh: "食物" },
};

const scenes = {
  "pig-sniff": { en: "What’s that smell?", zh: "闻到香味了" },
  "pig-bite": { en: "Catch that bite", zh: "一口接住" },
  "pig-nap": { en: "Five more minutes", zh: "再睡五分钟" },
  "person-wave": { en: "Oh, hi!", zh: "嗨，你好" },
  "person-draw": { en: "Just one more line", zh: "再画一笔" },
  "person-bite": { en: "The last noodle", zh: "最后一根面" },
  "food-apple": { en: "An apple rolls away", zh: "苹果滚走了" },
  "food-dumpling": { en: "Fresh from the steamer", zh: "刚出笼的饺子" },
  "food-ramen": { en: "Noodles for lunch", zh: "午饭吃拉面" },
};

const copy = {
  en: {
    title: "Line Comics — Yone", play: "Play", stop: "Stop", replay: "Replay",
    actionLabel: (action, name) => `${action} ${name}`,
    download: (name) => `Download SVG: ${name}`,
    count: (total) => `${total} comics`,
    still: (name) => `Still drawing: ${name}`,
    failed: "The animation couldn’t load. Try playing it again.",
  },
  zh: {
    title: "线条漫画库 — Yone", play: "播放", stop: "停止", replay: "重播",
    actionLabel: (action, name) => `${action}《${name}》`,
    download: (name) => `下载《${name}》SVG`,
    count: (total) => `${total} 张漫画`,
    still: (name) => `已显示《${name}》的静态线稿`,
    failed: "漫画的动作加载失败，请再点一次播放。",
  },
};

const gallery = document.querySelector("[data-gallery]");
const template = document.querySelector("#ink-card");
const feature = document.querySelector(".ink-feature");
const results = document.querySelector("[data-results]");
const feedback = document.querySelector("[data-feedback]");
const languageButtons = [...document.querySelectorAll("[data-language]")];
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const drawings = new Map();
const cards = [];
let language = readLanguage();
let active;

function readLanguage() {
  try {
    return localStorage.getItem("yone-lang") === "zh" ? "zh" : "en";
  } catch {
    return "en";
  }
}

function asset(scene) {
  return `img/ink-library/${scene}.svg`;
}

for (const [scene, name] of Object.entries(scenes)) {
  const card = template.content.firstElementChild.cloneNode(true);
  const category = scene.split("-")[0];
  card.dataset.scene = scene;
  card.dataset.category = category;

  const poster = new Image(360, 240);
  poster.alt = "";
  poster.loading = "lazy";
  poster.src = asset(scene);
  card.querySelector("[data-art]").append(poster);

  card.querySelector("[data-name]").textContent = name.en;
  card.querySelector(".ink-download").href = asset(scene);
  gallery.append(card);
  cards.push(card);
}

function syncPlayButton(panel) {
  const button = panel.querySelector("[data-play]");
  const action = panel.hasAttribute("data-active") ? "stop" : panel.hasAttribute("data-played") ? "replay" : "play";
  const label = copy[language][action];
  const name = scenes[panel.dataset.scene][language];
  button.setAttribute("aria-label", copy[language].actionLabel(label, name));
  const visibleLabel = button.querySelector("[data-play-label]");
  if (visibleLabel) visibleLabel.textContent = label;
}

function syncResults() {
  results.textContent = copy[language].count(cards.filter((card) => !card.hidden).length);
}

function applyLanguage(next) {
  language = next;
  document.documentElement.lang = next === "zh" ? "zh-CN" : "en";
  document.title = copy[next].title;
  document.querySelectorAll("[data-en][data-zh]").forEach((element) => {
    element.textContent = element.dataset[next];
  });
  document.querySelectorAll("[data-aria-en][data-aria-zh]").forEach((element) => {
    element.setAttribute("aria-label", next === "zh" ? element.dataset.ariaZh : element.dataset.ariaEn);
  });
  languageButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.language === next)));
  for (const card of cards) {
    const name = scenes[card.dataset.scene][next];
    card.querySelector("[data-name]").textContent = name;
    card.querySelector("[data-category]").textContent = categories[card.dataset.category][next];
    card.querySelector(".ink-download").setAttribute("aria-label", copy[next].download(name));
  }
  [feature, ...cards].forEach(syncPlayButton);
  syncResults();
}

function setFilter(filter) {
  filterButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.filter === filter)));
  for (const card of cards) {
    card.hidden = filter !== "all" && card.dataset.category !== filter;
    if (card.hidden && active?.panel === card) stop();
  }
  syncResults();
}

function stop() {
  if (!active) return;
  const { panel, art, animations } = active;
  active = undefined;
  animations.forEach((animation) => animation.cancel());
  art.querySelector("svg")?.remove();
  art.querySelector("img").hidden = false;
  delete panel.dataset.active;
  delete panel.dataset.played;
  syncPlayButton(panel);
}

function getDrawing(scene) {
  if (!drawings.has(scene)) {
    const pending = fetch(asset(scene)).then(async (response) => {
      if (!response.ok) throw new Error(`SVG request failed (${response.status})`);
      const drawing = new DOMParser().parseFromString(await response.text(), "image/svg+xml").documentElement;
      if (drawing.localName !== "svg") throw new Error(`Invalid SVG for ${scene}`);
      return drawing;
    }).catch((error) => {
      drawings.delete(scene);
      throw error;
    });
    drawings.set(scene, pending);
  }
  return drawings.get(scene);
}

async function play(panel) {
  const wasActive = active?.panel === panel;
  stop();
  if (wasActive) return;

  const scene = panel.dataset.scene;
  const art = panel.querySelector("[data-art]");
  art.querySelector("svg")?.remove();
  art.querySelector("img").hidden = false;
  delete panel.dataset.played;
  feedback.textContent = "";
  syncPlayButton(panel);

  if (reducedMotion.matches || !Element.prototype.animate) {
    feedback.textContent = copy[language].still(scenes[scene][language]);
    return;
  }

  const playback = { panel, art, animations: [] };
  active = playback;
  panel.dataset.active = "";
  syncPlayButton(panel);

  try {
    const drawing = await getDrawing(scene);
    if (active !== playback) return;

    const svg = document.importNode(drawing, true);
    svg.querySelectorAll("[id]").forEach((layer) => layer.removeAttribute("id"));
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    art.querySelector("img").hidden = true;
    art.append(svg);
    playback.animations = playInk(scene, svg);

    await Promise.all(playback.animations.map((animation) => animation.finished));
    if (active !== playback) return;

    // Keep a stopped pose without leaving finished browser animations attached.
    playback.animations.forEach((animation) => {
      animation.commitStyles?.();
      animation.cancel();
    });
    active = undefined;
    delete panel.dataset.active;
    panel.dataset.played = "";
    syncPlayButton(panel);
  } catch {
    if (active !== playback) return;
    stop();
    feedback.textContent = copy[language].failed;
  }
}

for (const panel of [feature, ...cards]) {
  panel.querySelector("[data-play]").addEventListener("click", () => play(panel));
}

for (const button of languageButtons) {
  button.addEventListener("click", () => {
    applyLanguage(button.dataset.language);
    try {
      localStorage.setItem("yone-lang", language);
    } catch {
      // Language still works for visitors who block site storage.
    }
  });
}

for (const button of filterButtons) {
  button.addEventListener("click", () => setFilter(button.dataset.filter));
}

reducedMotion.addEventListener("change", (event) => {
  if (event.matches) stop();
});

applyLanguage(language);
