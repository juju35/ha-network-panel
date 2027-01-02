// The tabs at the level of the cards (ha-internet-box-card, ha-router-card, ha-switch-card, ha-dns-filter-card,
// ha-speedtest-card and the Reverse Proxy card), added to the panel's class: the overview drawn as a plan with what
// needs attention, the Internet tab (the box), the switches and access points, DNS, speed and proxy with their
// controls. Every value read from a state goes through networkEsc; the curves are the last 24 hours (recorder).
import { networkAgo, networkBits, networkDuration, networkEsc, networkNum, networkOn, networkUptime, networkValue, networkWifiOn } from "./core.js";
import { networkBoxModel, networkBoxPicture, networkRouterPicture } from "./models.js";
import { NETWORK_DNS_ART } from "./dns-art.js";
import { NetworkPanel, networkBytes, networkHttp, networkIcon, networkLeases, networkName, networkTrackers, networkVlanOf } from "./panel.js";
import { networkChassisSvg } from "./switch.js";
import { wifiCards, wifiDetails } from "./wifi.js";

/** A sparkline of the last 24 hours behind a tile, scaled on `max` (else the series' own maximum). */
export const networkSpark = (points, max = null, end = Date.now()) => {
  const start = end - 86400000;
  const pts = (points || []).filter((p) => p.t >= start);
  if (pts.length < 2) return "";
  const top = max ?? Math.max(...pts.map((p) => p.v), 1);
  const x = (t) => (((t - start) / 86400000) * 100).toFixed(2);
  const y = (v) => (38 - (Math.min(v, top) / top) * 34).toFixed(2);
  const line = pts.map((p) => `${x(p.t)},${y(p.v)}`).join(" ");
  const last = y(pts[pts.length - 1].v);
  return `<svg class="spark" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" focusable="false"><polygon points="${x(pts[0].t)},40 ${line} 100,${last} 100,40"/><polyline points="${line} 100,${last}"/></svg>`;
};

/** Who is on which Wi-Fi: the guest networks by their name, the wired by the tracker's own flag. */
export const networkLinkOf = (st) => {
  const a = st?.attributes || {};
  const ssid = a.essid || a.ssid || "";
  if (a.is_guest === true || /guest|invit|gast|ospit/i.test(ssid)) return "guest";
  if (a.is_wired === true || (!ssid && a.is_wired !== false && (a.sw_mac || a.sw_port))) return "wired";
  return ssid || a.is_wired === false ? "wifi" : "wired";
};

const NETWORK_LEVEL = (v, warn, crit) => (v === null ? "" : v >= crit ? "bad" : v >= warn ? "warn" : "");

Object.assign(NetworkPanel.prototype, {
  // ----- shared -----

  /** A tile with its value and label, the last 24 hours behind it; a click opens the entity's more-info. */
  _gauge(id, label, value, cls = "", max = null, sub = "") {
    const curve = networkSpark(this._hist?.[id], max, this._now());
    return `<button class="g ${cls}" data-act="more" data-arg="${networkEsc(id || "")}"${id ? "" : " disabled"}>${curve}<span class="gl">${networkEsc(label)}</span><b>${networkEsc(value)}</b>${sub ? `<span class="gl">${networkEsc(sub)}</span>` : ""}</button>`;
  },

  /** A button: a button press, an update install, a switch turned on or off, a rule toggled — confirmed when it cuts. */
  _actBtn(act, arg, label, cls = "", extra = "") {
    return arg ? `<button class="b ${cls}" data-act="${act}" data-arg="${networkEsc(arg)}"${extra}>${networkEsc(label)}</button>` : "";
  },

  _toggleSw(id, name) {
    const st = this._st(id);
    if (!st) return "";
    const on = networkOn(st);
    const off = st.state === "unavailable";
    return `<button class="tg${on ? " on" : ""}" role="switch" aria-checked="${on}" aria-label="${networkEsc(name || networkName(st, this))}" data-act="toggle" data-arg="${networkEsc(id)}" data-on="${on ? "0" : "1"}"${off ? " disabled" : ""}></button>`;
  },

  /** The named port down by its name, several by their count. */
  _watchedLabel(ports, n) {
    if (!n) return this._t("healthy");
    return n === 1 ? this._t("port_down", { port: ports.find((p) => p.state === "down" && p.watched).title }) : this._t("watched_down", { n });
  },

  _chip(text, cls = "") {
    return text ? `<span class="chip ${cls}">${networkEsc(text)}</span>` : "";
  },

  /** A state as text, empty when unknown or unavailable. */
  _text(id) {
    const v = this._st(id)?.state;
    return v && v !== "unknown" && v !== "unavailable" ? v : "";
  },

  _rate(id) {
    return networkBits(this._st(id));
  },

  /** The entities whose last 24 hours the tiles draw. */
  _histIds() {
    const inv = this._inv;
    const ids = [];
    const e = (o, ...k) => k.map((x) => o?.entities?.[x]).filter(Boolean);
    if (inv.box) ids.push(...e(inv.box, "rate_down", "rate_up", "cpu", "ram"), ...(inv.box.temps || []).slice(0, 3));
    for (const r of inv.routers) ids.push(...e(r, "cpu", "ram", "temperature", "rate_down", "rate_up"));
    for (const sw of inv.switches) ids.push(...e(sw, "rate_down", "rate_up", "rx_total", "tx_total"), ...(sw.platform === "snmp_device" ? e(sw, "cpu", "ram", "temperature", "poe") : []));
    for(const filter of this._filters()) ids.push(...["queries", "blocked", "ratio", "speed"].map((k) => filter.entities[k]).filter(Boolean));
    return [...new Set(ids.filter((id) => this._st(id)))];
  },

  /** The last 24 hours of the tiles' entities, read again every 10 minutes. */
  async _fetch24() {
    const ids = this._histIds();
    const key = ids.join(",");
    if (!ids.length || (key === this._h24Key && Date.now() - (this._h24At || 0) < 600000)) return;
    this._h24Key = key;
    this._h24At = Date.now();
    try {
      const end = new Date();
      const res = await this._hass.callWS({
        type: "history/history_during_period",
        start_time: new Date(end.getTime() - 86400000).toISOString(),
        end_time: end.toISOString(),
        entity_ids: ids,
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
      const hist = {};
      for (const id of ids)
        hist[id] = (res?.[id] || []).map((p) => ({ t: (p.lu ?? p.lc ?? 0) * 1000, v: Number.parseFloat(p.s) })).filter((p) => Number.isFinite(p.v) && p.t);
      this._hist = hist;
      this._render(true);
    } catch (_err) {
      // No recorder: the tiles stay without their curve
    }
  },

  // ----- Overview -----

  _pnode(pic, name, lines, cls, chip, tab) {
    return `<button class="pnode" data-act="tab" data-arg="${tab}"><span class="ppic">${pic}</span><b>${networkEsc(name)}</b>${lines
      .filter(Boolean)
      .map((l) => `<span class="pl">${networkEsc(l)}</span>`)
      .join("")}<span class="chip ${cls}">${networkEsc(chip)}</span></button>`;
  },

  _details() {
    const { entities, devices } = this._hass;
    const cached = this._wifiDetails;
    if (!cached || cached.inv !== this._inv || cached.entities !== entities || cached.devices !== devices) {
      this._wifiDetails = { ...wifiDetails(this._inv, this._hass), inv: this._inv, entities, devices };
    }
    return this._wifiDetails;
  },

  _gear() {
    return [...this._inv.routers, ...this._inv.switches];
  },

  _equipmentStatus() {
    const rows = this._gear().map(d => ({ name: d.name, ...this._health(d) }));
    const online = rows.filter(r => r.cls === "ok").length;
    const unknown = rows.filter(r => r.cls === "idle").length;
    const cls = rows.some(r => r.cls === "bad") ? "bad" : unknown ? "idle" : "ok";
    const parts = [];
    if (unknown < rows.length) parts.push(`${online}/${rows.length} ${this._t("online")}`);
    if (unknown) parts.push(`${unknown} · ${this._t("unknown")}`);
    return { rows, cls, text: parts.join(" · ") };
  },

  _equipmentCard(list = false) {
    const { rows, text } = this._equipmentStatus();
    if (!rows.length) return "";
    const body = list ? rows.map(r => `<div class="arow"><span class="d ${r.cls}"></span><span class="grow">${networkEsc(r.name)}</span>${networkEsc(r.text)}</div>`).join("") : "";
    return `<div class="c ${list ? "gear-list" : "gear-summary"}"><div class="h"><span>${networkEsc(this._t("infrastructure"))}</span><span class="s m">${networkEsc(text)}</span></div>${body}</div>`;
  },

  _wifiCounts() {
    const rows = new Map();
    const details = this._details();
    for (const id of this._inv.wifi) {
      const wlan = details.wlans.get(id);
      const counter = id.startsWith("sensor.") ? id : wlan?.count;
      if (!counter && !wlan) continue;
      const key = wlan?.device || counter;
      if (rows.has(key)) continue;
      const n = networkValue(this._st(counter));
      const name = wlan?.name || (this._st(id) ? networkName(this._st(id), this) : id);
      rows.set(key, { name, count: Number.isSafeInteger(n) && n >= 0 ? n : null });
    }
    return [...rows.values()];
  },

  _wifiSummary() {
    const rows = this._wifiCounts();
    const known = rows.filter(r => r.count !== null);
    if (!known.length) return "";
    const sum = known.reduce((n, r) => n + r.count, 0);
    const partial = known.length < rows.length ? `${this._t("partial")} · ${known.length}/${rows.length} · ` : "";
    const body = rows.map(r => {
      const bar = sum && r.count !== null ? `<div class="ins-bar" aria-hidden="true"><i style="width:${100 * r.count / sum}%"></i></div>` : "";
      return `<div class="arow"><div class="grow">${networkEsc(r.name)}${bar}</div><b>${networkEsc(r.count ?? this._t("unknown"))}</b></div>`;
    }).join("");
    return `<div class="c"><div class="h"><span>${networkEsc(this._t("wifi_connections"))}</span><span>${networkEsc(partial)}${sum}</span></div>${body}</div>`;
  },

  _planCard(content, tree, issues, columns) {
    const gear = this._equipmentStatus();
    const wan = this._health();
    const row = (label, text, cls) => `<span class="plan-row"><span class="d ${cls}"></span><span class="grow">${networkEsc(this._t(label))}</span>${networkEsc(text)}</span>`;
    const internet = this._inv.box ? row("internet", wan.text, wan.cls) : "";
    const equipment = gear.rows.length ? row("infrastructure", gear.text, gear.cls) : "";
    const alerts = issues.length ? row("needs_attention", issues.length, issues[0][0]) : "";
    return `<div class="c plan" style="--columns:${Math.max(1, columns)}"><button type="button" class="plan-toggle" data-act="topology" aria-expanded="${!!this._planOpen}" aria-controls="network-tree">${internet}${equipment}${alerts}<span class="plan-label">${networkEsc(this._t("topology"))}</span></button><div id="network-tree" class="pnodes${tree ? " tree" : ""}">${content}</div></div>`;
  },

  _plan(issues = this._attention()) {
    const inv = this._inv;
    const lang = this._lang;
    const nodes = [];
    const box = inv.box;
    if (box) {
      const wan = this._health();
      const up = networkUptime(this._st(box.entities.uptime), this._now());
      const ip = this._text(box.entities.ip);
      const conn = this._text(box.entities.connection);
      nodes.push(this._pnode(`<span class="globe${wan.cls === "bad" ? " down" : ""}">${networkIcon("web")}</span>`, this._t("internet"), [[conn.toUpperCase(), ip].filter(Boolean).join(" · "), up !== null ? this._t("online_since", { time: networkDuration(lang, up) }) : ""], wan.cls, wan.text, "internet"));
      const temp = networkValue(this._st(box.entities.temperature ?? box.temps?.[0]));
      const wifiOn = box.wifi.some((id) => networkOn(this._st(id)));
      nodes.push(this._pnode(`<img src="${networkEsc(networkBoxPicture(box))}" alt="">`, networkBoxModel(box)?.name || box.name, [this._t("down_up", { down: this._formatRate(lang, this._rate(box.entities.rate_down)), up: this._formatRate(lang, this._rate(box.entities.rate_up)) }), [temp !== null ? `${networkNum(lang, temp, 0)} °C` : "", box.wifi.length ? `${this._t("wifi")} ${this._t(wifiOn ? "state_on" : "state_off")}` : ""].filter(Boolean).join(" · ")], wan.cls, wan.text, "internet"));
    }
    inv.switches.forEach((sw, i) => {
      const ports = this._switchPorts(sw);
      const active = ports.filter((p) => p.state === "up").length;
      const watched = ports.filter((p) => p.state === "down" && p.watched).length;
      const health = this._health(sw);
      nodes.push(this._pnode(`<span class="psw">${networkChassisSvg(ports, `plan${i}`, sw.model)}</span>`, sw.name, [ports.length ? this._t("ports_active", { n: ports.length, active }) : sw.model, watched ? this._watchedLabel(ports, watched) : "", this._rate(sw.entities.rate_down) !== null ? `↓ ${this._formatRate(lang, this._rate(sw.entities.rate_down))}` : ""], health.cls, health.text, "wifi"));
    });
    for (const r of inv.routers) {
      const clients = networkValue(this._st(r.entities.clients));
      const upd = this._st(r.entities.update)?.state === "on";
      const health = this._health(r);
      nodes.push(this._pnode(`<img src="${networkEsc(networkRouterPicture(r))}" alt="">`, r.name, [clients !== null && clients > 0 ? this._t("clients_n", { n: networkNum(lang, clients) }) : r.model, r.sw_version ? `${this._t("firmware")} ${r.sw_version}` : "", upd ? this._t("update_available") : ""], health.cls, health.text, "wifi"));
    }
    if (this._topology) {
      const { gateway, children, parents } = this._topology;
      const gear = [...inv.switches, ...inv.routers];
      const cards = new Map(gear.map((d, i) => [d, nodes[i + (box ? 2 : 0)]]));
      const link = '<span class="plink" aria-hidden="true"></span>';
      const branch = (d, root = false) => {
        const kids = children.get(d);
        return `<div class="branch${root ? " root" : ""}">${root ? "" : link}${cards.get(d)}${kids ? `<div class="children">${kids.map(k => branch(k)).join("")}</div>` : ""}</div>`;
      };
      const roots = gear.filter(d => !parents.has(d) && d !== gateway);
      const head = box ? nodes.slice(0, 2).join(link) : "";
      const depth = d => 1 + Math.max(0, ...(children.get(d) || []).map(depth));
      const columns = (box ? 2 : 0) + (gateway ? depth(gateway) : 0) + roots.reduce((n, d) => n + depth(d), 0);
      return this._planCard(`${head}${gateway ? branch(gateway, !box) : ""}${roots.map(d => branch(d, true)).join("")}`, true, issues, columns);
    }
    return nodes.length ? this._planCard(nodes.join('<span class="plink" aria-hidden="true"></span>'), false, issues, nodes.length) : "";
  },

  /** What needs attention, the worst first, each with its action. */
  _attention() {
    const inv = this._inv;
    const out = [];
    const online = this._online();
    if (inv.box && online !== true) {
      const wan = this._health();
      out.push([wan.cls, `<b>${networkEsc(this._t("internet"))}</b> · ${networkEsc(wan.text)}`, ""]);
    }
    for (const d of this._gear()) {
      const health = this._health(d);
      if (health.cls === "bad" || (health.cls === "idle" && (d.entities.device_state || d.platform === "unifi"))) {
        out.push([health.cls, `<b>${networkEsc(d.name)}</b> · ${networkEsc(health.text)}`, ""]);
      }
    }
    for (const sw of inv.switches)
      for (const p of this._switchPorts(sw).filter((x) => x.state === "down" && x.watched))
        out.push(["bad", `<b>${networkEsc(sw.name)}</b> · ${networkEsc(this._t("port_down", { port: p.title }))}`, ""]);
    for (const h of this._inv.proxy ? this._proxyHosts() : []) {
      if (h.state === "bad") out.push(["bad", `<b>${networkEsc(h.name)}</b> · ${networkEsc(this._t("upstream_down"))}`, ""]);
      else if (h.expiring) out.push(["warn", `<b>${networkEsc(h.name)}</b> · ${networkEsc(this._t("cert_soon"))}`, this._actBtn("press", h.renew, this._t("renew"), "on")]);
    }
    for (const d of [inv.box, ...inv.routers, ...inv.switches].filter(Boolean)) {
      const u = this._st(d.entities.update);
      if (u?.state === "on") out.push(["warn", `<b>${networkEsc(d.name)}</b> · ${networkEsc(this._t("firmware_update", { v: u.attributes?.latest_version || "" }))}`, this._actBtn("install", u.entity_id, this._t("install"), "warn")]);
    }
    for (const id of inv.dns?.updates || []) {
      const u = this._st(id);
      if (u?.state === "on") out.push(["warn", `<b>${networkEsc(inv.dns.title)}</b> · ${networkEsc(this._t("firmware_update", { v: u.attributes?.latest_version || "" }))}`, this._actBtn("install", id, this._t("install"), "warn")]);
    }
    const missed = inv.box ? networkValue(this._st(inv.box.entities.missed_calls)) : null;
    if (missed) out.push(["warn", `<b>${networkEsc(this._t("missed_n", { n: missed }))}</b>`, this._actBtn("press", inv.box.entities.mark_calls, this._t("mark_read"), "on")]);
    if (this._dnsProtected() === false) out.push(["warn", `<b>${networkEsc(inv.dns.title)}</b> · ${networkEsc(this._t("protection_off"))}`, this._actBtn("toggle", inv.dns.switches[0], this._t("turn_on"), "on", ' data-on="1"')]);
    const priority = { bad: 0, warn: 1, idle: 2 };
    return out.sort((a, b) => priority[a[0]] - priority[b[0]]);
  },

  _tab_overview() {
    const inv = this._inv;
    const lang = this._lang;
    const nothing = !inv.box && !inv.routers.length && !inv.switches.length && !inv.wifi.length && !inv.dns && !inv.speed && !inv.proxy && !networkTrackers(this._hass.states).length;
    if (nothing) return `<div class="c empty">${networkEsc(this._t("nothing"))}<br><br><button class="b" data-act="integrations">${networkEsc(this._t("open_integrations"))}</button></div>`;
    this._fetch24();
    const att = this._attention();
    const attention = `<div class="c"><div class="h"><span>${networkEsc(this._t("needs_attention"))}</span><span class="s m">${att.length || ""}</span></div><div class="list">${
      att.length ? att.map(([cls, text, btn]) => `<div class="arow ${cls}"><span class="d ${cls}"></span><span class="grow">${text}</span>${btn}</div>`).join("") : `<div class="arow"><span class="d ok"></span><span class="grow">${networkEsc(this._t("all_good"))}</span></div>`
    }</div></div>`;
    const tiles = [];
    if (inv.box) {
      tiles.push(this._gauge(inv.box.entities.rate_down, `${this._t("internet")} ↓`, this._formatRate(lang, this._rate(inv.box.entities.rate_down))));
      tiles.push(this._gauge(inv.box.entities.rate_up, `${this._t("internet")} ↑`, this._formatRate(lang, this._rate(inv.box.entities.rate_up))));
    }
    if (inv.dns) {
      const q = networkValue(this._st(inv.dns.entities.queries));
      const r = networkValue(this._st(inv.dns.entities.ratio));
      if (q !== null) tiles.push(this._gauge(inv.dns.entities.queries, this._t("queries"), networkNum(lang, q)));
      if (r !== null) tiles.push(this._gauge(inv.dns.entities.ratio, this._t("ratio"), `${networkNum(lang, r, 1)} %`, "", 100));
    }
    for (const sw of inv.switches) if (this._rate(sw.entities.rate_down) !== null) tiles.push(this._gauge(sw.entities.rate_down, `${sw.name} ↓`, this._formatRate(lang, this._rate(sw.entities.rate_down))));
    const last = this._speedLast();
    if (last && last.down !== null) tiles.push(this._gauge(inv.speed.entities.download, this._t("last_test"), this._formatRate(lang, last.down), "", null, last.ping !== null ? `${this._t("ping")} ${networkNum(lang, last.ping, 0)} ms` : ""));
    const traffic = tiles.length ? `<div class="c"><div class="h"><span>${networkEsc(this._t("traffic"))}</span><span class="s m">${networkEsc(this._t("last_24h"))}</span></div><div class="gs">${tiles.join("")}</div></div>` : "";
    return `${this._plan(att)}<div class="ovgrid"><div class="col">${attention}${traffic}${this._servicesCard()}</div><div class="col">${this._equipmentCard()}${this._devicesCard()}${this._wifiSummary()}</div></div>`;
  },

  /** Devices: connected and away, the wired / Wi-Fi / guest split and the latest arrivals. */
  _devicesCard() {
    const trackers = this._clients();
    if (!trackers.length) return "";
    const lang = this._lang;
    const home = trackers.filter((s) => s.state === "home");
    const split = { wired: 0, wifi: 0, guest: 0 };
    for (const s of home) split[networkLinkOf(s)]++;
    const latest = [...home].sort((a, b) => Date.parse(b.last_changed) - Date.parse(a.last_changed)).slice(0, 3);
    const t = (label, n) => `<div class="t"><div class="s m">${networkEsc(this._t(label))}</div><b>${n}</b></div>`;
    return `<div class="c"><div class="h"><span>${networkEsc(this._t("tracked"))}</span><span class="s m">${networkEsc(this._t("connected_away", { home: home.length, away: trackers.length - home.length }))}</span></div><div class="kpis k3">${t("wired", split.wired)}${t("wifi", split.wifi)}${t("guest", split.guest)}</div><div class="s m sect">${networkEsc(this._t("latest"))}</div><div class="list">${latest
      .map((s) => `<div class="arow"><span class="d ok"></span><span class="grow">${networkEsc(networkName(s, this))}<span class="s m"> · ${networkEsc(s.attributes.essid || s.attributes.ssid || this._t(networkLinkOf(s)))}</span></span><span class="s m">${networkEsc(networkAgo(lang, s.last_changed))}</span></div>`)
      .join("")}</div></div>`;
  },

  /** DNS filtering, the proxy and the Wi-Fi in a line each. */
  _servicesCard() {
    const inv = this._inv;
    const lang = this._lang;
    const rows = [];
    if (inv.dns) {
      const prot = this._dnsProtected();
      const q = networkValue(this._st(inv.dns.entities.queries));
      const r = networkValue(this._st(inv.dns.entities.ratio));
      rows.push([prot === false ? "warn" : "ok", `<b>${networkEsc(inv.dns.title)}</b>${prot === null ? "" : ` · ${networkEsc(this._t(prot ? "protection_on" : "protection_off"))}`}`, [q !== null ? networkNum(lang, q) : "", r !== null ? `${networkNum(lang, r, 0)} %` : ""].filter(Boolean).join(" · "), "dns"]);
    }
    if (inv.proxy) {
      const c = this._proxyCounts(this._proxyHosts());
      rows.push([c.bad ? "bad" : "ok", `<b>${networkEsc(inv.proxy.title)}</b> · ${networkEsc(this._t("hosts_ok", { ok: c.ok, n: c.monitored }))}`, c.bad ? this._t("down_n", { n: c.bad }) : "", "proxy"]);
    }
    if (inv.wifi.length) {
      const on = inv.wifi.filter((id) => networkWifiOn(this._st(id)));
      rows.push(["ok", `<b>${networkEsc(this._t("wifi"))}</b> · ${networkEsc(inv.wifi.map((id) => `${networkName(this._st(id), this)} ${this._t(networkWifiOn(this._st(id)) ? "state_on" : "state_off")}`).join(", "))}`, `${on.length} / ${inv.wifi.length}`, "wifi"]);
    }
    if (inv.speed) {
      const last = this._speedLast();
      rows.push(["ok", `<b>${networkEsc(inv.speed.title)}</b> · ${networkEsc(last.down !== null ? this._formatRate(lang, last.down) : this._t("no_test"))}`, last.ping !== null ? `${networkNum(lang, last.ping, 0)} ms` : "", "speed"]);
    }
    if (!rows.length) return "";
    return `<div class="c"><div class="h"><span>${networkEsc(this._t("services"))}</span></div><div class="list">${rows
      .map(([cls, text, end, tab]) => `<button class="arow ${cls === "ok" ? "" : cls}" data-act="tab" data-arg="${tab}"><span class="d ${cls}"></span><span class="grow">${text}</span><span class="s ${cls === "bad" ? "bad" : "m"}">${networkEsc(end)}</span></button>`)
      .join("")}</div></div>`;
  },

  // ----- Internet (the box) -----

  _tab_internet() {
    const box = this._inv.box;
    const lang = this._lang;
    const e = box.entities;
    this._fetch24();
    const wan = this._health();
    const up = networkUptime(this._st(e.uptime), this._now());
    const conn = this._text(e.connection);
    const ip = this._text(e.ip);
    const missed = networkValue(this._st(e.missed_calls));
    const model = networkBoxModel(box);
    const facts = [
      `<span class="pill ${wan.cls}"><span class="dot"></span>${networkEsc(wan.text)}</span>`,
      conn ? this._chip(conn.toUpperCase()) : "",
      ip ? this._chip(ip) : "",
      up !== null ? this._chip(this._t("online_since", { time: networkDuration(lang, up) })) : "",
      missed ? this._chip(this._t("missed_n", { n: missed }), "warn") : "",
      this._st(e.update)?.state === "on" ? this._chip(this._t("update_available"), "warn") : "",
    ].join("");
    const pic = `<img src="${networkEsc(networkBoxPicture(box))}" alt="">`;
    const head = `<div class="dhead"><div class="dpic">${networkHttp(box.url) ? `<a href="${networkEsc(box.url)}" target="_blank" rel="noopener noreferrer">${pic}</a>` : pic}</div><div class="grow"><div class="dname">${networkEsc(model?.name || box.name)}<span class="s m">${networkEsc([box.manufacturer, box.sw_version ? `${this._t("firmware")} ${box.sw_version}` : ""].filter(Boolean).join(" · "))}</span></div><div class="chips">${facts}</div></div>${this._actBtn("press", e.reboot, this._t("restart"), "on", ' data-ask="1"')}</div>`;
    const tiles = [this._gauge(e.rate_down, `↓ ${this._t("download")}`, this._formatRate(lang, this._rate(e.rate_down))), this._gauge(e.rate_up, `↑ ${this._t("upload")}`, this._formatRate(lang, this._rate(e.rate_up)))];
    const last = this._speedLast();
    if (last && last.down !== null) {
      tiles.push(this._gauge(this._inv.speed.entities.download, `↓ ${this._t("last_test")}`, this._formatRate(lang, last.down), "", null, last.ping !== null ? `${this._t("ping")} ${networkNum(lang, last.ping, 0)} ms` : ""));
      if (last.up !== null) tiles.push(this._gauge(this._inv.speed.entities.upload, `↑ ${this._t("last_test")}`, this._formatRate(lang, last.up)));
    }
    for (const id of box.temps || []) {
      const v = networkValue(this._st(id));
      if (v !== null) tiles.push(this._gauge(id, networkName(this._st(id), this).replace(box.name, "").trim() || this._t("temperature"), `${networkNum(lang, v, 0)} °C`, NETWORK_LEVEL(v, +this._prefs().temp || 65, 80), 100));
    }
    for (const id of box.fans || []) {
      const v = networkValue(this._st(id));
      if (v !== null) tiles.push(this._gauge(id, networkName(this._st(id), this).replace(box.name, "").trim() || this._t("fan"), `${networkNum(lang, v)} ${this._st(id)?.attributes?.unit_of_measurement || "rpm"}`));
    }
    const services = [];
    if (box.wifi.length) services.push(`<div class="arow"><span class="grow"><b>${networkEsc(this._t("wifi"))}</b> · ${networkEsc(box.wifi.map((id) => networkName(this._st(id), this)).join(", "))}</span>${box.wifi.map((id) => this._toggleSw(id)).join("")}</div>`);
    if (e.missed_calls) services.push(`<div class="arow ${missed ? "warn" : ""}"><span class="grow"><b>${networkEsc(this._t("missed_calls"))}</b> · ${networkEsc(networkNum(lang, missed ?? 0))}</span>${missed ? this._actBtn("press", e.mark_calls, this._t("mark_read"), "on") : ""}</div>`);
    const native = networkValue(this._st(e.clients));
    const clients = this._clients();
    if (native !== null || clients.length) services.push(`<div class="arow"><span class="grow"><b>${networkEsc(native !== null ? this._t("connected_devices") : `${this._t("tracked")} · ${this._t("online")}`)}</b></span><b>${networkEsc(networkNum(lang, native ?? clients.filter(s => s.state === "home").length))}</b></div>`);
    const disk = this._st(e.disk);
    const storage = disk
      ? `<div><div class="s m sect">${networkEsc(this._t("storage"))}</div><div class="list"><button class="arow" data-act="more" data-arg="${networkEsc(e.disk)}" style="display:block;text-align:left"><div class="r"><b>${networkEsc(networkName(disk, this).replace(box.name, "").trim() || this._t("storage"))}</b><span class="s m">${networkEsc(`${disk.state} ${disk.attributes?.unit_of_measurement || ""}`)}</span></div>${disk.attributes?.unit_of_measurement === "%" ? `<div class="bar"><i style="${+disk.state>=(+this._prefs().disk||85)?"background:#d66b35;":""}width:${Math.min(100, Number(disk.state) || 0)}%"></i></div>` : ""}</button></div></div>`
      : "";
    return `<div class="c">${head}<div class="gs">${tiles.join("")}</div><div class="grid2" style="margin-top:4px"><div><div class="s m sect">${networkEsc(this._t("services"))}</div><div class="list">${services.join("")}</div></div>${storage}</div></div>`;
  },

  // ----- Wi-Fi & switches -----

  _reportedPorts(sw, extra) {
    const fallback = this._switchPorts(sw);
    const namedPorts = new Map(fallback.filter(p => p.watched).map(p => [p.label, p]));
    return extra?.ports?.length ? extra.ports.map(p => {
      const saved = namedPorts.get(p.label);
      return saved ? { ...p, watched: true, title: saved.title } : p;
    }) : fallback;
  },

  _switchCard(sw, i, extra) {
    const lang = this._lang;
    const e = sw.entities;
    const ports = this._reportedPorts(sw, extra);
    const active = ports.filter((p) => p.state === "up").length;
    const watched = ports.filter((p) => p.state === "down" && p.watched).length;
    const up = networkUptime(this._st(e.uptime), this._now());
    // The ports the user named, with their number and state
    const named = ports.filter((p) => p.watched);
    // Its uptime, then the ports the user named, in one row of chips (the header says model and firmware, as on an
    // access point's card)
    const health = this._health(sw);
    const chips = [this._chip(health.text, health.cls), up !== null ? this._chip(this._t("online_since", { time: networkDuration(lang, up) })) : "", ...named.map((p) => this._chip(`${p.label} · ${p.title}`, p.state === "up" ? "ok" : p.state === "down" ? "bad" : ""))].join("");
    const names = chips ? `<div class="chips pnames">${chips}</div>` : "";
    const complete = ports.length && !(extra?.ports?.length && ports.some(p => p.state === "unknown"));
    const metrics = [];
    if (extra || sw.platform === "snmp_device") {
      for (const [id, label, unit] of [[e.cpu, this._t("cpu"), "%"], [e.ram, this._t("ram"), "%"], [e.temperature || sw.temps?.[0], this._t("temperature"), "°C"], [extra?.poe || e.poe, "PoE", "W"]]) {
        const st = this._st(id);
        const value = networkValue(st);
        const actual = st?.attributes?.unit_of_measurement;
        if (value !== null && (actual === unit || (unit === "°C" && actual === "°F"))) metrics.push(this._gauge(id, label, `${networkNum(lang, value, 1)} ${actual}`));
      }
    }
    const tiles = [
      `<div class="g ${watched ? "warn" : ""}"><span class="gl">${networkEsc(this._t("ports_up"))}</span><b>${complete ? `${active} / ${ports.length}` : "—"}</b>${watched ? `<span class="gl">${networkEsc(this._watchedLabel(ports, watched))}</span>` : ""}</div>`,
      ...metrics,
      this._traffic(e.rate_down, e.rx_total, `↓ ${this._t("received")}`) || this._portsTraffic(sw, "rate_down", `↓ ${this._t("received")}`),
      this._traffic(e.rate_up, e.tx_total, `↑ ${this._t("sent")}`) || this._portsTraffic(sw, "rate_up", `↑ ${this._t("sent")}`),
    ].join("");
    const power = this._st(e.power) ? `<div class="r" style="margin-top:10px"><span class="s m">${networkEsc(this._t("power"))}</span>${this._toggleSw(e.power, sw.name)}</div>` : "";
    const chassis = extra && !ports.length ? "" : this._customSwitch(sw,ports) || networkChassisSvg(ports, `tab${i}`, sw.model);
    return `<div class="c swc"><div class="h"><span>${networkEsc(sw.name)}</span><span class="s m">${networkEsc([sw.model, sw.sw_version ? `${this._t("firmware")} ${sw.sw_version}` : ""].filter(Boolean).join(" · "))}</span></div>${chassis}${names}<div class="gs">${tiles}</div>${power}</div>`;
  },

  /** The traffic of a switch whose ports only have rates (SNMP Device): theirs, added up. */
  _portsTraffic(sw, slot, label) {
    const ids = sw.ports.map((p) => p[slot]).filter(Boolean);
    if (!ids.length) return "";
    // Without a value (the switch no longer answers), the tile stays: the page would get shorter, and scroll up.
    const rates = ids.map((id) => this._rate(id)).filter((v) => v !== null);
    return this._gauge("", label, this._formatRate(this._lang, rates.length ? rates.reduce((a, b) => a + b, 0) : null));
  },

  /** A switch's traffic: its rate, else its counter. Byte units are scaled; every other unit is preserved. */
  _traffic(rate, total, label) {
    const bits = this._rate(rate);
    if (bits !== null) return this._gauge(rate, label, this._formatRate(this._lang, bits));
    const st = this._st(total);
    const v = networkValue(st);
    return v === null ? "" : this._gauge(total, label, networkBytes(this._lang, v, st.attributes?.unit_of_measurement));
  },

  _apCard(r, extra) {
    const lang = this._lang;
    const e = r.entities;
    const health = this._health(r);
    const clients = networkValue(this._st(extra?.count || e.clients));
    const u = this._st(e.update);
    const up = networkUptime(this._st(e.uptime), this._now());
    const cpu = networkValue(this._st(e.cpu));
    const ram = networkValue(this._st(e.ram));
    const temp = networkValue(this._st(e.temperature));
    const chips = [
      this._chip(health.text, health.cls),
      u?.state === "on" ? this._chip(this._t("firmware_update", { v: u.attributes?.latest_version || "" }), "warn") : "",
      clients !== null && (clients > 0 || extra?.count) ? this._chip(this._t("clients_n", { n: networkNum(lang, clients) })) : "",
      up !== null ? this._chip(this._t("online_since", { time: networkDuration(lang, up) })) : "",
    ].join("");
    const tiles = [
      cpu !== null ? this._gauge(e.cpu, this._t("cpu"), `${networkNum(lang, cpu, 0)} %`, NETWORK_LEVEL(cpu, +this._prefs().cpu || 75, 90), 100) : "",
      ram !== null ? this._gauge(e.ram, this._t("ram"), `${networkNum(lang, ram, 0)} %`, NETWORK_LEVEL(ram, +this._prefs().ram || 80, 92), 100) : "",
      temp !== null ? this._gauge(e.temperature, this._t("temperature"), `${networkNum(lang, temp, 0)} °C`, NETWORK_LEVEL(temp, +this._prefs().temp || 70, 85), 100) : "",
      this._rate(e.rate_up) !== null ? this._gauge(e.rate_up, "↑ "+this._t("upload"), this._formatRate(lang, this._rate(e.rate_up))) : "",
      this._rate(e.rate_down) !== null ? this._gauge(e.rate_down, `↓ ${this._t("download")}`, this._formatRate(lang, this._rate(e.rate_down))) : "",
    ].join("");
    const btns = [u?.state === "on" ? this._actBtn("install", u.entity_id, this._t("install"), "warn") : "", this._actBtn("press", e.reboot, this._t("restart"), "on", ' data-ask="1"'), networkHttp(r.url) ? `<a class="b" href="${networkEsc(r.url)}" target="_blank" rel="noopener noreferrer">${networkEsc(this._t("open_admin"))}</a>` : ""].join("");
    return `<div class="c"><div class="h"><span>${networkEsc(r.name)}</span><span class="s m">${networkEsc([r.model, r.sw_version ? `${this._t("firmware")} ${r.sw_version}` : ""].filter(Boolean).join(" · "))}</span></div><div class="dhead sm"><div class="dpic sm"><img src="${networkEsc(networkRouterPicture(r))}" alt=""></div><div class="grow chips">${chips}</div><div class="chips">${btns}</div></div>${tiles ? `<div class="gs">${tiles}</div>` : ""}</div>`;
  },

  // Read only infrastructure, at most once a minute while the Wi-Fi tab is rendered.
  // A refresh replaces the inventory, invalidating pending responses and cached ports.
  async _wifiSites(inv) {
    if (!this._hass.config?.components?.includes("unifi_insights")) return;
    const previous = this._wifiRequest;
    if (previous?.inv === inv && Date.now() - previous.at < 60000) return;
    const request = { inv, at: Date.now(), sites: previous?.inv === inv ? previous.sites : [] };
    this._wifiRequest = request;
    try {
      const sources = await this._hass.callWS({ type: "unifi_insights/topology/sources" });
      if (this._inv !== inv || this._wifiRequest !== request) return;
      const responses = await Promise.allSettled(sources.flatMap(({ entry_id, sites }) =>
        sites.map(site => this._hass.callWS({ type: "unifi_insights/topology/get", entry_id, site_id: site.id, max_clients: 0 }))));
      request.sites = responses.filter(r => r.status === "fulfilled").map(r => r.value);
    } catch {
      request.sites = [];
    }
    if (this._wifiRequest === request && this._inv === inv && ["wifi", "insights"].includes(this._tab) && this.isConnected) this._render(true);
  },

  _wifiInventory() {
    const inv = this._inv;
    const details = this._details();
    if (details.equipment.size) this._wifiSites(inv);
    const sites = this._wifiRequest?.inv === inv && this._hass.config?.components?.includes("unifi_insights") ? this._wifiRequest.sites : [];
    const cards = wifiCards(inv, details, sites, this._hass.states);
    return { cards, details };
  },

  _tab_wifi() {
    const inv = this._inv;
    this._fetch24();
    const { cards, details } = this._wifiInventory();
    const trackers = this._clients().filter((s) => s.state === "home");
    const hasCounts = this._wifiCounts().some(row => row.count !== null);
    const wifi = inv.wifi.length
      ? `<div class="c"><div class="h"><span>${networkEsc(this._t("wifi_networks"))}</span><span class="s m">${inv.wifi.length}</span></div><div class="list">${inv.wifi
          .map((id) => {
            const st = this._st(id);
            const on = networkWifiOn(st);
            const owners = [inv.box, ...inv.routers].filter((d) => d?.wifi?.includes(id)).map((d) => d.name);
            // A clients sensor (UniFi without admin rights) is the count itself, and has no switch to toggle
            const sensor = id.startsWith("sensor.");
            const wlan = details.wlans.get(id);
            const label = networkName(st, this);
            const name = label === st?.attributes?.friendly_name ? wlan?.name || label : label;
            const count = sensor ? networkValue(st) : networkValue(this._st(wlan?.count));
            const tracked = trackers.filter(t => (t.attributes.essid || t.attributes.ssid) === name).length;
            const fallback = !hasCounts && tracked ? `${this._t("tracked")} · ${tracked}` : this._t(wlan || sensor ? "unknown" : "state_on");
            const status = count !== null ? this._t("clients_n", { n: networkNum(this._lang, count) }) : fallback;
            const unavailable = !st || ["unknown", "unavailable"].includes(st.state);
            const text = unavailable && !sensor ? this._t("unknown") : on || sensor ? status : this._t("state_off");
            const owner = owners.filter(value => value && !name?.toLowerCase().includes(value.toLowerCase())).join(", ");
            return `<div class="arow"><span class="d ${on ? "ok" : ""}"></span><span class="grow"><b>${networkEsc(name || id)}</b><span class="s m"> · ${networkEsc([owner, text].filter(Boolean).join(" · "))}</span></span>${sensor ? "" : this._toggleSw(id)}</div>`;
          })
          .join("")}</div></div>`
      : "";
    const equipment = cards.map(d => {
      const i = inv.switches.indexOf(d);
      const extra = details.equipment.get(d);
      return i < 0 ? this._apCard(d, extra) : this._switchCard(d, i, extra);
    }).join("");
    if (!wifi && !equipment) return this._empty("empty_wifi");
    return `<div class="balanced">${equipment}${wifi}</div>`;
  },

  // ----- DNS -----

  _tab_dns() {
    return this._filters().map(dns=>this._dnsView(dns)+this._versions(dns)).join("");
  },
  _dnsView(dns) {
    const lang = this._lang;
    const e = dns.entities;
    this._fetch24();
    const val = (id) => networkValue(this._st(id));
    const q = val(e.queries);
    const b = val(e.blocked);
    const ratio = val(e.ratio) ?? (q ? ((b ?? 0) / q) * 100 : null);
    const speed = val(e.speed);
    const prot = this._dnsProtected(dns);
    const pill = prot === null ? "" : `<span class="pill ${prot ? "ok" : "warn"}"><span class="dot"></span>${networkEsc(this._t(prot ? "protection_on" : "protection_off"))}</span>`;
    const tiles = [
      this._gauge(e.queries, this._t("queries"), q === null ? "—" : networkNum(lang, q)),
      this._gauge(e.blocked, this._t("blocked"), b === null ? "—" : networkNum(lang, b), "bad"),
      this._gauge(e.ratio, this._t("ratio"), ratio === null ? "—" : `${networkNum(lang, ratio, 1)} %`, "", 100),
      speed !== null ? this._gauge(e.speed, this._t("avg_time"), `${networkNum(lang, speed, speed < 10 ? 1 : 0)} ms`) : "",
    ].join("");
    const settings = dns.switches
      .map((id) => {
        const st = this._st(id);
        const on = networkOn(st);
        const label = networkName(st, this).replace(new RegExp(`^${dns.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`, "i"), "") || networkName(st, this);
        return `<button class="chip set${on ? " ok" : ""}" data-act="toggle" data-arg="${networkEsc(id)}" data-on="${on ? "0" : "1"}" aria-pressed="${on}">${networkEsc(label)}</button>`;
      })
      .join("");
    const details = (dns.details || [])
      .map((id) => {
        const st = this._st(id);
        if (!st || st.state === "unknown") return "";
        const v = networkValue(st);
        return `<button class="arow" data-act="more" data-arg="${networkEsc(id)}"><span class="grow">${networkEsc(networkName(st, this).replace(dns.title, "").trim() || networkName(st, this))}</span><b>${networkEsc(v !== null ? `${networkNum(lang, v, 1)}${st.attributes?.unit_of_measurement === "%" ? " %" : ""}` : st.state)}</b></button>`;
      })
      .join("");
    const updates = (dns.updates || [])
      .map((id) => this._st(id))
      .filter((u) => u?.state === "on")
      .map((u) => `<button class="chip warn" data-act="more" data-arg="${networkEsc(u.entity_id)}">${networkEsc(this._t("firmware_update", { v: u.attributes?.latest_version || "" }))}</button>`)
      .join("");
    const buttons = (dns.buttons || []).map((id) => this._actBtn("press", id, networkName(this._st(id), this).replace(dns.title, "").trim() || this._t("refresh"), "on")).join("");
    return `<div class="grid2"><div class="c"><div class="dnsart">${NETWORK_DNS_ART}</div><div class="h"><span>${networkEsc(this._t("dns_filter"))}<span class="s m"> · ${networkEsc(dns.title)}</span></span>${pill}</div><div class="gs g2">${tiles}</div></div><div class="c">${settings ? `<div class="s m sect">${networkEsc(this._t("settings_dns"))}</div><div class="chips">${settings}</div>` : ""}${details ? `<div class="s m sect">${networkEsc(this._t("details"))}</div><div class="list">${details}</div>` : ""}${updates || buttons ? `<div class="r" style="margin-top:12px"><div class="chips">${updates}</div><div class="chips">${buttons}</div></div>` : ""}</div></div>`;
  },

  // ----- Speed -----

  _speedDial(v, top) {
    const f = top ? Math.max(0, Math.min(1, v / top)) : 0;
    const a = Math.PI * (1 - f);
    const cx = 100 + 82 * Math.cos(a);
    const cy = 100 - 82 * Math.sin(a);
    const nx = 100 + 66 * Math.cos(a);
    const ny = 100 - 66 * Math.sin(a);
    return `<svg class="dial" viewBox="0 0 200 112" aria-hidden="true" focusable="false"><path class="bg" d="M18 100 A82 82 0 0 1 182 100"/>${f > 0 ? `<path class="fg" d="M18 100 A82 82 0 0 1 ${cx.toFixed(1)} ${cy.toFixed(1)}"/>` : ""}<line x1="100" y1="100" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}"/><circle cx="100" cy="100" r="6"/></svg>`;
  },

  /** The last test, the week behind it, what it is compared with (the plan, else the week's best) and its status. */
  _speedStatus() {
    const last = this._speedLast();
    const st = this._st(this._inv.speed.entities.download);
    const factor = networkBits(st) !== null && networkValue(st) ? networkBits(st) / networkValue(st) : 1e6;
    const week = (this._history?.download || []).filter((p) => p.t >= Date.now() - 7 * 86400000).map((p) => ({ t: p.t, v: p.v * factor }));
    const plan = +this._prefs().plan * 1e6;
    const best = plan || Math.max(last.down || 0, ...week.map((p) => p.v));
    const avg = week.length ? week.reduce((a, p) => a + p.v, 0) / week.length : null;
    const slow = week.length ? week.reduce((m, p) => (p.v < m.v ? p : m), week[0]) : null;
    const median = week.length ? [...week].sort((a, b) => a.v - b.v)[Math.floor(week.length / 2)].v : null;
    const status = last.down === null ? "no_result" : (plan || median) && last.down < (plan || median) / 2 ? "slow" : last.ping !== null && last.ping > 100 ? "high_latency" : "normal";
    return { last, plan, best, avg, slow, median, status };
  },

  _tab_speed() {
    const sp = this._inv.speed;
    const lang = this._lang;
    const st = this._st(sp.entities.download);
    const { last, plan, best, avg, slow, median, status } = this._speedStatus();
    const jitter = networkValue(this._st(sp.entities.jitter));
    const loss = networkValue(this._st(sp.entities.loss));
    const server = st?.attributes?.server_name || st?.attributes?.server || null;
    const rows = [
      [`↑ ${this._t("upload")}`, this._formatRate(lang, last.up)],
      [this._t("ping"), [last.ping !== null ? `${networkNum(lang, last.ping, 0)} ms` : "—", jitter !== null ? `${this._t("jitter")} ${networkNum(lang, jitter, 1)} ms` : ""].filter(Boolean).join(" · ")],
      loss !== null ? [this._t("loss"), `${networkNum(lang, loss, 1)} %`] : null,
      server ? [this._t("server"), server] : null,
    ].filter(Boolean);
    const chart = this._chart([
      { cls: "dn", points: this._history?.download || [] },
      { cls: "up", points: this._history?.upload || [] },
    ]);
    const run = sp.button ? this._actBtn("press", sp.button, this._t("run_test"), "on") : `<button class="b on" data-act="test" data-arg="${networkEsc(sp.entities.download || "")}">${networkEsc(this._t("run_test"))}</button>`;
    return `<div class="grid2"><div class="c"><div class="h"><span>${networkEsc(sp.title)}</span><span class="pill ${status === "normal" ? "ok" : status === "no_result" ? "idle" : "warn"}"><span class="dot"></span>${networkEsc(this._t(`speed_${status}`))}</span></div><div class="dialrow">${this._speedDial(last.down || 0, best || 1)}<div><div class="big">${networkEsc(this._formatRate(lang, last.down))}</div><div class="s m">${networkEsc(plan && last.down!==null ? Math.round(last.down/best*100)+" % · "+this._prefs().plan+" Mb/s" : this._t("of_best", { pct: best && last.down ? networkNum(lang, (last.down / best) * 100, 0) : "—" }))}</div><div class="s m">${st ? networkEsc(networkAgo(lang, st.last_changed)) : ""}</div></div></div><div class="list">${rows.map(([k, v]) => `<div class="arow"><span class="grow">${networkEsc(k)}</span><b>${networkEsc(v)}</b></div>`).join("")}</div><div class="r" style="margin-top:12px"><span></span>${run}</div></div><div class="c"><div class="h"><span>${networkEsc(this._t("speed_30d", { name: sp.title }))}</span><div class="legend"><span><i style="background:var(--nw-ok)"></i>${networkEsc(this._t("download"))}</span><span><i style="background:var(--nw-accent)"></i>${networkEsc(this._t("upload"))}</span></div></div>${chart}<div class="kpis" style="margin-top:12px">${avg !== null ? `<div class="t"><div class="s m">${networkEsc(this._t("avg_7d"))}</div><b>${networkEsc(this._formatRate(lang, avg))}</b></div>` : ""}${slow ? `<div class="t ${median && slow.v < median / 2 ? "warn" : ""}"><div class="s m">${networkEsc(this._t("slowest"))}</div><b>${networkEsc(this._formatRate(lang, slow.v))}</b><div class="s m">${networkEsc(new Date(slow.t).toLocaleString(lang, { weekday: "short", hour: "numeric", minute: "2-digit" }))}</div></div>` : ""}</div></div></div>`;
  },

  // ----- Proxy (Zoraxy's controls, a switch per rule) -----

  _proxyExtras() {
    const px = this._inv.proxy;
    const ids = (px.controls || []).filter((id) => this._st(id));
    // The device name all the controls start with ("Zoraxy HTTPS redirect") is left out
    const names = ids.map((id) => networkName(this._st(id), this));
    const first = names[0]?.split(" ")[0] || "";
    const strip = names.length > 1 && names.every((n) => n.startsWith(`${first} `));
    const controls = ids.map((id, i) => `<div class="arow"><span class="grow">${networkEsc(strip ? names[i].slice(first.length + 1) : names[i])}</span>${this._toggleSw(id)}</div>`).join("");
    const rules = this._st(px.summary?.rules)?.attributes?.rules;
    const hosts = new Map(this._proxyHosts().map((h) => [h.name, h]));
    const ruleRows = Array.isArray(rules)
      ? rules
          .map((r) => {
            const host = hosts.get(r.domain);
            const cls = host?.state === "bad" ? "bad" : r.enabled ? "ok" : "";
            return `<div class="arow ${cls === "bad" ? "bad" : ""}"><span class="d ${cls}"></span><span class="grow">${networkEsc(r.domain)}<span class="s m"> → ${networkEsc(r.target || "")}</span></span><button class="tg${r.enabled ? " on" : ""}" role="switch" aria-checked="${!!r.enabled}" aria-label="${networkEsc(r.domain)}" data-act="rule" data-arg="${networkEsc(r.domain)}" data-on="${r.enabled ? "0" : "1"}"></button></div>`;
          })
          .join("")
      : "";
    return { controls, rules: ruleRows };
  },

  // ----- Insights (only the inventory and the trackers' own attributes; no invented values) -----

  /** A node's CPU, memory and uptime, as one line ("" when none reads). */
  _nodeStats(r) {
    const lang = this._lang;
    const e = r.entities || {};
    const cpu = networkValue(this._st(e.cpu));
    const ram = networkValue(this._st(e.ram));
    const up = networkUptime(this._st(e.uptime), this._now());
    return [cpu !== null ? `${this._t("cpu")} ${networkNum(lang, cpu, 0)} %` : "", ram !== null ? `${this._t("ram")} ${networkNum(lang, ram, 0)} %` : "", up !== null ? networkDuration(lang, up) : ""].filter(Boolean).join(" · ");
  },

  /** Live WAN rates and the recorder's 30-day speed test average. */
  _insightWan() {
    const inv = this._inv;
    const lang = this._lang;
    const tiles = [];
    if (inv.box) {
      const d = this._rate(inv.box.entities.rate_down);
      const u = this._rate(inv.box.entities.rate_up);
      if (d !== null) tiles.push(this._gauge(inv.box.entities.rate_down, this._t("download"), this._formatRate(lang, d)));
      if (u !== null) tiles.push(this._gauge(inv.box.entities.rate_up, this._t("upload"), this._formatRate(lang, u)));
    }
    const last = this._speedLast();
    if (last && last.down !== null && inv.speed)
      tiles.push(this._gauge(inv.speed.entities.download, this._t("last_test"), this._formatRate(lang, last.down), "", null, last.ping !== null ? `${this._t("ping")} ${networkNum(lang, last.ping, 0)} ms` : ""));
    const st = inv.speed ? this._st(inv.speed.entities.download) : null;
    const bits = st ? networkBits(st) : null;
    const n = st ? networkValue(st) : null;
    const factor = bits !== null && n ? bits / n : null;
    const points = (this._history?.download || []).filter((p) => p.t >= Date.now() - 30 * 86400000);
    const avg = points.length && factor !== null ? (points.reduce((a, p) => a + p.v, 0) / points.length) * factor : null;
    if (!tiles.length && avg === null) return "";
    return `<div class="c"><div class="h"><span>${networkEsc(this._t("insights_wan"))}</span></div>${tiles.length ? `<div class="gs">${tiles.join("")}</div>` : ""}${avg !== null ? `<div class="ins-note">${networkEsc(`${this._t("avg_30d")}: ${this._formatRate(lang, avg)}`)}</div>` : ""}</div>`;
  },

  /** A card of the connected trackers grouped by `keyOf` (no key: left out), the largest groups first. */
  _trackerGroups(title, keyOf, extra = () => "") {
    const groups = new Map();
    for (const s of this._clients()) {
      const key = s.state === "home" ? keyOf(s) : null;
      if (!key) continue;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(s);
    }
    if (!groups.size) return "";
    const rows = [...groups.entries()]
      .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
      .slice(0, 12)
      .map(([key, list]) => {
        const names = list.slice(0, 3).map((s) => networkName(s, this)).join(", ") + (list.length > 3 ? ` +${list.length - 3}` : "");
        return `<div class="arow"><span class="grow"><b>${networkEsc(key)}</b><div class="s m">${networkEsc(names)}</div></span>${extra(list)}<b>${networkEsc(this._t("clients_n", { n: list.length }))}</b></div>`;
      })
      .join("");
    return `<div class="c"><div class="h"><span>${networkEsc(this._t(title))}</span><span class="s m">${groups.size}</span></div><div class="list">${rows}</div></div>`;
  },

  /** Connected Wi-Fi devices grouped by the SSID their tracker reports (wired devices have none). */
  _insightSsids() {
    return this._wifiSummary() || this._trackerGroups("insights_ssids", (s) => (networkLinkOf(s) === "wired" ? null : String(s.attributes.essid || s.attributes.ssid || "").trim() || this._t("unknown")));
  },

  /** The leased and reserved devices grouped by the configured networks (CIDR map), reserved share as a bar. */
  _insightVlans() {
    const map = this._inv.settings?.vlan_map;
    const { byMac } = networkLeases(this);
    if (!byMac.size || !map || !Object.keys(map).length) return "";
    const groups = new Map();
    for (const c of byMac.values()) {
      const name = networkVlanOf(c.ip, map) || this._t("unknown");
      if (!groups.has(name)) groups.set(name, { total: 0, reserved: 0, names: [] });
      const g = groups.get(name);
      g.total++;
      if (c.reserved) g.reserved++;
      if (g.names.length < 3 && (c.hostname || c.ip)) g.names.push(c.hostname || c.ip);
    }
    const rows = [...groups.entries()]
      .sort((a, b) => b[1].total - a[1].total || a[0].localeCompare(b[0]))
      .slice(0, 12)
      .map(([name, g]) => {
        const sub = [`${this._t("reserved")} ${g.reserved} / ${g.total}`, g.names.join(", ")].filter(Boolean).join(" · ");
        return `<div class="arow"><span class="grow"><b>${networkEsc(name)}</b><div class="s m">${networkEsc(sub)}</div><div class="ins-bar"><i style="width:${Math.round((g.reserved / g.total) * 100)}%"></i></div></span><b>${networkEsc(this._t("clients_n", { n: g.total }))}</b></div>`;
      })
      .join("");
    return `<div class="c"><div class="h"><span>${networkEsc(this._t("insights_vlans"))}</span><span class="s m">${groups.size}</span></div><div class="list">${rows}</div></div>`;
  },

  /** Connected devices grouped by the access point their tracker reports, with their link types. */
  _insightBackhaul() {
    const types = (list) => [...new Set(list.map((s) => String(s.attributes.connection_type || "").trim()).filter(Boolean))].map((t) => this._chip(t)).join("");
    return this._trackerGroups("insights_backhaul", (s) => String(s.attributes.ap_device || s.attributes.router || "").trim() || null, types);
  },

  /** Switch ports and nodes: real port states and CPU / memory / uptime, nothing synthetic. */
  _insightHealth() {
    const inv = this._inv;
    const { details } = this._wifiInventory();
    const rows = [];
    for (const sw of inv.switches) {
      const ports = this._reportedPorts(sw, details.equipment.get(sw));
      const up = ports.filter((p) => p.state === "up").length;
      const down = ports.filter((p) => p.state === "down" && p.watched);
      const total = ports.length && ports.every(p => p.state !== "unknown") ? `${up} / ${ports.length}` : "—";
      const sub = [`${this._t("ports_up")}: ${total}`, down.length ? this._watchedLabel(ports, down.length) : ""].filter(Boolean).join(" · ");
      const health = this._health(sw);
      rows.push(`<div class="arow ${down.length ? "warn" : ""}"><span class="d ${health.cls}"></span><span class="grow"><b>${networkEsc(sw.name)}</b><div class="s m">${networkEsc(health.text)} · ${networkEsc(sub)}</div></span></div>`);
    }
    for (const r of inv.routers) {
      const stats = this._nodeStats(r);
      const health = this._health(r);
      rows.push(`<div class="arow"><span class="d ${health.cls}"></span><span class="grow"><b>${networkEsc(r.name)}</b><div class="s m">${networkEsc([health.text, stats].filter(Boolean).join(" · "))}</div></span></div>`);
    }
    return rows.length ? `<div class="c"><div class="h"><span>${networkEsc(this._t("insights_health"))}</span></div><div class="list">${rows.join("")}</div></div>` : "";
  },

  /** The Insights tab: only the cards that have something to show. */
  _tab_insights() {
    this._fetch24();
    const parts = [this._insightWan(), this._insightHealth(), this._insightSsids(), this._insightBackhaul(), this._insightVlans()].filter(Boolean);
    return parts.length ? `<div class="balanced">${parts.join("")}</div>` : this._empty("no_insight_data");
  },
});
