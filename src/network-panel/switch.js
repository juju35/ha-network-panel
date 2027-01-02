// Front panel of a switch, drawn as in ha-switch-card (chassisSvg, duplicated): vents and the power light on the left,
// then the ports, up to 12 on one row, beyond that odd ports on top and even ports below. A port is green when its
// link is up, grey when down, light grey when unknown. The panel's stylesheet colours the hs-* classes (day / night).
import { networkEsc } from "./core.js";

export const NETWORK_PORT_COLORS = {
  up: ["#43a047", "#1b5e20"],
  down: ["#9e9e9e", "#555555"],
  unknown: ["#cfd3d8", "#8a9099"],
  alert: ["#e5484d", "#7a1a1d"], // a watched port that is down (the header)
};

/** The link state of a port entity: up, down or unknown. */
export const networkPortState = (st) => {
  if (!st || st.state === "unavailable" || st.state === "unknown") return "unknown";
  if (st.state === "on" || st.state === "connected" || st.state === "up") return "up";
  // SNMP ifOperStatus: 1 up, 2 down, 3 testing… 7 lower layer down; a link speed (10, 100, 1000…): up; 0: down
  const n = Number(st.state);
  if (Number.isFinite(n)) return n === 1 || n >= 10 ? "up" : "down";
  return "down";
};

/**
 * Port entities of a switch whose ports have no device (SNMP sensors set up in YAML): `sensor.<switch name>_port_<n>`
 * (a status or link entity first, then any other), one per port in port order. `states`: hass.states.
 */
export const networkPortsByName = (states, name) => {
  const slug = String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  if (!slug) return [];
  const re = new RegExp(`^(sensor|binary_sensor)\\.${slug}_port_?(\\d{1,2})(_.*)?$`);
  const ports = new Map();
  for (const id of Object.keys(states || {})) {
    const m = re.exec(id);
    if (!m) continue;
    const rank = /status|link|oper|state/.test(m[3] || "") || !m[3] ? 0 : m[1] === "binary_sensor" ? 1 : 2;
    const n = Number(m[2]);
    if (!ports.has(n) || rank < ports.get(n).rank) ports.set(n, { n, entity: id, label: states[id].attributes?.friendly_name || "", rank });
  }
  return [...ports.values()].sort((a, b) => a.n - b.n).map(({ rank, ...p }) => p);
};

/** The front panel's measures: up to 12 ports on one row, beyond that two rows (odd ports on top). */
const networkChassisGrid = (count) => {
  const rows = count > 12 ? 2 : 1;
  const PW = 50;
  const X0 = 176;
  return { rows, PW, X0, W: X0 + Math.ceil(count / rows) * PW + 18, H: rows === 1 ? 112 : 172, rowY: rows === 1 ? [30] : [26, 86] };
};

// Netgear GS308T (S350), as in ha-switch-card (gs308tSvg, duplicated): black chassis, power LED and reset on the left,
// two groups of four ports in a silver bezel, each port with its link LED at the top-left corner.
const NETWORK_GS308T = { W: 748, H: 150, CELL: 62, X0: 150, BEZEL_Y: 38, PORT_Y: 52, PORT_H: 44 };
const networkGs308tX = (i) => NETWORK_GS308T.X0 + i * 70 + (i >= 4 ? 16 : 0);

const networkGs308tSvg = (ports, uid, powerColor) => {
  const g = NETWORK_GS308T;
  const right = networkGs308tX(7) + g.CELL + 8;
  const text = (x, y, size, fill, label, more = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="Arial, Helvetica, sans-serif"${more}>${label}</text>`;
  const mid = ' text-anchor="middle"';
  const bezel = [0, 4].map((i) => `<rect x="${networkGs308tX(i) - 8}" y="${g.BEZEL_Y}" width="288" height="66" rx="3" fill="url(#ng-bezel-${uid})"/>`).join("");
  const slots = Array.from({ length: 8 }, (_, i) => {
    // By its number: some ports may be left out in the switch's integration
    const p = ports.find((port) => Number(port.label) === i + 1);
    const [col, dark] = NETWORK_PORT_COLORS[p?.state] || NETWORK_PORT_COLORS.unknown;
    const x = networkGs308tX(i);
    const y = g.PORT_Y;
    const contacts = Array.from({ length: 8 }, (_c, k) => `<rect x="${x + 16 + k * 4}" y="${y + 16}" width="2" height="12" style="fill:${dark}" opacity="0.8"/>`).join("");
    const glow = p?.state === "up" ? `<rect x="${x + 1}" y="${g.BEZEL_Y + 2}" width="16" height="10" rx="2" style="fill:${col}" opacity="0.3"/>` : "";
    return `<g>${p?.title ? `<title>${networkEsc(p.title)}</title>` : ""}<rect x="${x}" y="${y}" width="${g.CELL}" height="${g.PORT_H}" rx="2" fill="#0d0e10"/><path d="M${x + 6} ${y + 6} h50 v28 h-16 v6 h-18 v-6 h-16 z" style="fill:${col}"/>${contacts}<rect x="${x + 3}" y="${g.BEZEL_Y + 4}" width="12" height="6" rx="1" style="fill:${p?.state === "up" ? col : p?.state === "alert" ? "#2a2b2e" : "#5f6368"}"/>${glow}${text(x + 31, 126, 13, "#d6d6d6", i + 1, mid)}</g>`;
  }).join("");
  return `<svg class="chassis" viewBox="0 0 ${g.W} ${g.H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="ng-body-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2c2f"/><stop offset=".12" stop-color="#1b1c1e"/><stop offset="1" stop-color="#141517"/></linearGradient><linearGradient id="ng-bezel-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4e6e8"/><stop offset="1" stop-color="#a7abb0"/></linearGradient></defs><rect x="18" y="136" width="44" height="10" rx="2" fill="#0b0b0c"/><rect x="${g.W - 62}" y="136" width="44" height="10" rx="2" fill="#0b0b0c"/><rect x="2" y="4" width="${g.W - 4}" height="134" rx="1" fill="url(#ng-body-${uid})"/><rect x="2" y="4" width="${g.W - 4}" height="6" rx="1" fill="#ffffff" opacity="0.07"/>${text(26, 34, 17, "#f2f2f2", "NETGEAR", ' font-weight="700" letter-spacing="1.5"')}${text(44, 48, 9, "#d0d0d0", "S350 Series")}${text((g.X0 + right) / 2, 28, 10, "#e6e6e6", "Green=1000M, Yellow=100M/10M, Blink=ACT", mid)}${text(right, 30, 17, "#f2f2f2", "GS308T", ' font-weight="700" text-anchor="end"')}${text(44, 80, 9, "#d0d0d0", "Power", mid)}<rect x="35" y="88" width="18" height="8" rx="2" fill="#3a3b3e"/><rect x="37" y="90" width="14" height="4" rx="1" style="fill:${powerColor}"/><rect x="31" y="84" width="26" height="16" rx="4" style="fill:${powerColor}" opacity="0.18"/>${text(100, 80, 9, "#d0d0d0", "Reset", mid)}<circle cx="100" cy="92" r="4.5" fill="#0b0b0c" stroke="#3a3b3e" stroke-width="1.5"/>${bezel}${slots}</svg>`;
};

/** Whether the switch has its own drawing: a GS308T, not its PoE version (GS308TP), with no other port than its 8. */
const networkIsGs308t = (model, ports) => /GS308T(?!P)/i.test(model || "") && ports.every((p) => /^[1-8]$/.test(p.label));

/** Where the port of index `i` is on the front panel of `ports` (its centre), with the panel's size. */
export const networkPortSpot = (ports, i, model) => {
  if (networkIsGs308t(model, ports)) return { x: networkGs308tX(Number(ports[i].label) - 1) + 31, y: 74, W: NETWORK_GS308T.W, H: NETWORK_GS308T.H };
  const count = ports.length;
  const { rows, PW, X0, W, H, rowY } = networkChassisGrid(count);
  return { x: X0 + Math.floor(i / rows) * PW + 20, y: rowY[i % rows] + 18, W, H };
};

/**
 * The switch's front panel. `ports`: [{ label, state, title }], `uid` keeps the gradient of several switches apart,
 * `model` its model (one that is drawn gets its own front panel), `powerColor` the power light (green when the switch
 * is reachable).
 */
export const networkChassisSvg = (ports, uid, model = "", powerColor = "#43a047") => {
  if (networkIsGs308t(model, ports)) return networkGs308tSvg(ports, uid, powerColor);
  const list = ports.length ? ports : Array.from({ length: 8 }, (_, i) => ({ label: String(i + 1), state: "unknown" }));
  const { rows, PW, X0, W, H, rowY } = networkChassisGrid(list.length);
  const vents = Array.from({ length: 6 }, (_, i) => `<rect x="${22 + i * 14}" y="${H / 2 - 22}" width="6" height="44" rx="3" class="hs-vent"/>`).join("");
  const slots = list
    .map((p, i) => {
      const [col, dark] = NETWORK_PORT_COLORS[p.state] || NETWORK_PORT_COLORS.unknown;
      const row = rows === 2 ? i % 2 : 0;
      const colIdx = rows === 2 ? Math.floor(i / 2) : i;
      const x = X0 + colIdx * PW;
      const y = rowY[row];
      const contacts = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<rect x="${x + 8 + k * 3.6}" y="${y + 9}" width="1.8" height="7" style="fill:${dark}" opacity="0.75"/>`).join("");
      const labelY = rows === 2 && row === 0 ? y - 6 : y + 52;
      return `<g>${p.title ? `<title>${networkEsc(p.title)}</title>` : ""}<rect x="${x - 2}" y="${y - 2}" width="44" height="40" rx="4" class="hs-slot"/><path d="M${x} ${y + 6} h10 v-6 h20 v6 h10 v28 h-40 z" style="fill:${col}"/>${contacts}<rect x="${x + 4}" y="${y + 26}" width="8" height="4" rx="1" style="fill:${dark}" opacity="0.8"/><rect x="${x + 28}" y="${y + 26}" width="8" height="4" rx="1" style="fill:${dark}" opacity="0.8"/><text x="${x + 20}" y="${labelY}" text-anchor="middle" font-size="11" class="hs-label">${networkEsc(p.label)}</text></g>`;
    })
    .join("");
  return `<svg class="chassis" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="hs-body-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="hs-top"/><stop offset="1" class="hs-bottom"/></linearGradient></defs><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="1" fill="url(#hs-body-${uid})" class="hs-edge" stroke-width="2"/><rect x="6" y="5" width="${W - 12}" height="2" rx="1" fill="#ffffff" opacity="0.08"/>${vents}<circle cx="132" cy="${H / 2 - 6}" r="5" style="fill:${powerColor}"/><circle cx="132" cy="${H / 2 - 6}" r="9" style="fill:${powerColor}" opacity="0.25"/><text x="132" y="${H / 2 + 18}" text-anchor="middle" font-size="10" class="hs-label">PWR</text><rect x="156" y="14" width="1.5" height="${H - 28}" class="hs-divider"/>${slots}</svg>`;
};
