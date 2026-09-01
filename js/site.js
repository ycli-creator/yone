const I18N = {
  zh: {
    role: "交互 / 视觉 / 动效",
    bio: "做界面时先问手感对不对。装饰可以后加，判断必须先在。",
    resume: "简历",
    resumeHint: "经历与联系",
    video: "影像",
    videoHint: "视频与时间轴",
    stills: "静帧",
    stillsHint: "界面与平面",
    resumeKicker: "简历",
    resumeTitle: "经历",
    resumeLead: "作品、实习和联系方式会放在这里。现在先把这一页的进出做对。",
    videoKicker: "影像",
    videoTitle: "会动的东西",
    videoLead: "视频、界面动效和时间轴会落在这三格里。文件你稍后给。",
    stillsKicker: "静帧",
    stillsTitle: "停住的帧",
    stillsLead: "界面、海报和静帧会排在这里。先占位置，不先假装有作品。",
    ph1: "作品位 01",
    ph2: "作品位 02",
    ph3: "作品位 03",
    foot: "内容稍后放入。动效先可用。",
    back: "回主页"
  },
  en: {
    role: "Interaction, visual & motion",
    bio: "I start with how a thing feels in the hand. Decoration can wait.",
    resume: "Resume",
    resumeHint: "Record and contact",
    video: "Motion",
    videoHint: "Pictures that move",
    stills: "Stills",
    stillsHint: "Frames that stay",
    resumeKicker: "Resume",
    resumeTitle: "Record",
    resumeLead: "Work, internships and a way to reach me will live here. The page transition comes first.",
    videoKicker: "Motion",
    videoTitle: "Things that move",
    videoLead: "Films, UI motion and timelines will sit in these frames. Files come later.",
    stillsKicker: "Stills",
    stillsTitle: "Frames that stay",
    stillsLead: "Interfaces, posters and stills will land here. Empty on purpose.",
    ph1: "Slot 01",
    ph2: "Slot 02",
    ph3: "Slot 03",
    foot: "Content later. Motion first.",
    back: "Back"
  }
};

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const lang = localStorage.getItem("yone-lang") === "en" ? "en" : "zh";

function applyLang(next) {
  const t = I18N[next];
  document.documentElement.lang = next === "en" ? "en" : "zh-CN";
  document.querySelectorAll("[data-i]").forEach((el) => {
    const key = el.getAttribute("data-i");
    if (t[key]) el.textContent = t[key];
  });
  document.querySelectorAll("[data-lang]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.lang === next));
  });
  localStorage.setItem("yone-lang", next);
}

function bindLang() {
  document.querySelectorAll("[data-lang]").forEach((btn) => {
    btn.addEventListener("click", () => applyLang(btn.dataset.lang));
  });
  applyLang(lang);
}

function intro() {
  if (typeof gsap === "undefined") return;
  const name = document.querySelector("h1.name");
  const role = document.querySelector(".role");
  const bio = document.querySelector(".bio");
  const portals = document.querySelectorAll(".portal");
  if (!name) return;

  if (reduce) {
    gsap.set([name, role, bio, portals], { clearProps: "all" });
    return;
  }

  gsap.set([name, role, bio], { opacity: 0, y: 18 });
  gsap.set(portals, { opacity: 0, y: 16 });
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  tl.to(name, { opacity: 1, y: 0, duration: 0.9 }, 0.05)
    .to(role, { opacity: 1, y: 0, duration: 0.55 }, 0.28)
    .to(bio, { opacity: 1, y: 0, duration: 0.7 }, 0.36)
    .to(portals, { opacity: 1, y: 0, duration: 0.7, stagger: 0.08 }, 0.48);
}

function portals() {
  const items = document.querySelectorAll(".portal");
  items.forEach((item) => {
    const preview = item.querySelector(".preview");
    if (!preview) return;

    const open = () => {
      if (reduce) return;
      gsap.killTweensOf([item, preview]);
      gsap.to(preview, { height: 106, duration: 0.42, ease: "power3.out" });
      gsap.to(item.querySelector("h2"), { letterSpacing: "-0.07em", duration: 0.42, ease: "power3.out" });
    };
    const close = () => {
      if (reduce) return;
      gsap.killTweensOf([item, preview]);
      gsap.to(preview, { height: 0, duration: 0.36, ease: "power3.inOut" });
      gsap.to(item.querySelector("h2"), { letterSpacing: "-0.05em", duration: 0.36, ease: "power3.inOut" });
    };

    item.addEventListener("pointerenter", open);
    item.addEventListener("pointerleave", close);
    item.addEventListener("pointerdown", () => {
      gsap.to(item, { scale: 0.992, duration: 0.12, ease: "power2.out" });
    });
    item.addEventListener("pointerup", () => {
      gsap.to(item, { scale: 1, duration: 0.28, ease: "power3.out" });
    });
    item.addEventListener("pointercancel", () => {
      gsap.to(item, { scale: 1, duration: 0.28, ease: "power3.out" });
      close();
    });
  });
}

function innerIntro() {
  const inner = document.querySelector(".inner");
  if (!inner || typeof gsap === "undefined" || reduce) return;
  const bits = inner.querySelectorAll(".kicker, h1, .lead, .ph");
  gsap.set(bits, { opacity: 0, y: 14 });
  gsap.to(bits, { opacity: 1, y: 0, duration: 0.7, stagger: 0.06, ease: "power3.out", delay: 0.04 });
}

bindLang();
intro();
portals();
innerIntro();
