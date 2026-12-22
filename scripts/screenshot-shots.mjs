// The README captures: every tab of the panel, light and dark (screenshots/<file>.png): panel-overview,
// panel-internet, panel-devices, panel-insights, panel-wifi, panel-dns, panel-speed, panel-proxy, panel-settings.
export const TABS = ["overview", "internet", "devices", "insights", "wifi", "dns", "speed", "proxy", "settings"];
export const shots = TABS.flatMap((tab) => [
  { file: `panel-${tab}`, tab, theme: "light", width: 1280 },
  { file: `panel-${tab}-dark`, tab, theme: "dark", width: 1280 },
]).concat(
  // On a phone, with the normal header and the tall one (Settings › Header on phones)
  ["phone", "phone-tall"].flatMap((file) => ["", "-dark"].map((dark) => ({ file: file + dark, tab: "overview", theme: dark ? "dark" : "light", width: 390, height: 520, phone: file === "phone-tall" ? "tall" : "normal" }))),
);
