const size = 56;
const copy = "h1, h2, h3, h4, h5, h6, p";
const occupied = [
  copy, "a, button:not(.pig-food-spot), input, select, textarea, label, img, svg:not(.pig-food-line), video, figure, dl",
  ".work-track, .work-controls",
  ".hero-scene, .folio-scene, .case-scene, .cv-who, .cv-sec, .lab, .poster, .film, .studio-card, .promo-stage, .practice-module"
].join(", ");

function blankRows(obstacles, left, right, top, bottom) {
  const rows = [];
  for (let y = top; y + size <= bottom; y += 8) {
    let x = left;
    for (const box of obstacles) {
      if (box.bottom <= y || box.top >= y + size || box.right <= x) continue;
      if (box.left - x >= size) rows.push({ y, min: x, max: box.left - size });
      x = Math.max(x, box.right);
    }
    if (right - x >= size) rows.push({ y, min: x, max: right - size });
  }
  return rows;
}

export function placeFoodSpot(area, rowRatio, columnRatio) {
  const bounds = area.getBoundingClientRect();
  const root = document.documentElement;
  const scroller = area.closest("[data-chamber-scroll]");
  const pageTop = bounds.top + (scroller ? scroller.scrollTop : window.scrollY);
  const style = getComputedStyle(root);
  const bar = parseFloat(style.getPropertyValue("--bar")) || 48;
  const rulerEdge = (parseFloat(style.getPropertyValue("--ruler-shift")) || 0) + 22;
  const left = Math.max(8, rulerEdge, bounds.left + 10) - bounds.left;
  const right = Math.min(root.clientWidth - 8, bounds.right - 10) - bounds.left;
  const top = Math.max(10, bar + 10 - pageTop);
  const fold = window.innerHeight - Math.min(bar, pageTop);
  const bottom = Math.min(bounds.height - 10, fold + window.innerHeight * .75);
  if (right - left < size || bottom - top < size) return null;

  const elements = [...area.querySelectorAll(occupied)];
  const close = scroller?.previousElementSibling;
  if (close) elements.push(close);
  const range = document.createRange();
  const obstacles = elements.flatMap((element) => {
    // Measure the rendered lines so the blank part of a text block stays available.
    let rects;
    if (element.matches(copy)) {
      range.selectNodeContents(element);
      rects = range.getClientRects();
    } else {
      rects = [element.getBoundingClientRect()];
    }
    const originY = element === close ? pageTop : bounds.top;
    return [...rects].filter(rect => rect.width && rect.height).map(rect => ({
      left: Math.max(left, rect.left - bounds.left - 8),
      right: Math.min(right, rect.right - bounds.left + 8),
      top: rect.top - originY - 7,
      bottom: rect.bottom - originY + 7
    })).filter(box => box.left < box.right && box.top < bottom && box.bottom > top);
  }).sort((a, b) => a.left - b.left);

  let rows = blankRows(obstacles, left, right, top, Math.min(fold, bottom));
  if (!rows.length) rows = blankRows(obstacles, left, right, top, bottom);
  if (!rows.length) return null;
  const row = rows[Math.floor(rowRatio * rows.length)];
  return { x: row.min + (row.max - row.min) * columnRatio, y: row.y };
}
