import { states, inventory, history, NOW } from "./mock-states.mjs";
import { readFileSync, writeFileSync } from "node:fs";
const base = "custom_components/network_panel/frontend/";
const add = (id, name, state, unit = "", tags = []) => {
  states[id] = {
    entity_id: id,
    state,
    attributes: { friendly_name: name, unit_of_measurement: unit, tags },
    last_changed: new Date(NOW).toISOString(),
    last_updated: new Date(NOW).toISOString(),
  };
  return id;
};
const wan = inventory.box.entities.wan;
history[wan] = [
  [-320, "on"],
  [-197, "off"],
  [-196.8, "on"],
  [-82, "off"],
  [-80.8, "on"],
  [-27, "off"],
  [-26.92, "on"],
].map(([h, s]) => ({ lu: NOW / 1000 + h * 3600, s }));
inventory.routers.unshift({
  ...inventory.routers[0],
  name: "Dream Machine Pro",
  id: "gateway",
  kind: "router",
  model: "UDM Pro",
  entities: {
    ...inventory.routers[0].entities,
    ip: add("sensor.wan_ip", "IP", "192.0.2.19"),
    latency: add("sensor.ping", "Ping", "8", "ms"),
    loss: add("sensor.loss", "Perte", "0", "%"),
    rate_up: inventory.box.entities.rate_up,
    rate_down: inventory.box.entities.rate_down,
  },
});
inventory.monitors = {};
for (const [i, name] of [
  "Home Assistant",
  "Immich",
  "Jellyfin",
  "Passerelle",
  "NAS",
  "DNS secondaire",
].entries()) {
  const id = add("binary_sensor.check_" + i, name, i === 5 ? "off" : "on", "", [
    i < 3 ? "Applications" : "Infrastructure",
  ]);
  inventory.monitors[id] = "uptime_kuma";
  history[id] = [
    [-25, "on"],
    ...([1, 5].includes(i) ? [[-3, "off"]] : []),
    ...(i === 1 ? [[-2.8, "on"]] : []),
  ].map(([h, s]) => ({ lu: NOW / 1000 + h * 3600, s }));
}
for (const [i, name] of [
  "photos.example.org",
  "vpn.example.org",
  "media.example.org",
].entries())
  inventory.monitors[
    add(
      "sensor.cert_" + i,
      name,
      new Date(NOW + [9, 52, 81][i] * 86400000).toISOString(),
      "",
      ["Certificats TLS"],
    )
  ] = "cert_expiry";
inventory.monitors[
  add("sensor.domain", "example.org", "2027-01-28", "", "Domaines")
] = "whois";
inventory.filters = [
  inventory.dns,
  {
    title: "Pi-hole · Secours",
    platform: "pi_hole",
    entities: {
      queries: add("sensor.pi_queries", "Queries", "8150"),
      blocked: add("sensor.pi_block", "Blocked", "1920"),
    },
    switches: [add("switch.pi", "Pi-hole", "on")],
    protection: "switch.pi",
  },
];
const json = (x) => JSON.stringify(x).replaceAll("<", "\\u003c");
const demo = readFileSync("scripts/screenshots.mjs", "utf8");
const html = demo.slice(
  demo.indexOf("const THEMES"),
  demo.indexOf("// --disable"),
);
const template = new Function("theme", html + ";return pageHtml(theme,1000)");
for (const theme of ["light", "dark"]) {
  const output = template(theme)
    .replace("width: 1000px", "width: 100%")
    .replace(
      "</body>",
      () => `<script type="module">
const inv=${json(inventory)},hist=${json(history)};
Date.now=()=>${NOW};
window.fetch=async()=>({ok:true,json:async()=>${"(" + readFileSync(base + "i18n/fr.json", "utf8") + ")"}});
${readFileSync(base + "network-panel.js", "utf8").replace(/<\/script/gi, "<\\/script")}
const el=document.createElement("network-panel");el._vp={plan:1000};el.panel={url_path:"network",config:{version:"2"}};el.route={path:"/"+(location.hash.slice(1)||"overview")};el.hass={states:${json(states)},language:"fr",locale:{language:"fr"},user:{is_admin:true},themes:{darkMode:${theme === "dark"}},callWS:async m=>m.type==="network_panel/inventory"?inv:m.type.startsWith("history/")?hist:{settings:inv.settings},callService:async()=>alert("Démonstration")};document.querySelector("#root").append(el);
</script></body>`,
    );
  writeFileSync(
    "../demo-" + theme + ".html",
    output.replace(
      "<head>",
      '<head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Réseau · 2.0.0 · Démo</title>',
    ),
  );
}
