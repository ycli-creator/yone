const I18N = {
  zh: {
    role: "交互 / 视觉 / 动效",
    cue: "继续往下",
    navWorks: "作品",
    navMotion: "影像",
    navStills: "静帧",
    navIndex: "索引",
    navAbout: "关于",
    worksKicker: "选件",
    reelKicker: "影像带",
    reelMore: "进入影像页",
    stillsKicker: "静帧场",
    stillsMore: "进入静帧页",
    resume: "简历",
    resumeHint: "经历与联系",
    video: "影像",
    videoHint: "视频与时间轴",
    stills: "静帧",
    stillsHint: "界面与平面",
    indexKicker: "索引",
    aboutKicker: "现在",
    copy: "复制联系占位",
    copied: "已复制",
    toResume: "看简历页",
    foot: "内容稍后放入。结构和动效先完整。",
    back: "回主页",
    resumeKicker: "简历",
    resumeTitle: "经历",
    resumeLead: "实习、项目和联系方式会写在这条时间轴上。现在先把年份和进出留好。",
    videoKicker: "影像",
    videoTitle: "会动的东西",
    videoLead: "每一条都是留给成片的位置。播放头先在走，文件你稍后给。",
    stillsTitle: "停住的帧",
    stillsLead: "界面、海报和静帧会落在这些格子里。先用字把重量排完。",
    y2023t: "学校",
    y2023d: "占位。课程、工作室或竞赛之后补上。",
    y2024t: "练习",
    y2024d: "占位。独立练习和一次还没放进来的展览。",
    y2025t: "实习",
    y2025d: "占位。公司名、组和做了什么，等简历来了再写。",
    y2026t: "作品集",
    y2026d: "正在搭这一站。结构和动效先完整。",
    y2027t: "秋招",
    y2027d: "面向 2027 届。投递进度在另一份私有页。",
    sk1: "交互",
    sk1d: "路径、反馈、打断",
    sk2: "视觉",
    sk2d: "字重、留白、材料",
    sk3: "动效",
    sk3d: "时间轴、手感、滚动",
    sk4: "界面",
    sk4d: "系统、状态、边界"
  },
  en: {
    role: "Interaction, visual & motion",
    cue: "Keep going",
    navWorks: "Work",
    navMotion: "Motion",
    navStills: "Stills",
    navIndex: "Index",
    navAbout: "Now",
    worksKicker: "Selected",
    reelKicker: "Reel",
    reelMore: "Open motion",
    stillsKicker: "Field",
    stillsMore: "Open stills",
    resume: "Resume",
    resumeHint: "Record and contact",
    video: "Motion",
    videoHint: "Pictures that move",
    stills: "Stills",
    stillsHint: "Frames that stay",
    indexKicker: "Index",
    aboutKicker: "Now",
    copy: "Copy contact placeholder",
    copied: "Copied",
    toResume: "Resume page",
    foot: "Content later. Structure and motion first.",
    back: "Back",
    resumeKicker: "Resume",
    resumeTitle: "Record",
    resumeLead: "Internships, projects and a way to reach me will sit on this timeline. The years are reserved.",
    videoKicker: "Motion",
    videoTitle: "Things that move",
    videoLead: "Each strip is a seat for a film. The playhead is already walking.",
    stillsTitle: "Frames that stay",
    stillsLead: "Interfaces, posters and stills will land in these rooms. Type holds the weight for now.",
    y2023t: "School",
    y2023d: "Reserved. Courses, studio or contests come later.",
    y2024t: "Practice",
    y2024d: "Reserved. Independent work and a show that is not here yet.",
    y2025t: "Internship",
    y2025d: "Reserved. Company, team and what was made — after the resume arrives.",
    y2026t: "The book",
    y2026d: "This site. Structure and motion first.",
    y2027t: "Campus",
    y2027d: "For the 2027 cycle. Applications live on a private page.",
    sk1: "Interaction",
    sk1d: "Path, feedback, interrupt",
    sk2: "Visual",
    sk2d: "Weight, air, material",
    sk3: "Motion",
    sk3d: "Time, hand, scroll",
    sk4: "Interface",
    sk4d: "System, state, edge"
  }
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(pointer: fine)");

function currentLang() {
  return localStorage.getItem("yone-lang") === "en" ? "en" : "zh";
}

function applyLang(next) {
  const t = I18N[next];
  document.documentElement.lang = next === "en" ? "en" : "zh-CN";
  document.querySelectorAll("[data-i]").forEach((el) => {
    if (t[el.dataset.i]) el.textContent = t[el.dataset.i];
  });
  document.querySelectorAll("[data-zh]").forEach((el) => {
    el.textContent = next === "en" ? (el.dataset.en || el.dataset.zh) : el.dataset.zh;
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
  applyLang(currentLang());
}

function tickClock() {
  const el = document.querySelector(".clock");
  if (!el) return;
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  el.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  el.dateTime = now.toISOString();
}

function bindCopy() {
  const btn = document.querySelector(".copy");
  if (!btn) return;
  const label = btn.querySelector("[data-i]");
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy || "Yone — contact coming");
      const prev = label ? label.textContent : "";
      if (label) label.textContent = I18N[currentLang()].copied;
      window.setTimeout(() => {
        if (label) label.textContent = I18N[currentLang()].copy;
        else btn.textContent = prev;
      }, 1400);
    } catch {
      /* ignore */
    }
  });
}

function hasGsap() {
  return typeof gsap !== "undefined";
}

function introHome() {
  if (!hasGsap() || reduceMotion.matches) return;
  const bits = document.querySelectorAll(".role, .name, .bio, .cue");
  if (!bits.length) return;
  gsap.from(bits, {
    y: 18,
    duration: 0.85,
    stagger: 0.08,
    ease: "power3.out"
  });
  const cueLine = document.querySelector(".cue i");
  if (cueLine) {
    gsap.fromTo(cueLine, { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: "power3.out", delay: 0.7 });
  }
}

function introInner() {
  const root = document.querySelector(".page-inner");
  if (!root || !hasGsap() || reduceMotion.matches) return;
  const bits = root.querySelectorAll(".kicker, h1, .lead, .time-row, .skill-row, .film, .poster");
  gsap.from(bits, {
    y: 16,
    duration: 0.7,
    stagger: 0.04,
    ease: "power3.out"
  });
}

function bindDoors() {
  if (!hasGsap()) return;
  document.querySelectorAll(".door").forEach((door) => {
    const preview = door.querySelector(".door-preview");
    if (!preview) return;
    gsap.set(preview, { scaleY: 0, transformOrigin: "50% 0%" });
    const open = () => {
      if (reduceMotion.matches) return;
      gsap.killTweensOf(preview);
      gsap.to(preview, { scaleY: 1, duration: 0.42, ease: "power3.out" });
    };
    const close = () => {
      if (reduceMotion.matches) return;
      gsap.killTweensOf(preview);
      gsap.to(preview, { scaleY: 0, duration: 0.34, ease: "power3.inOut" });
    };
    door.addEventListener("pointerenter", open);
    door.addEventListener("pointerleave", close);
    door.addEventListener("pointercancel", close);
  });
}

function bindIndexPreview() {
  const preview = document.querySelector(".index-preview");
  const mark = preview && preview.querySelector("span");
  if (!preview || !mark || !hasGsap() || !finePointer.matches) return;

  const move = (x, y) => {
    gsap.to(preview, { x: x + 22, y: y - 36, duration: 0.35, ease: "power3.out", overwrite: "auto" });
  };

  document.querySelectorAll(".index-row").forEach((row) => {
    row.addEventListener("pointerenter", (e) => {
      mark.textContent = row.dataset.mark || "";
      preview.style.background = row.dataset.tone || "#c9cdc8";
      preview.style.color = row.dataset.tone === "#1a1a1a" ? "#ecece8" : "#101010";
      gsap.killTweensOf(preview);
      gsap.set(preview, { x: e.clientX + 22, y: e.clientY - 36 });
      gsap.to(preview, { autoAlpha: 1, duration: 0.28, ease: "power3.out" });
    });
    row.addEventListener("pointermove", (e) => move(e.clientX, e.clientY));
    row.addEventListener("pointerleave", () => {
      gsap.to(preview, { autoAlpha: 0, duration: 0.22, ease: "power2.out" });
    });
  });
}

function scrollHome() {
  if (!hasGsap() || typeof ScrollTrigger === "undefined") return;
  gsap.registerPlugin(ScrollTrigger);

  const progress = document.querySelector(".progress");
  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: (self) => {
      if (progress) gsap.set(progress, { scaleX: self.progress });
    }
  });

  if (reduceMotion.matches) return;

  const name = document.querySelector("h1.name");
  if (name) {
    gsap.to(name, {
      scale: 0.72,
      ease: "none",
      scrollTrigger: {
        trigger: ".hero",
        start: "top top",
        end: "bottom top",
        scrub: 0.45
      }
    });
  }

  const lines = gsap.utils.toArray(".manifest .line");
  if (lines.length) {
    gsap.set(lines, { opacity: 0.12 });
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: ".manifest",
        start: "top top",
        end: "+=220%",
        pin: true,
        scrub: 0.65
      }
    });
    lines.forEach((line, i) => {
      tl.to(line, { opacity: 1, duration: 1 }, i * 0.85)
        .to(line, { opacity: i === lines.length - 1 ? 1 : 0.14, duration: 1 }, i * 0.85 + 0.95);
    });
  }

  ScrollTrigger.batch(".work", {
    start: "top 90%",
    interval: 0.12,
    batchMax: 4,
    onEnter: (batch) => {
      gsap.fromTo(batch, { y: 22 }, {
        y: 0,
        duration: 0.75,
        stagger: 0.07,
        ease: "power3.out",
        overwrite: true
      });
    }
  });

  const track = document.querySelector(".reel-track");
  const pin = document.querySelector(".reel-pin");
  if (track && pin) {
    gsap.to(track, {
      x: () => Math.min(0, pin.clientWidth - track.scrollWidth),
      ease: "none",
      scrollTrigger: {
        trigger: pin,
        start: "top top",
        end: () => "+=" + Math.max(window.innerHeight, track.scrollWidth - pin.clientWidth + 80),
        pin: true,
        scrub: 0.6,
        invalidateOnRefresh: true
      }
    });
  }

  ScrollTrigger.batch(".still", {
    start: "top 92%",
    interval: 0.1,
    batchMax: 6,
    onEnter: (batch) => {
      gsap.fromTo(batch, { y: 16 }, {
        y: 0,
        duration: 0.65,
        stagger: 0.04,
        ease: "power3.out",
        overwrite: true
      });
    }
  });

  ScrollTrigger.batch(".index-row", {
    start: "top 94%",
    interval: 0.08,
    batchMax: 8,
    onEnter: (batch) => {
      gsap.fromTo(batch, { y: 12 }, {
        y: 0,
        duration: 0.5,
        stagger: 0.03,
        ease: "power3.out",
        overwrite: true
      });
    }
  });
}

function scrollInner() {
  if (!hasGsap() || typeof ScrollTrigger === "undefined" || reduceMotion.matches) return;
  gsap.registerPlugin(ScrollTrigger);
  const progress = document.querySelector(".progress");
  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: (self) => {
      if (progress) gsap.set(progress, { scaleX: self.progress });
    }
  });
}

bindLang();
tickClock();
window.setInterval(tickClock, 1000);
bindCopy();

const page = document.body.dataset.page;
if (page === "home") {
  introHome();
  bindDoors();
  bindIndexPreview();
  scrollHome();
} else {
  introInner();
  scrollInner();
}

if (typeof ScrollTrigger !== "undefined") {
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
