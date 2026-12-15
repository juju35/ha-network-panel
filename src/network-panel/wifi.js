// Optional, read-only enrichment for the Wi-Fi tab. Keep the inventory and action targets intact.
import { networkMacKey } from "./panel.js";
import { networkValue } from "./core.js";

const isUniFiGear = (d) => d.platform === "unifi" || d.platform === "unifi_insights";

// Different HA integrations can own separate devices for the same hardware.
// Never infer a match from a model, IP, display name or ambiguous MAC.
const wifiMac = (device) => {
  const mac = networkMacKey(device?.connections?.find(([type]) => type === "mac")?.[1]);
  return /^[a-f0-9]{12}$/i.test(mac) ? mac : null;
};

const wifiUnique = (items) => (items.length === 1 ? items[0] : undefined);

export function wifiDetails(inv, hass) {
  const gear = [...inv.switches, ...inv.routers].filter(isUniFiGear);
  const entities = hass.entities || {};
  const devices = hass.devices || {};
  const wlans = new Map(), equipment = new Map(), ids = new Set();
  for (const id of inv.wifi) {
    const count = inv.wlan_counts?.[id];
    if (count) {
      wlans.set(id, { count, device: entities[id]?.device_id });
      ids.add(count);
    }
    if (!["unifi", "unifi_insights"].includes(entities[id]?.platform)) continue;
    const device = devices[entities[id].device_id];
    if (!device || !["UniFi WLAN", "WiFi Network"].includes(device.model)) continue;
    const name = device.name_by_user || device.name?.replace(/^WiFi:\s*/i, "");
    wlans.set(id, { name, device: entities[id].device_id, count });
  }
  if (!gear.length && !wlans.size) return { wlans, equipment, ids };
  const byDevice = new Map(), byMac = new Map();
  for (const [id, entry] of Object.entries(entities)) {
    if (!id.startsWith("sensor.") || !entry.device_id || !["unifi", "unifi_insights"].includes(entry.platform)) continue;
    if (!byDevice.has(entry.device_id)) byDevice.set(entry.device_id, []);
    byDevice.get(entry.device_id).push(id);
    if (entry.platform !== "unifi_insights") continue;
    const mac = wifiMac(devices[entry.device_id]);
    if (!mac) continue;
    if (!byMac.has(mac)) byMac.set(mac, new Set());
    byMac.get(mac).add(entry.device_id);
  }
  for (const wlan of wlans.values()) {
    if (wlan.count) continue;
    const sensors = byDevice.get(wlan.device) || [];
    wlan.count = wifiUnique(sensors.filter(id => /_clients(?:_\d+)?$/.test(id)));
    if (wlan.count) ids.add(wlan.count);
  }
  for (const d of gear) {
    const mac = wifiMac(devices[d.id]);
    const peer = mac && gear.filter(other => wifiMac(devices[other.id]) === mac).length === 1
      ? wifiUnique([...(byMac.get(mac) || [])]) : undefined;
    const sensors = byDevice.get(peer || d.id) || [];
    const clients = wifiUnique(sensors.filter(id => /_wireless_clients(?:_\d+)?$/.test(id)));
    const poe = wifiUnique(sensors.filter(id => /_total_poe_power(?:_\d+)?$/.test(id)));
    for (const id of [clients, poe]) if (id) ids.add(id);
    equipment.set(d, { peer, clients, poe });
  }
  return { wlans, equipment, ids };
}

export function wifiPorts(inventory) {
  if (inventory?.status !== "ok" || !Array.isArray(inventory.ports)) return [];
  const ports = new Map();
  for (const p of inventory.ports) {
    if (!Number.isInteger(p?.idx) || p.idx < 1 || ports.has(p.idx)) return [];
    const state = p.state === "UP" ? "up" : p.state === "DOWN" ? "down" : "unknown";
    const title = [p.connector === "SFPPLUS" ? "SFP+" : p.connector, p.speed_mbps ? `${p.speed_mbps} Mbps` : "", p.poe?.state === "UP" ? "PoE" : ""].filter(Boolean).join(" · ");
    ports.set(p.idx, { label: String(p.idx), state, title });
  }
  return [...ports.values()].sort((a, b) => Number(a.label) - Number(b.label));
}

// Sort only UniFi slots, leaving other integrations' cards where they were.
export function wifiCards(inv, details, sites, states) {
  const cards = [...inv.switches, ...inv.routers];
  const gear = [...details.equipment.keys()];
  if (!gear.length) return cards;
  for (const extra of details.equipment.values()) {
    delete extra.ports;
    delete extra.count;
  }
  const parent = new Map(), roles = new Map();
  for (const site of sites) {
    if (!Array.isArray(site?.nodes) || site.status === "unavailable") continue;
    const local = new Map();
    for (const node of site.nodes) {
      if (!node?.ha_device_id || ["client", "wan"].includes(node.kind)) continue;
      const d = wifiUnique(gear.filter(d => d.id === node.ha_device_id || details.equipment.get(d).peer === node.ha_device_id));
      if (!d) continue;
      local.set(node.id, d);
      roles.set(d, node.kind);
      details.equipment.get(d).ports = wifiPorts(node.port_inventory);
    }
    for (const edge of Array.isArray(site.edges) ? site.edges : []) {
      const child = local.get(edge?.source), upstream = local.get(edge?.target);
      if (child && upstream && child !== upstream && roles.get(child) !== "gateway") parent.set(child, upstream);
    }
  }
  const rank = (d) => {
    const role = roles.get(d);
    if (role === "gateway") return 0;
    if (role === "access_point" || d.kind === "ap") return 2;
    return inv.switches.includes(d) ? 1 : 0;
  };
  const pending = gear.sort((a, b) => rank(a) - rank(b));
  const ordered = [];
  while (pending.length) {
    const i = pending.findIndex(d => !pending.includes(parent.get(d)));
    const [d] = pending.splice(Math.max(i, 0), 1);
    ordered.push(d);
    const extra = details.equipment.get(d);
    if (rank(d) === 2 && networkValue(states[extra.clients]) !== null) extra.count = extra.clients;
  }
  return cards.map(d => isUniFiGear(d) ? ordered.shift() : d);
}
