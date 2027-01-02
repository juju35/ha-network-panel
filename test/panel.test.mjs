// The sidebar panel: languages, formatting, what each tab shows and the buttons it presses.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { history, inventory, NOW, states } from "../scripts/mock-states.mjs";
import { defined_elements, lib } from "./load.mjs";

const i18n = new URL("../custom_components/network_panel/frontend/i18n/", import.meta.url);
const placeholders = (s) => (String(s).match(/\{\w+\}/g) || []).sort();

test("every language file has one string per English key, with its placeholders", () => {
  const files = readdirSync(i18n).map((f) => f.replace(/\.json$/, ""));
  assert.deepEqual([...files].sort(), [...lib.NETWORK_LANGS].sort());
  for (const lang of files) {
    const strings = JSON.parse(readFileSync(new URL(`${lang}.json`, i18n), "utf8"));
    assert.deepEqual(Object.keys(strings).sort(), Object.keys(lib.NETWORK_PANEL_EN).sort(), lang);
    for (const [k, v] of Object.entries(strings)) assert.deepEqual(placeholders(v), placeholders(lib.NETWORK_PANEL_EN[k]), `${lang}.${k}`);
  }
});

test("the element is defined once", () => {
  assert.equal(defined_elements.get("network-panel"), lib.NetworkPanel);
});

test("strings fill their placeholders and fall back to English", () => {
  assert.equal(lib.networkT(null, "sub_devices", { n: 3 }), "3 devices connected");
  assert.equal(lib.networkT({ sub_devices: "{n} appareils connectés" }, "sub_devices", { n: 3 }), "3 appareils connectés");
  assert.equal(lib.networkT({}, "refresh"), "Refresh");
});

test("HTML is escaped", () => {
  assert.equal(lib.networkEsc('<b a="1">&\''), "&lt;b a=&quot;1&quot;&gt;&amp;&#39;");
});

test("rates in bit/s from the sensor's unit, shown in their largest unit", () => {
  assert.equal(lib.networkBits({ state: "312", attributes: { unit_of_measurement: "Mbit/s" } }), 312e6);
  assert.equal(lib.networkBits({ state: "unavailable", attributes: {} }), null);
  assert.equal(lib.networkRate("en", 312e6), "312 Mb/s");
  assert.equal(lib.networkRate("en", 1.24e9), "1.24 Gb/s");
  assert.equal(lib.networkRate("en", 640e3), "640 kb/s");
  assert.equal(lib.networkRate("fr", 1.24e9), "1,24 Gb/s");
  assert.equal(lib.networkRate("en", null), "-");
});

test("port, proxy host and router states", () => {
  assert.equal(lib.networkPortState({ state: "on" }), "up");
  assert.equal(lib.networkPortState({ state: "off" }), "down");
  assert.equal(lib.networkPortState({ state: "1000" }), "up");
  // SNMP ifOperStatus: 1 up, 2 down
  assert.equal(lib.networkPortState({ state: "1" }), "up");
  assert.equal(lib.networkPortState({ state: "2" }), "down");
  assert.equal(lib.networkPortState({ state: "unavailable" }), "unknown");
  assert.equal(lib.networkPortState(undefined), "unknown");
  assert.equal(lib.networkHostState({ state: "200" }), "ok");
  assert.equal(lib.networkHostState({ state: "502" }), "bad");
  assert.equal(lib.networkHostState({ state: "on" }), "ok");
  assert.equal(lib.networkHostState({ state: "off" }), "bad");
  assert.equal(lib.networkHostState(undefined), "idle");
  assert.equal(lib.networkRouterKind({ kind: "ap", platform: "unifi" }), "ap");
  assert.equal(lib.networkRouterKind({ kind: "router", platform: "opnsense" }), "firewall");
  assert.equal(lib.networkRouterKind({ kind: "ap", platform: "tplink_deco" }), "mesh");
});

test("only http(s) links are opened", () => {
  assert.equal(lib.networkHttp("https://192.168.1.1/"), true);
  assert.equal(lib.networkHttp("http://unifi.local"), true);
  assert.equal(lib.networkHttp("javascript:alert(1)"), false);
  assert.equal(lib.networkHttp(""), false);
});

test("the box model comes from its integration, else a generic drawing", () => {
  assert.equal(lib.networkBoxModel(null), null);
  assert.ok(lib.networkBoxModel(inventory.box).name);
  assert.equal(lib.networkBoxModel({ platform: "unknown_box", name: "Box" }).id, "generic_router");
  assert.equal(lib.networkBoxModel({ platform: "opnsense", kind: "box", name: "OPNsense" }).id, "firewall");
});

test("router trackers only, connected first then by name", () => {
  const list = lib.networkTrackers(states);
  assert.ok(list.length > 0);
  assert.ok(list.every((s) => s.attributes.source_type === "router"));
  const firstAway = list.findIndex((s) => s.state !== "home");
  if (firstAway > 0) assert.ok(list.slice(firstAway).every((s) => s.state !== "home"));
});

test("daily peaks over the last days, oldest first", () => {
  const now = Date.parse("2026-03-12T12:00:00");
  const day = 86400000;
  const peaks = lib.networkDailyPeaks(
    [
      { t: now - 2 * day, v: 400 },
      { t: now - 2 * day + 3600000, v: 500 },
      { t: now, v: 800 },
    ],
    3,
    now,
  );
  assert.deepEqual(peaks, [500, null, 800]);
});

test("the switch chassis draws one port per entry, with its own gradient", () => {
  const svg = lib.networkChassisSvg(
    Array.from({ length: 8 }, (_, i) => ({ label: String(i + 1), state: i % 2 ? "up" : "down", title: `Port ${i + 1}` })),
    "t1",
  );
  assert.match(svg, /^<svg/);
  assert.match(svg, /hs-body-t1/);
  assert.equal((svg.match(/<title>Port \d<\/title>/g) || []).length, 8);
});

test("a Netgear GS308T has its own front panel, its ports placed by their number", () => {
  const ports = [1, 3, 8].map((n) => ({ label: String(n), state: "up", title: `Port ${n}` }));
  const svg = lib.networkChassisSvg(ports, "t1", "GS308T");
  assert.match(svg, /^<svg class="chassis"[^>]*viewBox/);
  assert.match(svg, />NETGEAR</);
  assert.match(svg, /ng-body-t1/);
  // The 8 ports are drawn, those not reported grey
  assert.deepEqual([...svg.matchAll(/<g>(?:<title>(Port \d)<\/title>)?/g)].map((m) => m[1] || ""), ["Port 1", "", "Port 3", "", "", "", "", "Port 8"]);
  for (const model of ["GS308TP", "USW Lite 8 PoE", undefined]) assert.match(lib.networkChassisSvg(ports, "t1", model), /hs-body-t1/);
  assert.match(lib.networkChassisSvg([...ports, { label: "9", state: "up" }], "t1", "GS308T"), /hs-body-t1/);
  // In the header too, with a cord to a named port
  const named = [{ sw: 0, index: 1, state: "up", title: "NAS", icon: "nas" }];
  const data = { switches: [ports], models: ["GS308T"], named, active: 3, total: 3, known: true, online: true, box: "", ap: "", router: "", wifi: true };
  for (const tab of ["switches", "overview"]) {
    const scene = lib.networkHeaderSvg(tab, false, data);
    assert.match(scene, /ng-body-head0/);
    assert.doesNotMatch(scene, /NaN|undefined/);
  }
});

test("the header's scene is day or night", () => {
  const data = { online: true, box: "", switches: [], ap: "", router: "", wifi: true };
  const day = lib.networkHeaderSvg("overview", false, data);
  const night = lib.networkHeaderSvg("overview", true, data);
  assert.notEqual(day, night);
  assert.match(night, /<svg class="scene"/);
});

const panel = (calls = [], extra = {}) => {
  const p = new lib.NetworkPanel();
  p._hass = { states, language: "en", themes: { darkMode: false }, callService: async (...args) => calls.push(args), callWS: async () => ({}), ...extra };
  p._inv = JSON.parse(JSON.stringify(inventory));
  const parse = (id) => history[id].map((x) => ({ t: x.lu * 1000, v: Number(x.s) }));
  p._history = { download: parse("sensor.speedtest_download"), upload: parse("sensor.speedtest_upload") };
  return p;
};

test("every tab renders with the mock network", () => {
  for (const tab of lib.NETWORK_TABS) {
    const p = panel();
    p._tab = tab;
    p._render(true);
    const html = p.shadowRoot.innerHTML;
    assert.match(html, /class="banner tone-/, tab);
    assert.match(html, new RegExp(`class="tab on" data-act="tab" data-arg="${tab}"`), tab);
    assert.doesNotMatch(html, /undefined|NaN|\[object Object\]/, tab);
  }
});

// Monitored services: one down for the last two hours
const monitored = (p) => {
  const at = (id, state) => [id, { entity_id: id, state, attributes: { friendly_name: id.split(".")[1] } }];
  p._hass.states = { ...states, ...Object.fromEntries([at("binary_sensor.site", "off"), at("binary_sensor.dns", "on")]) };
  p._inv.monitors = { "binary_sensor.dns": "ping", "binary_sensor.site": "uptime_kuma" };
  p._now = () => NOW;
  p._vHistory = () => ({ "binary_sensor.site": [{ lu: NOW / 1000 - 90000, s: "on" }, { lu: NOW / 1000 - 7200, s: "off" }], "binary_sensor.dns": [{ lu: NOW / 1000 - 90000, s: "on" }] });
  return p;
};
const header = (p, tab) => {
  p._tab = tab;
  return p._banner();
};
const text = (html, cls) => html.match(new RegExp(`class="${cls}"[^>]*>(?:<span class="dot"></span>)?([^<]*)`))?.[1];

test("each tab has a header of its own: title, icon, status and scene", () => {
  const seen = new Set();
  for (const tab of Object.keys(lib.NETWORK_HEADER_TONE)) {
    const html = header(monitored(panel()), tab);
    assert.equal(text(html, "tn"), tab === "overview" ? "Network" : lib.NETWORK_PANEL_EN[`tab_${tab}`].replace("&", "&amp;"), tab);
    assert.match(html, new RegExp(`class="banner tone-${lib.NETWORK_HEADER_TONE[tab]}"`), tab);
    assert.doesNotMatch(html, /undefined|NaN|Infinity|\[object Object\]/, tab);
    seen.add(html.match(/<svg class="scene"[\s\S]*$/)[0]);
  }
  assert.equal(seen.size, 12);
});

test("the headers' statuses follow the states", () => {
  const p = monitored(panel());
  assert.equal(text(header(p, "overview"), "pill ok"), "Online");
  assert.equal(text(header(p, "routers"), "pill warn"), "Update available");
  assert.match(header(p, "switches"), /class="pill bad".*?<text[^>]*>\/ 16</s);
  assert.equal(text(header(p, "wifi"), "pill ok"), "2 / 3 on");
  assert.equal(text(header(p, "dns"), "pill ok"), "Protection on");
  assert.equal(text(header(p, "speed"), "pill ok"), "Normal");
  assert.equal(text(header(p, "proxy"), "pill bad"), "1 down");
  assert.equal(text(header(p, "monitor"), "pill bad"), "1 down");
  assert.match(header(p, "monitor"), />91\.7 %</);
  assert.equal(text(header(p, "settings"), "wide-sub"), "5 / 5 sources connected");
});

test("an internet outage takes the status of every header, the tab's own opening its line", () => {
  const p = panel();
  p._hass.states = { ...states, "binary_sensor.freebox_wan": { ...states["binary_sensor.freebox_wan"], state: "off" } };
  for (const tab of ["overview", "internet", "dns", "settings"]) assert.equal(text(header(p, tab), "pill bad"), "Internet down", tab);
  assert.match(text(header(p, "dns"), "wide-sub"), /^Protection on · AdGuard Home/);
});

test("headers leave out what no entity gives, and escape names", () => {
  const p = panel();
  p._hass.states = {};
  p._history = null;
  p._inv.monitors = {};
  for (const tab of Object.keys(lib.NETWORK_HEADER_TONE)) assert.doesNotMatch(header(p, tab), /undefined|NaN|Infinity|null/, tab);
  p._inv.switches = p._inv.routers = p._inv.wifi = [];
  assert.match(header(p, "overview"), /<svg class="scene"/);
  const q = panel();
  q._inv.routers[0].name = "<b>AP</b>";
  assert.doesNotMatch(header(q, "routers"), /<b>AP/);
});

test("a figure is split from its unit", () => {
  assert.deepEqual(lib.networkSplitUnit("312 Mb/s"), { n: "312", unit: "Mb/s" });
  assert.deepEqual(lib.networkSplitUnit("1 024,5 kb/s"), { n: "1 024,5", unit: "kb/s" });
  assert.deepEqual(lib.networkSplitUnit("—"), { n: "—", unit: "" });
});

test("tabs without a source are hidden", () => {
  const p = panel();
  p._inv.dns = null;
  p._inv.proxy = null;
  assert.deepEqual(p._tabs(), ["overview", "internet", "routers", "switches", "devices", "insights", "wifi", "speed", "settings"]);
  p._inv.box = null;
  assert.equal(p._tabs().includes("internet"), false);
  p._tab = "dns";
  p._render(true);
  assert.match(p.shadowRoot.innerHTML, /class="tab on" data-act="tab" data-arg="overview"/);
});

test("the compact plan retains the user's choice on refresh and keeps topology branches", () => {
  const p = panel();
  const gateway = p._inv.routers[0], child = p._inv.switches[0];
  p._topology = { gateway, children: new Map([[gateway, [child]]]), parents: new Map([[child, gateway]]) };
  assert.match(p._plan(), /aria-expanded="false"/);
  const el = { dataset: { act: "topology" }, setAttribute(key, value) { this[key] = value; } };
  p._onClick({ composedPath: () => [el] });
  assert.equal(el["aria-expanded"], "true");
  p._render(true);
  assert.match(p.shadowRoot.innerHTML, /aria-expanded="true".*?class="pnodes tree".*?class="children"/s);
  p._onClick({ composedPath: () => [el] });
  assert.match(p._plan(), /aria-expanded="false"/);
});

test("Devices combines UniFi clients with trackers by MAC, handles partial detail and exposes all rows", async (t) => {
  const tracker = { entity_id: "device_tracker.desktop", state: "home", attributes: { source_type: "router", mac: "02:00:00:00:00:01", friendly_name: "Desktop" } };
  const nodes = Array.from({ length: 205 }, (_, i) => ({ id: `c${i}`, kind: "client", name: `Client <${i}>`, state: i === 4 ? "offline" : "online", connection: i ? "wireless" : "wired", network_name: "Office", vlan_id: 7 }));
  let pending = 0, peak = 0;
  const p = panel([], {
    config: { components: ["unifi_insights"] }, states: { [tracker.entity_id]: tracker },
    callWS: async msg => {
      if (msg.type.endsWith("/sources")) return [{ entry_id: "entry", sites: [{ id: "site" }] }];
      if (msg.type.endsWith("/get") && msg.max_clients === 500) return {
        nodes: [...nodes, { id: "switch", kind: "switch", name: "Core" }],
        edges: [{ source: "c0", target: "switch", parent_port: 9 }],
      };
      if (msg.type !== "unifi_insights/topology/node_details") throw new Error("unexpected command");
      peak = Math.max(peak, ++pending);
      await Promise.resolve();
      pending--;
      if (msg.node_id === "c1") throw new Error("missing detail");
      return msg.node_id === "c0" ? { kind: "client", ip_address: "192.0.2.7", mac_address: "02-00-00-00-00-01" } : { kind: "client" };
    },
  });
  p.isConnected = true;
  p._tab = "devices";
  p._inv.sources = [{ platform: "unifi_insights", state: "loaded" }];
  t.after(() => p._stopClients());
  await p._loadClients();
  assert.equal(peak, 4);
  assert.equal(p._deviceRows().length, 205);
  const html = p._tab_devices();
  assert.equal(html.match(/<tr><td>/g).length, 204);
  assert.match(html, /Client &lt;1&gt;/);
  assert.doesNotMatch(html, /Client &lt;4&gt;/);
  assert.match(html, /Partial/);
  p._search = "192.0.2.7";
  assert.match(p._tab_devices(), /Desktop.*Office · VLAN 7.*Core · Port 9/s);
  p._tab = "overview";
  p._render(true);
  assert.equal(p._clientRequest, null);
});

test("the devices tab filters and searches the trackers", () => {
  const p = panel();
  p._tab = "devices";
  p._filter = "all";
  p._render(true);
  const rows = (p.shadowRoot.innerHTML.match(/<tr><td>/g) || []).length;
  assert.equal(rows, lib.networkTrackers(states).length);
  p._filter = "home";
  p._render(true);
  assert.equal((p.shadowRoot.innerHTML.match(/<tr><td>/g) || []).length, lib.networkTrackers(states).filter((s) => s.state === "home").length);
  p._search = "zzzz-nothing";
  p._render(true);
  assert.match(p.shadowRoot.innerHTML, /No result\./);
});

test("turning a Wi-Fi network off asks first, then calls the service", () => {
  const calls = [];
  const p = panel(calls);
  p._toggle("switch.guest_wifi", false);
  assert.equal(calls.length, 0);
  assert.equal(p._ask.id, "switch.guest_wifi");
  p._onClick({ composedPath: () => [{ dataset: { act: "confirm" } }] });
  assert.deepEqual(calls, [["switch", "turn_off", { entity_id: "switch.guest_wifi" }]]);
  p._toggle("switch.guest_wifi", true);
  assert.deepEqual(calls[1], ["switch", "turn_on", { entity_id: "switch.guest_wifi" }]);
});

test("without confirmation, turning off is immediate", () => {
  const calls = [];
  const p = panel(calls);
  p._inv.settings.confirm_actions = false;
  p._toggle("switch.iot_wifi", false);
  assert.deepEqual(calls, [["switch", "turn_off", { entity_id: "switch.iot_wifi" }]]);
});

test("a speed test updates the download sensor", () => {
  const calls = [];
  const p = panel(calls);
  p._onClick({ composedPath: () => [{ dataset: { act: "test", arg: "sensor.speedtest_download" } }] });
  assert.deepEqual(calls, [["homeassistant", "update_entity", { entity_id: "sensor.speedtest_download" }]]);
});

test("denied and error states", () => {
  const p = panel();
  p._err = "denied";
  p._render(true);
  assert.match(p.shadowRoot.innerHTML, /administrators/);
  p._err = "boom <x>";
  p._render(true);
  assert.match(p.shadowRoot.innerHTML, /boom &lt;x&gt;/);
});

test("AdGuard Home's DHCP server is never taken for its protection (#61)", () => {
  const at = (id, state) => [id, { entity_id: id, state, attributes: { friendly_name: id } }];
  const p = panel();
  const show = (protection, state) => {
    p._hass.states = { ...states, ...Object.fromEntries([at("switch.adguard_home_dhcp", "off"), at("switch.adguard_home_protection", state)]) };
    p._inv.dns = { ...inventory.dns, switches: ["switch.adguard_home_dhcp", ...inventory.dns.switches], protection };
    return p._attention().map((x) => x.join(" ")).filter((x) => x.includes("Protection off"));
  };
  assert.deepEqual(show("switch.adguard_home_protection", "on"), []);
  const [off] = show("switch.adguard_home_protection", "off");
  assert.match(off, /data-arg="switch\.adguard_home_protection"/);
  assert.doesNotMatch(off, /dhcp/);
  // Not told, or not read: nothing is said, and no button is offered
  for (const args of [[null, "off"], ["switch.adguard_home_protection", "unavailable"]]) {
    assert.deepEqual(show(...args), []);
    assert.equal(p._dnsProtected(), null);
  }
});

test("an empty network says what to add", () => {
  const p = panel([], { states: {} });
  p._inv = { box: null, routers: [], switches: [], wifi: [], dns: null, speed: null, proxy: null, sources: [], settings: {} };
  p._render(true);
  assert.match(p.shadowRoot.innerHTML, /No network integration/);
});

test("ports of a switch without port entities are found by its name (SNMP sensors in YAML)", () => {
  const st = (state) => ({ state, attributes: {} });
  const states = {
    "sensor.switch_sejour_port_2_status": st("2"),
    "sensor.switch_sejour_port_1_in": st("12345"),
    "sensor.switch_sejour_port_1_status": st("1"),
    "sensor.switch_parents_port_1_status": st("1"),
  };
  const ports = lib.networkPortsByName(states, "Switch Séjour");
  assert.deepEqual(ports.map((p) => [p.n, p.entity]), [
    [1, "sensor.switch_sejour_port_1_status"],
    [2, "sensor.switch_sejour_port_2_status"],
  ]);
  assert.deepEqual(lib.networkPortsByName(states, ""), []);
});

test("proxy hosts: an upstream problem sensor is offline when on, unmonitored when unknown", () => {
  assert.equal(lib.networkProxyHostState({ problem: true }, { state: "on" }), "bad");
  assert.equal(lib.networkProxyHostState({ problem: true }, { state: "off" }), "ok");
  assert.equal(lib.networkProxyHostState({ problem: true }, { state: "unknown" }), "idle");
  assert.equal(lib.networkProxyHostState({ problem: false }, { state: "off" }), "bad");
});

test("the proxy tab counts hosts once, problems first, with the certificates", () => {
  const p = panel();
  p._now = () => NOW;
  const hosts = p._proxyHosts();
  // docs is offline, auth's certificate expires soon, git is not monitored
  assert.deepEqual(
    hosts.map((h) => [h.name, h.state]),
    [["docs.example.org", "bad"], ["auth.example.org", "ok"], ["home.example.org", "ok"], ["media.example.org", "ok"], ["photos.example.org", "ok"], ["git.example.org", "idle"]],
  );
  const c = p._proxyCounts(hosts);
  assert.deepEqual([c.ok, c.monitored, c.bad, c.expiring, c.active, c.rules, c.running], [4, 5, 1, 1, 6, 7, true]);
  p._tab = "proxy";
  p._render(true);
  const html = p.shadowRoot.innerHTML;
  assert.match(html, /Active rules/);
  assert.match(html, /href="https:\/\/docs\.example\.org"/);
  assert.match(html, /not monitored/);
});

test("the overview lists what needs attention, the worst first, with its action", () => {
  const p = panel();
  p._now = () => NOW;
  const att = p._attention();
  const text = att.map(([cls, t]) => `${cls} ${t.replace(/<[^>]+>/g, "")}`);
  // the proxy upstream down and the printer's port first, then the AP and AdGuard updates, the certificate, the calls
  assert.deepEqual(att.map(([cls]) => cls).slice(0, 2), ["bad", "bad"]);
  assert.ok(text.some((t) => /Office switch · Printer down/.test(t)));
  assert.ok(text.some((t) => /docs\.example\.org · upstream offline/.test(t)));
  assert.ok(text.some((t) => /Upstairs AP · update 6\.7\.10 available/.test(t)));
  assert.ok(text.some((t) => /2 missed calls/.test(t)));
  assert.match(att.find(([, t]) => /missed/.test(t))[2], /data-act="press" data-arg="button\.freebox_mark_calls_as_read"/);
});

test("devices are split wired, Wi-Fi and guest", () => {
  assert.equal(lib.networkLinkOf({ attributes: { is_wired: true } }), "wired");
  assert.equal(lib.networkLinkOf({ attributes: { essid: "Home" } }), "wifi");
  assert.equal(lib.networkLinkOf({ attributes: { essid: "Guest" } }), "guest");
  assert.equal(lib.networkLinkOf({ attributes: { essid: "Home", is_guest: true } }), "guest");
});

test("a restart and an update install ask first, then press or install", () => {
  const calls = [];
  const p = panel(calls);
  p._onClick({ composedPath: () => [{ dataset: { act: "press", arg: "button.freebox_restart", ask: "1" } }] });
  assert.equal(calls.length, 0);
  assert.match(p._askHtml(), /Run Freebox Restart\?/);
  p._onClick({ composedPath: () => [{ dataset: { act: "confirm" } }] });
  assert.deepEqual(calls.pop(), ["button", "press", { entity_id: "button.freebox_restart" }]);
  p._onClick({ composedPath: () => [{ dataset: { act: "install", arg: "update.upstairs_ap" } }] });
  assert.match(p._askHtml(), /Install the update of Upstairs AP\?/);
  p._onClick({ composedPath: () => [{ dataset: { act: "confirm" } }] });
  assert.deepEqual(calls.pop(), ["update", "install", { entity_id: "update.upstairs_ap" }]);
  // A button that cuts nothing is pressed at once
  p._onClick({ composedPath: () => [{ dataset: { act: "press", arg: "button.freebox_mark_calls_as_read" } }] });
  assert.deepEqual(calls.pop(), ["button", "press", { entity_id: "button.freebox_mark_calls_as_read" }]);
});

test("a proxy rule is toggled through the Reverse Proxy service", () => {
  const calls = [];
  const p = panel(calls);
  p._tab = "proxy";
  p._render(true);
  const html = p.shadowRoot.innerHTML;
  assert.match(html, /data-act="rule" data-arg="old\.example\.org" data-on="1"/);
  assert.match(html, /Development mode/);
  assert.match(html, /data-act="press" data-arg="button\.zoraxy_renew_auth"/);
  p._onClick({ composedPath: () => [{ dataset: { act: "rule", arg: "old.example.org", on: "1" } }] });
  assert.deepEqual(calls, [["reverse_proxy", "toggle_proxy_rule", { domain: "old.example.org", enable: true }]]);
});

test("the internet tab shows the box, its sensors and its buttons", () => {
  const p = panel();
  p._tab = "internet";
  p._render(true);
  const html = p.shadowRoot.innerHTML;
  assert.match(html, /FTTH/);
  assert.match(html, /203\.0\.113\.42/);
  assert.match(html, /54 °C/);
  assert.match(html, /1,820 rpm/);
  assert.match(html, /data-act="press" data-arg="button\.freebox_restart" data-ask="1"/);
});

test("the sparkline draws the last 24 hours only", () => {
  const end = NOW;
  assert.equal(lib.networkSpark([{ t: end - 1000, v: 1 }], null, end), "");
  const svg = lib.networkSpark([{ t: end - 2 * 86400000, v: 9 }, { t: end - 3600000, v: 1 }, { t: end - 60000, v: 2 }], 4, end);
  assert.match(svg, /<polyline/);
  assert.doesNotMatch(svg, /NaN/);
});

test("turning a proxy rule off asks first", () => {
  const calls = [];
  const p = panel(calls);
  p._onClick({ composedPath: () => [{ dataset: { act: "rule", arg: "home.example.org", on: "0" } }] });
  assert.equal(calls.length, 0);
  assert.match(p._askHtml(), /Turn off home\.example\.org\?/);
  p._onClick({ composedPath: () => [{ dataset: { act: "confirm" } }] });
  assert.deepEqual(calls, [["reverse_proxy", "toggle_proxy_rule", { domain: "home.example.org", enable: false }]]);
});

test("equipment presence and updates never override connection state", () => {
  const p = panel([], { states: { ...states }, entities: { "device_tracker.laptop": { device_id: "ap" } } });
  const ap = p._inv.routers[1];
  ap.id = "ap";
  ap.entities.device_state = "sensor.ap";
  assert.ok(!p._clients().some(s => s.entity_id === "device_tracker.laptop"));
  assert.match(p._tab_devices(), /Upstairs AP/);
  for (const [state, cls] of [["connected", "ok"], ["disconnected", "bad"], ["unavailable", "idle"], ["provisioning", "idle"]]) {
    p._hass.states["sensor.ap"] = { entity_id: "sensor.ap", state };
    assert.match(p._apCard(ap), new RegExp(`chip ${cls}">`));
    assert.equal(p._attention().some(([level, text]) => level === "bad" && text.includes(ap.name)), cls === "bad");
  }
});

test("Wi-Fi totals preserve zero, deduplicate sensors and flag missing networks", () => {
  const p = panel([], { states: {} });
  p._inv.wifi = ["sensor.one", "sensor.two", "sensor.three", "sensor.one"];
  for (const [entity_id, state] of [["sensor.one", "19"], ["sensor.two", "15"], ["sensor.three", "1"]]) {
    p._hass.states[entity_id] = { entity_id, state, attributes: {} };
  }
  assert.match(p._wifiSummary(), />35</);
  p._hass.states["sensor.three"].state = "unavailable";
  assert.match(p._insightSsids(), /Partial · 2\/3 · 34/);
  p._hass.states["sensor.three"].state = "0";
  assert.doesNotMatch(p._wifiSummary(), /Partial/);
  p._hass.states = {};
  assert.equal(p._wifiSummary(), "");
});

test("a switch's own entities are part of what re-renders", () => {
  const p = panel();
  assert.match(p._signature(), new RegExp(states["sensor.office_switch_rx"].last_updated.replace(/[.]/g, "\\.")));
  const before = p._signature();
  p._hass = { ...p._hass, states: { ...states, "switch.office_switch_poe": { ...states["switch.office_switch_poe"], state: "off", last_updated: "2026-03-12T18:31:00Z" } } };
  assert.notEqual(p._signature(), before);
});

test("the Insights tab is opt-in: hidden by default, a direct link opens the Overview", () => {
  const p = panel();
  p._inv.settings.show_insights = false;
  assert.equal(p._tabs().includes("insights"), false);
  p._tab = "insights";
  p._render(true);
  assert.match(p.shadowRoot.innerHTML, /class="tab on" data-act="tab" data-arg="overview"/);
  p._tab = "settings";
  p._render(true);
  assert.match(p.shadowRoot.innerHTML, /data-arg="show_insights">/);
  p._inv.settings.show_insights = true;
  p._render(true);
  assert.match(p.shadowRoot.innerHTML, /data-arg="show_insights" checked>/);
});

test("the Insights tab groups by SSID (Wi-Fi only), access point and configured network", () => {
  const p = panel();
  p._tab = "insights";
  p._render(true);
  const html = p.shadowRoot.innerHTML;
  for (const title of ["Internet", "Capacity &amp; health", "Wi-Fi networks", "Access points", "Networks"]) assert.match(html, new RegExp(`<span>${title}</span>`));
  // Wired trackers have no SSID: no "Unknown" group of wired devices
  assert.doesNotMatch(html, /<b>Unknown<\/b>/);
  assert.match(html, /<b>Guest<\/b>.*?<b>1 device<\/b>/s);
  // Nothing configured: no lease-based card, the others stay
  p._inv.settings.leases_sensor = "";
  p._inv.settings.reservations_sensor = "";
  p._leaseIndex = null;
  p._render(true);
  assert.doesNotMatch(p.shadowRoot.innerHTML, /<span>Networks<\/span>/);
});

test("one device reads in the singular", () => {
  assert.equal(lib.networkT(lib.NETWORK_PANEL_EN, "clients_n", { n: 1 }), "1 device");
  assert.equal(lib.networkT(lib.NETWORK_PANEL_EN, "clients_n", { n: 2 }), "2 devices");
  assert.equal(lib.networkT({ ...lib.NETWORK_PANEL_EN, clients_n: "{n} appareils", clients_n_one: "{n} appareil" }, "clients_n", { n: 1 }), "1 appareil");
});

test("an IPv4 address is matched to the longest configured CIDR", () => {
  const map = { "192.168.1.0/24": "Main", "192.168.1.64/27": "Devices", "10.0.0.0/8": "VPN", "bad": "x", "192.168.3.0/40": "x" };
  assert.equal(lib.networkVlanOf("192.168.1.10", map), "Main");
  assert.equal(lib.networkVlanOf("192.168.1.70", map), "Devices");
  assert.equal(lib.networkVlanOf("10.20.30.40", map), "VPN");
  assert.equal(lib.networkVlanOf("192.168.9.1", map), null);
  assert.equal(lib.networkVlanOf("300.1.1.1", map), null);
  assert.equal(lib.networkVlanOf("fe80::1", map), null);
  assert.equal(lib.networkVlanOf("10.0.0.1", null), null);
});

test("byte counters in base 1024, other units kept as they are", () => {
  assert.equal(lib.networkBytes("en", 512, "B"), "512 B");
  assert.equal(lib.networkBytes("en", 1536, "B"), "1.5 KiB");
  assert.equal(lib.networkBytes("en", 5 * 1024 ** 3, "bytes"), "5 GiB");
  assert.equal(lib.networkBytes("en", 50.25 * 1024 ** 2, "octets"), "50.3 MiB");
  assert.equal(lib.networkBytes("en", 300 * 1024 ** 2, "B"), "300 MiB");
  assert.equal(lib.networkBytes("en", 1234, "MB"), "1,234 MB");
  assert.equal(lib.networkBytes("en", "x", "B"), "");
});

test("names: an alias first, a host name for a tracker named after its address, else the friendly name", () => {
  const p = panel();
  const tv = states["device_tracker.living_room_tv"];
  assert.equal(lib.networkName(tv, p), "Living room TV");
  p._inv.settings.aliases = { "device_tracker.living_room_tv": "TV" };
  assert.equal(lib.networkName(tv, p), "TV");
  p._inv.settings.aliases = { "192.168.1.41": "TV by IP" };
  assert.equal(lib.networkName(tv, p), "TV by IP");
  const byMac = { entity_id: "device_tracker.0a1b2c3d4e5f", attributes: { friendly_name: "0a:1b:2c:3d:4e:5f", mac: "0a:1b:2c:3d:4e:5f", host_name: "kitchen-radio" } };
  assert.equal(lib.networkName(byMac, panel()), "kitchen-radio");
  // Without a configured sensor, the tracker's own address
  assert.equal(lib.networkHostIp(tv, panel()), "192.168.1.41");
});

test("leases: IP, vendor and Static badge from the configured sensors only", () => {
  const p = panel();
  p._tab = "devices";
  p._filter = "all";
  p._render(true);
  let html = p.shadowRoot.innerHTML;
  assert.match(html, /<th>Vendor<\/th>/);
  assert.match(html, /<b>NAS<\/b> <span class="ins-badge">Static<\/span>/);
  assert.match(html, /Acme Devices/);
  // The lease's address comes first
  const laptop = states["device_tracker.laptop"];
  const leases = states["sensor.dhcp_leases"];
  const moved = { ...leases, last_updated: "later", attributes: { rows: leases.attributes.rows.map((r) => (r.address === "192.168.1.60" ? { ...r, address: "192.168.1.160" } : r)) } };
  p._hass = { ...p._hass, states: { ...states, "sensor.dhcp_leases": moved } };
  assert.equal(lib.networkHostIp(laptop, p), "192.168.1.160");
  // No sensor: no column, no badge
  p._inv.settings.leases_sensor = "";
  p._inv.settings.reservations_sensor = "";
  p._render(true);
  html = p.shadowRoot.innerHTML;
  assert.doesNotMatch(html, /<th>Vendor<\/th>|class="ins-badge"/);
});

test("a UniFi Wi-Fi network read from its clients sensor shows its count, without a switch (#18)", () => {
  assert.equal(lib.networkWifiOn({ entity_id: "sensor.home", state: "4" }), true);
  assert.equal(lib.networkWifiOn({ entity_id: "sensor.home", state: "unavailable" }), false);
  assert.equal(lib.networkWifiOn({ entity_id: "switch.home", state: "off" }), false);
  const p = panel([], { states: { ...states, "sensor.unifi_home": { entity_id: "sensor.unifi_home", state: "7", attributes: { friendly_name: "Home" } } } });
  p._inv.wifi = ["sensor.unifi_home"];
  const html = p._tab_wifi();
  assert.match(html, /<b>Home<\/b><span class="s m"> · 7 devices<\/span>/);
  assert.doesNotMatch(html, /data-arg="sensor\.unifi_home"/);
});

test("Wi-Fi matches UniFi peers and WLAN counts without changing controls or guessing ports", async () => {
  const mac = (n) => ({ connections: [["mac", `02:00:00:00:00:0${n}`]] });
  const gear = (id, kind) => ({ id, kind, name: id, platform: "unifi", ports: [], entities: {}, wifi: [] });
  const entities = {}, readings = {};
  const add = (entity_id, device_id, state, platform, unit_of_measurement) => {
    entities[entity_id] = { device_id, platform };
    readings[entity_id] = { entity_id, state, attributes: { friendly_name: "Guest Enabled", unit_of_measurement } };
  };
  add("switch.guest", "wlan", "on", "unifi");
  add("sensor.guest_clients", "wlan", "0", "unifi");
  add("sensor.ap_wireless_clients", "peer", "12", "unifi_insights");
  add("sensor.rack_total_poe_power", "rack", "13.2", "unifi_insights", "W");
  const ports = [{ idx: 2, state: "DOWN" }, { idx: 1, state: "UP" }];
  const snapshot = {
    nodes: [
      { id: "s", ha_device_id: "rack", kind: "switch", port_inventory: { status: "ok", ports } },
      { id: "a", ha_device_id: "peer", kind: "access_point" },
    ],
    edges: [{ source: "a", target: "s" }],
  };
  const p = panel([], {
    states: readings, entities, config: { components: ["unifi_insights"] },
    devices: { wlan: { model: "UniFi WLAN", name: "Guest" }, radio: mac(1), peer: mac(1), rack: mac(2), core: mac(2) },
    callWS: async ({ type }) => type.endsWith("/sources") ? [{ entry_id: "entry", sites: [{ id: "site" }] }] : snapshot,
  });
  p._inv = { routers: [gear("radio", "ap"), gear("gateway", "router")], switches: [gear("core", "switch")], wifi: ["switch.guest"] };
  await p._wifiSites(p._inv);
  const html = p._tab_wifi();
  assert.match(html, />gateway<.*>core<.*>radio</s);
  assert.match(html, /13\.2 W/);
  assert.match(html, /12 devices/);
  assert.match(html, /<b>Guest<\/b>.*0 devices.*data-arg="switch.guest"/s);
  assert.equal(html.match(/class="hs-slot"/g).length, 2);
  assert.match(html, /1 \/ 2/);
  assert.match(p._insightHealth(), /1 \/ 2/);
  snapshot.nodes[0].port_inventory.status = "stale";
  assert.doesNotMatch(p._tab_wifi(), /class="hs-slot"|1 \/ 2/);
  assert.doesNotMatch(p._insightHealth(), /0 \/ 0|1 \/ 2/);
});

test("non-UniFi Wi-Fi cards do not request topology, even with Insights installed", () => {
  const requests = [];
  const p = panel([], { config: { components: ["unifi_insights"] }, callWS: async ({ type }) => requests.push(type) });
  p._inv.routers = p._inv.routers.map(d => ({ ...d, platform: "omada" }));
  p._inv.switches = p._inv.switches.map(d => ({ ...d, platform: "snmp" }));
  const html = p._tab_wifi();
  assert.ok(html.includes(p._switchCard(p._inv.switches[0], 0)));
  assert.ok(!requests.some(type => type.startsWith("unifi_insights/")));
});

test("the internet link follows the box's connection state, not its Wi-Fi (#26)", () => {
  const st = (state) => ({ state, attributes: {} });
  const p = panel([], {
    states: { ...states, "sensor.fbx_connection_state": st("up"), "binary_sensor.fbx_wan": st("off"), "switch.fbx_wifi": st("off") },
  });
  p._inv.box = { ...p._inv.box, entities: { ...p._inv.box.entities, link: "sensor.fbx_connection_state", wan: "binary_sensor.fbx_wan" }, wifi: ["switch.fbx_wifi"] };
  assert.equal(p._online(), true, "up, even with the WAN sensor and the Wi-Fi off");
  p._hass.states = { ...p._hass.states, "sensor.fbx_connection_state": st("down") };
  assert.equal(p._online(), false);
  // Going up, unknown or unavailable: the other sensors decide
  p._hass.states = { ...p._hass.states, "sensor.fbx_connection_state": st("going_up"), "binary_sensor.fbx_wan": st("on") };
  assert.equal(p._online(), true);
  p._hass.states = { ...p._hass.states, "sensor.fbx_connection_state": st("unavailable"), "binary_sensor.fbx_wan": st("off") };
  assert.equal(p._online(), false);
});

test("unknown UniFi status keeps the tracker state and never counts as confirmed away", async (t) => {
  const tracker = { entity_id: "device_tracker.desktop", state: "home", attributes: { source_type: "router", friendly_name: "Desktop" } };
  const p = panel([], {
    config: { components: ["unifi_insights"] }, states: { [tracker.entity_id]: tracker },
    callWS: async msg => {
      if (msg.type.endsWith("/sources")) return [{ entry_id: "entry", sites: [{ id: "site" }] }];
      if (msg.type.endsWith("/get")) return { nodes: [
        { id: "a", kind: "client", state: "unknown" },
        { id: "b", kind: "client", name: "Unresolved" },
        { id: "c", kind: "client", name: "Disconnected", state: "offline" },
      ] };
      return { kind: "client", entity_id: msg.node_id === "a" ? tracker.entity_id : undefined };
    },
  });
  p.isConnected = true;
  p._tab = "devices";
  p._inv.sources = [{ platform: "unifi_insights", state: "loaded" }];
  t.after(() => p._stopClients());
  await p._loadClients();
  assert.match(p._tab_devices(), /Desktop/);
  p._filter = "away";
  assert.doesNotMatch(p._tab_devices(), /Desktop|Unresolved/);
  assert.match(p._tab_devices(), /Disconnected/);
  p._filter = "all";
  assert.match(p._tab_devices(), /Unresolved.*Unknown<\/td>/s);
  tracker.state = "not_home";
  assert.equal(p._deviceRows().find(s => s.nodeId === "a").state, "not_home");
});

test("v2 separates unobserved time from outages and keeps minutes",()=>{
 const p=panel();p._now=()=>new Date(2026,3,1,12).getTime();
 const lu=p._now()/1000;
 p._vHistory=()=>({[p._inv.box.entities.wan]:[{lu:lu-21600,s:"on"},{lu:lu-10800,s:"unavailable"},{lu:lu-4320,s:"off"}]});
 const html=p._month();
 assert.match(html,/1 h 12 min/);
 assert.match(html,/71.43 %/);
 assert.match(html,/35 %/);
});
test("v2 shows all filters and watches only selected switch ports",()=>{
 const p=panel();
 p._inv.filters=[p._inv.dns,{...p._inv.dns,title:"Second DNS"}];
 assert.match(p._tab_dns(),/Second DNS/);
 const sw=p._inv.switches[0];p._vp={[sw.id+"watch"]:"1,4",bytes:true};
 assert.equal(p._portWatchV(sw,4,false),true);
 assert.equal(p._portWatchV(sw,2,true),false);
 assert.match(p._formatRate("en",8000000),/1 MB\/s/);
});
test("v2 plan and usage assessments",()=>{
 const p=panel();p._vp={plan:1000};
 assert.match(p._tab_speed(),/89 % · 1000 Mb/);
 assert.match(p._uses(),/4K/);
 assert.match(p._uses(),/Gaming/);
});

test("phones: the header is drawn up to the screen's edges, taller when chosen", () => {
  const set = {};
  const host = (width) => ({ clientWidth: width, parentElement: {}, style: { setProperty: (k, v) => { set[k] = v; } }, toggleAttribute: (k, v) => { set[k] = v; } });
  const before = globalThis.getComputedStyle;
  globalThis.getComputedStyle = () => ({ paddingTop: "47px", paddingRight: "84px", paddingLeft: "0px" });
  try {
    lib.networkPhone(host(382), "tall");
    assert.deepEqual(set, { "--ph-t": "47px", "--ph-r": "84px", "--ph-l": "0px", "ph-tall": true });
    lib.networkPhone(host(382), "normal");
    assert.equal(set["ph-tall"], false);
    lib.networkPhone(host(1200), "tall");
    assert.equal(set["ph-tall"], false);
  } finally {
    globalThis.getComputedStyle = before;
  }
});

test("the header follows a switch between light and dark with no state change", () => {
  const p = panel();
  p._tab = "overview";
  // The scene's animations start at the current time: a still clock compares the pictures only
  p._now = () => 0;
  p._render();
  const day = p.shadowRoot.innerHTML;
  p._hass = { ...p._hass, themes: { darkMode: true } };
  p._render();
  const night = p.shadowRoot.innerHTML;
  assert.notEqual(night, day);
  p._hass = { ...p._hass, themes: { darkMode: false } };
  p._render();
  assert.equal(p.shadowRoot.innerHTML, day);
});

test("a state read again without a visible change writes nothing", () => {
  const p = new lib.NetworkPanel();
  let writes = 0;
  let html = "";
  Object.defineProperty(p.shadowRoot, "innerHTML", { get: () => html, set: (v) => (writes++, (html = v)) });
  p._inv = JSON.parse(JSON.stringify(inventory));
  p._hass = { states, language: "en", locale: { language: "en" }, themes: {} };
  p._render();
  assert.equal(writes, 1);
  const id = Object.values(inventory.box?.entities || inventory.routers[0].entities).find((v) => states[v]);
  const draw = (change) => {
    p._hass = { ...p._hass, states: { ...states, [id]: { ...states[id], ...change } } };
    p._render();
  };
  const sig = p._sig;
  draw({ last_updated: "2031-01-01T00:00:00Z" });
  assert.notEqual(p._sig, sig, "the change did reach the panel");
  assert.equal(writes, 1, "the same page: not written again");
  p._hass = { ...p._hass, themes: { darkMode: true } };
  p._tab = "settings";
  p._render();
  assert.equal(writes, 2, "another page: written");
  p._render(true);
  assert.equal(writes, 3, "asked for: always written");
});

test("SNMP Device switch: link, answer, aliases, figures and the traffic of its ports added up", () => {
  const entity = (state, attributes = {}) => ({ state: String(state), attributes });
  const port = (n, more = {}) => ({ n, entity: `binary_sensor.p${n}`, label: `Port ${n}`, named: false, rate_down: `sensor.d${n}`, rate_up: `sensor.u${n}`, ...more });
  const kB = { unit_of_measurement: "kB/s" };
  const sw = { id: "sw", name: "Lab", platform: "snmp_device", kind: "switch", model: "GS308T", entities: { device_state: "binary_sensor.online", cpu: "sensor.cpu", poe: "sensor.poe" }, wifi: [], temps: [], fans: [], ports: [port(1), port(2, { label: "NAS", named: true }), port(3)] };
  const el = new lib.NetworkPanel();
  el._inv = { box: null, routers: [], switches: [sw], wifi: [], sources: [] };
  el._hass = { language: "en", entities: {}, devices: {}, states: {
    "binary_sensor.online": entity("on"), "sensor.cpu": entity(14, { unit_of_measurement: "%" }), "sensor.poe": entity(25.5, { unit_of_measurement: "W" }),
    "binary_sensor.p1": entity("on", { alias: "<b>AP</b>" }), "binary_sensor.p2": entity("on", { alias: "ignored" }), "binary_sensor.p3": entity("off", { alias: null }),
    "sensor.d1": entity(1000, kB), "sensor.d2": entity(500, kB), "sensor.d3": entity("unavailable", kB), "sensor.u1": entity(125, kB),
  } };
  assert.deepEqual(el._switchPorts(sw).map((p) => [p.title, p.state, p.watched]), [["<b>AP</b>", "up", false], ["NAS", "up", true], ["Port 3", "down", false]]);
  const html = el._switchCard(sw, 0);
  assert.match(html, /&lt;b&gt;AP/);
  assert.match(html, /ng-body-tab0/);
  assert.match(html, /2 \/ 3/);
  assert.match(html, /14 %/);
  assert.match(html, /25\.5 W/);
  assert.match(html, /Received<\/span><b>12 Mb\/s/);
  assert.match(html, /Sent<\/span><b>1 Mb\/s/);
  assert.equal(el._health(sw).cls, "ok");
  // No longer answering: the tiles stay, or the page would get shorter and scroll up
  for (const id of ["d1", "d2", "u1"]) el._hass.states[`sensor.${id}`] = entity("unavailable", kB);
  const tiles = (h) => h.match(/class="g /g).length;
  assert.equal(tiles(el._switchCard(sw, 0)), tiles(html));
  el._hass.states["binary_sensor.online"] = entity("off");
  assert.equal(el._health(sw).cls, "bad");
});

test("the page is the same from one second to the next: a sensor read again writes nothing", () => {
  const el = new lib.NetworkPanel();
  el._inv = inventory;
  el._hass = { states, entities: {}, devices: {}, language: "en", themes: {} };
  let now = NOW;
  el._now = () => now;
  const phase = () => el._html().match(/--nh-t:[^"]+/)[0];
  const first = phase();
  now += 7300;
  assert.equal(phase(), first);
  // Another scene starts at its own time
  el._tab = "devices";
  assert.notEqual(phase(), first);
});
