// The header of the tab shown, added to the panel's class: its icon, title, status pill and line, and the figures its
// scene draws (header-scenes.js), all read from the states. An internet outage takes the pill on every tab, the tab's
// own status then opening its line.
import { NETWORK_RATE_UNITS, networkAgo, networkDuration, networkEsc, networkNum, networkUptime, networkValue, networkWifiOn } from "./core.js";
import { NETWORK_HEADER_ICONS } from "./header-icons.js";
import { NETWORK_HEADER_TONE, networkHeaderHills, networkHeaderSvg } from "./header-scenes.js";
import { networkBoxModel, networkBoxPicture, networkRouterKind, networkRouterPicture } from "./models.js";
import { NETWORK_SOURCE_NAMES, NetworkPanel, networkDailyPeaks, networkIcon, networkName } from "./panel.js";
import { networkLinkOf } from "./rich.js";
import { vDay, vIntervals, vStats } from "./v2.js";

// What a device is, from its name: the drawing of the Devices tab, the icon of a named switch port
const NETWORK_KINDS = [
  ["printer", /print|imprim|druck|stampa|impres/i],
  ["camera", /cam(era|éra)?\b|kamera|doorbell|sonnette/i],
  ["tv", /\btv\b|televis|télé(?!ph)|chromecast|shield/i],
  ["console", /playstation|\bps[345]\b|xbox|nintendo|console|steam ?deck/i],
  ["tablet", /tablet|ipad|reader|liseuse|kindle/i],
  ["phone", /phone|téléph|pixel|galaxy|oneplus|handy|móvil/i],
  ["speaker", /speaker|homepod|sonos|\becho\b|alexa|enceinte|google home/i],
  ["nas", /\bnas\b|synology|qnap|server|serveur|docker|proxmox/i],
  ["computer", /laptop|desktop|computer|macbook|\bi?mac\b|\bpc\b|ordinateur|thinkpad|workstation|notebook/i],
];
const networkKindOf = (name) => NETWORK_KINDS.find(([, re]) => re.test(name))?.[0];
const NETWORK_HOST_ICONS = [
  ["home", /^(home|ha|hass|homeassistant)\b/i],
  ["photo", /photo|immich/i],
  ["doc", /doc|paper|wiki|note/i],
  ["media", /media|plex|jellyfin|emby|video/i],
  ["code", /git|code/i],
];
const NETWORK_PORT_ICONS = new Set(["printer", "nas", "computer", "camera", "tv", "phone", "speaker", "console"]);

/** A figure with its unit ("312 Mb/s", "21 days") as { n, unit }. */
export const networkSplitUnit = (text) => {
  const m = /^([\d.,\s\u00a0\u202f]*\d)\s*(.*)$/.exec(text);
  return m ? { n: m[1], unit: m[2] } : { n: text, unit: "" };
};

const networkCap = (text) => text.charAt(0).toUpperCase() + text.slice(1);

Object.assign(NetworkPanel.prototype, {
  _online24(id) {
    const end = this._now();
    const unit = NETWORK_RATE_UNITS[this._st(id)?.attributes?.unit_of_measurement] ?? 1e6;
    const bins = Array.from({ length: 24 }, () => []);
    for (const p of this._hist?.[id] || []) {
      const i = 23 - Math.floor((end - p.t) / 3600000);
      if (i >= 0 && i < 24) bins[i].push(p.v * unit);
    }
    return bins.filter((b) => b.length).map((b) => b.reduce((n, v) => n + v, 0) / b.length);
  },

  /** The ports of every switch, a watched one that is down marked, and the watched ones apart (those down first). */
  _headerPorts() {
    const { equipment } = this._details();
    const named = [];
    const switches = this._inv.switches.map((sw, i) =>
      this._reportedPorts(sw, equipment.get(sw)).map((p, index) => {
        if (!p.watched) return p;
        const kind = networkKindOf(p.title || "");
        named.push({ sw: i, index, state: p.state, title: p.title || p.label, icon: NETWORK_PORT_ICONS.has(kind) ? kind : "port" });
        return p.state === "down" ? { ...p, state: "alert" } : p;
      }),
    );
    const ports = switches.flat();
    named.sort((a, b) => Number(b.state === "down") - Number(a.state === "down"));
    return {
      switches,
      models: this._inv.switches.map((sw) => sw.model),
      named,
      down: named.filter((p) => p.state === "down"),
      active: ports.filter((p) => p.state === "up").length,
      total: ports.length,
      known: ports.length > 0 && ports.every((p) => p.state !== "unknown"),
    };
  },

  _headerPortsPill({ down }) {
    if (!down.length) return ["ok", networkCap(this._t("healthy"))];
    return ["bad", down.length === 1 ? this._t("port_down", { port: down[0].title }) : this._t("watched_down", { n: down.length })];
  },

  // ----- one method per tab: { pill: [class, text], sub, data } -----

  _header_overview() {
    const inv = this._inv;
    const clients = inv ? this._clients() : [];
    const home = clients.filter((s) => s.state === "home").length;
    const box = inv?.box;
    const model = box ? networkBoxModel(box)?.name || box.name : "";
    const routers = inv?.routers || [];
    const ap = routers.find((r) => networkRouterKind(r) === "ap");
    const other = this._topology?.gateway || routers[0];
    const online = this._online();
    const rack = inv ? this._headerPorts() : { switches: [], models: [] };
    return {
      pill: !inv ? null : online ? ["ok", this._t("pill_online")] : ["idle", this._t(box ? "unknown" : "pill_nobox")],
      sub: [model, clients.length ? `${this._t("tracked")} · ${home} ${this._t("online")}` : ""].filter(Boolean).join(" · "),
      short: model || (clients.length ? this._t("clients_n", { n: home }) : ""),
      data: {
        online: online !== false,
        box: box ? networkBoxPicture(box) : "",
        switches: rack.switches,
        models: rack.models,
        ap: ap ? networkRouterPicture(ap) : "",
        router: other ? networkRouterPicture(other) : "",
        wifi: (inv?.wifi || []).some((id) => networkWifiOn(this._st(id))),
      },
    };
  },

  _header_internet() {
    const { box } = this._inv;
    const e = box.entities;
    const rate = (id) => {
      const v = this._rate(id);
      return v === null ? "" : this._formatRate(this._lang, v);
    };
    const curves = [e.rate_down, e.rate_up].map((id) => this._online24(id));
    const top = Math.max(1, ...curves.flat());
    const [downCurve, upCurve] = curves.map((values) => values.map((v) => v / top));
    const uptime = networkUptime(this._st(e.uptime), this._now());
    const online = this._online();
    return {
      pill: online ? ["ok", this._t("pill_online")] : ["idle", this._t("unknown")],
      sub: [networkBoxModel(box)?.name || box.name, this._text(e.connection).toUpperCase(), this._text(e.ip)].filter(Boolean).join(" · "),
      data: { online: online !== false, box: networkBoxPicture(box), down: rate(e.rate_down), up: rate(e.rate_up), downCurve, upCurve, uptime: uptime === null ? null : networkSplitUnit(networkDuration(this._lang, uptime)) },
    };
  },

  _header_routers() {
    const { equipment } = this._details();
    const gateway = this._topology?.gateway;
    const rank = (g) => (g.cls === "bad" ? 0 : g.update ? 1 : 2);
    const gear = this._inv.routers
      .map((r) => {
        const kind = networkRouterKind(r);
        return {
          r,
          name: r.name,
          pic: networkRouterPicture(r),
          cls: this._health(r).cls,
          wireless: kind === "ap" || kind === "mesh",
          clients: networkValue(this._st(r.entities.clients || equipment.get(r)?.clients)),
          update: this._st(r.entities.update)?.state === "on",
        };
      })
      .sort((a, b) => Number(b.r === gateway) - Number(a.r === gateway) || rank(a) - rank(b));
    const figures = ({ entities: e }) =>
      [["cpu", e.cpu, "%"], ["ram", e.ram, "%"], ["temp", e.temperature, "°"]].flatMap(([icon, id, unit]) => {
        const st = this._st(id);
        const v = networkValue(st);
        if (v === null) return [];
        const pct = st.attributes?.unit_of_measurement === "°F" ? (v - 32) / 1.8 : v;
        return [[icon, pct, `${networkNum(this._lang, v)}${unit === "%" ? " %" : unit}`]];
      });
    const stats = gear.map((g) => figures(g.r)).find((f) => f.length) || [];
    const down = gear.filter((g) => g.cls === "bad");
    const updates = gear.filter((g) => g.update);
    const online = gear.filter((g) => g.cls === "ok").length;
    const pill = down.length ? ["bad", this._t("down_n", { n: down.length })] : updates.length ? ["warn", networkCap(this._t("update_available"))] : online ? ["ok", `${online} / ${gear.length} ${this._t("online")}`] : ["idle", this._t("unknown")];
    return { pill, sub: (down.length ? down : updates.length ? updates : gear).map((g) => g.name).join(" · "), data: { gear, stats } };
  },

  _header_switches() {
    const ports = this._headerPorts();
    const down = this._inv.switches.filter((sw) => this._health(sw).cls === "bad");
    return {
      pill: down.length ? ["bad", this._t("down_n", { n: down.length })] : this._headerPortsPill(ports),
      sub: ports.known ? this._t("ports_active", { n: ports.total, active: ports.active }) : this._inv.switches.map((sw) => sw.name).join(" · "),
      data: ports,
    };
  },

  _header_devices() {
    const rows = this._deviceRows();
    const home = rows.filter((s) => s.state === "home");
    const split = { wired: 0, wifi: 0, guest: 0 };
    for (const s of home) split[s.attributes.medium ? (s.attributes.medium === "wired" ? "wired" : "wifi") : networkLinkOf(s)]++;
    const found = new Map();
    for (const s of rows) {
      const kind = networkKindOf(networkName(s, this)) || "other";
      found.set(kind, found.get(kind) || s.state === "home");
    }
    const order = ["tv", "computer", "phone", "printer", "speaker", "camera", "nas", "tablet", "console", "other"];
    return {
      pill: [home.length ? "ok" : "idle", `${home.length} ${this._t("online")}`],
      sub: ["wired", "wifi", "guest"].filter((k) => split[k]).map((k) => `${this._t(k)} ${split[k]}`).join(" · "),
      data: { kinds: order.filter((k) => found.has(k)).map((k) => [k, found.get(k)]), home: home.length, total: rows.length },
    };
  },

  _header_insights() {
    const clients = this._clients().filter((s) => s.state === "home");
    const groups = (keyOf) => {
      const out = new Map();
      for (const s of clients) {
        const key = keyOf(s);
        if (key) out.set(key, (out.get(key) || 0) + 1);
      }
      return [...out].sort((a, b) => b[1] - a[1]);
    };
    const counted = this._wifiCounts().filter((r) => r.count !== null);
    const networks = counted.length ? counted.map((r) => [r.name, r.count]) : groups((s) => (networkLinkOf(s) === "wired" ? "" : s.attributes.essid || s.attributes.ssid));
    const points = groups((s) => s.attributes.ap_device || s.attributes.router).map(([name, count]) => ({ name, count, pic: networkRouterPicture(this._inv.routers.find((r) => r.name === name) || { kind: "ap" }) }));
    const ports = this._headerPorts();
    const pill = this._headerPortsPill(ports);
    return {
      pill: ports.down.length ? ["warn", pill[1]] : pill,
      sub: [networks.length ? `${this._t("insights_ssids")} ${networks.length}` : "", points.length ? `${this._t("insights_backhaul")} ${points.length}` : ""].filter(Boolean).join(" · "),
      data: { bars: networkDailyPeaks(this._history?.download || [], 8, this._now()), networks, points, portDown: ports.down.length > 0 },
    };
  },

  _header_wifi() {
    const { wlans } = this._details();
    const clients = this._clients().filter((s) => s.state === "home");
    const networks = this._inv.wifi.map((id) => {
      const st = this._st(id);
      const name = wlans.get(id)?.name || (st ? networkName(st, this) : id);
      const on = networkWifiOn(st);
      const count = networkValue(this._st(id.startsWith("sensor.") ? id : wlans.get(id)?.count)) ?? (clients.filter((s) => (s.attributes.essid || s.attributes.ssid) === name).length || null);
      return { name, on, note: this._t(on ? (count === null ? "state_on" : "clients_n") : "state_off", { n: count }) };
    });
    const on = networks.filter((n) => n.on);
    const ap = this._inv.routers.find((r) => ["ap", "mesh"].includes(networkRouterKind(r)));
    return {
      pill: networks.length ? [on.length ? "ok" : "bad", `${on.length} / ${networks.length} ${this._t("state_on")}`] : null,
      sub: on.map((n) => n.name).join(" · "),
      data: { ap: ap || !this._inv.box ? networkRouterPicture(ap || { kind: "ap" }) : networkBoxPicture(this._inv.box), networks: [...networks].sort((a, b) => Number(b.on) - Number(a.on)) },
    };
  },

  _header_dns() {
    const filters = this._filters();
    const [dns] = filters;
    const value = (k) => networkValue(this._st(dns.entities[k]));
    const number = (v) => (v === null ? null : networkNum(this._lang, v));
    const [queries, blocked, speed] = ["queries", "blocked", "speed"].map(value);
    const ratio = value("ratio") ?? (queries && blocked !== null ? (blocked / queries) * 100 : null);
    const states = filters.map((f) => this._dnsProtected(f)).filter((v) => v !== null);
    const on = !states.includes(false);
    return {
      pill: states.length ? [on ? "ok" : "bad", this._t(on ? "protection_on" : "protection_off")] : null,
      sub: [...filters.map((f) => f.title), speed !== null ? `${networkNum(this._lang, speed, speed < 10 ? 1 : 0)} ms` : ""].filter(Boolean).join(" · "),
      data: { on, ratio, ratioText: ratio === null ? "—" : `${networkNum(this._lang, ratio)} %`, queries: number(queries), blocked: number(blocked), labels: [this._t("blocked"), this._t("queries")] },
    };
  },

  _header_speed() {
    const { last, best, status } = this._speedStatus();
    const sp = this._inv.speed;
    const now = this._now();
    const day = new Intl.DateTimeFormat(this._lang, { weekday: "narrow" });
    const week = networkDailyPeaks(this._history?.download || [], 7, now).map((v, i) => ({ v, day: day.format(now - (6 - i) * 86400000) }));
    const rate = (v) => (v === null ? null : networkSplitUnit(this._formatRate(this._lang, v)));
    const tested = this._st(sp.entities.download)?.last_changed;
    return {
      pill: [status === "normal" ? "ok" : status === "no_result" ? "idle" : "warn", this._t(`speed_${status}`)],
      sub: [sp.title, last.down !== null && tested ? networkAgo(this._lang, tested, now) : ""].filter(Boolean).join(" · "),
      data: { share: best ? ((last.down || 0) / best) * 96 : 0, slow: status === "slow", down: rate(last.down), up: rate(last.up), ping: last.ping === null ? null : networkNum(this._lang, last.ping), week, labels: [this._t("download"), this._t("upload")] },
    };
  },

  _header_proxy() {
    const hosts = this._proxyHosts();
    const c = this._proxyCounts(hosts);
    const dated = hosts.filter((h) => h.expiry !== null).sort((a, b) => a.expiry - b.expiry);
    const [next] = dated;
    const days = next && Math.max(0, Math.round((next.expiry - this._now()) / 86400000));
    const ok = this._t("hosts_ok", { ok: c.ok, n: c.monitored });
    const pill = c.running === false ? ["bad", this._t("proxy_stopped")] : c.bad ? ["bad", this._t("down_n", { n: c.bad })] : c.expiring ? ["warn", networkCap(this._t("cert_soon"))] : ["ok", ok];
    const bad = hosts.find((h) => h.state === "bad");
    return {
      pill,
      sub: [bad ? bad.name : c.expiring && next ? next.name : this._inv.proxy.title, pill[1] === ok ? "" : ok].filter(Boolean).join(" · "),
      data: {
        domain: hosts[0]?.name.split(".").slice(-2).join(".") || "https://",
        running: c.running,
        hosts: hosts.map((h) => ({ name: h.name.split(".")[0], cls: h.state, icon: NETWORK_HOST_ICONS.find(([, re]) => re.test(h.name))?.[0] || "server" })),
        cert: next ? { name: next.name, soon: next.expiring, ...networkSplitUnit(new Intl.NumberFormat(this._lang, { style: "unit", unit: "day", unitDisplay: "short" }).format(days)) } : null,
      },
    };
  },

  _header_monitor() {
    const { checks, start, end } = this._monitorChecks();
    const history = this._vHistory(checks, start);
    const rows = checks
      .map((id) => {
        const st = this._st(id);
        const spans = vIntervals(history[id] || [], end - vDay, end);
        const slot = (i) => {
          const { known, down } = vStats(spans, end - vDay + i * 3600000, end - vDay + (i + 1) * 3600000);
          return !known ? "" : !down ? "up" : down * 2 >= known ? "down" : "part";
        };
        const { known, down } = vStats(spans, end - vDay, end);
        return {
          name: networkName(st, this),
          cls: /^(on|up)$/i.test(st?.state) ? "ok" : /^(off|down)$/i.test(st?.state) ? "bad" : "idle",
          pct: known ? `${networkNum(this._lang, 100 - (100 * down) / known, 1)} %` : "—",
          slots: Array.from({ length: 24 }, (_, i) => slot(i)),
        };
      })
      .sort((a, b) => Number(b.cls === "bad") - Number(a.cls === "bad"));
    const down = rows.filter((r) => r.cls === "bad");
    const up = rows.filter((r) => r.cls === "ok").length;
    return {
      pill: down.length ? ["bad", this._t("down_n", { n: down.length })] : [up ? "ok" : "idle", up ? `${up} ${this._t("online")}` : this._t("unknown")],
      sub: down.length ? down.map((r) => r.name).join(" · ") : `${this._t("v_availability")} · ${this._t("last_24h")}`,
      data: { rows, down: down.length, up, labels: [this._t("online"), this._t("offline")] },
    };
  },

  _header_settings() {
    const sources = this._inv.sources.map((s) => ({ name: NETWORK_SOURCE_NAMES[s.platform] || s.platform, on: s.state === "loaded" }));
    const on = sources.filter((s) => s.on).length;
    return {
      pill: on < sources.length ? ["warn", networkCap(this._t("not_loaded"))] : null,
      sub: this._t("sources_connected", { n: on, total: sources.length }),
      data: { sources: sources.sort((a, b) => Number(a.on) - Number(b.on)) },
    };
  },

  _banner() {
    // Before the inventory (loading, refused): the Overview's header
    const tab = this._inv ? this._tab : "overview";
    const night = !!this._hass.themes?.darkMode;
    const { pill: own, sub, short = "", data } = this[`_header_${tab}`]();
    const outage = this._online() === false;
    const pill = outage ? ["bad", this._t("pill_offline")] : own;
    const line = [outage && own && !["overview", "internet"].includes(tab) ? own[1] : "", sub].filter(Boolean).join(" · ");
    const status = pill ? `<span class="pill ${pill[0]}"><span class="dot"></span>${networkEsc(pill[1])}</span>` : "";
    const menu = this._narrow ? `<button class="menu" data-act="menu" aria-label="Menu">${networkIcon("menu")}</button>` : "";
    const refresh = networkEsc(this._t("refresh"));
    // Where its animations start: once per scene. The time of each draw would make every page different from the last one,
    // written again at each sensor read, and its animations jump.
    const key = `${tab}${night}`;
    if (this._scene?.key !== key) this._scene = { key, phase: (this._now() / 1000) % 3600 };
    const scene = networkHeaderSvg(tab, night, data, this._scene.phase);
    return `<header class="banner tone-${NETWORK_HEADER_TONE[tab]}">${tab === "overview" ? networkHeaderHills(night) : ""}<div class="head">${menu}<div class="ico ${pill ? pill[0] : ""}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${NETWORK_HEADER_ICONS[tab]}"/></svg></div><div class="htext"><div class="ttl"><span class="tn">${networkEsc(this._t(tab === "overview" ? "title" : `tab_${tab}`))}</span>${status}</div><div class="sub"><span class="wide-sub">${networkEsc(line)}</span><span class="short-sub">${networkEsc(short || line)}</span></div></div><div class="hscene">${scene}</div><button class="hbtn" data-act="refresh" aria-label="${refresh}" title="${refresh}">${networkIcon("refresh")}</button></div></header>`;
  },
});
