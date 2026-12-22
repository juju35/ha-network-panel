// The <network-panel> element: the banner, the tabs, and the content of the tab shown, rendered as one HTML string
// from the inventory (network_panel/inventory) and the states. Clicks are handled once on the shadow root through
// data-act attributes; the search box keeps its focus across renders.
import {
  NETWORK_PANEL_VERSION,
  NETWORK_TAB_SOURCE,
  NETWORK_TABS,
  networkAgo,
  networkBits,
  networkDuration,
  networkEsc,
  networkLang,
  networkLoadStrings,
  networkNum,
  networkOn,
  networkRate,
  networkT,
  networkUptime,
  networkValue,
  networkWifiOn,
} from "./core.js";
import { NETWORK_DNS_ART } from "./dns-art.js";
import { networkBoxModel, networkBoxPicture, networkRouterPicture } from "./models.js";
import { networkSceneSvg } from "./scene.js";
import { NETWORK_PANEL_STYLE } from "./styles.js";
import { networkPanelFold } from "./fold.js";
import { NETWORK_PHONE_CSS, networkPhoneWatch } from "./phone.js";
import { networkChassisSvg, networkPortState, networkPortsByName } from "./switch.js";

// Material Design icon paths (mdi:lan, refresh, menu, web, chevron)
const NETWORK_ICONS = {
  lan: "M10,2C8.89,2 8,2.89 8,4V7C8,8.11 8.89,9 10,9H11V11H2V13H6V15H5C3.89,15 3,15.89 3,17V20C3,21.11 3.89,22 5,22H9C10.11,22 11,21.11 11,20V17C11,15.89 10.11,15 9,15H8V13H16V15H15C13.89,15 13,15.89 13,17V20C13,21.11 13.89,22 15,22H19C20.11,22 21,21.11 21,20V17C21,15.89 20.11,15 19,15H18V13H22V11H13V9H14C15.11,9 16,8.11 16,7V4C16,2.89 15.11,2 14,2H10M10,4H14V7H10V4M5,17H9V20H5V17M15,17H19V20H15V17Z",
  refresh: "M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z",
  menu: "M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z",
  web: "M16.36,14C16.44,13.34 16.5,12.68 16.5,12C16.5,11.32 16.44,10.66 16.36,10H19.74C19.9,10.64 20,11.31 20,12C20,12.69 19.9,13.36 19.74,14M14.59,19.56C15.19,18.45 15.65,17.25 15.97,16H18.92C17.96,17.65 16.43,18.93 14.59,19.56M14.34,14H9.66C9.56,13.34 9.5,12.68 9.5,12C9.5,11.32 9.56,10.65 9.66,10H14.34C14.43,10.65 14.5,11.32 14.5,12C14.5,12.68 14.43,13.34 14.34,14M12,19.96C11.17,18.76 10.5,17.43 10.09,16H13.91C13.5,17.43 12.83,18.76 12,19.96M8,8H5.08C6.03,6.34 7.57,5.06 9.4,4.44C8.8,5.55 8.35,6.75 8,8M5.08,16H8C8.35,17.25 8.8,18.45 9.4,19.56C7.57,18.93 6.03,17.65 5.08,16M4.26,14C4.1,13.36 4,12.69 4,12C4,11.31 4.1,10.64 4.26,10H7.64C7.56,10.66 7.5,11.32 7.5,12C7.5,12.68 7.56,13.34 7.64,14M12,4.03C12.83,5.23 13.5,6.57 13.91,8H10.09C10.5,6.57 11.17,5.23 12,4.03M18.92,8H15.97C15.65,6.75 15.19,5.55 14.59,4.44C16.43,5.07 17.96,6.34 18.92,8M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z",
};
export const networkIcon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${NETWORK_ICONS[name]}"/></svg>`;

// Display names of the source integrations (Settings tab)
export const NETWORK_SOURCE_NAMES = {
  freebox: "Freebox", livebox: "Livebox", sfr_box: "SFR Box", bbox: "Bbox", fritz: "FRITZ!Box", vodafone_station: "Vodafone Station",
  huawei_lte: "Huawei LTE", starlink: "Starlink", swisscom: "Swisscom Internet-Box", sagemcom_fast: "Sagemcom F@st", zte_hyperbox: "ZTE Hyperbox",
  unifi: "UniFi Network", tplink_omada: "TP-Link Omada", tplink_deco: "TP-Link Deco", opnsense: "OPNsense", pfsense: "pfSense",
  asuswrt: "ASUSWRT", netgear: "NETGEAR", mikrotik: "MikroTik", keenetic_ndms2: "Keenetic", firewalla: "Firewalla", openwrt: "OpenWrt",
  luci: "OpenWrt (LuCI)", ubus: "OpenWrt (ubus)", openwrt_ubus: "OpenWrt (openwrt_ubus)", eero: "eero", glinet: "GL.iNet", unifi_insights: "UniFi Insights", adguard: "AdGuard Home", pi_hole: "Pi-hole", nextdns: "NextDNS",
  speedtestdotnet: "Speedtest.net", speedtestdotcom: "Speedtest.net", fastdotcom: "Fast.com", reverse_proxy: "Reverse Proxy", nginx_proxy_manager: "Nginx Proxy Manager", npm: "Nginx Proxy Manager",
};

const NETWORK_HOST_OK = /^(on|ok|online|up|connected|running|available|true|home)$/i;
const NETWORK_HOST_BAD = /^(off|offline|down|error|disconnected|unavailable|false|problem)$/i;

/** A proxy host's state: ok, bad or idle (a numeric status: 2xx / 3xx ok, others bad). */
export const networkHostState = (st) => {
  if (!st) return "idle";
  const n = Number(st.state);
  if (Number.isFinite(n) && n >= 100 && n < 600) return n < 400 ? "ok" : "bad";
  if (NETWORK_HOST_OK.test(st.state)) return "ok";
  if (NETWORK_HOST_BAD.test(st.state)) return "bad";
  return "idle";
};

/**
 * A proxy host's state from its inventory entry: a problem sensor (Reverse Proxy's upstream check) is bad when on, ok
 * when off and idle (not monitored) otherwise; any other entity reads as networkHostState.
 */
export const networkProxyHostState = (host, st) => {
  if (!host.problem) return networkHostState(st);
  if (st?.state === "on") return "bad";
  return st?.state === "off" ? "ok" : "idle";
};

/** The device trackers of routers (the connected devices), connected first then by name. */
export const networkTrackers = (states) =>
  Object.values(states || {})
    .filter((s) => s.entity_id.startsWith("device_tracker.") && s.attributes?.source_type === "router")
    .sort((a, b) => (a.state === "home") !== (b.state === "home") ? (a.state === "home" ? -1 : 1) : networkName(a).localeCompare(networkName(b)));

/** Whether a link may be opened: http(s) addresses only (a device's configuration URL can be anything). */
export const networkHttp = (url) => /^https?:\/\//i.test(String(url || ""));

/* Optional identity enrichment, set in the integration's options and empty by default: `aliases` maps an entity id,
 * IP address or host name to a label, two sensors list the DHCP leases and the static reservations (a `rows`, `leases`
 * or `reservations` attribute, as a Kea or REST sensor can), and `vlan_map` maps IPv4 CIDRs to labels. Without them,
 * names and addresses stay as the trackers give them. */
const networkSettings = (panel) => panel?._inv?.settings || {};

// The fields a lease or reservation row may give its MAC address, IP address, host name and vendor in
const NETWORK_MAC_FIELDS = ["hwaddr", "hw_address", "mac", "mac_address"];
const NETWORK_IP_FIELDS = ["address", "ip_address", "ip"];
const NETWORK_HOST_FIELDS = ["hostname", "host_name", "name"];

/** A MAC address reduced to its hex digits, lower case ("" when there is none). */
export const networkMacKey = (mac) =>
  String(mac || "")
    .toLowerCase()
    .replace(/[^0-9a-f]/g, "");

const networkField = (row, fields) => {
  for (const f of fields) if (row[f] !== undefined && row[f] !== null && String(row[f]).trim()) return String(row[f]).trim();
  return null;
};

/** The vendor of a lease row: a text, or the name in an object (Kea's mac_info). */
const networkRowVendor = (row) => {
  const info = row.mac_info ?? row.vendor ?? row.manufacturer;
  if (typeof info === "string") return info.trim() || null;
  if (info && typeof info === "object") return info.vendor || info.company || info.manufacturer || info.name || null;
  return null;
};

/** The rows of a lease or reservation sensor (an empty list without one). */
const networkRows = (st) => {
  const a = st?.attributes || {};
  const rows = [a.rows, a.leases, a.reservations].find(Array.isArray) || [];
  return rows.filter((r) => r && typeof r === "object");
};

/** The leases and reservations indexed by MAC, built again only when one of the two sensors changes. */
export const networkLeases = (panel) => {
  const set = networkSettings(panel);
  const states = panel?._hass?.states || {};
  const leases = states[set.leases_sensor];
  const reservations = states[set.reservations_sensor];
  const key = `${set.leases_sensor || ""}:${leases?.last_updated || ""}|${set.reservations_sensor || ""}:${reservations?.last_updated || ""}`;
  if (panel?._leaseIndex?.key === key) return panel._leaseIndex;
  const byMac = new Map();
  const put = (row, reserved) => {
    const mac = networkMacKey(networkField(row, NETWORK_MAC_FIELDS));
    if (!mac) return;
    const cur = byMac.get(mac) || { ip: null, hostname: null, vendor: null, reserved: false };
    // The lease (the address in use) comes first, a reservation only fills what it misses
    cur.ip ||= networkField(row, NETWORK_IP_FIELDS);
    cur.hostname ||= networkField(row, NETWORK_HOST_FIELDS)?.replace(/\.$/, "") || null;
    cur.vendor ||= networkRowVendor(row);
    cur.reserved ||= reserved;
    byMac.set(mac, cur);
  };
  for (const row of networkRows(leases)) put(row, false);
  for (const row of networkRows(reservations)) put(row, true);
  const index = { key, byMac, leases: !!set.leases_sensor, reservations: !!set.reservations_sensor };
  if (panel) panel._leaseIndex = index;
  return index;
};

/** The lease / reservation of a MAC address, or null. */
export const networkLease = (panel, mac) => networkLeases(panel).byMac.get(networkMacKey(mac)) || null;

/** A label from the configured aliases, for the first of the keys that has one. */
const networkAliasOf = (panel, keys) => {
  const map = networkSettings(panel).aliases;
  if (!map || typeof map !== "object" || Array.isArray(map)) return null;
  for (const key of keys) if (key && typeof map[key] === "string" && map[key].trim()) return map[key].trim();
  return null;
};

// A name that is only an address (a MAC or an IPv4) says nothing: the host name is shown instead
const NETWORK_ADDRESS_NAME = /^(?:(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}|[0-9a-f]{12}|\d{1,3}(?:\.\d{1,3}){3})$/i;

/** The name of an entity: an alias, else its friendly name (a host name when that is only an address), else its object id. */
export const networkName = (st, panel) => {
  const a = st?.attributes || {};
  const name = a.friendly_name || st?.entity_id?.split(".")[1] || "";
  const alias = networkAliasOf(panel, [st?.entity_id, a.ip, a.ip_address, a.host_name, a.hostname, name]);
  if (alias) return alias;
  if (!NETWORK_ADDRESS_NAME.test(name.replace(/_/g, ":"))) return name;
  return String((a.mac && networkLease(panel, a.mac)?.hostname) || a.host_name || a.hostname || name).replace(/\.$/, "");
};

/** A tracker's IP address: its lease's, else its own attribute, else "-". */
export const networkHostIp = (st, panel) => {
  const a = st?.attributes || {};
  const lease = a.mac ? networkLease(panel, a.mac) : null;
  const ip = lease?.ip || a.ip || a.ip_address;
  return ip && ip !== "Unknown IP" ? String(ip) : "-";
};

const networkIpv4 = (text) => {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(text || "").trim());
  if (!m || m.slice(1).some((p) => Number(p) > 255)) return null;
  return m.slice(1).reduce((n, p) => n * 256 + Number(p), 0) >>> 0;
};

/** The label of the configured CIDR that contains an IPv4 address (the longest prefix), or null. */
export const networkVlanOf = (ip, map) => {
  const addr = networkIpv4(ip);
  if (addr === null || !map || typeof map !== "object" || Array.isArray(map)) return null;
  let best = null;
  for (const [cidr, label] of Object.entries(map)) {
    const [net, bits] = String(cidr).split("/");
    const base = networkIpv4(net);
    const prefix = bits === undefined ? 32 : Number(bits);
    if (base === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32 || typeof label !== "string" || !label.trim()) continue;
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    if ((addr & mask) >>> 0 === (base & mask) >>> 0 && (!best || prefix > best.prefix)) best = { prefix, label: label.trim() };
  }
  return best?.label ?? null;
};

/** A counter as text: a byte unit in base 1024 (KiB, MiB, GiB; 2 / 1 / 0 decimals), any other unit kept as it is. */
export const networkBytes = (lang, value, unit = "") => {
  const n = typeof value === "number" ? value : Number.parseFloat(value);
  if (!Number.isFinite(n)) return "";
  const u = String(unit || "").trim();
  if (!/^(?:B|bytes?|octets?)$/i.test(u)) return `${networkNum(lang, n)} ${u}`.trim();
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  let v = n;
  let i = 0;
  while (Math.abs(v) >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${networkNum(lang, v, i === 0 ? 0 : Math.abs(v) < 10 ? 2 : Math.abs(v) < 100 ? 1 : 0)} ${units[i]}`;
};

/** Daily peaks of a history ([{ t, v }]) over the last `days` days, oldest first (null for a day without value). */
export const networkDailyPeaks = (points, days, now = Date.now()) => {
  const out = Array.from({ length: days }, () => null);
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  for (const p of points) {
    const i = days - 1 - Math.floor((end.getTime() - p.t) / 86400000);
    if (i >= 0 && i < days && (out[i] === null || p.v > out[i])) out[i] = p.v;
  }
  return out;
};

// Insights and UniFi Network can register the same hardware under different HA ids.
// Match only unique hardware addresses, and keep opaque graph ids local to each site.
export function networkTopology(inv, devices, snapshots) {
  const gear = [...inv.switches, ...inv.routers].filter(d => ["unifi", "unifi_insights"].includes(d.platform));
  const macs = id => (devices?.[id]?.connections || []).filter(([type]) => type === "mac")
    .map(([, value]) => value.toLowerCase().replace(/[:-]/g, "")).filter(m => /^[0-9a-f]{12}$/.test(m));
  const index = new Map();
  for (const d of gear) for (const mac of macs(d.id)) index.set(mac, index.has(mac) ? null : d);
  const parents = new Map(), gateways = new Set();
  for (const site of snapshots) {
    if (site.status === "unavailable") continue;
    const local = new Map();
    for (const n of site.nodes || []) {
      if (!n.ha_device_id || ["client", "wan"].includes(n.kind)) continue;
      const matches = new Set(macs(n.ha_device_id).map(m => index.get(m)).filter(Boolean));
      const d = gear.find(d => d.id === n.ha_device_id) || (matches.size === 1 && [...matches][0]);
      if (!d) continue;
      local.set(n.id, d);
      if (n.kind === "gateway") gateways.add(d);
    }
    for (const edge of site.edges || []) {
      const child = local.get(edge.source), parent = local.get(edge.target);
      if (!child || !parent || child === parent || gateways.has(child)) continue;
      parents.set(child, parents.has(child) && parents.get(child) !== parent ? null : parent);
    }
  }
  for (const [child, parent] of parents) {
    const seen = new Set([child]);
    let p = parent;
    while (p && !seen.has(p)) { seen.add(p); p = parents.get(p); }
    if (p || !parent || gateways.has(child)) parents.delete(child);
  }
  if (!parents.size) return null;
  const children = new Map();
  for (const [child, parent] of parents) {
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(child);
  }
  const gateway = [...gateways].find(d => children.has(d));
  return { gateway, children, parents };
}

export class NetworkPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._inv = null;
    this._err = null;
    this._strings = null;
    this._lang = "en";
    this._tab = "overview";
    this._filter = "home";
    this._search = "";
    this._ask = null;
    this._history = null;
    this._sig = "";
    this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
    this.shadowRoot.addEventListener("input", (ev) => this._onInput(ev));
    this.shadowRoot.addEventListener("change", (ev) => this._onChange(ev));
  }

  set panel(p) {
    this._panel = p;
  }

  set narrow(n) {
    this._narrow = n;
    this._render();
  }

  set route(r) {
    const tab = (r?.path || "").split("/").filter(Boolean)[0];
    if (tab && [...NETWORK_TABS,"routers","switches","monitor"].includes(tab)) this._tab = tab;
    this._render();
  }

  set hass(h) {
    const first = !this._hass;
    this._hass = h;
    const lang = networkLang(h);
    if (first || lang !== this._lang) {
      this._lang = lang;
      networkLoadStrings(lang).then((s) => {
        this._strings = s;
        this._render(true);
      });
    }
    if (first) this._load();
    this.classList.toggle("night", !!h?.themes?.darkMode);
    this._render();
  }

  get hass() {
    return this._hass;
  }

  _t(key, vars) {
    return networkT(this._strings, key, vars);
  }

  _st(id) {
    return id ? this._hass?.states?.[id] : undefined;
  }

  async _load() {
    this._err = null;
    try {
      this._inv = await this._hass.callWS({ type: "network_panel/inventory" });
      this._watchTopology();
      this._history = null;
      this._fetchHistory();
    } catch (err) {
      this._err = err?.code === "unauthorized" ? "denied" : err?.message || String(err);
    }
    this._render(true);
  }

  /** 30 days of the speed test sensors, for the Overview bars and the Speed chart. */
  async _fetchHistory() {
    const sp = this._inv?.speed?.entities || {};
    const ids = [sp.download, sp.upload].filter(Boolean);
    if (!ids.length) return;
    const end = new Date();
    const start = new Date(end.getTime() - 30 * 86400000);
    try {
      const res = await this._hass.callWS({
        type: "history/history_during_period",
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        entity_ids: ids,
        minimal_response: true,
        no_attributes: true,
      });
      const parse = (id) =>
        (res?.[id] || [])
          .map((p) => ({ t: (p.lu ?? p.lc ?? 0) * 1000, v: Number.parseFloat(p.s) }))
          .filter((p) => Number.isFinite(p.v));
      this._history = { download: parse(sp.download), upload: parse(sp.upload) };
    } catch (_err) {
      this._history = { download: [], upload: [] };
    }
    this._render(true);
  }

  // ----- actions -----

  _go(tab) {
    this._tab = tab;
    const base = this._panel?.url_path || "network";
    try {
      history.replaceState(null, "", `/${base}/${tab}`);
    } catch (_err) {
      // not in a browser (tests)
    }
    this._render(true);
  }

  _navigate(path) {
    history.pushState(null, "", path);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  }

  _toggle(id, on) {
    const st = this._st(id);
    if (!on && this._inv?.settings?.confirm_actions !== false) {
      this._ask = { act: "off", id, text: this._t("confirm_off", { name: networkName(st, this) }) };
      this._render(true);
      return;
    }
    this._hass.callService("switch", on ? "turn_on" : "turn_off", { entity_id: id });
  }

  async _setting(key, value) {
    try {
      const res = await this._hass.callWS({ type: "network_panel/update_settings", [key]: value });
      if (res?.settings && this._inv) this._inv.settings = res.settings;
    } catch (err) {
      this._err = err?.message || String(err);
    }
    this._render(true);
  }

  _onClick(ev) {
    const el = ev.composedPath().find((n) => n?.dataset?.act);
    if (!el) return;
    const { act, arg, on } = el.dataset;
    if (act.startsWith("v2")) return this._vAction(act,arg,el);
    if (act === "tab") this._go(arg);
    else if (act === "topology") {
      this._planOpen = !this._planOpen;
      el.setAttribute("aria-expanded", String(this._planOpen));
    }
    else if (act === "refresh" || act === "retry") this._load();
    else if (act === "menu") this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true }));
    else if (act === "filter") {
      this._filter = arg;
      this._render(true);
    } else if (act === "toggle") this._toggle(arg, on === "1");
    else if (act === "confirm") {
      const ask = this._ask;
      this._ask = null;
      if (ask) this._do(ask.act, ask.id, ask.on);
      this._render(true);
    } else if (act === "cancel") {
      this._ask = null;
      this._render(true);
    } else if (act === "test") this._hass.callService("homeassistant", "update_entity", { entity_id: arg });
    else if (act === "press" || act === "install") {
      // A restart cuts the network, an install restarts the device: asked first
      if ((el.dataset.ask || act === "install") && this._inv?.settings?.confirm_actions !== false) {
        const name = networkName(this._st(arg), this);
        this._ask = { act, id: arg, text: this._t(act === "install" ? "confirm_install" : "confirm_press", { name }) };
        this._render(true);
      } else this._do(act, arg);
    } else if (act === "rule") {
      // Turning a rule off cuts its site: asked first, like a switch
      if (on !== "1" && this._inv?.settings?.confirm_actions !== false) {
        this._ask = { act: "rule", id: arg, on: false, text: this._t("confirm_off", { name: arg }) };
        this._render(true);
      } else this._do("rule", arg, on === "1");
    }
    else if (act === "more") this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: arg } }));
    else if (act === "phone") return this._setting("phone_header", arg);
    else if (act === "options") this._navigate("/config/integrations/integration/network_panel");
    else if (act === "integrations") this._navigate("/config/integrations/dashboard");
  }

  /** Runs a confirmed or direct action: a switch turned off, a button pressed, an update installed, a rule toggled. */
  _do(act, id, on) {
    if (act === "off") this._hass.callService("switch", "turn_off", { entity_id: id });
    else if (act === "press") this._hass.callService("button", "press", { entity_id: id });
    else if (act === "install") this._hass.callService("update", "install", { entity_id: id });
    else if (act === "rule") this._hass.callService("reverse_proxy", "toggle_proxy_rule", { domain: id, enable: !!on });
  }

  _onInput(ev) {
    const el = ev.composedPath()[0];
    if (el?.dataset?.act !== "search") return;
    this._search = el.value;
    this._render(true);
  }

  _onChange(ev) {
    const el = ev.composedPath()[0];
    if (el?.dataset?.act === "setting") this._setting(el.dataset.arg, el.checked);
  }

  // ----- rendering -----

  /** The states the shown content depends on, so an unrelated state change does not re-render. */
  _signature() {
    const inv = this._inv;
    if (!inv || !this._hass) return "";
    const ids = [];
    const add = (o) => {
      for (const v of Object.values(o || {})) if (typeof v === "string") ids.push(v);
    };
    add(inv.box?.entities);
    for (const r of inv.routers) add(r.entities);
    for (const s of inv.switches) {
      add(s.entities);
      for (const p of this._portsOf(s)) ids.push(p.entity);
    }
    ids.push(...inv.wifi);
    ids.push(...this._details().ids);
    add(inv.dns?.entities);
    ids.push(...Object.keys(inv.monitors || {})); for(const d of this._filters()){add(d.entities);ids.push(...d.switches,...(d.details||[]),...(d.updates||[]))}
    ids.push(...(inv.dns?.switches || []), ...(inv.dns?.details || []), ...(inv.dns?.updates || []));
    for (const d of [inv.box, ...inv.routers, ...inv.switches].filter(Boolean)) ids.push(...(d.temps || []), ...(d.fans || []));
    ids.push(...(inv.proxy?.controls || []));
    add(inv.speed?.entities);
    for (const h of inv.proxy?.hosts || []) ids.push(...[h.upstream, h.cert, h.expiring].filter(Boolean));
    add(inv.proxy?.summary);
    // The optional lease and reservation sensors
    for (const key of ["leases_sensor", "reservations_sensor"]) if (inv.settings?.[key]) ids.push(inv.settings[key]);
    const parts = ids.map((id) => this._st(id)?.last_updated || "-");
    if (["wifi", "insights"].includes(this._tab) && this._wifiRequest) parts.push(Math.floor(Date.now() / 60000));
    // The Insights tab reads the trackers' SSID and access point too
    for (const s of networkTrackers(this._hass.states)) {
      const a = s.attributes || {};
      parts.push(`${s.entity_id}:${s.state}:${s.last_changed}:${a.essid || a.ssid || ""}:${a.ap_device || a.router || ""}:${a.connection_type || ""}:${this._hass.entities?.[s.entity_id]?.device_id || ""}:${a.mac || ""}`);
    }
    return parts.join("|");
  }

  _render(force = false) {
    if (!this._hass || !this.shadowRoot) return;
    if (this._clientRequest && (this._tab !== "devices" || this._inv !== this._clientRequest.inv || this._err)) this._stopClients();
    const sig = `${this._tab}#${this._signature()}`;
    if (!force && sig === this._sig) return;
    if(this.shadowRoot.activeElement?.closest?.(".vform") && !force) return;
    this._sig = sig;
    const focused = this.shadowRoot.activeElement?.dataset?.act === "search";
    const caret = focused ? this.shadowRoot.activeElement.selectionStart : null;
    const folded = Boolean(this.hasAttribute?.("pf-folded"));
    this._phone?.();
    this.shadowRoot.innerHTML = `<style>${NETWORK_PANEL_STYLE}${NETWORK_PHONE_CSS}</style>${this._html()}`;
    this.shadowRoot.querySelector?.("form.vform")?.addEventListener?.("submit",event=>event.preventDefault());
    this._attachFold(folded);
    if (focused) {
      const input = this.shadowRoot.querySelector('[data-act="search"]');
      input?.focus();
      if (caret !== null) input?.setSelectionRange?.(caret, caret);
    }
  }

  _stopTopology() {
    const watch = this._watch;
    this._watch = null;
    this._topology = null;
    for (const stop of watch?.stops || []) Promise.resolve().then(stop).catch(() => {});
  }

  async _watchTopology() {
    this._stopTopology();
    const inv = this._inv;
    if (!this.isConnected || !inv || ![...inv.routers, ...inv.switches].some(d => ["unifi", "unifi_insights"].includes(d.platform))
        || !this._hass.config?.components?.includes("unifi_insights")) return;
    const watch = this._watch = { stops: [] };
    const sites = new Map();
    try {
      const sources = await this._hass.callWS({ type: "unifi_insights/topology/sources" });
      if (this._watch !== watch) return;
      for (const { entry_id, sites: selected } of sources) for (const site of selected) {
        const update = snapshot => {
          if (this._watch !== watch) return;
          sites.set(site, snapshot);
          try {
            this._topology = networkTopology(inv, this._hass.devices, sites.values());
          } catch {
            this._topology = null;
          }
          const graph = this._topology;
          const key = graph && JSON.stringify([graph.gateway?.id, ...Array.from(graph.parents, ([d, p]) => [d.id, p.id])]);
          if (key !== watch.key) {
            watch.key = key;
            this._render(true);
          }
        };
        this._hass.connection.subscribeMessage(update, {
          type: "unifi_insights/topology/subscribe", entry_id, site_id: site.id, max_clients: 0,
        }).then(stop => {
          if (this._watch !== watch) return stop();
          watch.stops.push(stop);
        }).catch(() => {});
      }
    } catch { /* Older Insights versions have no topology API. */ }
  }

  connectedCallback() {
    if (this._inv && !this._watch) this._watchTopology();
    if (this._inv && this._tab === "devices") this._render(true);
    if (!this._fold && this.shadowRoot?.querySelector?.(".banner")) this._attachFold();
  }

  disconnectedCallback() {
    this._stopClients();
    this._stopTopology();
    this._fold?.detach();
    this._fold = null;
  }

  /**
   * The top bar folds on scroll into one sticky bar with the tabs as icon pills, as on the other ha-* panels (see
   * networkPanelFold). Attached again after every render (the page is rewritten), folded straight away if it was.
   */
  _attachFold(folded = false) {
    this._fold?.detach();
    this._fold = networkPanelFold(this, {
      top: ".banner",
      tabs: ".tabs",
      tab: ".tab",
      key: (b) => b.dataset.arg,
      icons: {
        overview: "mdi:view-dashboard-outline",
        internet: "mdi:web",
        devices: "mdi:devices",
        insights: "mdi:chart-timeline-variant",
        wifi: "mdi:wifi",
        dns: "mdi:dns",
        speed: "mdi:speedometer",
        proxy: "mdi:server-network",
        settings: "mdi:cog",
      },
      name: ".banner .ttl .tn",
      sub: ".banner .sub",
      icon: ".banner .ico",
      status: ".banner .ttl .pill",
      acts: ".banner .hbtn",
      accent: "var(--nw-accent)",
      folded,
      menu: () => ({ hass: this._hass, narrow: this._narrow, show: true }),
    });
  }

  _tabs() {
    const inv = this._inv;
    const tabs = NETWORK_TABS.filter((tab) => !NETWORK_TAB_SOURCE[tab] || inv?.[NETWORK_TAB_SOURCE[tab]]);
    if(inv?.routers?.length) tabs.splice(tabs.indexOf("devices"),0,"routers");
    if(inv?.switches?.length) tabs.splice(tabs.indexOf("devices"),0,"switches");
    if(Object.keys(inv?.monitors||{}).length) tabs.splice(-1,0,"monitor");
    // Insights are opt-in (Settings tab); turned off, /network/insights opens the Overview
    return inv?.settings?.show_insights ? tabs : tabs.filter((tab) => tab !== "insights");
  }

  _html() {
    const head = this._banner();
    if (this._err === "denied") return `${head}<div class="body"><div class="c empty">${networkEsc(this._t("denied"))}</div></div>`;
    if (this._err)
      return `${head}<div class="body"><div class="c empty">${networkEsc(this._t("error", { error: this._err }))}<br><br><button class="b" data-act="retry">${networkEsc(this._t("retry"))}</button></div></div>`;
    if (!this._inv) return `${head}<div class="body"><div class="c empty">${networkEsc(this._t("loading"))}</div></div>`;
    const tabs = this._tabs();
    if (!tabs.includes(this._tab)) this._tab = "overview";
    const bar = `<nav class="tabs" role="tablist">${tabs
      .map((tab) => `<button class="tab${tab === this._tab ? " on" : ""}" data-act="tab" data-arg="${tab}" role="tab" aria-selected="${tab === this._tab}">${networkEsc(this._t(`tab_${tab}`))}</button>`)
      .join("")}</nav>`;
    const body = this._extras() + this[`_tab_${this._tab}`]();
    return `${head}${bar}<div class="body">${body}</div>${this._askHtml()}`;
  }

  _askHtml() {
    if (!this._ask) return "";
    return `<div class="ask"><div class="c" role="dialog" aria-modal="true"><div class="h">${networkEsc(this._ask.text)}</div><div class="chips"><button class="b" data-act="cancel">${networkEsc(this._t("cancel"))}</button><button class="b bad" data-act="confirm">${networkEsc(this._t("confirm"))}</button></div></div></div>`;
  }

  /** The internet link: true (up), false (down), null (no box). */
  _online() {
    const box = this._inv?.box;
    if (!box) return null;
    // The connection's own state (Freebox connection_state) first: up or down, else (going up, unknown) the others
    const link = this._st(box.entities.link);
    if (link && NETWORK_HOST_OK.test(link.state)) return true;
    if (link && NETWORK_HOST_BAD.test(link.state) && link.state !== "unavailable") return false;
    const wan = this._st(box.entities.wan);
    if (wan && !["unknown", "unavailable"].includes(wan.state)) return networkOn(wan);
    if (link || wan) return null;
    const down = this._st(box.entities.rate_down);
    if (networkValue(down) !== null) return true;
    // A box without WAN or rate sensor: a live uptime means it is up.
    const uptime = this._st(box.entities.uptime);
    if (uptime && !["unavailable", "unknown"].includes(uptime.state)) return true;
    return null;
  }

  _portsOf(sw) {
    return sw.ports.length ? sw.ports : networkPortsByName(this._hass?.states, sw.name);
  }

  _switchPorts(sw) {
    return this._portsOf(sw).map((p) => {
      const st = this._st(p.entity);
      return { label: String(p.n), state: networkPortState(st), title: p.label || this._t("port_n", { n: p.n }), watched: this._portWatchV(sw,p.n,!!p.named) };
    });
  }

  _clients() {
    const gear = [...(this._inv?.routers || []), ...(this._inv?.switches || [])];
    const equipment = new Set(gear.map(d => d.id).filter(Boolean));
    const equipmentMacs = new Set(gear.flatMap(d => (this._hass.devices?.[d.id]?.connections || [])
      .filter(([type]) => type === "mac").map(([, value]) => networkMacKey(value))));
    const seen = new Set();
    return networkTrackers(this._hass.states).filter(s => {
      const id = this._hass.entities?.[s.entity_id]?.device_id;
      const mac = networkMacKey(s.attributes.mac);
      const key = /^[a-f0-9]{12}$/i.test(mac) ? mac : id;
      if (equipment.has(id) || (mac && equipmentMacs.has(mac)) || (key && seen.has(key))) return false;
      if (key) seen.add(key);
      return true;
    });
  }

  _health(d) {
    const state = d ? this._st(d.entities.device_state)?.state : this._online();
    if (state === "connected" || state === true) return { cls: "ok", text: this._t("online") };
    if (state === "disconnected" || state === false) return { cls: "bad", text: this._t("offline") };
    return { cls: "idle", text: this._t("unknown") };
  }

  _banner() {
    const inv = this._inv;
    const online = this._online();
    const trackers = this._clients();
    const home = trackers.filter((s) => s.state === "home").length;
    const box = inv?.box;
    const pill = !inv
      ? ""
      : online === null
        ? `<span class="pill idle"><span class="dot"></span>${networkEsc(this._t(box ? "unknown" : "pill_nobox"))}</span>`
        : online
          ? `<span class="pill ok"><span class="dot"></span>${networkEsc(this._t("pill_online"))}</span>`
          : `<span class="pill bad"><span class="dot"></span>${networkEsc(this._t("pill_offline"))}</span>`;
    const model = box ? networkBoxModel(box)?.name || box.name : "";
    const sub = [model, trackers.length ? `${this._t("tracked")} · ${home} ${this._t("online")}` : ""].filter(Boolean).join(" · ");
    const scene = networkSceneSvg({
      night: !!this._hass.themes?.darkMode,
      box: box ? networkBoxPicture(box) : "",
      switches: (inv?.switches || []).map((s) => this._switchPorts(s)),
      router: inv ? networkRouterPicture(this._topology?.gateway || inv.routers[0]) : "",
      gatewayFirst: !!this._topology?.gateway,
      wifi: (inv?.wifi || []).some((id) => networkWifiOn(this._st(id))),
      online: online !== false,
    });
    return `<header class="banner">${scene}<div class="head">${this._narrow ? `<button class="menu" data-act="menu" aria-label="Menu">${networkIcon("menu")}</button>` : ""}<div class="ico">${networkIcon("lan")}</div><div class="htext"><div class="ttl"><span class="tn">${networkEsc(this._t("title"))}</span>${pill}</div><div class="sub"><span class="wide-sub">${networkEsc(sub)}</span><span class="short-sub">${networkEsc(model || (trackers.length ? this._t("clients_n", { n: home }) : ""))}</span></div></div><button class="hbtn" data-act="refresh" aria-label="${networkEsc(this._t("refresh"))}" title="${networkEsc(this._t("refresh"))}">${networkIcon("refresh")}</button></div></header>`;
  }

  _empty(key) {
    return `<div class="c empty">${networkEsc(this._t(key))}</div>`;
  }

  // ----- shared state -----

  _speedLast() {
    const sp = this._inv.speed;
    if (!sp) return null;
    return { down: networkBits(this._st(sp.entities.download)), up: networkBits(this._st(sp.entities.upload)), ping: networkValue(this._st(sp.entities.ping)) };
  }

  /** The clock (a method, so the tests can set it). */
  _now() {
    return Date.now();
  }

  /** Each proxy host with its name (the rule domain), state, certificate expiry and expiring flag. */
  _proxyHosts() {
    const order = { bad: 0, warn: 1, ok: 2, idle: 3 };
    return (this._inv.proxy?.hosts || [])
      .map((h) => {
        const up = this._st(h.upstream);
        const cert = this._st(h.cert);
        const expiry = cert && !Number.isNaN(Date.parse(cert.state)) ? Date.parse(cert.state) : null;
        const expiring = this._st(h.expiring)?.state === "on" || (expiry !== null && expiry < this._now());
        const state = networkProxyHostState(h, up);
        const name = up?.attributes?.domain || cert?.attributes?.domain || h.name || String(h.id).replace(/_/g, ".");
        return { ...h, name, state, expiry, expiring, rank: state === "ok" && expiring ? order.warn : order[state] };
      })
      .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
  }

  /** Counts for the proxy: hosts monitored and online, offline, certificates expiring, rules active. */
  _proxyCounts(hosts) {
    const sum = this._inv.proxy.summary || {};
    const val = (id) => networkValue(this._st(id));
    const monitored = hosts.filter((h) => h.state !== "idle");
    return {
      ok: monitored.filter((h) => h.state === "ok").length,
      monitored: monitored.length,
      bad: hosts.filter((h) => h.state === "bad").length,
      expiring: hosts.filter((h) => h.expiring).length,
      rules: val(sum.rules),
      active: val(sum.active),
      running: sum.running ? this._st(sum.running)?.state === "on" : null,
    };
  }

  _proxyKpis(c) {
    const kpi = (label, v, cls = "") => `<div class="t"><div class="s m">${networkEsc(this._t(label))}</div><b class="${cls}">${networkEsc(v)}</b></div>`;
    return [
      c.rules !== null ? kpi("rules_active", c.active !== null ? `${c.active} / ${c.rules}` : String(c.rules)) : "",
      kpi("hosts", this._t("hosts_ok", { ok: c.ok, n: c.monitored })),
      kpi("in_error", String(c.bad), c.bad ? "bad" : ""),
      kpi("certs_expiring", String(c.expiring), c.expiring ? "warn" : ""),
    ].join("");
  }

  _proxyPill(c) {
    if (c.running === null) return "";
    return `<span class="pill ${c.running ? "ok" : "bad"}"><span class="dot"></span>${networkEsc(this._t(c.running ? "proxy_running" : "proxy_stopped"))}</span>`;
  }

  _dnsProtected(dns = this._inv.dns) {
    if (!dns?.switches.length || dns.platform === "nextdns") return null;
    return networkOn(this._st(dns.switches[0]));
  }

  // ----- Devices -----

  _hasClientSource() {
    return this._inv?.sources?.some(s => s.platform === "unifi_insights" && s.state === "loaded")
      && this._hass.config?.components?.includes("unifi_insights");
  }

  _stopClients() {
    clearTimeout(this._clientRequest?.timer);
    this._clientRequest = null;
  }

  // Only the admin-only Devices tab needs addresses. Never persist them or look up a client by name.
  async _loadClients() {
    if (!this.isConnected || this._tab !== "devices" || !this._hasClientSource() || this._clientRequest?.busy) return;
    const previous = this._clientRequest;
    clearTimeout(previous?.timer);
    const request = this._clientRequest = { inv: this._inv, rows: previous?.rows || [], busy: true };
    const current = () => this._clientRequest === request && this._inv === request.inv && this._tab === "devices" && this.isConnected;
    try {
      const sources = await this._hass.callWS({ type: "unifi_insights/topology/sources" });
      if (!current()) return;
      const sites = sources.flatMap(({ entry_id, sites }) => sites.map(site => ({ entry_id, site_id: site.id })));
      const results = await Promise.allSettled(sites.map(site =>
        this._hass.callWS({ type: "unifi_insights/topology/get", ...site, max_clients: 500 })));
      if (!current()) return;
      const rows = [];
      request.partial = !results.length;
      for (const [i, result] of results.entries()) {
        const snapshot = result.value;
        if (!Array.isArray(snapshot?.nodes) || snapshot.status === "unavailable") {
          request.partial = true;
          continue;
        }
        if (snapshot.truncation || snapshot.issues?.some(issue => issue.code === "clients_truncated")) request.partial = true;
        const nodes = new Map(snapshot.nodes.map(n => [n.id, n]));
        const edges = new Map((snapshot.edges || []).map(e => [e.source, e]));
        for (const node of nodes.values()) {
          if (node.kind !== "client" || !node.id) continue;
          const edge = edges.get(node.id);
          const parent = nodes.get(edge?.target);
          rows.push({
            site: sites[i], nodeId: node.id, state: node.state === "online" ? "home" : node.state === "offline" ? "not_home" : "unknown",
            attributes: {
              friendly_name: node.name, medium: node.connection || edge?.medium,
              network: node.network_name, vlan: node.vlan_id, uplink: parent?.name, port: edge?.parent_port,
            },
          });
        }
      }
      request.rows = rows;
      this._render(true);
      let next = 0, completed = 0;
      const worker = async () => {
        while (current() && next < rows.length) {
          const row = rows[next++];
          try {
            const info = await this._hass.callWS({ type: "unifi_insights/topology/node_details", ...row.site, node_id: row.nodeId });
            if (!current()) return;
            if (info?.kind === "client") {
              row.attributes.ip = info.ip_address;
              row.attributes.mac = info.mac_address;
              row.entity_id = info.entity_id;
            }
          } catch {
            if (!current()) return;
            request.partial = true;
          }
          if (++completed % 12 === 0) this._render(true);
        }
      };
      await Promise.all(Array.from({ length: Math.min(4, rows.length) }, worker));
    } catch {
      request.rows = [];
      request.partial = true;
    }
    if (!current()) return;
    request.busy = false;
    request.timer = setTimeout(() => { if (current()) this._loadClients(); }, 60000);
    this._render(true);
  }

  _deviceRows() {
    const tracked = this._clients();
    const clients = this._clientRequest?.rows || [];
    if (!clients.length) return tracked;
    const byId = new Map(tracked.map(t => [t.entity_id, t]));
    const byMac = new Map();
    const macOf = s => {
      const value = networkMacKey(s.attributes.mac);
      return value.length === 12 ? value : null;
    };
    for (const t of tracked) if (macOf(t)) byMac.set(macOf(t), t);
    const merged = new Set();
    const rows = clients.map(client => {
      const t = byId.get(client.entity_id) || byMac.get(macOf(client));
      if (!t || merged.has(t)) return client;
      merged.add(t);
      const a = client.attributes;
      return {
        ...t, ...client, entity_id: t.entity_id,
        state: client.state === "unknown" ? t.state : client.state,
        attributes: {
          ...t.attributes, ...a, mac: a.mac || t.attributes.mac, ip: a.ip || t.attributes.ip,
          friendly_name: t.attributes.friendly_name || a.friendly_name,
        },
      };
    });
    return rows.concat(tracked.filter(t => !merged.has(t))).sort((a, b) =>
      Number(b.state === "home") - Number(a.state === "home") || networkName(a, this).localeCompare(networkName(b, this)));
  }

  _tab_devices() {
    const lang = this._lang;
    if (!this._clientRequest) this._loadClients();
    const all = this._deviceRows();
    const equipment = this._equipmentCard(true);
    const request = this._clientRequest;
    const status = request?.busy ? this._t("loading") : request?.partial ? this._t("partial") : "";
    if (!all.length) return equipment + this._empty(request?.busy ? "loading" : request?.partial ? "partial" : "no_devices");
    const set = this._inv.settings || {};
    const showAway = set.show_away !== false;
    const home = all.filter((s) => s.state === "home");
    const unknown = (s) => ["unknown", "unavailable"].includes(s.state);
    const away = all.filter((s) => s.state !== "home" && !unknown(s));
    const filter = showAway ? this._filter : "home";
    const q = this._search.trim().toLowerCase();
    const rows = (filter === "all" ? all : filter === "home" ? home : away)
      .filter((s) => !q || [networkName(s, this), networkHostIp(s, this), s.attributes.mac, s.attributes.host_name, s.attributes.network, s.attributes.uplink, s.attributes.ssid, s.attributes.essid, s.attributes.vlan, s.attributes.port].some((v) => String(v ?? "").toLowerCase().includes(q)));
    const chip = (arg, label, n) => `<button class="b${filter === arg ? " on" : ""}" data-act="filter" data-arg="${arg}">${networkEsc(label)} · ${n}</button>`;
    const chips = showAway ? [chip("all", this._t("all"), all.length), chip("home", this._t("connected"), home.length), chip("away", this._t("away"), away.length)].join("") : "";
    const conn = (s) => {
      const a = s.attributes;
      const medium = a.medium === "wired" || a.is_wired === true ? this._t("wired") : a.medium === "wireless" || a.is_wired === false ? this._t("wifi") : "";
      return [...new Set([medium, a.essid || a.ssid, a.network, a.vlan != null ? `VLAN ${a.vlan}` : ""].filter(Boolean))].join(" · ") || "—";
    };
    const uplink = s => [s.attributes.uplink, s.attributes.port != null ? this._t("port_n", { n: s.attributes.port }) : ""].filter(Boolean).join(" · ") || "—";
    const hasLinks = all.some(s => s.attributes.uplink || s.attributes.port != null);
    // The vendor column and the Static badge only with the matching optional sensor
    const leases = networkLeases(this);
    const showVendor = leases.leases;
    const showReserved = leases.reservations;
    const head = ["col_name", "col_ip", "col_mac", showVendor ? "col_vendor" : "", "col_conn", hasLinks ? "infrastructure" : "", "col_seen"]
      .filter(Boolean)
      .map((key) => `<th>${networkEsc(this._t(key))}</th>`)
      .join("");
    const table = rows.length
      ? `<div class="scroll"><table><thead><tr>${head}</tr></thead><tbody>${rows
          .map(
            (s) =>
              `<tr><td><b>${networkEsc(networkName(s, this))}</b>${showReserved && networkLease(this, s.attributes.mac)?.reserved ? ` <span class="ins-badge">${networkEsc(this._t("reserved"))}</span>` : ""}</td><td>${networkEsc(networkHostIp(s, this))}</td><td class="m">${networkEsc(s.attributes.mac || "-")}</td>${showVendor ? `<td class="m">${networkEsc(networkLease(this, s.attributes.mac)?.vendor || "-")}</td>` : ""}<td>${networkEsc(conn(s))}</td>${hasLinks ? `<td>${networkEsc(uplink(s))}</td>` : ""}<td class="${s.state === "home" ? "ok" : "m"}">${networkEsc(s.state === "home" ? this._t("online") : unknown(s) ? this._t("unknown") : s.last_changed ? networkAgo(lang, s.last_changed) : this._t("offline"))}</td></tr>`,
          )
          .join("")}</tbody></table></div>`
      : `<div class="empty">${networkEsc(this._t("no_match"))}</div>`;
    return `${equipment}<div class="r client-tools"><div class="chips">${chips}</div><input class="search" type="search" data-act="search" placeholder="${networkEsc(this._t("search"))}" aria-label="${networkEsc(this._t("search"))}" value="${networkEsc(this._search)}"></div><div class="c"><div class="h"><span>${networkEsc(this._t(request?.rows.length ? "devices" : "tracked"))} · ${rows.length}</span><span class="s m">${networkEsc(status)}</span></div>${table}</div>`;
  }

  // ----- Speed -----

  _chart(series) {
    const W = 600;
    const H = 180;
    const pts = series.flatMap((s) => s.points);
    if (!pts.length) return `<div class="empty">${networkEsc(this._t("no_test"))}</div>`;
    const t0 = Date.now() - 30 * 86400000;
    const t1 = Date.now();
    const max = Math.max(1, ...pts.map((p) => p.v));
    const x = (t) => (((t - t0) / (t1 - t0)) * W).toFixed(1);
    const y = (v) => (H - 10 - (v / max) * (H - 20)).toFixed(1);
    const grid = [0.25, 0.5, 0.75].map((f) => `<path class="grid" d="M0 ${(H - 10 - f * (H - 20)).toFixed(1)}H${W}"/>`).join("");
    const lines = series.map((s) => (s.points.length ? `<path class="${s.cls}" d="M${s.points.map((p) => `${x(p.t)} ${y(p.v)}`).join("L")}"/>` : "")).join("");
    const dates = new Intl.DateTimeFormat(this._lang, { day: "numeric", month: "short", timeZone: this._hass.config?.time_zone });
    const ticks = [0, 10, 20, 30].map(day => `<span>${networkEsc(dates.format(t0 + day * 86400000))}</span>`).join("");
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${grid}${lines}</svg><div class="r s m">${ticks}</div>`;
  }

  // ----- Proxy -----

  _tab_proxy() {
    const px = this._inv.proxy;
    const lang = this._lang;
    const hosts = this._proxyHosts();
    const c = this._proxyCounts(hosts);
    const title = px.title && px.title.toLowerCase() !== this._t("proxy").toLowerCase() ? `<span class="s m"> · ${networkEsc(px.title)}</span>` : "";
    const head = `<div class="c"><div class="h"><span>${networkEsc(this._t("proxy"))}${title}</span>${this._proxyPill(c)}</div><div class="kpis">${this._proxyKpis(c)}</div></div>`;
    if (!hosts.length) return `${head}${this._empty("empty_proxy")}`;
    const rel = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
    const rows = hosts
      .map((h) => {
        const days = h.expiry !== null ? Math.round((h.expiry - this._now()) / 86400000) : null;
        const cert =
          days === null ? "" : days < 0 ? this._t("cert_expired") : this._t("cert_expires", { when: rel.format(days, "day") });
        const label = this._t(h.state === "bad" ? "offline" : h.state === "ok" ? "online" : "not_checked");
        const cls = h.state === "bad" ? "bad" : h.state === "ok" ? (h.expiring ? "warn" : "ok") : "idle";
        const link = /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(h.name) ? ` href="https://${networkEsc(h.name)}" target="_blank" rel="noopener noreferrer"` : "";
        return `<div class="wifi host"><span class="d ${cls}"></span><div class="grow"><b>${link ? `<a${link}>${networkEsc(h.name)}</a>` : networkEsc(h.name)}</b><div class="s ${h.expiring ? "warn" : "m"}">${networkEsc(cert || "\u00a0")}</div></div><span class="s ${h.state === "bad" ? "bad" : h.state === "ok" ? "ok" : "m"}" style="font-weight:600">${networkEsc(label)}</span>${h.expiring && h.renew ? `<button class="b on" data-act="press" data-arg="${networkEsc(h.renew)}">${networkEsc(this._t("renew"))}</button>` : ""}</div>`;
      })
      .join("");
    const x = this._proxyExtras();
    const card = (key, body) => (body ? `<div class="c"><div class="h"><span>${networkEsc(this._t(key))}</span></div><div class="list">${body}</div></div>` : "");
    const side = [card("rules", x.rules), card("controls", x.controls)].join("");
    const main = `<div class="c"><div class="h"><span>${networkEsc(this._t("hosts"))}</span><span class="s m">${hosts.length}</span></div><div class="hosts${side ? " one" : ""}">${rows}</div></div>`;
    return `${head}${side ? `<div class="ovgrid"><div class="col">${main}</div><div class="col">${side}</div></div>` : main}`;
  }

  // ----- Settings -----

  _tab_settings() {
    const inv = this._inv;
    const set = inv.settings || {};
    const sources = inv.sources.length
      ? inv.sources
          .map((s) => {
            const ok = s.state === "loaded";
            return `<div class="r"><span>${networkEsc(NETWORK_SOURCE_NAMES[s.platform] || s.platform)} <span class="s m">· ${networkEsc(s.title)}</span></span><span class="pill ${ok ? "ok" : "warn"}">${networkEsc(this._t(ok ? "loaded" : "not_loaded"))}</span></div>`;
          })
          .join("")
      : `<div class="empty">${networkEsc(this._t("nothing"))}</div>`;
    const box = (key, label, def = true) => `<label class="set"><input type="checkbox" data-act="setting" data-arg="${key}"${(set[key] ?? def) ? " checked" : ""}> ${networkEsc(this._t(label))}</label>`;
    const size = set.phone_header || "normal";
    const phone = `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13.5px;padding:8px 0"><span style="flex:1 1 140px">${networkEsc(this._t("phone_header"))}</span>${["normal", "tall"].map((k) => `<button class="b" data-act="phone" data-arg="${k}" aria-pressed="${k === size}"${k === size ? ' style="color:var(--nw-accent);border-color:currentColor"' : ""}>${networkEsc(this._t(`phone_${k}`))}</button>`).join("")}</div>`;
    const loaded = inv.sources.filter((s) => s.state === "loaded").length;
    const clientSources = ["Home Assistant", this._hasClientSource() ? "UniFi Insights" : ""].filter(Boolean).join(" + ");
    const count = `<div class="s m" style="margin-top:10px">${networkEsc(this._t("sources_connected", { n: loaded, total: inv.sources.length }))}</div><div class="s m">${networkEsc(this._t("tab_devices"))} · ${networkEsc(clientSources)}</div>`;
    return `<div class="grid2"><div class="c"><div class="h"><span>${networkEsc(this._t("sources"))}</span></div><div class="list">${sources}</div>${count}<div class="s m" style="margin:14px 0 10px">${networkEsc(this._t("sources_hint"))}</div><button class="b" data-act="options">${networkEsc(this._t("options"))}</button></div><div class="c"><div class="h"><span>${networkEsc(this._t("display"))}</span></div>${box("show_away", "set_show_away")}${box("confirm_actions", "set_confirm")}${box("show_insights", "set_show_insights", false)}${phone}<div class="s m" style="margin-top:12px">v${networkEsc(NETWORK_PANEL_VERSION)}</div></div></div>`;
  }
}

// Home Assistant paints the custom panel's wrapper (ha-panel-custom) with the page color, as an inline style:
// make it transparent, so the page background a theme sets (ha-panel-background) shows behind the panel.
{
  const connected = NetworkPanel.prototype.connectedCallback;
  NetworkPanel.prototype.connectedCallback = function (...args) {
    const wrapper = this.parentElement;
    if (wrapper?.localName === "ha-panel-custom") wrapper.style.backgroundColor = "transparent";
    return connected?.apply(this, args);
  };
}
networkPhoneWatch(NetworkPanel, (panel) => panel._inv?.settings?.phone_header);
if (!customElements.get("network-panel")) customElements.define("network-panel", NetworkPanel);
