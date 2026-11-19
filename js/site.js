const I18N = {
  zh: {
    role: "交互 / 视觉 / 动效",
    skip: "跳到个人信息",
    navWork: "作品",
    navMotion: "影像",
    navStills: "静帧",
    navAbout: "关于",
    navSkills: "技能",
    navThinking: "思考",
    navContact: "联系",
    doorHome: "Yone",
    doorAbout: "关于",
    doorWork: "作品",
    doorSkills: "技能",
    doorContact: "联系",
    doorResume: "简历",
    doorVideo: "影像",
    doorStills: "静帧",
    doorFilm: "影像",
    copy: "复制邮箱",
    copied: "已复制",
    mail: "写信",
    markLabel: "标记色",
    orbLabel: "进行中，2027",
    resume: "简历",
    resumeHint: "经历与联系",
    video: "影像",
    videoHint: "视频与时间轴",
    stills: "静帧",
    stillsHint: "界面与平面",
    toResume: "看简历",
    progressLabel: "浏览进度",
    roomLabel: "房间进度",
    roomClose: "回目录",
    foot: "李永超 · UI/UX Designer",
    back: "回主页",
    doorMini: "小程序",
    doorMotion: "动效",
    doorPoster: "海报",
    doorIcons: "图标",
    doorMicro: "微动效",
    doorScroll: "滚动",
    doorThinking: "设计思考",
    doorYoucai: "有菜市场",
    doorDahuo: "搭伙",
    doorCombos: "Combos.fun",
    doorLovePoints: "Love Points",
    resumeKicker: "简历",
    resumeTitle: "李永超",
    resumeLead: "东北师范大学，UI/UX 设计。实习、教育和联系都写在这一页。",
    videoKicker: "影像",
    videoTitle: "会动的东西",
    videoLead: "成片稍后放入。先记下做过的方向：生成、剪、再判断。",
    stillsKicker: "静帧",
    stillsTitle: "停住的帧",
    stillsLead: "界面、海报和静帧会落在这些格子里。先把已经做过的名字排上。",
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
    skip: "Skip to about",
    navWork: "Work",
    navMotion: "Motion",
    navStills: "Stills",
    navAbout: "About",
    navSkills: "Practice",
    navThinking: "Thinking",
    navContact: "Contact",
    doorHome: "Yone",
    doorAbout: "About",
    doorWork: "Work",
    doorSkills: "Skills",
    doorContact: "Contact",
    doorResume: "Resume",
    doorVideo: "Motion",
    doorStills: "Stills",
    doorFilm: "Film",
    copy: "Copy email",
    copied: "Copied",
    mail: "Write",
    markLabel: "Mark color",
    orbLabel: "In progress, 2027",
    resume: "Resume",
    resumeHint: "Record and contact",
    video: "Motion",
    videoHint: "Pictures that move",
    stills: "Stills",
    stillsHint: "Frames that stay",
    toResume: "Resume",
    progressLabel: "Reading progress",
    roomLabel: "Room progress",
    roomClose: "Index",
    foot: "Li Yongchao · UI/UX Designer",
    back: "Back",
    doorMini: "Mini",
    doorMotion: "Motion",
    doorPoster: "Poster",
    doorIcons: "Icons",
    doorMicro: "Micro",
    doorScroll: "Scroll",
    doorThinking: "Design thinking",
    doorYoucai: "Youcai Market",
    doorDahuo: "Dahuo",
    doorCombos: "Combos.fun",
    doorLovePoints: "Love Points",
    resumeKicker: "Resume",
    resumeTitle: "Li Yongchao",
    resumeLead: "Northeast Normal University, UI/UX design. Internships, school and a way to reach me sit here.",
    videoKicker: "Motion",
    videoTitle: "Things that move",
    videoLead: "The films come later. The directions are already here: generate, cut, judge.",
    stillsKicker: "Stills",
    stillsTitle: "Frames that stay",
    stillsLead: "Interfaces, posters and stills land in these rooms. The names that already exist sit first.",
    y2023t: "School",
    y2023d: "Reserved. Courses, studio or contests come later.",
    y2024t: "Practice",
    y2024d: "Reserved. Independent work and a show that is not here yet.",
    y2025t: "Internship",
    y2025d: "Reserved. Company, team and what was made - after the resume arrives.",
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

const MARKS = {
  signal: { fill: "#ff3d00", ink: "#e82f00" },
  cinder: { fill: "#ff2a1a", ink: "#d61c12" },
  moss: { fill: "#3f7a52", ink: "#245338" },
  lake: { fill: "#2f6aa3", ink: "#1c4a78" },
  iris: { fill: "#6d4ab0", ink: "#4a2f7a" },
  ink: { fill: "#101010", ink: "#101010" }
};

function currentLang() {
  return localStorage.getItem("yone-lang") === "zh" ? "zh" : "en";
}

function applyLang(next) {
  const t = I18N[next];
  document.documentElement.lang = next === "en" ? "en" : "zh-CN";
  document.querySelectorAll("[data-i]").forEach((el) => {
    if (t[el.dataset.i]) el.textContent = t[el.dataset.i];
  });
  document.querySelectorAll("[data-i-aria]").forEach((el) => {
    const key = el.dataset.iAria;
    if (t[key]) el.setAttribute("aria-label", t[key]);
  });
  document.querySelectorAll("[data-zh]").forEach((el) => {
    const copy = next === "en" ? (el.dataset.en || el.dataset.zh) : el.dataset.zh;
    if (el.namespaceURI === "http://www.w3.org/2000/svg") el.textContent = copy;
    else el.innerHTML = copy;
  });
  document.querySelectorAll("[data-lang]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.lang === next));
  });
  localStorage.setItem("yone-lang", next);
  document.dispatchEvent(new Event("yone:lang"));
}

function bindLang() {
  document.querySelectorAll("[data-lang]").forEach((btn) => {
    btn.addEventListener("click", () => applyLang(btn.dataset.lang));
  });
  applyLang(currentLang());
}

function applyMark(id, persist) {
  const next = MARKS[id] ? id : "signal";
  const tone = MARKS[next];
  const root = document.documentElement;
  root.style.setProperty("--mark", tone.fill);
  root.style.setProperty("--mark-ink", tone.ink);
  root.dataset.swatch = next;
  document.querySelectorAll(".mark-menu [data-swatch]").forEach((btn) => {
    btn.setAttribute("aria-selected", String(btn.dataset.swatch === next));
  });
  if (persist !== false) localStorage.setItem("yone-mark", next);
}

function bindMark() {
  const pick = document.querySelector(".mark-pick");
  const btn = pick && pick.querySelector(".mark-btn");
  const menu = pick && pick.querySelector(".mark-menu");
  if (!pick || !btn || !menu) return;

  applyMark(document.documentElement.dataset.swatch || localStorage.getItem("yone-mark") || "signal", false);

  const close = () => {
    menu.hidden = true;
    btn.setAttribute("aria-expanded", "false");
  };

  const open = () => {
    menu.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    const current = menu.querySelector('[aria-selected="true"]') || menu.querySelector("[data-swatch]");
    if (current) current.focus();
  };

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (menu.hidden) open();
    else close();
  });

  menu.addEventListener("click", (e) => {
    const swatch = e.target.closest("[data-swatch]");
    if (!swatch) return;
    applyMark(swatch.dataset.swatch);
    close();
    btn.focus();
  });

  document.addEventListener("click", (e) => {
    if (!menu.hidden && !pick.contains(e.target)) close();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) {
      close();
      btn.focus();
    }
  });
}

function bindRuler() {
  const ruler = document.querySelector('[data-ruler="page"]') || document.querySelector(".ruler:not(.ruler-sub)");
  const needle = ruler && ruler.querySelector(".ruler-needle");
  const rail = ruler && ruler.querySelector(".ruler-rail");
  const room = document.querySelector('[data-ruler="room"]');
  const roomNeedle = room && room.querySelector(".ruler-needle");
  const roomRail = room && room.querySelector(".ruler-rail");
  if (!ruler || !needle || !rail) return;

  const nav = document.querySelector(".jump");
  const jumps = nav ? [...nav.querySelectorAll("a[href^='#']")] : [];
  let marksHost = rail.querySelector(".ruler-marks");
  if (!marksHost) {
    marksHost = document.createElement("div");
    marksHost.className = "ruler-marks";
    rail.appendChild(marksHost);
  }

  const chapters = jumps.map((link) => {
    const id = (link.getAttribute("href") || "").slice(1);
    const el = id ? document.getElementById(id) : null;
    if (!el) return null;
    const mark = document.createElement("i");
    mark.className = "ruler-mark";
    mark.dataset.for = id;
    marksHost.appendChild(mark);
    return { id, el, link, mark };
  }).filter(Boolean).sort((a, b) => a.el.offsetTop - b.el.offsetTop);

  let hot = null;
  if (chapters.length) {
    ruler.classList.add("has-chapters");
    if (nav && !nav.querySelector(".jump-hot")) {
      const tick = document.createElement("i");
      tick.className = "jump-hot";
      tick.setAttribute("aria-hidden", "true");
      nav.prepend(tick);
    }
  } else {
    hot = document.createElement("i");
    hot.className = "ruler-mark is-on";
    marksHost.appendChild(hot);
  }

  const scrollMax = () => document.documentElement.scrollHeight - window.innerHeight;
  const runOf = (host, tip) => Math.max(0, host.clientHeight - tip.offsetHeight);
  let locked = false;
  let lockProgress = 0;
  let lockId = "";

  const placeMarks = () => {
    const max = scrollMax();
    const run = runOf(rail, needle);
    const mid = needle.offsetHeight / 2;
    const minY = mid;
    const maxY = run + mid;
    const minGap = 35;
    const placed = chapters.map((item) => {
      const top = item.el.getBoundingClientRect().top + window.scrollY;
      const p = max > 0 ? Math.min(1, Math.max(0, top / max)) : 0;
      return { item, y: p * run + mid };
    });
    for (let i = 1; i < placed.length; i++) {
      placed[i].y = Math.max(placed[i].y, placed[i - 1].y + minGap);
    }
    if (placed.length && placed[placed.length - 1].y > maxY) {
      placed[placed.length - 1].y = maxY;
      for (let i = placed.length - 2; i >= 0; i--) {
        placed[i].y = Math.min(placed[i].y, placed[i + 1].y - minGap);
      }
    }
    if (placed.length && placed[0].y < minY) {
      placed[0].y = minY;
      for (let i = 1; i < placed.length; i++) {
        placed[i].y = Math.max(placed[i].y, placed[i - 1].y + minGap);
      }
    }
    placed.forEach(({ item, y }) => {
      item.mark.style.top = `${y}px`;
    });
  };

  const placeJump = (link) => {
    if (!nav) return;
    const tick = nav.querySelector(".jump-hot");
    if (!tick) return;
    if (!link) {
      tick.style.width = "0px";
      return;
    }
    const navBox = nav.getBoundingClientRect();
    const box = link.getBoundingClientRect();
    const w = Math.max(6, box.width * 0.2);
    tick.style.width = `${w}px`;
    tick.style.transform = `translateX(${box.left - navBox.left + (box.width - w) / 2}px)`;
  };

  const spy = (progress) => {
    if (chapters.length) {
      const line = window.scrollY + parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar")) + 12;
      let active = null;
      chapters.forEach((item) => {
        if (item.el.getBoundingClientRect().top + window.scrollY <= line) active = item;
      });
      const last = chapters[chapters.length - 1];
      if (last && last.el.getBoundingClientRect().top < window.innerHeight * 0.62) {
        active = last;
      }
      chapters.forEach((item) => {
        const on = item === active;
        item.mark.classList.toggle("is-on", on);
        item.link.classList.toggle("is-on", on);
        if (on) item.link.setAttribute("aria-current", "true");
        else item.link.removeAttribute("aria-current");
      });
      placeJump(active && active.link);
      return;
    }
    if (hot) {
      const step = 35;
      const snapped = Math.round((progress * runOf(rail, needle)) / step) * step;
      hot.style.top = `${snapped}px`;
    }
  };

  const paint = (tip, host, progress) => {
    const y = progress * runOf(host, tip);
    if (hasGsap()) gsap.set(tip, { y });
    else tip.style.transform = `translateY(${y}px)`;
  };

  const apply = (progress) => {
    ruler.style.setProperty("--progress", String(locked ? lockProgress : progress));
    paint(needle, rail, locked ? lockProgress : progress);
    ruler.setAttribute("aria-valuenow", String(Math.round((locked ? lockProgress : progress) * 100)));
    spy(progress);
  };

  const paintRoom = (progress) => {
    if (!room || !roomNeedle || !roomRail) return;
    room.style.setProperty("--progress", String(progress));
    paint(roomNeedle, roomRail, progress);
    room.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
  };

  const sync = () => {
    placeMarks();
    if (locked && lockId) window.yoneRuler.lockTo(lockId);
    else apply(scrollMax() > 0 ? window.scrollY / scrollMax() : 0);
  };

  const roomBeats = room && room.querySelector(".ruler-rail")
    ? (() => {
        let host = room.querySelector(".ruler-beats");
        if (!host) {
          host = document.createElement("div");
          host.className = "ruler-beats";
          room.querySelector(".ruler-rail").appendChild(host);
        }
        return host;
      })()
    : null;

  const placeRoomBeats = (scroller) => {
    if (!roomBeats || !roomRail) return;
    roomBeats.innerHTML = "";
    if (!scroller) return;
    const items = [...scroller.querySelectorAll("[data-beat]")];
    if (!items.length) return;
    const style = getComputedStyle(scroller);
    const overflow = scroller.scrollHeight > scroller.clientHeight + 8 && style.overflowY !== "visible";
    const span = overflow
      ? Math.max(1, scroller.scrollHeight - 48)
      : Math.max(1, document.documentElement.scrollHeight - 48);
    const run = roomRail.clientHeight;
    items.forEach((el) => {
      const top = overflow
        ? el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
        : el.getBoundingClientRect().top + window.scrollY;
      const mark = document.createElement("i");
      mark.className = "ruler-mark";
      mark.style.top = `${Math.min(1, Math.max(0, top / span)) * run}px`;
      roomBeats.appendChild(mark);
    });
  };

  window.yoneRuler = {
    lockTo(id, fallback) {
      lockId = id;
      const item = chapters.find((c) => c.id === id);
      if (item && item.mark.style.top) {
        const run = runOf(rail, needle);
        const mid = needle.offsetHeight / 2;
        const top = parseFloat(item.mark.style.top) || 0;
        lockProgress = run > 0 ? Math.min(1, Math.max(0, (top - mid) / run)) : 0;
      } else if (typeof fallback === "number") {
        lockProgress = Math.min(1, Math.max(0, fallback));
      } else {
        const preset = { about: 0.22, work: 0.48, skills: 0.7, contact: 0.9 };
        lockProgress = preset[id] != null
          ? preset[id]
          : (scrollMax() > 0 ? window.scrollY / scrollMax() : 0);
      }
      locked = true;
      ruler.classList.add("is-locked");
      apply(lockProgress);
    },
    unlock() {
      locked = false;
      lockId = "";
      ruler.classList.remove("is-locked");
      apply(scrollMax() > 0 ? window.scrollY / scrollMax() : 0);
    },
    setRoom(progress, on) {
      document.body.classList.toggle("is-room", on);
      if (room) {
        room.setAttribute("aria-hidden", String(!on));
        paintRoom(on ? progress : 0);
        if (!on) placeRoomBeats(null);
      }
    },
    setRoomBeats(scroller) {
      placeRoomBeats(scroller);
    }
  };

  placeMarks();
  document.addEventListener("yone:lang", () => {
    const on = nav && nav.querySelector("a.is-on");
    placeJump(on);
  });
  window.addEventListener("resize", sync);

  if (hasGsap() && typeof ScrollTrigger !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.addEventListener("refresh", sync);
    ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => apply(self.progress)
    });
    sync();
    return;
  }

  const onScroll = () => {
    const max = scrollMax();
    apply(max > 0 ? window.scrollY / max : 0);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function tickClock() {
  const el = document.querySelector(".clock");
  if (!el) return;
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  el.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  el.dateTime = now.toISOString();
}

function hasGsap() {
  return typeof gsap !== "undefined";
}

function bindOrb() {
  const orb = document.querySelector("[data-orb]");
  const zone = document.querySelector(".hero");
  if (!orb || !zone || !hasGsap() || !finePointer.matches || reduceMotion.matches) return;

  const xTo = gsap.quickTo(orb, "x", { duration: 0.55, ease: "power3.out" });
  const yTo = gsap.quickTo(orb, "y", { duration: 0.55, ease: "power3.out" });

  zone.addEventListener("pointermove", (e) => {
    const box = orb.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    xTo((e.clientX - cx) * 0.18);
    yTo((e.clientY - cy) * 0.18);
  });

  zone.addEventListener("pointerleave", () => {
    xTo(0);
    yTo(0);
  });
}

function bindIndexPreview() {
  const preview = document.querySelector(".index-preview");
  const mark = preview && preview.querySelector("span");
  if (!preview || !mark || !hasGsap() || !finePointer.matches) return;

  const move = (x, y) => {
    gsap.to(preview, { x: x + 28, y: y - 48, duration: 0.4, ease: "power3.out", overwrite: "auto" });
  };

  document.querySelectorAll(".index-row").forEach((row) => {
    row.addEventListener("pointerenter", (e) => {
      mark.textContent = row.dataset.mark || "";
      preview.style.background = row.dataset.tone || "#c9cdc8";
      preview.style.color = row.dataset.tone === "#1a1a1a" ? "#ecece8" : "#101010";
      gsap.killTweensOf(preview);
      gsap.set(preview, { x: e.clientX + 28, y: e.clientY - 48 });
      gsap.to(preview, { autoAlpha: 1, duration: 0.28, ease: "power3.out" });
    });
    row.addEventListener("pointermove", (e) => move(e.clientX, e.clientY));
    row.addEventListener("pointerleave", () => {
      gsap.to(preview, { autoAlpha: 0, duration: 0.22, ease: "power2.out" });
    });
  });
}

function doorName(key) {
  const t = I18N[currentLang()];
  const map = {
    home: t.doorHome,
    about: t.doorAbout,
    work: t.doorWork,
    skills: t.doorSkills,
    contact: t.doorContact,
    resume: t.doorResume,
    video: t.doorVideo,
    stills: t.doorStills,
    film: t.doorFilm,
    mini: t.doorMini,
    motion: t.doorMotion,
    poster: t.doorPoster,
    icons: t.doorIcons,
    micro: t.doorMicro,
    scroll: t.doorScroll,
    thinking: t.doorThinking,
    youcai: t.doorYoucai,
    dahuo: t.doorDahuo,
    combos: t.doorCombos,
    lovePoints: t.doorLovePoints
  };
  return map[key] || t.doorHome;
}

function doorKeyFromHref(href) {
  if (!href) return "home";
  if (href.includes("resume.html")) return "resume";
  if (href.includes("video.html")) return "video";
  if (href.includes("stills.html")) return "stills";
  if (href.includes("thinking.html")) return "thinking";
  const hash = href.includes("#") ? href.slice(href.indexOf("#") + 1) : "";
  if (hash === "about" || hash === "work" || hash === "skills" || hash === "contact") return hash;
  return "home";
}

function ensureCurtain() {
  let el = document.querySelector(".curtain");
  if (el) return el;
  el = document.createElement("div");
  el.className = "curtain";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = "<span class='curtain-name'><b></b></span>";
  document.body.appendChild(el);
  return el;
}

function scrollToId(id) {
  if (!id || id === "top") {
    window.scrollTo(0, 0);
    return;
  }
  const target = document.getElementById(id);
  if (!target) {
    window.scrollTo(0, 0);
    return;
  }
  const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar")) || 48;
  const top = target.getBoundingClientRect().top + window.scrollY - bar;
  window.scrollTo(0, Math.max(0, top));
}

let doorBusy = false;

function hideCurtain(curtain) {
  if (hasGsap()) gsap.set(curtain, { yPercent: 100 });
  else curtain.style.transform = "translateY(100%)";
  curtain.style.pointerEvents = "none";
}

function playDoor({ name, onCovered, skipIn }) {
  const curtain = ensureCurtain();
  const label = curtain.querySelector("b");
  label.textContent = name || doorName("home");

  if (doorBusy && !skipIn) return Promise.resolve();

  if (!hasGsap() || reduceMotion.matches) {
    if (onCovered) onCovered();
    document.documentElement.classList.remove("is-doored");
    hideCurtain(curtain);
    return Promise.resolve();
  }

  doorBusy = true;
  curtain.style.pointerEvents = "auto";
  const nameEl = curtain.querySelector(".curtain-name b");
  const tl = gsap.timeline({
    defaults: { ease: "power4.inOut" },
    onComplete: () => {
      doorBusy = false;
      curtain.style.pointerEvents = "none";
      document.documentElement.classList.remove("is-doored");
    }
  });

  if (skipIn) {
    gsap.set(curtain, { yPercent: 0 });
    gsap.set(nameEl, { yPercent: 0, autoAlpha: 1 });
    if (onCovered) onCovered();
    document.documentElement.classList.remove("is-doored");
    tl.to(nameEl, { yPercent: -18, autoAlpha: 0, duration: 0.28, ease: "power2.in" }, 0.12)
      .to(curtain, { yPercent: -100, duration: 0.62 }, 0.18);
    return tl;
  }

  gsap.set(curtain, { yPercent: 100 });
  gsap.set(nameEl, { yPercent: 28, autoAlpha: 0 });
  tl.to(curtain, { yPercent: 0, duration: 0.62 })
    .to(nameEl, { yPercent: 0, autoAlpha: 1, duration: 0.38, ease: "power3.out" }, "-=0.22")
    .add(() => { if (onCovered) onCovered(); })
    .to(nameEl, { yPercent: -18, autoAlpha: 0, duration: 0.28, ease: "power2.in" }, "+=0.36")
    .to(curtain, { yPercent: -100, duration: 0.62 }, "-=0.08");
  return tl;
}

function sameDocument(href) {
  try {
    const url = new URL(href, window.location.href);
    return url.pathname.replace(/\/$/, "") === window.location.pathname.replace(/\/$/, "");
  } catch (e) {
    return href.startsWith("#");
  }
}

function bindDoor() {
  const curtain = ensureCurtain();
  let pending = null;
  try {
    pending = JSON.parse(sessionStorage.getItem("yone-door") || "null");
    sessionStorage.removeItem("yone-door");
  } catch (e) {
    pending = null;
  }

  if (pending) {
    if (hasGsap() && !reduceMotion.matches) gsap.set(curtain, { yPercent: 0 });
    const label = curtain.querySelector("b");
    if (label) label.textContent = pending.name || doorName(pending.key);
    requestAnimationFrame(() => {
      playDoor({
        name: pending.name || doorName(pending.key),
        skipIn: true,
        onCovered: () => {
          if (pending.hash) scrollToId(pending.hash.replace("#", ""));
        }
      });
    });
  } else {
    hideCurtain(curtain);
    document.documentElement.classList.remove("is-doored");
  }

  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[data-door]");
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target === "_blank") return;
    const href = link.getAttribute("href");
    if (!href) return;
    e.preventDefault();
    const key = link.dataset.door || doorKeyFromHref(href);
    const name = doorName(key);
    const url = new URL(href, window.location.href);
    const hash = url.hash.replace("#", "");

    if (sameDocument(href) && (href.startsWith("#") || url.pathname.replace(/\/$/, "") === window.location.pathname.replace(/\/$/, ""))) {
      playDoor({
        name,
        onCovered: () => scrollToId(hash || "top")
      });
      if (hash) history.replaceState(null, "", `#${hash}`);
      else history.replaceState(null, "", window.location.pathname);
      return;
    }

    try {
      sessionStorage.setItem("yone-door", JSON.stringify({ key, name, hash: url.hash }));
    } catch (err) {}
    playDoor({
      name,
      onCovered: () => { window.location.href = href; }
    });
  });
}

function playWave(el) {
  const fill = el.querySelector(".pulse-fill");
  if (!fill) return Promise.resolve();
  if (!hasGsap() || reduceMotion.matches) {
    el.classList.add("is-wave");
    return Promise.resolve();
  }
  el.classList.add("is-wave");
  gsap.killTweensOf(fill);
  return new Promise((resolve) => {
    gsap.fromTo(fill, { scaleY: 0 }, {
      scaleY: 1,
      duration: 0.42,
      ease: "power3.inOut",
      onComplete: resolve
    });
  });
}

function bindMagnet() {
  if (!hasGsap() || !finePointer.matches || reduceMotion.matches) return;
  document.querySelectorAll("[data-magnet]").forEach((el) => {
    const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3.out" });
    el.addEventListener("pointermove", (e) => {
      const box = el.getBoundingClientRect();
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      xTo(Math.max(-14, Math.min(14, dx * 0.22)));
      yTo(Math.max(-10, Math.min(10, dy * 0.22)));
    });
    el.addEventListener("pointerleave", () => {
      xTo(0);
      yTo(0);
      gsap.to(el, { scale: 1, duration: 0.16, ease: "power2.out", overwrite: "auto" });
    });
    el.addEventListener("pointerdown", () => {
      gsap.to(el, { scale: 0.97, duration: 0.1, ease: "power2.out", overwrite: "auto" });
    });
    el.addEventListener("pointerup", () => {
      gsap.to(el, { scale: 1, duration: 0.16, ease: "power2.out", overwrite: "auto" });
    });
  });

  document.addEventListener("click", (e) => {
    const el = e.target.closest(".pulse");
    if (el) playWave(el);
  });
}

function bindScatter() {
  const layouts = [
    [
      ["2%", "12%", "38%", "54%", "-4deg", "18% 28%"],
      ["36%", "2%", "30%", "46%", "3deg", "52% 16%"],
      ["61%", "34%", "35%", "60%", "-2deg", "82% 54%"],
      ["27%", "58%", "31%", "38%", "5deg", "45% 84%"]
    ],
    [
      ["4%", "36%", "34%", "56%", "3deg", "18% 66%"],
      ["25%", "2%", "35%", "48%", "-5deg", "46% 18%"],
      ["59%", "12%", "37%", "52%", "4deg", "82% 34%"],
      ["43%", "58%", "28%", "38%", "-3deg", "58% 86%"]
    ],
    [
      ["1%", "6%", "32%", "58%", "-3deg", "14% 22%"],
      ["30%", "40%", "31%", "54%", "5deg", "48% 70%"],
      ["60%", "4%", "36%", "48%", "-4deg", "84% 20%"],
      ["65%", "57%", "26%", "37%", "3deg", "78% 88%"]
    ],
    [
      ["3%", "30%", "35%", "60%", "4deg", "20% 62%"],
      ["29%", "1%", "31%", "46%", "-3deg", "48% 18%"],
      ["56%", "32%", "40%", "58%", "3deg", "80% 68%"],
      ["36%", "55%", "27%", "40%", "-5deg", "52% 88%"]
    ]
  ];

  document.querySelectorAll(".folio-row").forEach((row, rowIndex) => {
    const tiles = row.querySelectorAll(".scatter-tile");
    if (!tiles.length) return;
    tiles.forEach((tile, tileIndex) => {
      const [x, y, width, height, rotation, position] = layouts[rowIndex % layouts.length][tileIndex];
      tile.style.setProperty("--sx", x);
      tile.style.setProperty("--sy", y);
      tile.style.setProperty("--sw", width);
      tile.style.setProperty("--sh", height);
      tile.style.setProperty("--sr", rotation);
      tile.style.setProperty("--so", position);
    });

    if (!finePointer.matches) return;
    const show = () => {
      row.classList.add("is-hot");
      if (!hasGsap() || reduceMotion.matches) return;
      gsap.fromTo(tiles, { autoAlpha: 0, scale: 0.86, y: 12 }, {
        autoAlpha: 1,
        scale: 1,
        y: 0,
        duration: 0.42,
        stagger: 0.05,
        ease: "power3.out",
        overwrite: "auto"
      });
    };
    const hide = () => {
      row.classList.remove("is-hot");
      if (!hasGsap() || reduceMotion.matches) return;
      gsap.to(tiles, {
        autoAlpha: 0,
        scale: 0.9,
        y: 8,
        duration: 0.22,
        stagger: 0.03,
        ease: "power2.in",
        overwrite: "auto"
      });
    };
    row.addEventListener("pointerenter", show);
    row.addEventListener("pointerleave", hide);
    row.addEventListener("focus", show);
    row.addEventListener("blur", hide);
  });
}

function bindField() {
  if (document.body.dataset.page !== "home") return;
  if (!finePointer.matches || reduceMotion.matches) return;
  const canvas = document.createElement("canvas");
  canvas.className = "field";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");
  const gap = 13;
  const radius = 96;
  const strength = 18;
  let mx = -9999;
  let my = -9999;
  let tx = -9999;
  let ty = -9999;
  let ink = "16,16,16";

  const readInk = () => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#101010";
    const probe = document.createElement("span");
    probe.style.color = raw;
    document.body.appendChild(probe);
    const rgb = getComputedStyle(probe).color;
    document.body.removeChild(probe);
    const m = rgb.match(/(\d+),\s*(\d+),\s*(\d+)/);
    if (m) ink = `${m[1]},${m[2]},${m[3]}`;
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    canvas.style.width = `${innerWidth}px`;
    canvas.style.height = `${innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  readInk();
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => {
    mx = e.clientX;
    my = e.clientY;
  }, { passive: true });
  document.addEventListener("pointerleave", () => {
    mx = -9999;
    my = -9999;
  });

  const draw = () => {
    tx += (mx - tx) * 0.18;
    ty += (my - ty) * 0.18;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (tx < -500) return;
    const x0 = Math.max(0, tx - radius - gap);
    const y0 = Math.max(0, ty - radius - gap);
    const x1 = Math.min(innerWidth, tx + radius + gap);
    const y1 = Math.min(innerHeight, ty + radius + gap);
    for (let x = Math.floor(x0 / gap) * gap; x <= x1; x += gap) {
      for (let y = Math.floor(y0 / gap) * gap; y <= y1; y += gap) {
        const dx = tx - x;
        const dy = ty - y;
        const d = Math.hypot(dx, dy);
        if (d > radius || d < 0.2) continue;
        const t = 1 - d / radius;
        const pull = t * t * strength;
        const px = x + (dx / d) * pull;
        const py = y + (dy / d) * pull;
        ctx.fillStyle = `rgba(${ink},${0.2 + t * 0.35})`;
        const s = 1.2 + t * 0.9;
        ctx.fillRect(px - s / 2, py - s / 2, s, s);
      }
    }
  };

  if (hasGsap()) gsap.ticker.add(draw);
  else {
    const loop = () => {
      draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

function bindPortrait() {
  const plane = document.querySelector("[data-portrait]");
  if (!plane || !hasGsap() || typeof ScrollTrigger === "undefined" || reduceMotion.matches) return;
  gsap.to(plane, {
    y: 22,
    rotate: 1.2,
    ease: "none",
    scrollTrigger: {
      trigger: ".intro",
      start: "top 80%",
      end: "bottom top",
      scrub: 0.8
    }
  });
}

function bindChamber() {
  const ruler = window.yoneRuler;
  const root = document.getElementById("chamber");
  const pane = root && root.querySelector("[data-chamber-scroll]");
  if (!root || !pane) return;

  const templates = {};
  document.querySelectorAll("template[data-chamber]").forEach((tpl) => {
    templates[tpl.dataset.chamber] = tpl;
  });

  let active = "";
  let chapter = "";
  let lastFocus = null;
  let lastY = 0;

  const progressOf = () => {
    const max = pane.scrollHeight - pane.clientHeight;
    return max > 0 ? pane.scrollTop / max : 0;
  };

  const paint = () => {
    if (!active || !ruler) return;
    ruler.setRoom(progressOf(), true);
  };

  const mount = (id, nextChapter) => {
    const tpl = templates[id];
    if (!tpl) return false;
    lastFocus = document.activeElement;
    lastY = window.scrollY;
    pane.innerHTML = "";
    pane.appendChild(tpl.content.cloneNode(true));
    applyLang(currentLang());
    root.hidden = false;
    root.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-chamber");
    document.body.dataset.room = nextChapter;
    active = id;
    chapter = nextChapter;
    pane.scrollTop = 0;
    if (ruler) {
      ruler.lockTo(nextChapter);
      ruler.setRoom(0, true);
      requestAnimationFrame(() => ruler.setRoomBeats(pane));
    }
    const closeBtn = root.querySelector(".chamber-close");
    if (closeBtn) closeBtn.focus();
    return true;
  };

  const unmount = () => {
    root.hidden = true;
    root.setAttribute("aria-hidden", "true");
    pane.innerHTML = "";
    document.body.classList.remove("is-chamber");
    document.body.removeAttribute("data-room");
    if (ruler) {
      ruler.setRoom(0, false);
      ruler.unlock();
    }
    active = "";
    chapter = "";
    const path = window.location.pathname + window.location.search;
    history.replaceState(null, "", path);
    window.scrollTo(0, lastY);
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
  };

  const open = (id, nextChapter, { skipDoor, name } = {}) => {
    if (!templates[id] || active === id) return;
    const title = name || doorName(id);
    const go = () => mount(id, nextChapter || "work");
    if (skipDoor) {
      go();
      history.replaceState(null, "", `#${nextChapter || "work"}/${id}`);
      return;
    }
    playDoor({
      name: title,
      onCovered: () => {
        go();
        history.replaceState(null, "", `#${nextChapter || "work"}/${id}`);
      }
    });
  };

  const close = ({ skipDoor } = {}) => {
    if (!active) return;
    const title = doorName(chapter || "work");
    if (skipDoor) {
      unmount();
      return;
    }
    playDoor({
      name: title,
      onCovered: unmount
    });
  };

  document.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const closer = e.target.closest(".chamber-close");
    if (closer) {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }
    if (active) {
      const nav = e.target.closest("a[data-door]");
      if (nav && !nav.closest(".chamber")) {
        close({ skipDoor: true });
      }
      return;
    }
    const trigger = e.target.closest("[data-chamber]");
    if (!trigger) return;
    const id = trigger.dataset.chamber;
    if (!templates[id]) return;
    e.preventDefault();
    e.stopPropagation();
    open(id, trigger.dataset.chapter || "work", { name: doorName(trigger.dataset.door || id) });
  }, true);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && active) {
      e.preventDefault();
      close();
      return;
    }
    if (active) return;
    if (e.key !== "Enter" && e.key !== " ") return;
    const trigger = e.target.closest("[data-chamber]");
    if (!trigger || trigger.tagName === "A") return;
    e.preventDefault();
    open(trigger.dataset.chamber, trigger.dataset.chapter || "work", {
      name: doorName(trigger.dataset.door || trigger.dataset.chamber)
    });
  });

  pane.addEventListener("scroll", paint, { passive: true });
  window.addEventListener("resize", () => {
    if (active && ruler) ruler.setRoomBeats(pane);
    paint();
  });

  const boot = location.hash.match(/^#(work|skills)\/([a-z0-9-]+)$/);
  if (boot && templates[boot[2]]) {
    open(boot[2], boot[1], { skipDoor: true, name: doorName(boot[2]) });
  }
}

function bindInnerRoom() {
  const ruler = window.yoneRuler;
  const page = document.body.dataset.page;
  const chapter = { stills: "work", video: "work" }[page];
  if (!ruler || !chapter) return;

  document.body.dataset.room = chapter;
  ruler.lockTo(chapter);
  ruler.setRoom(0, true);
  ruler.setRoomBeats(document.querySelector(".page-inner"));

  const apply = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    ruler.setRoom(max > 0 ? window.scrollY / max : 0, true);
  };

  if (hasGsap() && typeof ScrollTrigger !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => ruler.setRoom(self.progress, true)
    });
    apply();
    return;
  }
  window.addEventListener("scroll", apply, { passive: true });
  apply();
}

function bindPress() {
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-press]");
    if (!el) return;
    el.classList.remove("is-hit");
    void el.offsetWidth;
    el.classList.add("is-hit");
  });
}

function bindCopy() {
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-copy]");
    if (!btn) return;
    const value = btn.dataset.copy || "";
    try {
      await navigator.clipboard.writeText(value);
    } catch (err) {}
    const label = btn.querySelector("[data-i]") || btn.querySelector("span") || btn;
    const prev = label.textContent;
    label.textContent = I18N[currentLang()].copied;
    window.setTimeout(() => {
      label.textContent = I18N[currentLang()].copy || prev;
    }, 1400);
  });
}

function introHome() {
  if (!hasGsap() || reduceMotion.matches) return;
  if (document.documentElement.classList.contains("is-doored")) return;
  const bits = document.querySelectorAll(".hero .role, .hero .name, .orb");
  if (bits.length) {
    gsap.from(bits, {
      y: 24,
      autoAlpha: 0,
      duration: 0.9,
      stagger: 0.08,
      ease: "power3.out"
    });
  }
}

function introInner() {
  const root = document.querySelector(".page-inner");
  if (!root || !hasGsap() || reduceMotion.matches) return;
  const bits = root.querySelectorAll(".kicker, .cv-id, .cv-who, .cv-sec, .time-row, .skill-row, .film, .poster");
  gsap.from(bits, {
    y: 16,
    duration: 0.7,
    stagger: 0.04,
    ease: "power3.out"
  });
}

function scrollHome() {
  if (!hasGsap() || typeof ScrollTrigger === "undefined" || reduceMotion.matches) return;
  gsap.registerPlugin(ScrollTrigger);

  const lines = gsap.utils.toArray(".manifest .line");
  if (lines.length) {
    gsap.set(lines, { opacity: 0.12 });
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: ".manifest",
        start: "top top",
        end: "+=140%",
        pin: true,
        scrub: 0.65
      }
    });
    lines.forEach((line, i) => {
      tl.to(line, { opacity: 1, duration: 1 }, i * 0.85)
        .to(line, { opacity: i === lines.length - 1 ? 1 : 0.14, duration: 1 }, i * 0.85 + 0.95);
    });
  }

  ScrollTrigger.batch(".intro-copy p, .help li, .folio-row, .pulse", {
    start: "top 90%",
    interval: 0.1,
    batchMax: 4,
    onEnter: (batch) => {
      gsap.fromTo(batch, { y: 18, autoAlpha: 0 }, {
        y: 0,
        autoAlpha: 1,
        duration: 0.65,
        stagger: 0.06,
        ease: "power3.out",
        overwrite: true
      });
    }
  });
}

bindLang();
bindMark();
tickClock();
window.setInterval(tickClock, 1000);
bindRuler();
bindDoor();
bindPress();
bindCopy();
bindMagnet();

const page = document.body.dataset.page;
if (page === "home") {
  bindOrb();
  bindIndexPreview();
  bindField();
  bindPortrait();
  bindScatter();
  bindChamber();
  scrollHome();
  introHome();
} else {
  introInner();
  bindInnerRoom();
}

if (typeof ScrollTrigger !== "undefined") {
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
