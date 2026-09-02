(function () {
  if (typeof gsap === "undefined") return;

  const word = () => (document.documentElement.lang === "en" ? "Feel" : "手感");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const loops = [];

  function charsOf(text) {
    return [...text];
  }

  function mountWipe(stage, text) {
    stage.innerHTML = `<span class="wipe studio-word"><i class="wipe-fill"></i><b></b></span>`;
    const root = stage.querySelector(".wipe");
    const fill = root.querySelector(".wipe-fill");
    const label = root.querySelector("b");
    label.textContent = text;
    if (reduce) return;
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.7 });
    tl.fromTo(fill, { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "power3.inOut" })
      .fromTo(label, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.7, ease: "power3.inOut" }, "<0.04")
      .to(fill, { scaleX: 0, duration: 0.42, ease: "power3.in", transformOrigin: "100% 50%" }, "+=0.85")
      .to(label, { clipPath: "inset(0 0 0 100%)", duration: 0.42, ease: "power3.in" }, "<")
      .set(fill, { transformOrigin: "0% 50%" });
    loops.push(tl);
  }

  function mountRise(stage, text) {
    const root = document.createElement("p");
    root.className = "rise studio-word";
    const bits = charsOf(text).map((ch) => {
      const box = document.createElement("i");
      const glyph = document.createElement("b");
      glyph.textContent = ch === " " ? "\u00A0" : ch;
      box.appendChild(glyph);
      root.appendChild(box);
      return glyph;
    });
    stage.appendChild(root);
    if (reduce) return;
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.75 });
    tl.fromTo(bits, { yPercent: 115 }, { yPercent: 0, duration: 0.72, stagger: 0.06, ease: "power4.out" })
      .to(bits, { yPercent: -115, duration: 0.5, stagger: 0.05, ease: "power3.in" }, "+=0.85");
    loops.push(tl);
  }

  function mountTrack(stage, text) {
    const root = document.createElement("p");
    root.className = "studio-word";
    root.textContent = text;
    stage.appendChild(root);
    if (reduce) return;
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.7 });
    tl.fromTo(root, {
      letterSpacing: "0.42em",
      filter: "blur(14px)",
      opacity: 0.18
    }, {
      letterSpacing: "-0.06em",
      filter: "blur(0px)",
      opacity: 1,
      duration: 0.95,
      ease: "power3.out"
    }).to(root, {
      letterSpacing: "-0.12em",
      filter: "blur(10px)",
      opacity: 0,
      duration: 0.45,
      ease: "power2.in"
    }, "+=0.85");
    loops.push(tl);
  }

  function mountSpin(stage, text) {
    const root = document.createElement("p");
    root.className = "spin studio-word";
    const bits = charsOf(text).map((ch) => {
      const glyph = document.createElement("i");
      glyph.textContent = ch === " " ? "\u00A0" : ch;
      root.appendChild(glyph);
      return glyph;
    });
    stage.appendChild(root);
    if (reduce) return;
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.7 });
    tl.fromTo(bits, { rotateX: 86, opacity: 0 }, {
      rotateX: 0,
      opacity: 1,
      duration: 0.7,
      stagger: 0.07,
      ease: "power3.out"
    }).to(bits, {
      rotateX: -86,
      opacity: 0,
      duration: 0.42,
      stagger: 0.05,
      ease: "power2.in"
    }, "+=0.85");
    loops.push(tl);
  }

  const mounts = { wipe: mountWipe, rise: mountRise, track: mountTrack, spin: mountSpin };

  function paint() {
    loops.splice(0).forEach((tl) => tl.kill());
    document.querySelectorAll("[data-stage]").forEach((stage) => {
      stage.innerHTML = "";
      const kind = stage.dataset.stage;
      if (mounts[kind]) mounts[kind](stage, word());
    });
  }

  const saved = localStorage.getItem("yone-ae");
  document.querySelectorAll("[data-ae]").forEach((card) => {
    if (card.dataset.ae === saved) card.classList.add("is-on");
    card.addEventListener("click", () => {
      document.querySelectorAll("[data-ae]").forEach((el) => el.classList.remove("is-on"));
      card.classList.add("is-on");
      localStorage.setItem("yone-ae", card.dataset.ae);
    });
  });

  document.addEventListener("yone:lang", paint);
  paint();
})();
