(function () {
  var marks = {
    signal: ["#ff3d00", "var(--action-accent)"],
    cinder: ["#ff2a1a", "#d61c12"],
    moss: ["#3f7a52", "#245338"],
    lake: ["#2f6aa3", "#1c4a78"],
    iris: ["#6d4ab0", "#4a2f7a"],
    ink: ["#101010", "#101010"]
  };
  try {
    if (sessionStorage.getItem("yone-door")) document.documentElement.classList.add("is-doored");
  } catch (e) {}
  var id = localStorage.getItem("yone-mark") || "signal";
  var pair = marks[id] || marks.signal;
  var root = document.documentElement;
  root.style.setProperty("--mark", pair[0]);
  root.style.setProperty("--mark-ink", pair[1]);
  root.dataset.swatch = id;
})();
