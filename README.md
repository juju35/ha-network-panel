# ha-network-panel

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-network-panel/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-network-panel/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-network-panel/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-network-panel/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-network-panel/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-network-panel/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-network-panel)](https://github.com/juju35/ha-network-panel/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-network-panel/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/custom_components/network_panel/brand/icon.png" alt="Network Panel" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-network-panel">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://www.free.fr"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/free.svg" alt="Free" height="32"></a>&nbsp;&nbsp;
  <a href="https://www.orange.fr"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/orange.svg" alt="Orange" height="32"></a>&nbsp;&nbsp;
  <a href="https://www.sfr.fr"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/sfr.svg" alt="SFR" height="32"></a>&nbsp;&nbsp;
  <a href="https://www.bouyguestelecom.fr"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/bbox.svg" alt="Bouygues Telecom" height="32"></a>&nbsp;&nbsp;
  <a href="https://fritz.com"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/fritz.svg" alt="FRITZ!" height="32"></a>&nbsp;&nbsp;
  <a href="https://www.vodafone.com"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/vodafone.svg" alt="Vodafone" height="32"></a>&nbsp;&nbsp;
  <a href="https://www.starlink.com"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/starlink.svg" alt="Starlink" height="32"></a>&nbsp;&nbsp;
  <a href="https://ui.com"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/ubiquiti.svg" alt="Ubiquiti UniFi" height="32"></a>&nbsp;&nbsp;
  <a href="https://www.tp-link.com"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/tp-link.svg" alt="TP-Link" height="32"></a>&nbsp;&nbsp;
  <a href="https://opnsense.org"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/opnsense.svg" alt="OPNsense" height="32"></a>&nbsp;&nbsp;
  <a href="https://www.pfsense.org"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/pfsense.svg" alt="pfSense" height="32"></a>&nbsp;&nbsp;
  <a href="https://www.asus.com"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/asus.svg" alt="ASUS" height="32"></a>&nbsp;&nbsp;
  <a href="https://www.netgear.com"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/netgear.svg" alt="NETGEAR" height="32"></a>&nbsp;&nbsp;
  <a href="https://mikrotik.com"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/mikrotik.svg" alt="MikroTik" height="32"></a>&nbsp;&nbsp;
  <a href="https://openwrt.org"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/openwrt.svg" alt="OpenWrt" height="32"></a>&nbsp;&nbsp;
  <a href="https://github.com/juju35/ha-snmp-device"><img src="https://raw.githubusercontent.com/juju35/ha-snmp-device/main/custom_components/snmp_device/brand/icon.png" alt="SNMP Device" height="32"></a>&nbsp;&nbsp;
  <a href="https://adguard.com/adguard-home/overview.html"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/adguard.svg" alt="AdGuard Home" height="32"></a>&nbsp;&nbsp;
  <a href="https://pi-hole.net"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/pihole.svg" alt="Pi-hole" height="32"></a>&nbsp;&nbsp;
  <a href="https://nextdns.io"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/nextdns.png" alt="NextDNS" height="32"></a>&nbsp;&nbsp;
  <a href="https://www.speedtest.net"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/speedtestdotnet.png" alt="Speedtest by Ookla" height="32"></a>&nbsp;&nbsp;
  <a href="https://fast.com"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/images/fastdotcom.png" alt="Fast.com" height="32"></a>&nbsp;&nbsp;
</p>

Home Assistant integration that adds a **Network** panel to the sidebar, on top of the integrations of your network gear: the internet box, the routers, firewalls and mesh access points, **as many switches as you have**, the Wi-Fi networks, the connected devices, the DNS filter (AdGuard Home, Pi-hole or NextDNS), the speed tests and the reverse proxy — on one page, with the box, router and switches drawn as in the ha-* cards.

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-overview.png" alt="Overview tab" width="600"></p>

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-network-panel&category=integration)

## Features

- **Routers and switches** have dedicated tabs. Set watched port numbers, local switch images and overlay positions in Settings.
- **Monitoring** groups available Uptime Kuma, Ping, Healthchecks.io, Certificate Expiry, Whois and DNS IP entities. The 24-hour history distinguishes missing samples from downtime.
- **Internet availability** shows this month’s outages and coverage. Set a WAN connectivity entity and your download plan in Settings to compare speed tests against your plan.
- **Wi-Fi sharing** generates a temporary QR code locally from the SSID and WPA key you enter. Copying the key leaves it on the system clipboard.
- **DNS filters** can be displayed together, including Technitium DNS. Overview uses the first filter. Pi-hole supports timed pauses.
- **Browser preferences** are stored locally for the current Home Assistant user. Network equipment and controls depend on the entities exposed by each integration.

- **A header per tab**: its name, icon, status and a scene drawn from its own figures, by day with a light theme and by night with a dark one — the house in section with your box, switches and access point; the fibre, the traffic and the days online; each router on its stand; the rack with a cord to each port you named; the devices found; the shield and its block ratio; the dial of the last test and the week; the hosts behind the proxy and the next certificate to expire; 24 hours of availability. The scenes follow the states (cut fibre, port down, protection off, slow test, host offline…), and an internet outage shows on every tab
- **Overview**: the network drawn as a plan (internet → box → switches → access points), each with its figures and a status chip; **Needs attention** with its action — a named port down, a proxy upstream offline, a certificate to renew, a firmware update to **Install**, missed calls to **Mark as read**, the DNS protection off; the last 24 hours of traffic; the devices split wired / Wi-Fi / guest with the latest arrivals; and a line per service
- **Internet**: the box — model, firmware, connection type, external IP, how long it has been online —, download and upload over 24 hours, the last speed test, its temperatures and fans, its Wi-Fi switch, missed calls, disk and a **Restart** button (asked first)
- **Devices**: every device tracked by a router, connected or away, with its IP, MAC, Wi-Fi network or cable and when it was last seen; filter and search by name, IP, MAC or host name; with the optional DHCP sensors, the lease's IP address, the vendor and a **Static** badge for reserved addresses
- **Insights** (optional, turned on in Settings): internet rates and the 30-day speed test average, switch ports and access point health, connected devices per Wi-Fi network and per access point, and, with the DHCP leases sensor and the networks option, the leased devices per network with their share of static addresses
- **Wi-Fi & switches**: **each switch's front panel** with its ports lit by their link state, its named ports, ports up, received / sent over 24 hours, uptime and power switch; the access points with their firmware and update, CPU, memory and temperature over 24 hours, clients, **Install** and **Restart**; the Wi-Fi networks with their clients and switch
- **DNS**: queries, blocked queries, block ratio and average time of AdGuard Home, Pi-hole or NextDNS over 24 hours, its settings as chips to turn on or off, its detailed counters, its update and its buttons (refresh the filters…)
- **Speed**: a dial of the last test against the week's best, upload, ping, jitter, packet loss and server, a status (normal, slow, high latency), **Run a test**, the last 30 days with the 7-day average and the slowest test
- **Proxy**: the proxy's state and active rules, each host (rule domain) with its upstream check — online, offline or not monitored — and when its certificate expires, problems first, with **Renew** on an expiring certificate; a switch per rule of Reverse Proxy and Zoraxy's controls (HTTPS redirect, port 80, development mode)
- **Settings**: the integrations read and their state (how many are connected), away devices shown or not, the Insights tab shown or not, and the confirmation before turning something off, restarting or installing an update
- A click on a tile opens the entity's details (history, attributes)
- Tabs without a source are hidden; **administrators only**: the panel and its commands are kept for administrators
- Light and dark themes, phones and desktops, 22 languages
- No connection of its own: the panel reads the entities of your network integrations and uses their switches and buttons

## Supported integrations

| Kind | Integrations |
|---|---|
| Internet box | [Freebox](https://www.home-assistant.io/integrations/freebox/), [Livebox](https://github.com/cyr-ius/hass-livebox-component), [SFR Box](https://www.home-assistant.io/integrations/sfr_box/), [Bbox](https://github.com/cyr-ius/hass-bbox2), [FRITZ!Box Tools](https://www.home-assistant.io/integrations/fritz/), [Vodafone Station](https://www.home-assistant.io/integrations/vodafone_station/), [Huawei LTE](https://www.home-assistant.io/integrations/huawei_lte/), [Starlink](https://www.home-assistant.io/integrations/starlink/), [Swisscom Internet-Box](https://www.home-assistant.io/integrations/swisscom/), [Sagemcom F@st](https://www.home-assistant.io/integrations/sagemcom_fast/), ZTE Hyperbox |
| Routers, firewalls, mesh, switches | [UniFi Network](https://www.home-assistant.io/integrations/unifi/), [TP-Link Omada](https://www.home-assistant.io/integrations/tplink_omada/), [TP-Link Deco](https://github.com/amosyuen/ha-tplink-deco), [OPNsense](https://github.com/travisghansen/hass-opnsense), [pfSense](https://github.com/travisghansen/hass-pfsense), [ASUSWRT](https://www.home-assistant.io/integrations/asuswrt/), [NETGEAR](https://www.home-assistant.io/integrations/netgear/), [MikroTik](https://www.home-assistant.io/integrations/mikrotik/), [Keenetic NDMS2](https://www.home-assistant.io/integrations/keenetic_ndms2/), [Firewalla](https://github.com/firewalla/home-assistant), [OpenWrt (ubus / luci)](https://www.home-assistant.io/integrations/ubus/), [OpenWrt (openwrt_ubus)](https://github.com/FUjr/homeassistant-openwrt-ubus), [eero](https://github.com/schmittx/home-assistant-eero), GL.iNet |
| Anything that answers SNMP | [SNMP Device](https://github.com/juju35/ha-snmp-device): its switches with their ports, and its routers, firewalls and access points; its UPS, printers and NAS are left out, as is gear another integration already brings |
| Wi-Fi networks | The UniFi Network Wi-Fi networks (their WLAN switch, or their client count with a read-only account), [UniFi Insights](https://github.com/ruaan-deysel/ha-unifi-insights) (its Wi-Fi networks and their switches) |
| DNS filter | [AdGuard Home](https://www.home-assistant.io/integrations/adguard/), [Pi-hole](https://www.home-assistant.io/integrations/pi_hole/), [NextDNS](https://www.home-assistant.io/integrations/nextdns/) |
| Speed test | [UniFi WAN](https://github.com/holdestmade/Unifi-WAN) (the test run by the UniFi gateway itself, preferred when it has a result), [Speedtest.net](https://www.home-assistant.io/integrations/speedtestdotnet/), [Fast.com](https://www.home-assistant.io/integrations/fastdotcom/) |
| Reverse proxy | [Reverse Proxy](https://github.com/juju35/ha-reverse-proxy) (Zoraxy, Traefik, Nginx Proxy Manager: rules, upstream checks, certificates), [Nginx Proxy Manager](https://github.com/Teagan42/HomeAssistantNginxProxyManager) and other reverse proxy integrations whose hosts are binary sensors or sensors |
| Connected devices | The `device_tracker` entities of any router integration (`source_type: router`) |

Any other switch (SNMP sensors in YAML, a generic integration…) can be added in the integration's options: its port entities (`port 1`, `port_2`…) light its front panel.

## Prerequisites

Home Assistant 2026.11 or later, and at least one of the integrations above.

## Installation

<!-- ha-marketplace:exclude-start -->
### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-network-panel&category=integration)

Then click **Install** and restart Home Assistant.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-network-panel` — Type: **Integration**
3. Open **Network Panel** and click **Install**, then restart Home Assistant
<!-- ha-marketplace:exclude-end -->

Then **Settings → Devices & services → Add integration → Network Panel**: pick the integrations to read (all of those found by default) and the devices to show as switches, and the **Network** entry appears in the sidebar. The panel is an integration: nothing to add to `/local/community/` or to the dashboard resources.

<!-- ha-marketplace:exclude-start -->
### Manual

1. Download `network_panel.zip` from the [latest release](https://github.com/juju35/ha-network-panel/releases/latest)
2. Extract it to `/config/custom_components/network_panel/`
3. Restart Home Assistant and add the **Network Panel** integration
<!-- ha-marketplace:exclude-end -->

## Panel

The **Network** entry of the sidebar, at `/network` (each tab has its own address: `/network/internet`, `/network/devices`, `/network/insights`, `/network/wifi`, `/network/dns`, `/network/speed`, `/network/proxy`, `/network/settings`). It is for administrators only: other users do not see it in the sidebar, and its commands refuse them.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-overview.png" alt="Overview tab: plan, needs attention, traffic, devices and services" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-overview-dark.png" alt="Overview tab: plan, needs attention, traffic, devices and services dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-internet.png" alt="Internet tab: the box, its rates, temperatures and buttons" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-internet-dark.png" alt="Internet tab: the box, its rates, temperatures and buttons dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-devices.png" alt="Devices tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-devices-dark.png" alt="Devices tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-insights.png" alt="Insights tab: internet, health, Wi-Fi networks, access points and networks" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-insights-dark.png" alt="Insights tab: internet, health, Wi-Fi networks, access points and networks dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-wifi.png" alt="Wi-Fi & switches tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-wifi-dark.png" alt="Wi-Fi & switches tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-dns.png" alt="DNS tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-dns-dark.png" alt="DNS tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-speed.png" alt="Speed tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-speed-dark.png" alt="Speed tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-proxy.png" alt="Proxy tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-proxy-dark.png" alt="Proxy tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-settings.png" alt="Settings tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/panel-settings-dark.png" alt="Settings tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/phone.png" alt="On a phone" width="260"> | <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/phone-dark.png" alt="On a phone, dark" width="260"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/phone-tall.png" alt="On a phone, tall header" width="260"> | <img src="https://raw.githubusercontent.com/juju35/ha-network-panel/main/screenshots/phone-tall-dark.png" alt="On a phone, tall header, dark" width="260"> |

### Options

**Settings → Devices & services → Network Panel → Configure**:

| Option | What it does |
|---|---|
| Sources | The integrations the panel reads (all of the supported ones set up, those added later included, except the ones you untick) |
| Switches | Devices shown as switches whatever their model, including from integrations not listed above |
| Internet box device | Optional: the device shown as the internet box instead of the one found automatically, e.g. an OPNsense or pfSense firewall; it must come from one of the sources |
| Name aliases | Optional: a name for an entity ID, IP address or host name (e.g. `device_tracker.abc: Living room TV`); it replaces the tracker's name everywhere in the panel |
| DHCP leases sensor | Optional: a sensor whose `rows` (or `leases`) attribute lists the DHCP leases — the IP address, host name and vendor of each MAC address, as a Kea REST sensor can give them; the Devices tab then shows the lease's IP and a Vendor column |
| DHCP reservations sensor | Optional: a sensor whose `rows` (or `reservations`) attribute lists the static reservations; their devices get a **Static** badge |
| Networks | Optional: IPv4 networks (CIDR) with a label (e.g. `192.168.10.0/24: IoT`); the Insights tab groups the leased devices by network, the longest prefix first |

A lease or reservation row is an object with a MAC address (`hwaddr`, `hw_address`, `mac` or `mac_address`), an IP address (`address`, `ip_address` or `ip`), and optionally a host name (`hostname`, `host_name` or `name`) and a vendor (`mac_info`, `vendor` or `manufacturer`, text or `{vendor: …}`). Nothing is read until these options are set.

### Settings

| Setting | Default | What it does |
|---|---|---|
| Show away devices | on | Off: the Devices tab lists the connected devices only |
| Ask before turning off a Wi-Fi network or a protection | on | Turning a Wi-Fi network or a DNS protection off waits for a confirmation |
| Show the Insights tab | off | Adds the Insights tab; off, `/network/insights` opens the Overview |

## How it works

The integration reads the device and entity registries of the chosen integrations and tells the panel which entity is which: a device is a switch when its model says so (UniFi USW, Omada TL-SG, NETGEAR GS / XS, MikroTik CRS / CSS…) or when you chose it, an access point when it is one (UniFi U6 / U7 / UAP, Omada EAP, mesh nodes), the first device of a box integration is the internet box; each entity is told by its translation key, its device class, then its entity ID, so renamed entities and other languages are supported. On a Livebox, the traffic is the one of the fibre line when there is one. A UniFi port is up or down by its *link speed* sensor: Home Assistant leaves it disabled, enable it on the port to see its state. The connected devices are the router device trackers, read straight from the states.

The inventory is scanned again only when the device or entity registry changes, a source entry changes state or title, or the options change. The speed history comes from the recorder (30 days of the download and upload sensors); **Run a test** presses the source's button when it has one (UniFi WAN's *Run UniFi Speedtest*), else asks the speed test sensor for an update (`homeassistant.update_entity`), and the Wi-Fi and protection buttons turn their switch on or off.

Rates are shown in bit/s (kb/s, Mb/s, Gb/s), download in green, upload in blue, and byte counters in base 1024 (KiB, MiB, GiB), as in the other ha-* projects.

## Development

```bash
pip install -r requirements_test.txt && pytest   # integration tests (Home Assistant test harness)
npm ci && npm test                               # assembles the panel (npm run build), then its tests
npm run screenshots                              # renders the panel with mock data into screenshots/
```

The panel is a plain JavaScript module served by the integration from `custom_components/network_panel/frontend/network-panel.js`, with its language files (`frontend/i18n/`). Its source is split into ES modules under `src/network-panel/` (entry `index.js`); `npm run build` (`scripts/build-frontend.mjs`) assembles them into that file, which is not committed (the release builds it into the zip).

## Translations

The panel auto-detects the language from your Home Assistant settings. English is built in; the other languages are loaded on demand. Currently supported:

| Language | Code |
|---|---|
| English | `en` |
| Français | `fr` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Regional variants fall back to the base language (`it-IT` → `it`, `nl-BE` → `nl`); Brazilian Portuguese (`pt-BR`) uses the European Portuguese translation. Counts read "label: {n}" in languages where plurals vary.

Contributions for additional languages are welcome!

## Trademark

The brand names and logos shown belong to their owners and are used only to identify the integrations and devices this panel works with. This project is not affiliated with or endorsed by any of them.

## Support

If this panel is useful to you, you can [buy me a coffee](https://buymeacoffee.com/julienstep9). Homepage: [juju35.github.io/homeassistant-projects](https://juju35.github.io/homeassistant-projects/).

## License

MIT — see [LICENSE](https://github.com/juju35/ha-network-panel/blob/main/LICENSE).
