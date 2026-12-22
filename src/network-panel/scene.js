// The illustrated banner: a 560 × 90 scene at the right of the top bar, drawn from its bottom right corner. A mast,
// the internet box with its Wi-Fi waves (on when a Wi-Fi network is on), the switches stacked in a small rack, then
// the main router, all linked by a dotted cable on the ground strip. The left of the picture is open sky, under the
// title. Night when Home Assistant's theme is dark (moon and stars), day otherwise (sun and clouds).
import { networkEsc } from "./core.js";
import { networkChassisSvg } from "./switch.js";

export const NETWORK_SCENE = {
  day: { sky: "#E7ECFB", hill1: "#D5DEF6", hill2: "#C9D4F2", floor: "#A9B8DF", mast: "#8EA3D6", link: "#A9B9E6", rack: "#FFFFFF", rackEdge: "#B8C6EA" },
  night: { sky: "#1B1E3A", hill1: "#252A4D", hill2: "#2D3359", floor: "#3A4170", mast: "#5D6BA8", link: "#5D6BA8", rack: "#262B4B", rackEdge: "#4A5488" },
};

/** Moves a whole SVG document into a box of the scene (its own viewBox kept, fitted at the bottom). */
export const networkPlace = (svg, x, y, w, h) =>
  svg.replace(/^<svg\b([^>]*?)viewBox="([^"]+)"[^>]*>/, (_m, attrs, vb) => {
    const cls = attrs.match(/class="([^"]+)"/);
    return `<svg${cls ? ` class="${cls[1]}"` : ""} x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${vb}" preserveAspectRatio="xMidYMax meet">`;
  });

/**
 * The banner picture. `night`: dark theme; `box`: the box picture (data: URI) or ""; `switches`: one list of ports
 * ({ label, state }) per switch (three drawn at most); `router`: the router picture or ""; `wifi`: a Wi-Fi network is
 * on; `online`: the internet link is up (the cable's colour).
 */
export const networkSceneSvg = ({ night, box, switches, router, wifi, online, gatewayFirst = false }) => {
  const c = night ? NETWORK_SCENE.night : NETWORK_SCENE.day;
  let s = `<rect width="560" height="90" fill="${c.sky}"/>`;
  if (night) {
    s += `<g fill="#FFFFFF" opacity=".85">${[
      [40, 18],
      [96, 34],
      [150, 12],
      [230, 26],
      [300, 14],
      [372, 30],
      [440, 10],
      [520, 22],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1"/>`)
      .join("")}</g><circle cx="120" cy="24" r="12" fill="#F4E7C4"/><circle cx="126" cy="19" r="10" fill="${c.sky}"/>`;
  } else {
    s += `<g fill="#FFFFFF" opacity=".9"><path transform="translate(46 24) scale(1)" d="M-34 5Q-28 4 -23 2Q-19 -2 -13 -1Q-9 -6 -4 -5C1 -14 14 -13 18 -5Q24 -6 28 0L41 5Q7 8 -34 5Z"/><path transform="translate(300 30) scale(0.66)" d="M-34 5Q-28 4 -23 2Q-19 -2 -13 -1Q-9 -6 -4 -5C1 -14 14 -13 18 -5Q24 -6 28 0L41 5Q7 8 -34 5Z"/></g><circle cx="120" cy="24" r="20.64" fill="#ffce40" opacity=".17"/><circle cx="120" cy="24" r="12" fill="#ffbe14"/><g transform="translate(120 24) scale(1.2)"><path d="M0 -12v-4M0 12v4M-12 0h-4M12 0h4M-8.5 -8.5l-2.8 -2.8M8.5 -8.5l2.8 -2.8M-8.5 8.5l-2.8 2.8M8.5 8.5l2.8 2.8" fill="none" stroke="#ffb512" stroke-width="2.2" stroke-linecap="round"/><path d="M-7 -3Q-5 -8 1 -8" fill="none" stroke="#fff5bf" stroke-linecap="round" stroke-width="1.5"/></g>`;
  }
  s += `<path d="M0 66 Q140 50 280 62 T560 54 V90 H0Z" fill="${c.hill1}"/><path d="M0 74 Q150 64 300 72 T560 70 V90 H0Z" fill="${c.hill2}"/>`;
  // Mast with its radio light
  s += `<g transform="translate(176 6)"><path d="M14 74 22 10h4l8 64" fill="none" stroke="${c.mast}" stroke-width="2.5"/><path d="M16 56h16M18 40h12M20 26h8M15 73l17 -17 -14 -16 10 -14M33 73L16 56l14 -16 -10 -14" fill="none" stroke="${c.mast}" stroke-width="2"/><path d="M17 3q-5 5 0 10M31 3q5 5 0 10" fill="none" stroke="${c.mast}" stroke-width="1.5"/><circle cx="24" cy="8" r="4" fill="${online ? "#2F6FDE" : "#9AA3AE"}"/></g>`;
  s += `<path d="M216 77H548" stroke="${online ? c.link : "#E5484D"}" stroke-width="2.5" stroke-dasharray="1 6" stroke-linecap="round"/>`;
  // The box and its Wi-Fi waves
  if (box) {
    if (wifi) s += `<g fill="none" stroke="#2F6FDE" stroke-width="2.5" stroke-linecap="round"><path d="M268 38a20 20 0 0 1 28 0" opacity=".55"/><path d="M261 30a30 30 0 0 1 42 0" opacity=".3"/></g>`;
    s += `<image href="${networkEsc(box)}" x="236" y="42" width="92" height="38" preserveAspectRatio="xMidYMax meet"/>`;
  }
  // The switches, stacked in a rack
  const drawn = switches.slice(0, 3);
  if (drawn.length) {
    const x = gatewayFirst ? 446 : 338;
    const h = 15;
    const top = 80 - 6 - drawn.length * (h + 3);
    s += `<rect x="${x}" y="${top - 3}" width="104" height="${80 - top + 3}" rx="3" fill="${c.rack}" stroke="${c.rackEdge}" stroke-width="1.5"/>`;
    drawn.forEach((ports, i) => {
      s += networkPlace(networkChassisSvg(ports, `scene${i}`), x + 4, top + i * (h + 3), 96, h);
    });
  }
  if (router) s += `<image href="${networkEsc(router)}" x="${gatewayFirst ? 338 : 446}" y="26" width="104" height="54" preserveAspectRatio="xMidYMax meet"/>`;
  s += `<rect y="80" width="560" height="10" fill="${c.floor}"/><path d="M0 81H560" stroke="#fff" opacity=".26"/>`;
  return `<svg class="scene" viewBox="0 0 560 90" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">${s}</svg>`;
};
