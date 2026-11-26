const settle = "cubic-bezier(.22, 1, .36, 1)";
const roll = "cubic-bezier(.42, 0, .36, 1)";

function poses(frames) {
  return frames.map(([offset, transform, opacity, easing = settle]) => ({
    offset, transform, opacity, easing,
  }));
}

function drift(distance = 15) {
  return poses([
    [0, "none", .65],
    [.12, "translateY(2px)", .32],
    [.72, `translate(4px, ${-distance}px)`, .06, roll],
    [.84, "translate(-2px, 4px)", 0],
    [1, "none", .65],
  ]);
}

const scenes = {
  "pig-sniff": [1580, {
    head: ["185px 144px", poses([
      [0, "none"], [.17, "translate(-8px, -4px) rotate(-5deg)"], [.31, "translate(-13px, -7px) rotate(-8deg)"],
      [.43, "translate(-8px, -3px) rotate(-3deg)"], [.55, "translate(-15px, -9px) rotate(-8deg)"],
      [.69, "translate(-6px, -3px) rotate(2deg)"], [1, "none"],
    ])],
    snout: ["101px 138px", poses([[0, "none"], [.24, "scale(1.08, .9)"], [.37, "none"], [.5, "scale(1.12, .87)"], [.65, "none"], [1, "none"]])],
    ear: ["145px 87px", poses([[0, "none"], [.3, "rotate(13deg)"], [.48, "rotate(-11deg)"], [.64, "rotate(5deg)"], [.81, "none"]])],
    tail: ["259px 145px", poses([[0, "none"], [.37, "rotate(-16deg)"], [.47, "rotate(14deg)"], [.59, "rotate(-12deg)"], [.72, "none"]])],
    scent: ["85px 105px", poses([[0, "none", .7], [.42, "translate(17px, 5px) scale(.82)", .9], [.69, "translate(24px, 8px) scale(.67)", 0], [.74, "translate(-13px, -4px)", 0], [1, "none", .7]])],
  }],
  "pig-bite": [2100, {
    pig: ["191px 205px", poses([
      [0, "none"], [.13, "scale(1.045, .91)"], [.30, "translate(-8px, -23px) scale(.97, 1.04)", undefined, roll],
      [.43, "translate(-5px, 0) scale(1.06, .9)"], [.52, "translate(-2px, -3px) scale(.99, 1.03)"], [.63, "none"], [1, "none"],
    ])],
    head: ["187px 145px", poses([[0, "none"], [.13, "rotate(4deg)"], [.29, "rotate(14deg)"], [.44, "rotate(-6deg)"], [.63, "rotate(2deg)"], [1, "rotate(-1deg)"]])],
    jaw: ["151px 139px", poses([
      [0, "none"], [.19, "scaleY(.65)"], [.32, "scaleY(1.08)"], [.385, "scaleY(.16)"], [.49, "scaleY(.48)"],
      [.58, "scaleY(.19)"], [.66, "scaleY(.39)"], [.74, "scaleY(.15)"], [.82, "scaleY(.26)"], [1, "scaleY(.11)"],
    ])],
    tail: ["248px 155px", poses([[0, "none"], [.24, "rotate(17deg)"], [.38, "rotate(-14deg)"], [.53, "rotate(9deg)"], [.68, "none"]])],
    morsel: ["103px 56px", poses([
      [0, "none", 1], [.15, "translate(-1px, -5px) rotate(-13deg)", 1, "cubic-bezier(.65, 0, .95, .55)"],
      [.32, "translate(20px, 52px) rotate(46deg)", 1], [.375, "translate(30px, 80px) rotate(73deg) scale(.32)", .95],
      [.40, "translate(33px, 87px) rotate(89deg) scale(.1)", 0], [1, "translate(33px, 87px) scale(.1)", 0],
    ])],
    crumbs: ["103px 80px", poses([[0, "none", 1], [.19, "translate(5px, -9px) scale(.85)", 0], [.36, "translate(24px, 54px) scale(.42)", 0], [.42, "translate(22px, 61px) scale(.8)", .92], [.61, "translate(6px, 66px) scale(1.28)", 0], [1, "none", 0]])],
  }],
  "pig-nap": [3000, {
    belly: ["215px 180px", poses([[0, "none", undefined, roll], [.25, "scale(1.042, 1.09)", undefined, roll], [.52, "none", undefined, roll], [.77, "scale(1.035, 1.075)", undefined, roll], [1, "none"]])],
    head: ["170px 165px", poses([[0, "none"], [.25, "rotate(-2deg)"], [.52, "none", undefined, roll], [.77, "rotate(-1.5deg)", undefined, roll], [1, "none"]])],
    ear: ["169px 129px", poses([[0, "none"], [.21, "rotate(4deg)"], [.37, "rotate(-5deg)"], [.49, "none"], [1, "none"]])],
    "sleep-small": ["122px 107px", poses([[0, "translateY(6px) scale(.6)", 0], [.23, "none", 1], [.52, "translate(3px, -8px)", .6], [.69, "translate(7px, -14px)", 0], [.81, "translateY(4px)", 0], [1, "none", 1]])],
    "sleep-medium": ["139px 84px", poses([[0, "translateY(8px) scale(.6)", 0], [.18, "translateY(8px) scale(.6)", 0], [.48, "none", 1], [.68, "translate(5px, -6px)", .8], [.84, "translate(8px, -11px)", 0], [.9, "none", 0], [1, "none", 1]])],
    "sleep-large": ["165px 57px", poses([[0, "translateY(6px) scale(.55)", 0], [.39, "translateY(6px) scale(.55)", 0], [.71, "none", 1], [.86, "translate(6px, -8px)", .75], [1, "none", 1]])],
  }],
  "person-wave": [1580, {
    "wave-arm": ["247px 157px", poses([[0, "none"], [.13, "rotate(14deg)"], [.28, "rotate(-15deg)"], [.41, "rotate(12deg)"], [.53, "rotate(-11deg)"], [.66, "rotate(7deg)"], [.79, "rotate(-4deg)"], [1, "none"]])],
    "wave-head": ["178px 157px", poses([[0, "none"], [.32, "rotate(4deg)"], [.57, "rotate(-3deg)"], [1, "none"]])],
    eyes: ["170px 96px", poses([[0, "none"], [.69, "none"], [.73, "scaleY(.18)"], [.78, "none"], [1, "none"]])],
    tie: ["173px 167px", poses([[0, "none"], [.35, "rotate(6deg)"], [.58, "rotate(-5deg)"], [.8, "rotate(2deg)"], [1, "none"]])],
    "wave-marks": ["270px 74px", poses([[0, "scale(.82)", .3], [.2, "none", .9], [.34, "translateX(-4px)", .4], [.52, "translateX(4px) scale(1.1)", .9], [.76, "none", .4], [1, "none", 1]])],
  }],
  "person-draw": [1980, {
    "draw-hand": ["128px 161px", poses([[0, "translate(-4px, -4px) rotate(-5deg)"], [.18, "none"], [.36, "translate(6px, 2px) rotate(5deg)"], [.49, "translate(12px, 6px) rotate(7deg)"], [.61, "translate(17px, 1px) rotate(-4deg)"], [.77, "translate(23px, 1px) rotate(5deg)"], [.88, "translate(20px, -6px) rotate(-9deg)"], [1, "none"]])],
    "draw-head": ["205px 130px", poses([[0, "none"], [.34, "translateY(2px) rotate(-3deg)"], [.61, "rotate(1deg)"], [.83, "translateY(-3px) rotate(3deg)"], [1, "none"]])],
    "draw-line": ["0 0", [
      { offset: 0, strokeDasharray: "1 1", strokeDashoffset: "1", opacity: 0 },
      { offset: .18, strokeDasharray: "1 1", strokeDashoffset: "1", opacity: 1 },
      { offset: .45, strokeDasharray: "1 1", strokeDashoffset: ".59", opacity: 1 },
      { offset: .77, strokeDasharray: "1 1", strokeDashoffset: "0", opacity: 1 },
      { offset: 1, strokeDasharray: "1 1", strokeDashoffset: "0", opacity: 1 },
    ]],
    "draw-marks": ["142px 173px", poses([[0, "none", 0], [.22, "none", 0], [.3, "translate(-2px, -4px)", .8], [.44, "none", .2], [.73, "translate(10px, -2px)", .8], [.92, "none", .4], [1, "none", 1]])],
  }],
  "person-bite": [1850, {
    chopsticks: ["263px 164px", poses([[0, "none"], [.21, "rotate(9deg) translate(-4px, -4px)"], [.45, "rotate(15deg) translate(-10px, -8px)"], [.59, "rotate(10deg) translate(-5px, -5px)"], [.8, "rotate(-3deg)"], [1, "none"]])],
    "slurp-head": ["155px 131px", poses([[0, "none"], [.25, "translate(3px, 3px) rotate(3deg)"], [.46, "translate(6px, 4px) rotate(5deg)"], [.61, "translate(-2px, -1px) rotate(-3deg)"], [.74, "translateY(1px)"], [1, "none"]])],
    noodle: ["0 0", [
      { offset: 0, strokeDasharray: "1 1", strokeDashoffset: "0", opacity: 1 },
      { offset: .23, strokeDasharray: "1 1", strokeDashoffset: "0", opacity: 1, easing: "ease-in" },
      { offset: .49, strokeDasharray: "1 1", strokeDashoffset: "1", opacity: 1 },
      { offset: .51, strokeDasharray: "1 1", strokeDashoffset: "1", opacity: 0 },
      { offset: 1, strokeDasharray: "1 1", strokeDashoffset: "1", opacity: 0 },
    ]],
    "slurp-marks": ["198px 119px", poses([[0, "none", .7], [.24, "translate(4px, -2px)", .5], [.37, "translate(-5px, -5px) scale(1.12)", 1], [.61, "translate(-11px, -7px) scale(.88)", 0], [1, "none", 0]])],
  }],
  "food-apple": [1750, {
    apple: ["180px 170px", poses([[0, "none", undefined, roll], [.18, "translateX(-14px) rotate(-15deg)", undefined, roll], [.63, "translateX(30px) rotate(38deg)", undefined, roll], [.82, "translateX(16px) rotate(17deg)"], [1, "translateX(19px) rotate(22deg)"]])],
    leaf: ["177px 82px", poses([[0, "none"], [.16, "rotate(13deg)"], [.37, "rotate(-19deg)"], [.62, "rotate(9deg)"], [.85, "rotate(-5deg)"], [1, "none"]])],
    shadow: ["180px 183px", poses([[0, "none"], [.19, "translateX(-12px) scaleX(.93)"], [.63, "translateX(24px) scaleX(.9)"], [1, "translateX(15px)"]])],
    accents: ["180px 135px", poses([[0, "none", .78], [.24, "translateX(-4px) scale(.92)", .22], [.6, "translateX(13px)", .68], [1, "translateX(14px)", .28]])],
  }],
  "food-dumpling": [1700, {
    dumpling: ["180px 174px", poses([[0, "none"], [.18, "scale(1.08, .83)", undefined, roll], [.35, "translateY(-16px) scale(.97, 1.06)"], [.52, "scale(1.05, .9)"], [.64, "translateY(-3px) scale(.99, 1.03)"], [.82, "none"], [1, "none"]])],
    steam: ["180px 100px", drift(19)],
    accents: ["180px 150px", poses([[0, "none", .65], [.16, "scale(.86)", .14], [.42, "scale(1.1) translateY(-5px)", .83], [.61, "scale(1.14)", .15], [1, "none", .65]])],
  }],
  "food-ramen": [2250, {
    lift: ["215px 99px", poses([[0, "none"], [.12, "translateY(2px) rotate(-2deg)"], [.4, "translate(1px, -18px) rotate(-4deg)", undefined, roll], [.64, "translate(2px, -22px) rotate(-3deg)", undefined, roll], [.86, "translateY(-3px) rotate(2deg)"], [1, "none"]])],
    noodles: ["191px 99px", poses([[0, "none"], [.12, "scaleY(.97)"], [.4, "scaleY(1.37) skewX(-4deg)"], [.64, "scaleY(1.44) skewX(4deg)"], [.87, "scaleY(1.06)"], [1, "none"]])],
    steam: ["156px 115px", drift(25)],
  }],
};

export function playInk(scene, art) {
  const [duration, tracks] = scenes[scene];
  return Object.entries(tracks).map(([part, [origin, frames]]) => {
    const target = art.querySelector(`[data-part="${part}"]`);
    target.style.transformBox = "view-box";
    target.style.transformOrigin = origin;
    return target.animate(frames, { duration, fill: "both" });
  });
}
