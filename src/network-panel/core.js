/*
 * Network panel for Home Assistant
 * https://github.com/juju35/ha-network-panel
 *
 * A sidebar panel over the integrations of the home network: the internet box (Freebox, Livebox, FRITZ!Box…), the
 * routers, firewalls, mesh nodes and access points (UniFi, Omada, Deco, OPNsense…), the switches and their ports, the
 * Wi-Fi networks, the devices connected (router device trackers), the DNS filter (AdGuard Home, Pi-hole), the speed
 * tests (Speedtest.net, Fast.com) and a reverse proxy. It reads the states of their entities and acts through their
 * switches and buttons; the integration's own command (network_panel/inventory) only says which entity is which.
 * The cards' illustrated header as its top bar, then the tabs: Overview, Internet, Devices, Insights (opt-in), Wi-Fi,
 * DNS, Speed, Proxy, Settings.
 * English is built in; the other languages are loaded on demand from /network_panel/i18n/<lang>.json.
 */

export const NETWORK_PANEL_VERSION = "2.2.0";
export const NETWORK_TABS = ["overview", "internet", "devices", "insights", "wifi", "dns", "speed", "proxy", "settings"];
// Tabs shown only when their source is there (the inventory key that brings them)
export const NETWORK_TAB_SOURCE = { internet: "box", dns: "dns", speed: "speed", proxy: "proxy" };

export const NETWORK_PANEL_EN = {
  tab_routers: "Routers",
  tab_switches: "Switches",
  tab_monitor: "Monitoring",
  coverage: "Data coverage",
  legend: "Mon–Sun · Grey = incomplete data · Red ≥ 1 h",
  preferences: "Browser preferences",
  save: "Save",
  share: "Share Wi-Fi · temporary session",
  invalid: "Check the SSID and WPA key.",
  v_availability: "Availability",
  v_outages: "Outages",
  v_longest: "Longest",
  v_outage_entity: "Connection entity for the outages (optional)",
  v_kind_router: "Router",
  v_kind_firewall: "Firewall",
  v_kind_ap: "Access point",
  v_kind_mesh: "Mesh Wi-Fi",
  v_uses: "Good for",
  v_use_streaming: "Streaming",
  v_use_gaming: "Gaming",
  v_use_work: "Remote work",
  v_q_great: "Great",
  v_q_good: "Good",
  v_q_too_slow: "Too slow",
  v_plan_download: "Plan download (Mbit/s)",
  v_show_password: "Show password",
  v_hide_password: "Hide password",
  v_copy_password: "Copy password",
  v_image: "Custom image (overrides model)",
  v_watched_ports: "Watched ports (red when down)",
  v_pause: "Pause blocking",
  v_ssl_warning_days: "Certificate warning (days left)",
  title: "Network",
  tab_overview: "Overview",
  tab_internet: "Internet",
  tab_devices: "Devices",
  tab_insights: "Insights",
  tab_wifi: "Wi-Fi & switches",
  tab_dns: "DNS",
  tab_speed: "Speed",
  tab_proxy: "Proxy",
  tab_settings: "Settings",
  refresh: "Refresh",
  loading: "Loading…",
  denied: "This panel is for administrators.",
  error: "Error: {error}",
  retry: "Retry",
  nothing: "No network integration found yet. Add the integration of your internet box, router, switches, DNS filter or speed test: this panel shows what they offer.",
  open_integrations: "Integrations",
  pill_online: "Online",
  pill_offline: "Internet down",
  pill_nobox: "No internet box",
  sub_devices: "{n} devices connected",
  sub_devices_one: "{n} device connected",
  internet: "Internet",
  online_since: "online · {time}",
  online: "online",
  offline: "offline",
  down_up: "↓ {down} · ↑ {up}",
  ports_active: "{n} ports · {active} active",
  speed_30d: "{name} · 30 days",
  last_test: "Last test",
  download: "Download",
  upload: "Upload",
  ping: "Ping",
  run_test: "Run a test",
  no_test: "No test yet.",
  proxy: "Reverse proxy",
  hosts: "Hosts",
  hosts_ok: "{ok} / {n} OK",
  in_error: "In error",
  proxy_running: "Running",
  proxy_stopped: "Stopped",
  rules_active: "Active rules",
  certs_expiring: "Expiring certificates",
  not_checked: "not monitored",
  cert_expires: "certificate expires {when}",
  cert_expired: "certificate expired",
  wifi_networks: "Wi-Fi networks",
  state_on: "on",
  state_off: "off",
  turn_on: "Turn on",
  confirm_off: "Turn off {name}?",
  confirm: "Confirm",
  cancel: "Cancel",
  devices: "Devices",
  infrastructure: "Network equipment",
  topology: "Network topology",
  tracked: "Tracked devices",
  wifi_connections: "Wi-Fi connections",
  partial: "Partial",
  connected: "Connected",
  away: "Away",
  all: "All",
  latest: "Latest arrivals",
  search: "Search",
  col_name: "Device",
  col_ip: "IP",
  col_mac: "MAC",
  col_conn: "Connection",
  col_seen: "Seen",
  wired: "Wired",
  no_devices: "No device tracker from a router yet.",
  no_match: "No result.",
  more: "+ {n} devices",
  dns_filter: "DNS filtering",
  protection_on: "Protection on",
  protection_off: "Protection off",
  queries: "Queries",
  blocked: "Blocked",
  ratio: "Blocked ratio",
  avg_time: "Average time",
  clients_n: "{n} devices",
  clients_n_one: "{n} device",
  port_n: "Port {n}",
  sources: "Sources",
  loaded: "connected",
  not_loaded: "not loaded",
  sources_hint: "The integrations read and the devices shown as switches are chosen in the integration's options.",
  options: "Options",
  display: "Display",
  set_show_away: "Show away devices",
  set_confirm: "Ask before turning something off, restarting or installing an update",
  empty_wifi: "No Wi-Fi switch found.",
  empty_proxy: "No host found.",
  open_admin: "Admin page",
  watched_down: "{n} named ports down",
  healthy: "healthy",
  update_available: "update available",
  port_down: "{port} down",
  upstream_down: "upstream offline",
  cert_soon: "certificate expiring soon",
  renew: "Renew",
  firmware: "firmware",
  firmware_update: "update {v} available",
  install: "Install",
  confirm_install: "Install the update of {name}?",
  confirm_press: "Run {name}?",
  missed_n: "{n} missed calls",
  missed_calls: "Missed calls",
  mark_read: "Mark as read",
  needs_attention: "Needs attention",
  all_good: "Nothing to do, all is fine.",
  traffic: "Traffic",
  last_24h: "last 24 h",
  connected_away: "{home} connected · {away} away",
  down_n: "{n} down",
  services: "Services",
  restart: "Restart",
  temperature: "Temperature",
  fan: "Fan",
  connected_devices: "Connected devices",
  storage: "Storage",
  ports_up: "Ports up",
  received: "Received",
  sent: "Sent",
  power: "Power",
  cpu: "CPU",
  ram: "Memory",
  wifi: "Wi-Fi",
  guest: "Guest",
  settings_dns: "Settings",
  details: "Details",
  jitter: "jitter",
  loss: "Packet loss",
  server: "Server",
  of_best: "{pct} % of the week's best",
  avg_7d: "7-day average",
  slowest: "Slowest test",
  speed_normal: "Normal",
  speed_slow: "Slow",
  speed_high_latency: "High latency",
  speed_no_result: "No result",
  controls: "Controls",
  rules: "Rules",
  // Insights (opt-in): only what the inventory, the trackers and the optional lease sensors give
  set_show_insights: "Show the Insights tab",
  phone_header: "Header on phones",
  phone_normal: "Normal",
  phone_tall: "Tall",
  insights_wan: "Internet",
  insights_ssids: "Wi-Fi networks",
  insights_vlans: "Networks",
  insights_backhaul: "Access points",
  insights_health: "Capacity & health",
  no_insight_data: "Nothing to show from the current entities.",
  col_vendor: "Vendor",
  reserved: "Static",
  sources_connected: "{n} / {total} sources connected",
  avg_30d: "30-day speed test average",
  unknown: "Unknown",
};

/** Escapes text for HTML (content and attribute values). */
export const networkEsc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Languages with a file in /network_panel/i18n/ (English is built in)
export const NETWORK_LANGS = ["fr", "de", "es", "it", "nl", "pt", "pl", "sr", "sr-Latn", "ro", "da", "sv", "bg", "ru", "uk", "hu", "sk", "cs", "sl", "lv", "el"];

/** The panel's language: Home Assistant's, when a file exists for it (sr-Latn, else its base language), else English. */
export const networkLang = (hass) => {
  const raw = hass?.locale?.language || hass?.language || "en";
  if (NETWORK_LANGS.includes(raw)) return raw;
  const base = raw.split("-")[0];
  return NETWORK_LANGS.includes(base) ? base : "en";
};

const NETWORK_STRINGS = new Map([["en", NETWORK_PANEL_EN]]);
/** The strings of a language (English underneath, for a key a file misses), loaded once. */
export const networkLoadStrings = async (lang) => {
  if (NETWORK_STRINGS.has(lang)) return NETWORK_STRINGS.get(lang);
  let loaded = {};
  try {
    const res = await fetch(`/network_panel/i18n/${lang}.json?v=${NETWORK_PANEL_VERSION}`);
    if (res.ok) loaded = await res.json();
  } catch (_err) {
    loaded = {};
  }
  const strings = { ...NETWORK_PANEL_EN, ...loaded };
  NETWORK_STRINGS.set(lang, strings);
  return strings;
};

/** A string with its {placeholders} filled in; with a count of one, its `<key>_one` form when there is one. */
export const networkT = (strings, key, vars = {}) => {
  const all = strings || NETWORK_PANEL_EN;
  const one = Number(vars.n) === 1 ? (all[`${key}_one`] ?? NETWORK_PANEL_EN[`${key}_one`]) : undefined;
  return String(one ?? all[key] ?? NETWORK_PANEL_EN[key] ?? key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
};

/** A number in the panel's language, `max` decimals at most. */
export const networkNum = (lang, v, max = 0) => new Intl.NumberFormat(lang, { maximumFractionDigits: max }).format(v);

/** The numeric state of an entity, or null (unavailable, unknown, not a number). */
export const networkValue = (st) => {
  if (!st) return null;
  const n = Number.parseFloat(st.state);
  return Number.isFinite(n) ? n : null;
};

// Data rate units of Home Assistant, in bit/s
export const NETWORK_RATE_UNITS = {
  "bit/s": 1,
  "kbit/s": 1e3,
  "Mbit/s": 1e6,
  "Gbit/s": 1e9,
  "B/s": 8,
  "kB/s": 8e3,
  "KB/s": 8e3,
  "KiB/s": 8192,
  "MB/s": 8e6,
  "MiB/s": 8388608,
  "GB/s": 8e9,
  "GiB/s": 8589934592,
};

/** The rate of a data rate entity in bit/s (its unit; Mbit/s when it has none), or null. */
export const networkBits = (st) => {
  const v = networkValue(st);
  if (v === null) return null;
  return v * (NETWORK_RATE_UNITS[st.attributes?.unit_of_measurement] ?? 1e6);
};

/** A rate in bit/s as text: 312 Mb/s, 1.2 Gb/s, 640 kb/s. */
export const networkRate = (lang, bps) => {
  if (bps === null || bps === undefined) return "-";
  if (bps >= 1e9) return `${networkNum(lang, bps / 1e9, 2)} Gb/s`;
  if (bps >= 1e6) return `${networkNum(lang, bps / 1e6, bps >= 1e8 ? 0 : 1)} Mb/s`;
  return `${networkNum(lang, bps / 1e3, 0)} kb/s`;
};

/** A duration in seconds as its largest unit: 21 d, 5 h, 12 min. */
export const networkDuration = (lang, seconds) => {
  const units = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, size] of units)
    if (seconds >= size) return new Intl.NumberFormat(lang, { style: "unit", unit, unitDisplay: "short", maximumFractionDigits: 0 }).format(Math.floor(seconds / size));
  return new Intl.NumberFormat(lang, { style: "unit", unit: "minute", unitDisplay: "short" }).format(0);
};

/** How long ago a date was, in words (5 min ago), from `now` (ms). */
export const networkAgo = (lang, iso, now = Date.now()) => {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "-";
  const s = Math.round((t - now) / 1000);
  const fmt = new Intl.RelativeTimeFormat(lang, { numeric: "auto", style: "short" });
  const a = Math.abs(s);
  if (a < 60) return fmt.format(0, "minute");
  if (a < 3600) return fmt.format(Math.round(s / 60), "minute");
  if (a < 86400) return fmt.format(Math.round(s / 3600), "hour");
  return fmt.format(Math.round(s / 86400), "day");
};

/** Seconds since the box started, from an uptime entity: a timestamp (boot date) or a duration (s, min, h, d). */
export const networkUptime = (st, now = Date.now()) => {
  if (!st || st.state === "unavailable" || st.state === "unknown") return null;
  if (st.attributes?.device_class === "timestamp" || /^\d{4}-\d\d-\d\dT/.test(st.state)) {
    const t = Date.parse(st.state);
    return Number.isFinite(t) ? Math.max(0, (now - t) / 1000) : null;
  }
  const v = networkValue(st);
  if (v === null) return null;
  const unit = st.attributes?.unit_of_measurement;
  return v * ({ min: 60, h: 3600, d: 86400 }[unit] ?? 1);
};

/** Whether an entity is on (a switch, a connectivity binary sensor). */
export const networkOn = (st) => !!st && st.state === "on";

/**
 * Whether a Wi-Fi network is on: its switch is on, or (a read-only UniFi account has no WLAN switch, only the clients
 * sensor of the network) its clients sensor reads.
 */
export const networkWifiOn = (st) => (st?.entity_id?.startsWith("sensor.") ? st.state !== "unavailable" && st.state !== "unknown" : networkOn(st));
