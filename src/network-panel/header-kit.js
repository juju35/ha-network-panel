// Drawing blocks of the header's scenes (header-scenes.js), as SVG strings: shapes, text kept within its room, cards,
// rings, weather, cables. A scene stands on the ground at y = 80. Text given to nhText is escaped here.
import { networkEsc } from "./core.js";
import { NETWORK_HEADER_ICONS } from "./header-icons.js";

export const NH_TONE = { ok: "#2f9e44", warn: "#f08c00", bad: "#e03131", idle: "#7b8794" };

/** The colours of the scenes' materials, day or night. */
export const nhColors = (night) =>
  night
    ? { night, card: "#2b3850", edge: "#50617f", line: "#61738f", ink: "#dfe7f2", mute: "#a9b7ca", screen: "#0c1420", track: "#1c273a", metal: "#8593a9", metal2: "#5d6b82", wood: "#7a5a3c", wood2: "#533b26", down: "#5fd39b", up: "#7ea4f2", accent: "#7ea4f2", teal: "#6fd3de", violet: "#b7a2f7", amber: "#f2c063", rack: "#33425a", slot: "#1b2638" }
    : { night, card: "#ffffff", edge: "#c5d0dd", line: "#cfd8e3", ink: "#33445c", mute: "#5b6b80", screen: "#1b2738", track: "#e6ebf2", metal: "#e6ebf1", metal2: "#b3bfcd", wood: "#c98f55", wood2: "#9c6a3a", down: "#1e8e5a", up: "#2f6fde", accent: "#2f6fde", teal: "#1590a0", violet: "#6d4bd8", amber: "#e8950c", rack: "#4c607d", slot: "#2a3a52" };

// Gradient and clip ids: numbered within a header (one header on the page), from nhReset
let nhIds = 0;
export const nhReset = () => {
  nhIds = 0;
};
export const nhId = () => `nh${nhIds++}`;

export const nhRect = (x, y, w, h, fill, r = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${r ? ` rx="${r}"` : ""} ${more}/>`;
export const nhDot = (x, y, r, fill, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
export const nhFill = (d, fill, more = "") => `<path d="${d}" fill="${fill}" ${more}/>`;
export const nhLine = (d, stroke, w = 1.4, more = "") => `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const nhAnim = (cls, svg) => `<g class="${cls}">${svg}</g>`;
export const nhIcon = (name, x, y, size, fill) => `<path transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})" d="${NETWORK_HEADER_ICONS[name]}" fill="${fill}"/>`;
export const nhShade = (x, rx) => `<ellipse cx="${x}" cy="80" rx="${rx}" ry="1.8" fill="#0b1d33" opacity=".2"/>`;
/** A light: green, or blinking in the colour of a problem. */
export const nhLed = (x, y, cls, r = 2.6) => nhDot(x, y, r, cls === "ok" ? "#40c057" : NH_TONE[cls], cls === "bad" || cls === "warn" ? 'class="nh-blink"' : "");
export const nhImage = (href, x, y, w, h) => (href ? `<image href="${networkEsc(href)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMax meet"/>` : "");

/** A vertical gradient as [its definition, the fill that uses it]. */
export const nhGrad = (a, b) => {
  const id = nhId();
  return [`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`, `url(#${id})`];
};

export const nhGlow = (x, y, rx, ry, color, opacity = 0.4) => {
  const id = nhId();
  return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`;
};

/** The width of a bold text, estimated (Roboto). */
const nhWidth = (text, size) => [...text].reduce((n, ch) => n + (/[ilj.,'·:|! ’]/.test(ch) ? 0.3 : /[mwMW%]/.test(ch) ? 0.88 : /[A-ZÀ-ÞА-Я]/.test(ch) ? 0.68 : 0.57), 0) * size;

/** A text, escaped; wider than `max`: smaller (down to 80 %), then cut with an ellipsis. */
export const nhText = (x, y, size, fill, value, { max = 0, end = false, mid = false } = {}) => {
  let text = String(value ?? "");
  let s = size;
  if (max && nhWidth(text, s) > max) {
    s = Math.max(size * 0.8, (size * max) / nhWidth(text, size));
    if (nhWidth(text, s) > max) {
      while (text.length > 1 && nhWidth(`${text}…`, s) > max) text = text.slice(0, -1);
      text = `${text.trimEnd()}…`;
    }
  }
  return `<text x="${x}" y="${y}" font-size="${Number(s.toFixed(2))}" font-weight="700" fill="${fill}"${end ? ' text-anchor="end"' : mid ? ' text-anchor="middle"' : ""}>${networkEsc(text)}</text>`;
};

export const nhCard = (c, x, y, w, h, r = 8, tone = "") => nhRect(x + 1, y + 2, w, h, "#0b1d33", r, 'opacity=".12"') + nhRect(x, y, w, h, c.card, r, `stroke="${tone || c.edge}" stroke-width="${tone ? 2 : 1}"`);

export const nhRing = (x, y, r, pct, color, w, track) => {
  const len = 2 * Math.PI * r;
  const arc = (Math.max(0, Math.min(100, pct)) / 100) * len;
  return nhDot(x, y, r, "none", `stroke="${track}" stroke-width="${w}"`) + (arc > 0.5 ? nhDot(x, y, r, "none", `stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${arc.toFixed(1)} ${len.toFixed(1)}" transform="rotate(-90 ${x} ${y})"`) : "");
};

/** A round mark laid on the scene: a tick, an exclamation mark, a cross or an icon. */
export const nhMark = (x, y, cls, icon = "", r = 7) => {
  const sign = { ok: "M-3 .2l2.2 2.3l4.2 -4.8", bad: "M-2.7 -2.7l5.4 5.4M2.7 -2.7l-5.4 5.4" }[cls] || "M0 -3.6V.8M0 3.5v.1";
  return `<g transform="translate(${x} ${y})"><g${cls === "ok" ? "" : ' class="nh-pulse"'}>${nhDot(0, 0, r + 1.6, "#fff")}${nhDot(0, 0, r, NH_TONE[cls])}${icon ? nhIcon(icon, 0, 0, r * 1.4, "#fff") : `<g transform="scale(${(r / 7).toFixed(2)})">${nhLine(sign, "#fff", 1.9)}</g>`}</g></g>`;
};

export const nhToggle = (c, x, y, on) => nhRect(x, y, 24, 13, on ? NH_TONE.ok : c.night ? "#55647c" : "#b7c2cf", 6.5) + nhDot(on ? x + 17.5 : x + 6.5, y + 6.5, 4.8, "#fff");

/** Radio waves above (dir -1) or below (dir 1) a point, one arc per radius. */
export const nhWaves = (x, y, color, radii, dir = -1, w = 2.6) =>
  radii
    .map((r, i) => {
      const k = Number((r * 0.7).toFixed(1));
      return `<g class="nh-glow nh-d${i}">${nhLine(`M${x - k} ${y + dir * k}A${r} ${r} 0 0 ${dir < 0 ? 1 : 0} ${x + k} ${y + dir * k}`, color, w, `opacity="${(1 - i * 0.24).toFixed(2)}"`)}</g>`;
    })
    .join("");

/** A cable with its data moving along it, or still when nothing goes through. */
export const nhCable = (d, color, on, w = 3) => nhLine(d, color, w, 'opacity=".3"') + nhLine(d, color, w, on ? 'class="nh-dash"' : 'stroke-dasharray="3 4"');

export const nhSun = (x, y, r) => nhGlow(x, y, r * 3, r * 3, "#ffdf70", 0.75) + nhDot(x, y, r, "#ffc21f") + nhLine(`M${x - r * 0.55} ${y - r * 0.3}q${r * 0.2} -${r * 0.4} ${r * 0.6} -${r * 0.4}`, "#fff5bf", 1.4);
export const nhMoon = (x, y, r) => nhGlow(x, y, r * 3, r * 3, "#dfe8ff", 0.4) + nhDot(x, y, r, "#f1ecd2") + nhDot(x - 2, y - 1.5, r * 0.24, "#d6cfae") + nhDot(x + 2.2, y + 1.4, r * 0.3, "#d6cfae");

export const nhCloud = (x, y, s, night) => {
  const [def, fill] = nhGrad(night ? "#5a6f92" : "#ffffff", night ? "#36486a" : "#cfe1f2");
  return `<g transform="translate(${x} ${y}) scale(${s})">${def}<path fill="${fill}" d="M-20 7a7 7 0 0 1 2 -14a10 10 0 0 1 12 -8a12 12 0 0 1 21 6a9 9 0 0 1 9 6a5.500 5.500 0 0 1 2 10Z"/></g>`;
};

export const nhTree = (x, s, night) => {
  const [def, fill] = nhGrad(night ? "#3c6b45" : "#a8cf3f", night ? "#234a35" : "#6fae28");
  const crown = [[-8, -22, 8], [8, -21, 8.5], [-4, -31, 9], [6, -32, 8], [0, -24, 9]].map(([cx, cy, r]) => nhDot(cx, cy, r, fill)).join("");
  return `<g transform="translate(${x} 80) scale(${s})">${def}${nhFill("M-1.8 0L-1.2 -17H1.2L1.8 0Z", night ? "#4a3020" : "#6e4027")}${crown}${nhLine("M0 -14V-28M0 -20L-5 -25M0 -22L5 -27", night ? "#4a3020" : "#6e4027", 1.3)}</g>`;
};

/** A line through values (0 to 1) in a box. */
export const nhCurve = (values, x, y, w, h) => values.map((v, i) => `${i ? "L" : "M"}${(x + (i * w) / Math.max(1, values.length - 1)).toFixed(1)} ${(y + h - v * h).toFixed(1)}`).join("");
