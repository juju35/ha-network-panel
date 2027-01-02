// The header's scenes, one per tab: a 560 × 80 picture standing on the header's ground, drawn from the figures given
// by header.js. A figure that is missing leaves its object out: the others close up on the right. `c`: the colours of
// nhColors; each scene returns [the width used, its SVG]. Day with a light theme, night with a dark one.
import {
  NH_TONE,
  nhAnim,
  nhCable,
  nhCard,
  nhCloud,
  nhColors,
  nhCurve,
  nhDot,
  nhFill,
  nhGlow,
  nhGrad,
  nhIcon,
  nhId,
  nhImage,
  nhLed,
  nhLine,
  nhMark,
  nhMoon,
  nhRect,
  nhReset,
  nhRing,
  nhShade,
  nhSun,
  nhText,
  nhToggle,
  nhTree,
  nhWaves,
} from "./header-kit.js";
import { networkChassisSvg, networkPortSpot } from "./switch.js";

/** Moves a whole SVG document into a box of the scene (its own viewBox kept). */
const nhFit = (svg, x, y, w, h) =>
  svg.replace(/^<svg\b([^>]*?)viewBox="([^"]+)"[^>]*>/, (_m, attrs, vb) => {
    const cls = attrs.match(/class="([^"]+)"/);
    return `<svg${cls ? ` class="${cls[1]}"` : ""} x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${vb}" preserveAspectRatio="xMidYMid meet">`;
  });

const nhGlobe = (night, x, y, r, on) => {
  const [def, sea] = nhGrad(...(on ? (night ? ["#4f93ea", "#1c4b96"] : ["#7cc0fb", "#2a78d8"]) : night ? ["#66738a", "#3d485b"] : ["#c3ccd8", "#8d9aac"]));
  const land = on ? (night ? "#4bab74" : "#6fd08c") : night ? "#7f8ba0" : "#e4e9ef";
  const clip = nhId();
  return `${def}<defs><clipPath id="${clip}"><circle r="32"/></clipPath></defs><g transform="translate(${x} ${y}) scale(${r / 32})">${nhDot(0, 0, 32, sea)}<g clip-path="url(#${clip})" fill="${land}"><path d="M-30 -14Q-22 -28 -8 -28Q2 -28 -2 -20Q-8 -18 -8 -12Q-14 -8 -18 -2Q-24 -2 -26 -6Z"/><path d="M-14 2Q-4 -2 2 6Q6 12 -2 18Q-6 28 -10 28Q-14 16 -16 10Z"/><path d="M8 -22Q20 -28 30 -14L32 0Q26 4 22 -2Q14 0 10 -6Q4 -12 8 -22Z"/><path d="M12 4Q22 2 24 10Q20 22 14 22Q8 14 12 4Z"/></g><g fill="none" stroke="#fff" stroke-width="1.1" opacity=".5"><ellipse rx="14" ry="32"/><path d="M-32 0H32M-28 -16H28M-28 16H28M0 -32V32"/></g>${nhLine("M-22 -14A26 26 0 0 1 -6 -25", "#fff", 3, 'opacity=".55"')}</g>`;
};

/** The switches (two at most) of a rack, and where each of their ports is. */
const nhSwitches = (switches, models, x, y, w, h, step) =>
  switches
    .slice(0, 2)
    .map((ports, i) => nhFit(networkChassisSvg(ports, `head${i}`, models?.[i]), x, y + i * step, w, h))
    .join("");

// ----- Overview: the house in section, from the mast to the devices -----

const nhOverview = (c, { online, box, switches, models, ap, router, wifi }) => {
  const { night } = c;
  const wall = night ? "#8794ad" : "#fff";
  const steel = night ? "#8ea0c4" : "#6f86ad";
  const rooms = night ? ["#3b3450", "#253c48", "#2c3a5c"] : ["#ffeedd", "#dff3f1", "#e6ebfc"];
  const screen = online ? "#3f8be8" : "#3a4453";
  const [roofDef, roof] = nhGrad(night ? "#b8461c" : "#ff7a3a", night ? "#8a2d0e" : "#e9501c");
  let s = (night ? nhMoon(74, 15, 6.5) : nhSun(74, 17, 8)) + nhAnim("nh-drift", nhCloud(98, 24, 0.6, night)) + nhTree(82, 1.05, night);
  s += nhLine("M14 80L26 14h4l12 66M18 62h20M20 46h16M23 30h10M17 70l19 -8l-15 -16l11 -16M39 70l-19 -8l15 -16l-11 -16", steel, 2.2) + nhDot(28, 11, 4.6, online ? "#2f6fde" : NH_TONE.bad, online ? "" : 'class="nh-blink"');
  if (online) s += [9, 15].map((r, i) => nhAnim(`nh-glow nh-d${i}`, nhLine(`M${28 - r} ${11 - r * 0.55}a${r} ${r} 0 0 0 0 ${r * 1.1}M${28 + r} ${11 - r * 0.55}a${r} ${r} 0 0 1 0 ${r * 1.1}`, "#2f6fde", 2))).join("");
  // Walls, roof and rooms
  s += nhShade(336, 226) + rooms.map((fill, i) => nhRect(120 + i * 144, 20, 144, 60, fill)).join("") + [116, 551].map((x) => nhRect(x, 20, 5, 60, wall)).join("") + [263, 407].map((x) => nhRect(x, 20, 4, 60, wall)).join("");
  s += roofDef + nhFill("M104 21L140 3H532L568 21Z", roof) + nhRect(103, 19.5, 466, 3, night ? "#6e240b" : "#c23c10", 1.5) + nhRect(116, 76.5, 440, 3.5, c.wood2);
  // Living room: the television and the box
  s += nhRect(128, 62, 124, 15, c.wood, 2) + nhLine("M190 64v11", c.wood2) + nhRect(132, 29, 50, 31, c.screen, 2) + nhRect(134.5, 31.5, 45, 26, screen, 1) + nhRect(150, 60, 14, 2, c.screen);
  s += online ? nhFill("M152 37l12 7.5l-12 7.5Z", "#fff", 'opacity=".92"') : nhIcon("wifi_off", 157, 44, 15, "#aab6c6");
  s += nhImage(box, 187, 27, 64, 36) + (box && wifi && online ? nhWaves(219, 36, c.accent, [9, 15], -1, 2) : "");
  // Office: the switches in their rack, a computer without one
  if (switches.length) s += nhRect(274, 28, 124, 49, night ? "#1c2740" : "#53627c", 3) + nhRect(277, 31, 118, 46, night ? "#111a2b" : "#36445c", 2) + nhSwitches(switches, models, 280, switches.length > 1 ? 32.5 : 43, 112, 21, 22.5);
  else s += nhRect(280, 62, 112, 4, c.wood, 2) + nhRect(286, 66, 4, 11, c.wood2) + nhRect(382, 66, 4, 11, c.wood2) + nhRect(312, 32, 48, 27, c.screen, 2) + nhRect(314.5, 34.5, 43, 22, screen, 1) + nhRect(328, 59, 16, 3, c.metal2);
  // Bedroom: the access point on the ceiling (or the router on the desk), a laptop and a phone
  s += nhImage(ap, 452, 8, 62, 33) + (ap && wifi ? nhWaves(483, 25, c.accent, [18, 27], 1, 2) : "");
  s += nhRect(420, 64, 124, 4, c.wood, 2) + nhRect(428, 68, 4, 9, c.wood2) + nhRect(532, 68, 4, 9, c.wood2) + nhRect(431, 45, 32, 18, c.screen, 2) + nhRect(433, 47, 28, 14, online ? "#74b7f5" : "#59667a", 1) + nhFill("M427 62H467L465 65H429Z", c.metal2);
  s += nhRect(522, 43, 13, 21, c.screen, 2.5) + nhRect(524, 45.5, 9, 15, online ? "#8be0b0" : "#59667a", 1) + (ap ? "" : nhImage(router, 468, 28, 50, 37));
  // The cable in the ground, cut between the mast and the house when the internet is down
  const inside = `M108 85H${box ? "219V77M219 85H" : ""}336V77M336 85H483`;
  s += nhRect(28, 82.5, 516, 5, "#000", 2.5, 'opacity=".18"');
  s += online ? nhCable("M28 80V85H108", c.accent, true, 2.6) + nhCable(inside, c.accent, true, 2.6) : nhCable("M28 80V85H88", NH_TONE.bad, false, 2.6) + nhCable(inside, night ? "#7b889e" : "#8c99ab", false, 2.6) + nhMark(98, 74, "bad", "", 8);
  return [568, s];
};

// ----- Internet: the globe, the fibre, the box, the traffic -----

const nhInternet = (c, { online, box, down, up, downCurve, upCurve, uptime }) => {
  let s = (online ? nhGlow(44, 40, 60, 48, "#5aa8ff") : "") + nhShade(44, 28) + nhGlobe(c.night, 44, 41, 36, online);
  const fibre = "M80 60C104 60 104 34 128 34S150 66 178 66";
  s += online
    ? nhLine(fibre, c.night ? "#0b1424" : "#fff", 10) + nhLine(fibre, c.night ? "#33507e" : "#a9c7f3", 7) + nhLine(fibre, c.night ? "#cfe0ff" : "#2f6fde", 2.6, 'class="nh-dash"')
    : nhLine("M80 60C96 60 100 44 110 39M146 53C156 64 166 66 178 66", c.night ? "#5d6b82" : "#aab6c6", 7) + nhAnim("nh-blink", nhFill("M130 29l-7 12h5l-3 11l11 -15h-6l4 -8Z", "#ffd43b", 'stroke="#fff" stroke-width=".8"'));
  s += nhShade(238, 58) + nhImage(box, 176, 13, 126, 68) + (online ? "" : nhMark(296, 26, "bad", "", 9));
  let x = 326;
  if (down || up) {
    const flat = [downCurve, upCurve].every((v) => v.length < 2);
    s += nhCard(c, x, 5, 158, 70, 8, online ? "" : NH_TONE.bad);
    if (flat) s += nhText(x + 79, 35, 17, c.down, `↓ ${down}`, { max: 142, mid: true }) + nhText(x + 79, 60, 17, c.up, `↑ ${up}`, { max: 142, mid: true });
    else {
      s += nhText(x + 10, 21, 11, c.down, `↓ ${down}`, { max: 72 }) + nhText(x + 148, 21, 11, c.up, `↑ ${up}`, { max: 68, end: true }) + nhLine(`M${x + 8} 40h142M${x + 8} 54h142M${x + 8} 68h142`, c.line, 0.7);
      if (downCurve.length > 1) {
        const line = nhCurve(downCurve, x + 9, 29, 140, 38);
        s += nhFill(`${line}V68H${x + 9}Z`, c.down, 'opacity=".18"') + nhLine(line, c.down, 2.2);
      }
      if (upCurve.length > 1) s += nhLine(nhCurve(upCurve, x + 9, 29, 140, 38), c.up, 2.2);
    }
    x += 178;
  }
  if (uptime) {
    s += nhCard(c, x, 11, 56, 62, 6) + nhFill(`M${x} 27V17a6 6 0 0 1 6 -6h44a6 6 0 0 1 6 6V27Z`, online ? NH_TONE.ok : NH_TONE.bad) + nhRect(x + 13, 7, 3.4, 9, c.ink, 1.7) + nhRect(x + 40, 7, 3.4, 9, c.ink, 1.7);
    s += nhText(x + 28, 53, 24, c.ink, uptime.n, { max: 48, mid: true }) + nhText(x + 28, 67, 9.5, c.mute, uptime.unit, { max: 50, mid: true });
    x += 76;
  }
  return [x - 18, s];
};

// ----- Routers: each device on its stand, its figures beside -----

const nhRouters = (c, { gear, stats }) => {
  const shown = gear.slice(0, 3);
  let s = "";
  shown.forEach((g, i) => {
    const x = 60 + i * 128;
    const tone = g.cls === "bad" ? "bad" : g.update ? "warn" : g.cls;
    const alert = tone === "bad" || tone === "warn";
    if (c.night) s += nhGlow(x, 34, 62, 36, "#9fe3ea", 0.4);
    s += nhShade(x, 58) + (g.wireless && g.cls !== "bad" ? nhWaves(x, 24, c.teal, [13, 21], -1, 2.4) : "") + nhImage(g.pic, x - 54, 2, 108, 58);
    s += nhRect(x - 56, 58, 112, 22, c.card, 4, `stroke="${alert ? NH_TONE[tone] : c.edge}" stroke-width="${alert ? 1.8 : 1}"`) + nhLed(x - 47, 69, tone, 3);
    s += nhText(x - 40, 72.8, 10.5, c.ink, g.name, { max: g.clients === null ? 92 : 58 }) + (g.clients === null ? "" : nhIcon("devices", x + 26, 69, 11, c.mute) + nhText(x + 51, 72.6, 10.5, c.mute, g.clients, { max: 22, end: true }));
    if (g.update) s += nhAnim("nh-float", nhMark(x + 40, 20, "warn", "up", 10));
  });
  let w = shown.length * 128 - 8;
  if (stats.length) {
    const x = w + 18;
    const step = 60 / stats.length;
    s += nhCard(c, x, 6, 152, 68);
    stats.forEach(([icon, value, label], i) => {
      const y = 10 + step * (i + 0.5);
      s += nhIcon(icon, x + 16, y, 16, c.teal) + nhRect(x + 30, y - 3.5, 68, 7, c.track, 3.5) + nhRect(x + 30, y - 3.5, Number(((68 * Math.max(0, Math.min(100, value))) / 100).toFixed(1)), 7, value >= 90 ? NH_TONE.bad : c.teal, 3.5) + nhText(x + 145, y + 4, 11, c.ink, label, { max: 42, end: true });
    });
    w = x + 153;
  }
  return [w, s];
};

// ----- Switches: the rack, a patch cord to each port named by the user -----

const NH_CORDS = ["#f59f00", "#2f9e44", "#1c7ed6", "#9c5de0"];

const nhSwitchRack = (c, { switches, models, named, active, total, known }) => {
  const shown = switches.slice(0, 2);
  const two = shown.length > 1;
  const top = two ? [2.5, 40.5] : [21.5];
  let s = nhShade(124, 124) + nhRect(0, 0, 248, 80, c.night ? "#24354a" : "#4a5b74", 4) + nhRect(9, 3, 230, 74, c.night ? "#0e1826" : "#2b394e", 2);
  s += [12, 30, 48, 66].map((y) => nhDot(4.5, y, 1.5, "#0b1420") + nhDot(243.5, y, 1.5, "#0b1420")).join("");
  s += shown.map((ports, i) => nhFit(networkChassisSvg(ports, `head${i}`, models?.[i]), 26, top[i], 196, 37)).join("");
  let x = 268;
  // Four ports at most, those of the switches drawn: the cords run between the rows of cards
  const cords = named.filter((p) => p.sw < shown.length).slice(0, 4);
  if (cords.length) {
    const cards = cords.map((p, i) => {
      const spot = networkPortSpot(shown[p.sw], p.index, models?.[p.sw]);
      const k = Math.min(196 / spot.W, 37 / spot.H);
      const down = p.state === "down";
      return {
        ...p,
        px: 26 + (196 - spot.W * k) / 2 + spot.x * k,
        py: top[p.sw] + (37 - spot.H * k) / 2 + spot.y * k,
        color: down ? NH_TONE.bad : NH_CORDS[i],
        down,
        cx: x + (i % 2) * 74,
        cy: cords.length < 3 ? 40 : i < 2 ? 21 : 60,
      };
    });
    s += cards
      .map((p) => {
        const d = `M${p.px.toFixed(1)} ${(p.py + 5).toFixed(1)}C${p.px.toFixed(1)} ${(p.py + 22).toFixed(1)} ${p.cx - 40} ${p.cy + 17} ${p.cx + 6} ${p.cy + 9}`;
        return nhLine(d, "#0b1420", 5.4, 'opacity=".25"') + nhLine(d, p.color, 3.8, p.down ? 'stroke-dasharray="7 5"' : "") + nhRect(Number((p.px - 3.6).toFixed(1)), Number((p.py - 2).toFixed(1)), 7.2, 9, p.color, 1.5);
      })
      .join("");
    s += cards.map((p) => nhCard(c, p.cx, p.cy - 17, 66, 34, 7, p.down ? NH_TONE.bad : "") + nhIcon(p.icon, p.cx + 33, p.cy - 5, 19, p.down ? NH_TONE.bad : p.color) + nhText(p.cx + 33, p.cy + 13, 9, c.ink, p.title, { max: 60, mid: true }) + nhLed(p.cx + 59, p.cy - 10, p.down ? "bad" : p.state === "up" ? "ok" : "idle")).join("");
    x += cords.length > 1 ? 160 : 86;
  }
  if (known) {
    s += nhCard(c, x, 4, 124, 71, 9) + nhRing(x + 37, 40, 24, (active / total) * 100, cords.some((p) => p.state === "down") ? NH_TONE.bad : NH_TONE.ok, 8, c.track) + nhText(x + 37, 45, 15, c.ink, active, { max: 30, mid: true });
    s += nhText(x + 70, 40, 17, c.ink, `/ ${total}`, { max: 50 }) + nhIcon("port", x + 80, 56, 18, c.mute);
    x += 142;
  }
  return [x - 17, s];
};

// ----- Devices: the kinds of devices found, in colour when one is there, dotted when all are away -----

const NH_DEVICES = {
  tv: [92, 66, (c) => nhRect(2, 14, 88, 53, c.screen, 4) + nhRect(6, 18, 80, 45, c.blue, 2) + nhFill("M6 50L28 34L46 47L62 38L86 54V63H6Z", "#fff", 'opacity=".35"') + nhFill("M39 32l16 9.500l-16 9.500Z", "#fff") + nhRect(39, 67, 14, 8, c.screen) + nhRect(26, 75, 40, 5, c.screen, 2)],
  computer: [72, 46, (c) => nhRect(7, 34, 58, 38, c.screen, 3) + nhRect(10.5, 37.5, 51, 31, c.night ? "#54b58c" : "#7edbb0", 1.5) + [44, 50, 56].map((y, i) => nhRect(16, y, [30, 38, 22][i], 2.8, "#fff", 1.4, 'opacity=".8"')).join("") + nhFill("M0 72H72L68 80H4Z", c.metal2)],
  phone: [30, 58, (c) => nhRect(0, 22, 30, 58, c.screen, 5) + nhRect(2.5, 26, 25, 49, c.night ? "#7f6ce0" : "#9b87f5", 2) + ["#fff", "#ffd43b", "#69db7c", "#ff8787"].map((fill, i) => nhRect(5 + (i % 2) * 12.5, 30 + (i >> 1) * 13, 8, 8, fill, 2)).join("")],
  printer: [68, 50, (c) => nhRect(12, 30, 44, 16, "#fff", 1, `stroke="${c.edge}"`) + nhRect(0, 44, 68, 30, c.body, 5, `stroke="${c.edge}"`) + nhRect(0, 52, 68, 6, c.screen, 0, 'opacity=".85"') + nhRect(12, 58, 44, 20, "#fff", 1, `stroke="${c.edge}"`) + nhLine("M18 65h30M18 70h22", "#8a99ac", 1.8)],
  speaker: [34, 50, (c) => nhFill("M0 38a17 8 0 0 1 34 0V72a17 8 0 0 1 -34 0Z", c.night ? "#6b7990" : "#8b99ad") + `<ellipse cx="17" cy="38" rx="17" ry="8" fill="${c.screen}"/><ellipse class="nh-glow" cx="17" cy="38" rx="10" ry="4" fill="none" stroke="#4dabf7" stroke-width="2"/>` + [50, 57, 64].map((y) => nhLine(`M4 ${y}q13 7 26 0`, "#fff", 1, 'opacity=".35"')).join("")],
  camera: [42, 56, (c) => nhRect(17, 62, 8, 14, c.metal2) + nhRect(7, 75, 28, 5, c.metal2, 2) + nhRect(0, 24, 42, 40, c.body, 12, `stroke="${c.edge}"`) + nhDot(21, 44, 13, c.screen) + nhDot(21, 44, 7.5, "#2f6fde") + nhDot(18.5, 41.5, 2.4, "#fff", 'opacity=".8"')],
  tablet: [38, 50, (c) => nhRect(0, 30, 38, 50, c.screen, 4) + nhRect(3, 34, 32, 42, c.blue, 1.5) + nhFill("M3 62L14 50L22 58L35 46V76H3Z", "#fff", 'opacity=".35"')],
  nas: [44, 54, (c) => nhRect(0, 26, 44, 54, c.night ? "#4a5a74" : "#5b6b84", 5) + [6, 17, 28].map((x) => nhRect(x, 32, 9, 36, c.screen, 2) + nhDot(x + 4.5, 63, 1.6, "#5fe08a")).join("") + nhDot(37, 74, 1.8, "#4dabf7")],
  console: [54, 32, (c) => nhFill("M12 50h30q9 0 11 14q3 16 -6 16q-6 0 -10 -8H17q-4 8 -10 8q-9 0 -6 -16q2 -14 11 -14Z", c.body, `stroke="${c.edge}"`) + nhLine("M10 62h9M14.500 57.500v9", c.screen, 3) + nhDot(39, 58, 2.6, "#ff6b6b") + nhDot(44, 63, 2.6, "#4dabf7")],
  other: [36, 34, (c) => nhRect(0, 48, 36, 32, c.body, 7, `stroke="${c.edge}"`) + nhIcon("wifi", 18, 63, 20, c.accent)],
};

const nhDevices = (c, { kinds, home, total }) => {
  const mat = { ...c, blue: c.night ? "#5aa0ea" : "#6db3f5", body: c.night ? "#c9d3e0" : "#fff" };
  let s = "";
  let x = 0;
  for (const [kind, here] of kinds) {
    const [w, h, draw] = NH_DEVICES[kind];
    if (x + w > 462) continue;
    const body = `<g transform="translate(${x} 0)"${here ? "" : ' opacity=".34"'}>${draw(mat)}</g>`;
    if (here) s += nhShade(x + w / 2, w / 2) + body + nhDot(x + w - 2, 79 - h, 5.6, "#fff") + nhDot(x + w - 2, 79 - h, 4.2, NH_TONE.ok);
    else s += body + nhRect(x - 2, 77 - h, w + 4, h + 2, "none", 6, `stroke="${c.night ? "#c3d3e6" : "#4e6478"}" stroke-width="1.6" stroke-dasharray="4 4"`);
    x += w + 16;
  }
  s += nhCard(c, x, 5, 84, 70, 9) + nhText(x + 42, 45, 32, home ? (c.night ? "#7fdc92" : "#2b8a3e") : c.ink, home, { max: 72, mid: true }) + nhText(x + 42, 64, 12, c.mute, `/ ${total}`, { max: 72, mid: true });
  return [x + 85, s];
};

// ----- Insights: the magnifier over the daily speeds, the devices per network and per access point -----

const NH_SHARES = ["#2f6fde", "#0ca678", "#e8950c", "#8268d8"];

const nhInsights = (c, { bars, networks, points, portDown }) => {
  const soft = c.night ? "#8c7440" : "#f8cf86";
  const top = Math.max(1, ...bars.map((v) => v || 0));
  const clip = nhId();
  let s = nhCard(c, 2, 3, 214, 73) + nhLine("M12 22H206M12 40H206M12 58H206", c.line, 0.7);
  s += bars.map((v, i) => (v ? nhRect(16 + i * 24, Number((70 - (v / top) * 58).toFixed(1)), 14, Number(((v / top) * 58).toFixed(1)), i % 2 ? c.amber : soft, 2.5) : "")).join("");
  // Under the magnifier: the watched port that is down, else the days it covers, larger
  const lens = portDown
    ? nhRect(120, 12, 56, 56, c.night ? "#5a616d" : "#cfd3da") + nhFill("M131 28h10v-7h14v7h10v28h-34Z", NH_TONE.bad, 'class="nh-glow" stroke="#7a1a1d" stroke-width="1.5"') + [0, 1, 2, 3, 4, 5].map((i) => nhRect(136 + i * 4.3, 31, 2.2, 9, "#7a1a1d", 1)).join("")
    : [5, 6].map((d, i) => nhRect(127 + i * 23, Number((68 - ((bars[d] || 0) / top) * 48).toFixed(1)), 19, 60, i ? c.amber : soft, 3)).join("");
  s += nhLine("M168 62L190 78", "#3a2b1a", 9) + nhLine("M168 62L190 78", c.wood, 6) + `<defs><clipPath id="${clip}"><circle cx="148" cy="40" r="27"/></clipPath></defs>` + nhDot(148, 40, 27, c.night ? "#33456a" : "#eef6ff") + `<g clip-path="url(#${clip})">${lens}</g>`;
  s += nhDot(148, 40, 27, "none", `stroke="${c.night ? "#d6dfec" : "#4a5b74"}" stroke-width="5"`) + nhLine("M130 32a20 20 0 0 1 11 -10", "#fff", 3, 'opacity=".8"') + (portDown ? nhMark(172, 16, "warn", "", 8) : "");
  let x = 232;
  const sum = networks.reduce((n, [, v]) => n + v, 0);
  if (sum) {
    const len = 2 * Math.PI * 23;
    let from = 0;
    s += nhCard(c, x, 3, 156, 73);
    networks.slice(0, 4).forEach(([name, v], i) => {
      const y = 39.5 + (i - (Math.min(4, networks.length) - 1) / 2) * 16;
      if (v) s += nhDot(x + 37, 39.5, 23, "none", `stroke="${NH_SHARES[i]}" stroke-width="11" stroke-dasharray="${Math.max(0.5, (len * v) / sum - 1.6).toFixed(1)} ${len.toFixed(1)}" transform="rotate(${(-90 + from * 360).toFixed(1)} ${x + 37} 39.5)"`);
      from += v / sum;
      s += nhRect(x + 74, y - 4.5, 9, 9, NH_SHARES[i], 2.5) + nhText(x + 88, y + 3.8, 10.5, c.ink, name, { max: 40 }) + nhText(x + 149, y + 3.8, 10.5, c.mute, v, { max: 20, end: true });
    });
    s += nhIcon("wifi", x + 37, 38.5, 18, c.ink);
    x += 172;
  }
  if (points.length) {
    const most = Math.max(1, ...points.map((p) => p.count));
    const shown = points.slice(0, 2);
    s += nhCard(c, x, 3, 154, 73);
    shown.forEach((p, i) => {
      const y = shown.length > 1 ? 9 + i * 34 : 26;
      s += nhImage(p.pic, x + 5, y - 4, 48, 30) + nhText(x + 60, y + 9, 10.5, c.ink, p.name, { max: 62 }) + nhText(x + 146, y + 9, 10.5, c.mute, p.count, { max: 22, end: true }) + nhRect(x + 60, y + 15, 86, 7, c.track, 3.5) + nhRect(x + 60, y + 15, Number(((86 * p.count) / most).toFixed(1)), 7, c.amber, 3.5);
    });
    x += 170;
  }
  return [x - 15, s];
};

// ----- Wi-Fi: the access point, a stand per network, the code to share -----

// A decorative code (it opens nothing): the rows of its modules, in hexadecimal
const NH_CODE = ["febf", "8251", "bad7", "ba35", "bad5", "8291", "febf", "00c0", "d75b", "6935", "b6e9", "00b6", "fe5b", "82e5", "ba6e", "feb3"]
  .map((row, y) => [...Number.parseInt(row, 16).toString(2).padStart(16, "0")].map((bit, x) => (bit === "1" ? `M${6 + x * 3.6} ${11 + y * 3.6}h3.7v3.7h-3.7Z` : "")).join(""))
  .join("")
  .replace(/\d+\.\d{3,}/g, (n) => String(Math.round(n * 100) / 100));

const nhWifi = (c, { ap, networks }) => {
  const on = networks.some((n) => n.on);
  let s = nhGlow(70, 44, 84, 50, c.teal, 0.3) + nhShade(70, 54) + (on || !networks.length ? nhWaves(70, 46, c.teal, [18, 29, 40], -1, 4.2) : "") + nhImage(ap, 6, 18, 128, 64);
  const shown = networks.slice(0, 3);
  shown.forEach((n, i) => {
    const x = 152 + i * 86;
    s += nhCard(c, x, 4, 78, 71, 10) + nhDot(x + 23, 25, 15, n.on ? NH_SHARES[i] : c.metal2, n.on ? "" : 'opacity=".55"') + nhIcon(n.on ? "wifi" : "wifi_off", x + 23, 24.5, 19, "#fff") + nhToggle(c, x + 46, 18.5, n.on);
    s += nhText(x + 10, 55, 12.5, n.on ? c.ink : c.mute, n.name, { max: 62 }) + nhText(x + 10, 68, 9.5, c.mute, n.note, { max: 62 });
  });
  const x = 152 + shown.length * 86 + 8;
  s += nhShade(x + 70, 66) + nhCard(c, x, 5, 70, 70, 6) + nhRect(x + 3, 8, 64, 64, "#fff", 3) + `<path transform="translate(${x} 0)" fill="#14202f" d="${NH_CODE}"/>`;
  s += `<g transform="translate(${x + 88} 0) rotate(6 21 42)">${nhRect(0, 5, 42, 75, "#1c2838", 7, c.night ? 'stroke="#7b8ba5" stroke-width="1.5"' : "")}${nhRect(3.5, 11, 35, 62, c.night ? "#24445a" : "#dff4f6", 3)}${nhLine("M8 26v-7h7M34 26v-7h-7M8 44v7h7M34 44v7h-7", c.teal, 2.4)}${nhIcon("qr", 21, 35, 17, c.ink)}${nhAnim("nh-glow", nhLine("M7 35h28", "#ff5c5c", 1.6))}${nhRect(8, 58, 26, 9, NH_TONE.ok, 4.5)}</g>`;
  return [x + 134, s];
};

// ----- DNS: the shield sorts the queries, the ads go to the bin -----

const nhDns = (c, { on, ratio, queries, blocked, ratioText, labels }) => {
  const { night } = c;
  const chip = (x, y, w, text, bad) =>
    nhRect(x + 1, y + 1.5, w, 17, "#0b1d33", 8.5, 'opacity=".14"') +
    nhRect(x, y, w, 17, bad ? (night ? "#5a2830" : "#ffe0e0") : c.card, 8.5, `stroke="${bad ? "#e5484d" : c.edge}" stroke-width="1.2"`) +
    nhDot(x + 9.5, y + 8.5, 4.4, bad ? "#e5484d" : NH_TONE.ok) +
    nhLine(bad ? `M${x + 7.7} ${y + 6.7}l3.6 3.6M${x + 11.3} ${y + 6.7}l-3.6 3.6` : `M${x + 7.3} ${y + 8.6}l1.6 1.7l3 -3.4`, "#fff", 1.3) +
    nhText(x + 17, y + 12.2, 9.5, bad ? (night ? "#ffb9b9" : "#a11d22") : c.ink, text, { max: w - 22 });
  let s = chip(0, 6, 88, "example.org", false) + chip(20, 30, 96, "ads.example.net", true) + chip(4, 54, 92, "example.com", false) + nhAnim("nh-glow", nhLine("M122 22h8M122 38h8M122 58h8M127 18l5 4l-5 4M127 34l5 4l-5 4M127 54l5 4l-5 4", c.violet, 2.2));
  const [def, fill] = nhGrad(...(on ? (night ? ["#8f75ea", "#4c35a0"] : ["#9f83f5", "#5b3cc4"]) : ["#a3adba", "#6f7b8b"]));
  s += (on ? nhGlow(186, 40, 66, 54, "#8f75ea", 0.45) : "") + def + nhFill("M186 1L222 13V38C222 58 206 72 186 80C166 72 150 58 150 38V13Z", fill, 'stroke="#fff" stroke-width="3"') + nhFill("M186 4V76C168 69 153 57 153 38V15Z", "#fff", 'opacity=".16"');
  s += on ? nhIcon("filter", 186, 37, 40, "#fff") : nhLine("M171 23L201 53M201 23L171 53", "#fff", 7);
  const page = (x, h, bar) => nhCard(c, x, 4, 98, h, 5) + nhRect(x, 4, 98, 10, bar, 4) + [0, 1, 2].map((i) => nhDot(x + 6 + i * 6, 9, 1.8, "#fff")).join("");
  if (on) {
    // A clean page, the ad in the bin
    s += nhLine("M226 26H262M256 20l7 6l-7 6", NH_TONE.ok, 3) + nhLine("M222 52Q248 46 262 56", "#e5484d", 3, 'class="nh-dash"') + page(272, 40, c.violet) + nhRect(279, 19, 26, 20, night ? "#4a6f9e" : "#a9cdf5", 2) + [20, 27, 34].map((y, i) => nhRect(310, y, [52, 44, 50][i], 3.4, c.line, 1.7)).join("");
    s += nhFill("M274 56H308L304.5 80H277.5Z", night ? "#6f7d94" : "#7f8da3") + nhLine("M284 61l1.5 14M291 61v14M298 61l-1.5 14", "#fff", 1.6, 'opacity=".5"') + nhRect(271, 52, 40, 5, night ? "#8f9db3" : "#5d6b82", 2.5) + `<g transform="rotate(-10 338 65)">${nhRect(320, 56, 36, 18, "#ffd43b", 3)}${nhIcon("ad", 338, 65, 14, "#7a4b00")}</g>`;
  } else {
    s += nhLine("M226 20H254M248 14l7 6l-7 6", NH_TONE.ok, 3) + nhLine("M226 48H254M248 42l7 6l-7 6", "#e5484d", 3) + page(270, 70, "#8794a6");
    s += [[276, 18, 40, 22, "#ffd43b", "ad"], [321, 20, 40, 24, "#ff8787", "click"], [280, 44, 46, 24, "#74c0fc", "click"], [331, 49, 31, 20, "#ffd43b", "ad"]].map(([x, y, w, h, f, icon]) => nhRect(x, y, w, h, f, 3, 'stroke="#fff"') + nhIcon(icon, x + w / 2, y + h / 2, 15, "#3b2a00")).join("");
  }
  if (ratio === null && queries === null) return [370, s];
  s += nhCard(c, 392, 4, 166, 71, 9) + nhRing(430, 39.5, 25, ratio ?? 0, on ? c.violet : c.line, 8.5, c.track) + nhText(430, 44.5, 14, c.ink, ratioText, { max: 36, mid: true });
  [[blocked, labels[0], 24], [queries, labels[1], 56]].forEach(([value, label, y]) => {
    s += nhText(468, y, 17, c.ink, value ?? "—", { max: 84 }) + nhText(468, y + 12, 9.5, c.mute, label, { max: 84 });
  });
  return [559, s];
};

// ----- Speed: the dial, the rates of the last test, the week -----

const nhSpeed = (c, { share, slow, down, up, ping, week, labels }) => {
  const at = (pct, r) => {
    const a = Math.PI * (1 - pct / 100);
    return [82 + Math.cos(a) * r, 70 - Math.sin(a) * r * 0.83];
  };
  const p = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const arc = (a, b, color) => `<path d="M${p(at(a, 61))}A61 50.6 0 0 1 ${p(at(b, 61))}" fill="none" stroke="${color}" stroke-width="8"/>`;
  let s = nhShade(82, 78) + nhFill("M4 80V70A78 66 0 0 1 160 70V80Z", c.night ? "#223455" : "#fff", `stroke="${c.edge}"`) + nhFill("M10 76V70A72 60 0 0 1 154 70V76Z", c.screen) + arc(1, 30, "#e5484d") + arc(31.5, 60, "#f59f00") + arc(61.5, 99, "#40c057");
  s += Array.from({ length: 11 }, (_, i) => nhLine(`M${p(at(i * 10, 54))}L${p(at(i * 10, 48))}`, "#cfdaea", i % 5 ? 1.3 : 2.4)).join("");
  // The needle: the last test against the plan, or the week's best
  const v = Math.max(2, Math.min(98, share));
  const a = Math.PI * (1 - v / 100);
  const [dx, dy] = [Math.sin(a) * 3.6, Math.cos(a) * 3.6];
  s += nhFill(`M${(82 - dx).toFixed(1)} ${(70 - dy).toFixed(1)}L${p(at(v, 52))}L${(82 + dx).toFixed(1)} ${(70 + dy).toFixed(1)}Z`, "#ff5c5c") + nhDot(82, 70, 8, "#e6ecf4") + nhDot(82, 70, 3.6, "#5d6b82");
  let x = 176;
  for (const [icon, rate, label, color] of [["down", down, labels[0], c.down], ["up", up, labels[1], c.up]]) {
    if (!rate) continue;
    const warn = slow && icon === "down";
    s += nhCard(c, x, 4, 90, 71, 10, warn ? NH_TONE.warn : "") + nhDot(x + 17, 20, 10, warn ? NH_TONE.warn : color) + nhIcon(icon, x + 17, 20, 14, c.night && !warn ? "#14233f" : "#fff") + nhText(x + 31, 23.6, 10, c.mute, label, { max: 54 });
    s += nhText(x + 45, 53, 26, warn ? (c.night ? "#ffc069" : "#b85c00") : c.ink, rate.n, { max: 80, mid: true }) + nhText(x + 45, 67, 9.5, c.mute, rate.unit, { max: 80, mid: true });
    x += 98;
  }
  if (ping !== null) {
    s += nhCard(c, x, 4, 60, 71, 10) + nhIcon("timer", x + 30, 20, 18, c.up) + nhText(x + 30, 53, 26, c.ink, ping, { max: 52, mid: true }) + nhText(x + 30, 67, 9.5, c.mute, "ms", { mid: true });
    x += 68;
  }
  const top = Math.max(0, ...week.map((d) => d.v || 0));
  if (top) {
    s += nhCard(c, x, 4, 112, 71, 10) + nhLine(`M${x + 8} 18H${x + 104}`, c.mute, 1.2, 'stroke-dasharray="3 3"');
    week.forEach((d, i) => {
      const h = Number((((d.v || 0) / top) * 44).toFixed(1));
      const today = i === week.length - 1;
      if (h) s += nhRect(x + 10 + i * 13.6, Number((62 - h).toFixed(1)), 9.5, h, today ? (slow ? NH_TONE.warn : c.down) : c.night ? "#4b679b" : "#a9c6f3", 2);
      s += nhText(x + 14.7 + i * 13.6, 71.5, 7.5, c.mute, d.day, { max: 13, mid: true });
    });
    x += 120;
  }
  return [x - 7, s];
};

// ----- Proxy: the guard's box opens a way to each host, the next certificate to expire -----

const nhProxy = (c, { domain, running, hosts, cert }) => {
  const { night } = c;
  let s = nhCard(c, 0, 12, 108, 62, 6) + nhRect(0, 12, 108, 17, c.violet, 5) + nhRect(0, 22, 108, 7, c.violet) + [0, 1, 2].map((i) => nhDot(9 + i * 7, 20.5, 2.2, "#fff")).join("");
  s += nhRect(9, 35, 90, 15, c.track, 7.5) + nhIcon("lock", 18, 42.3, 10, NH_TONE.ok) + nhText(25, 46, 9.5, c.ink, domain, { max: 70 }) + nhRect(9, 56, 40, 4, c.line, 2) + nhRect(9, 64, 62, 4, c.line, 2) + nhLine("M114 43H136M130 37l7 6l-7 6", c.violet, 3, 'class="nh-glow"');
  const [def, wall] = nhGrad(night ? "#5f6f90" : "#ffffff", night ? "#3d4a66" : "#dcdcf0");
  s += nhShade(176, 32) + def + nhRect(150, 20, 52, 60, wall, 3, `stroke="${c.edge}"`) + nhFill("M142 21L152 6H200L210 21Z", night ? "#7a5fd6" : "#7a57e0") + nhRect(142, 19.5, 68, 3.5, night ? "#5a43a8" : "#5836bb", 1.7) + nhRect(157, 28, 38, 20, night ? "#ffe08a" : "#bfe0fa", 2);
  s += running === false ? nhMark(176, 38, "bad", "", 7) : nhDot(176, 40, 5, "#e8b48a") + nhFill("M166 48q0 -8 10 -8t10 8Z", "#33427a") + nhFill("M169.5 37.5q0 -6 6.5 -6t6.5 6Z", "#33427a") + nhRect(168, 36.4, 16, 2, "#1d2748", 1);
  s += nhDot(176, 64, 10.5, c.violet) + nhIcon("guard", 176, 64, 14, night ? "#231a44" : "#fff");
  const shown = hosts.slice(0, 3);
  shown.forEach((h, i) => {
    const y = 40 + (i - (shown.length - 1) / 2) * 26;
    const bad = h.cls === "bad";
    const color = bad ? NH_TONE.bad : h.cls === "ok" ? c.down : c.mute;
    s += nhLine(`M206 40C228 40 226 ${y} 246 ${y}H${bad ? 258 : 270}`, color, 3, bad ? 'stroke-dasharray="3 5"' : 'class="nh-dash"') + (bad ? nhMark(270, y, "bad", "", 7) : nhFill(`M270 ${y - 5}l8 5l-8 5Z`, color));
    s += nhRect(286, y - 11, 118, 22, c.rack, 4, bad ? `stroke="${NH_TONE.bad}" stroke-width="2"` : "") + nhRect(289, y - 8, 112, 16, c.slot, 2.5) + nhIcon(h.icon, 300, y, 12, bad ? "#ff9a9a" : "#9cc4f5") + nhText(311, y + 3.5, 10, "#e6edf7", h.name, { max: 72 }) + nhLed(393, y, h.cls === "idle" ? "idle" : bad ? "bad" : "ok");
  });
  let w = shown.length ? 405 : 212;
  if (cert) {
    const x = w + 19;
    const tone = cert.soon ? NH_TONE.warn : c.violet;
    s += nhCard(c, x, 4, 134, 70, 5) + nhRect(x + 5, 9, 124, 60, "none", 3, `stroke="${tone}" stroke-width="1.4"`) + nhText(x + 14, 24, 9.5, c.mute, cert.name, { max: 106 }) + nhText(x + 14, 48, 22, cert.soon ? (night ? "#ffc069" : "#b85c00") : c.ink, cert.n, { max: 62 }) + nhText(x + 14, 62, 10, c.mute, cert.unit, { max: 62 });
    s += nhFill(`M${x + 95} 48l-4 23l9 -5l9 5l-4 -23Z`, "#c92a2a") + nhDot(x + 100, 43, 13, "#f5b301") + nhDot(x + 100, 43, 9.4, "#ffd76a") + nhLine(cert.soon ? `M${x + 100} 38v5.500M${x + 100} 47.500v.1` : `M${x + 95} 43.500l3.600 3.600l6.400 -7`, "#8a5a00", 2.6);
    w = x + 135;
  }
  return [w, s];
};

// ----- Monitoring: the radar, the availability of the last 24 hours, the bell -----

const nhMonitor = (c, { rows, down, up, labels }) => {
  let s = nhShade(44, 40) + nhDot(44, 39, 39, c.night ? "#4a5a74" : "#5b6b84") + nhDot(44, 39, 34.5, "#07211a") + [11, 22, 33].map((r) => nhDot(44, 39, r, "none", 'stroke="#2f8f63" stroke-width="1.1" opacity=".8"')).join("") + nhLine("M10 39H78M44 5V73", "#2f8f63", 1, 'opacity=".7"');
  s += `<g class="nh-radar"><path d="M44 39L44 5A34 34 0 0 1 73.4 22Z" fill="#4ade80" opacity=".38"/><path d="M44 39L73.4 22" stroke="#9dffc4" stroke-width="2"/></g>` + [[30, 26], [58, 55], [26, 52]].map(([x, y]) => nhDot(x, y, 3, "#9dffc4")).join("");
  s += down ? nhDot(60, 28, 4.4, "#ff5c5c", 'class="nh-blink"') + nhDot(60, 28, 8.5, "none", 'stroke="#ff5c5c" stroke-width="1.6" class="nh-pulse"') : nhDot(60, 28, 3, "#9dffc4");
  let x = 100;
  if (rows.length) {
    s += nhRect(100, 1, 312, 74, c.night ? "#3b4a63" : "#4c5b73", 6) + nhRect(105, 6, 302, 64, c.screen, 3) + nhRect(236, 75, 40, 5, c.night ? "#3b4a63" : "#4c5b73");
    rows.slice(0, 4).forEach((r, i, shown) => {
      const y = 38 + (i - (shown.length - 1) / 2) * 16;
      s += nhLed(113, y, r.cls, 3) + nhText(121, y + 3.6, 10, "#e3ebf6", r.name, { max: 60 }) + nhText(401, y + 3.6, 10, r.cls === "bad" ? "#ff9a9a" : "#b9c7da", r.pct, { max: 48, end: true });
      s += r.slots.map((v, k) => nhRect(Number((187 + k * 6.8).toFixed(1)), y - 5.5, 5, 11, { up: "#34b86a", down: "#ff5c5c", part: "#ffb020" }[v] || "#46566f", 1.5)).join("");
    });
    x = 432;
  }
  s += nhCard(c, x, 4, 126, 71, 10, down ? NH_TONE.bad : "") + nhAnim(down ? "nh-sway" : "", nhIcon(down ? "ring" : "bell", x + 31, 39, 42, down ? NH_TONE.bad : c.amber)) + (down ? "" : nhMark(x + 46, 24, "ok"));
  s += nhText(x + 90, 44, 27, down ? (c.night ? "#ff9a9a" : "#c92a2a") : c.ink, down || up, { max: 60, mid: true }) + nhText(x + 90, 60, 9.5, c.mute, labels[down ? 1 : 0], { max: 62, mid: true });
  return [x + 127, s];
};

// ----- Settings: the gears, the sources read, the desk and the tools -----

const nhGear = (c, x, y, r, teeth, fill, cls) => {
  const points = Array.from({ length: teeth }, (_, i) => {
    const a = (i / teeth) * 2 * Math.PI;
    const w = Math.PI / teeth;
    return [[-0.95, 0.79], [-0.55, 1], [0.55, 1], [0.95, 0.79]].map(([d, k]) => `${(x + Math.cos(a + d * w) * r * k).toFixed(1)} ${(y + Math.sin(a + d * w) * r * k).toFixed(1)}`).join("L");
  });
  return nhAnim(cls, nhFill(`M${points.join("L")}Z`, fill) + nhDot(x, y, r * 0.5, c.night ? "#1b212b" : "#e4e9f0", 'stroke="#000" stroke-opacity=".18" stroke-width="1.5"'));
};

const nhSettings = (c, { sources }) => {
  let s = nhGear(c, 42, 43, 37, 12, c.night ? "#8b9ab0" : "#6b7c93", "nh-spin") + nhGear(c, 94, 59, 20, 9, c.night ? "#7ea4f2" : "#5b8def", "nh-spin nh-back");
  let x = 128;
  const shown = sources.slice(0, 3);
  if (shown.length) {
    s += nhCard(c, x, 4, 176, 71, 9);
    shown.forEach((source, i) => {
      const y = 39.5 + (i - (shown.length - 1) / 2) * 21.5;
      s += nhIcon("port", x + 17, y, 16, source.on ? c.accent : c.mute) + nhText(x + 32, y + 4, 11.5, c.ink, source.name, { max: 104 }) + nhToggle(c, x + 142, y - 6.5, source.on) + (i ? nhLine(`M${x + 10} ${y - 10.8}h156`, c.line, 0.8) : "");
    });
    x += 192;
  }
  s += nhCard(c, x, 4, 128, 71, 9) + [[22, 30, "#0ca678"], [50, 48, "#e8950c"], [78, 24, "#7a57e0"], [106, 40, "#2f6fde"]].map(([dx, y, fill]) => nhRect(x + dx - 2.5, 13, 5, 53, c.track, 2.5) + nhRect(x + dx - 2.5, y, 5, 66 - y, fill, 2.5) + nhRect(x + dx - 9, y - 5, 18, 10, "#fff", 3, `stroke="${fill}" stroke-width="2"`)).join("");
  x += 144;
  s += nhRect(x, 4, 94, 71, c.wood, 5, `stroke="${c.wood2}" stroke-width="2"`) + Array.from({ length: 28 }, (_, i) => nhDot(Number((x + 9 + (i % 7) * 12.7).toFixed(1)), 14 + Math.floor(i / 7) * 17, 1.3, c.wood2)).join("");
  s += nhRect(x + 16, 10, 11, 28, "#e03131", 4) + nhRect(x + 19, 38, 5, 4, "#8793a5") + nhRect(x + 20.2, 42, 2.6, 24, "#d5dde7", 1) + nhIcon("wrench", x + 62, 40, 56, c.night ? "#c3cfde" : "#e9eef5");
  return [x + 95, s];
};

// ----- the header's pictures -----

const NH_SCENES = { overview: nhOverview, internet: nhInternet, routers: nhRouters, switches: nhSwitchRack, devices: nhDevices, insights: nhInsights, wifi: nhWifi, dns: nhDns, speed: nhSpeed, proxy: nhProxy, monitor: nhMonitor, settings: nhSettings };

/** The tint of each tab's header (the `tone-*` classes of header-css.js). */
export const NETWORK_HEADER_TONE = { overview: "out", internet: "net", speed: "net", routers: "gear", switches: "gear", wifi: "gear", devices: "dev", dns: "safe", proxy: "safe", insights: "eye", monitor: "eye", settings: "set" };

/** The sky's hills (and stars at night) behind the Overview's house, stretched over the whole header. */
export const networkHeaderHills = (night) =>
  `<svg class="hills" viewBox="0 0 900 80" preserveAspectRatio="none" aria-hidden="true">${night ? [[210, 12], [262, 30], [318, 9], [352, 24], [398, 7], [440, 20], [486, 10], [530, 28], [60, 20], [120, 8]].map(([x, y]) => nhDot(x, y, 0.8, "#fff", 'opacity=".8"')).join("") : ""}${nhFill("M0 70Q90 56 190 64T380 54T560 60T900 50V81H0Z", night ? "#214454" : "#bfe3b4")}${nhFill("M0 77Q120 66 260 72T500 66T900 70V81H0Z", night ? "#22503d" : "#8fcb70")}</svg>`;

/**
 * A tab's picture, against the right edge. `data`: the figures of the tab (see header.js); `phase`: the clock in
 * seconds, so the animations go on where they were when the page is drawn again.
 */
export const networkHeaderSvg = (tab, night, data, phase = 0) => {
  nhReset();
  const [width, body] = NH_SCENES[tab](nhColors(night), data);
  return `<svg class="scene" viewBox="0 0 560 80" preserveAspectRatio="xMaxYMax meet" style="--nh-t:-${phase.toFixed(1)}s" aria-hidden="true" focusable="false"><g transform="translate(${(560 - width).toFixed(1)} 0)">${body}</g></svg>`;
};
