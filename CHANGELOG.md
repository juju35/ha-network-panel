# Changelog

## 2.4.2 - 2027-01-02

### Fixes
- **AdGuard Home**: *Protection on / off* now reads the protection switch itself. It took the first switch of the integration, which could be the DHCP server: the panel then said *Protection off* wrongly, and its **Turn on** button would have started AdGuard's DHCP server. When the protection can't be told (its entity is disabled), the panel says nothing and offers no button (#61).

## 2.4.1 - 2027-01-02

### Fixes
- **An integration set up after the panel is read by itself.** The panel kept the list of the integrations found the day it was set up, so one added later (SNMP Device, say) never showed until it was ticked in the options. It now keeps only those you untick. On this update every supported integration is read again: untick once more those you had left out.
- **Netgear GS308T**: drawn with its own front panel, as on the [network switch card](https://github.com/juju35/ha-switch-card), in the overview, the switches tab and the header.
- A switch chosen in the options as a host of the internet box gives way to the same switch read by SNMP Device (same MAC address), which has its ports.

## 2.4.0 - 2027-01-01

### Features
- **SNMP Device** ([ha-snmp-device](https://github.com/juju35/ha-snmp-device)): its switches are found by themselves, with the link of each port, whether they answer, their uptime, CPU, memory, temperature, PoE power and traffic (the rates of their ports added up). A port is named as on the switch (its alias) unless you renamed it. Its routers, firewalls and access points are shown too; a UPS, a printer or a NAS is left out, and so is gear another integration already brings. If you chose the integrations to read, tick SNMP Device in the options.

### Fixes
- The header's animations no longer jump when a sensor is read.

### Performance
- The page is written again only when something shown has changed. The header's scene carried the time, so each reading of any sensor redrew the whole panel.

## 2.3.5 - 2027-01-01

### Fixes
- **Livebox on fibre**: the traffic shown is the one of the fibre line (XGS-PON, GPON or SFP), no longer the 0 kb/s of the unused xDSL line (#53)
- **UniFi switches**: the ports that Home Assistant now makes devices of their own are listed again. A UniFi port is up or down by its link speed sensor only; without it, it is unknown, no longer up because it is enabled (#54)

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 2.3.4 - 2026-12-30

### Performance
- The panel opens faster the first time after an update, away from home above all: Home Assistant now sends the files of the integration compressed, 100 KB instead of 340 KB

## 2.3.3 - 2026-12-27

### Fixes
- When a value changes, the page is updated in place instead of being written again: hover, focus, scroll and animations are kept.

## 2.3.2 - 2026-12-27

### Performance
- The page is no longer drawn again when an update changes nothing it shows, such as a sensor's last decimals.

## 2.3.1 - 2026-12-24

### Fixes
- The header of each tab follows a switch between the light and dark modes at once, without reloading the page.

## 2.3.0 - 2026-12-22

### Features
- Each tab has a header of its own: its name, icon, status and a scene drawn from its figures. The house in section with the box, the switches and the access point (Overview), the fibre and the traffic (Internet), each device on its stand (Routers), the rack with a cord to each named port (Switches), the devices found (Devices), the magnifier (Insights), a stand per network (Wi-Fi), the shield sorting the queries (DNS), the dial and the week (Speed), the guard's box and the next certificate to expire (Proxy), the radar and 24 hours of availability (Monitoring), the desk (Settings).
- The scenes follow the states: a cut fibre, a named port down, an update, a network turned off, the protection off, a slow test, a host offline. An internet outage takes the status of every header.
- The folded bar shows an icon for the Routers, Switches and Monitoring tabs.

### Fixes
- Long titles and statuses are cut with an ellipsis on phones instead of running under the refresh button.

## 2.2.0 - 2026-12-22

### Features
- Add **Header on phones** to Settings: Tall gives phones a 118 px header, with the scene under the title and the buttons.
- Draw the header, the tabs and the folded bar up to the edges of the screen on phones with a status bar, a camera or a status capsule, their content staying clear of it.

## 2.1.0 - 2026-12-22

### Features
- Add detail to the network tower and skyline in the illustrated header.

## 2.0.0 - 2026-12-20

### Features

- Dedicated router, switch and monitoring views, monthly connectivity history, configurable plan and thresholds, multiple DNS filters, local Wi-Fi sharing and custom switch images. All 22 panel languages include the new controls.

## 1.9.0 - 2026-12-15

### Features
- List connected UniFi Insights clients alongside Home Assistant trackers, including their network and uplink when available. Resolve addresses only in Devices.
- Separate infrastructure, tracked devices and Wi-Fi connections. Show partial WLAN totals and distinguish unknown UniFi equipment status from confirmed outages.
- On narrow screens, show a compact health summary above a collapsible vertical network tree and stack the overview cards.

### Fixes
- Share reported switch ports across Wi-Fi and Insights, fit the topology to the panel, simplify mobile summaries and label speed history dates.

## 1.8.2 - 2026-12-15

### Fixes
- Wi-Fi tab: with the optional UniFi Insights, switches show their reported ports (connector, speed, PoE) instead of eight placeholders, the gateway comes before its switches and access points, and switches and access points show CPU, RAM, temperature, total PoE and client counts when available; SSIDs use the WLAN's own name and client counter (zero included). Other brands keep their cards as before (#35).

## 1.8.1 - 2026-12-15

### Fixes
- Overview and banner: with UniFi, the switches and access points now follow their real uplinks read from the optional UniFi Insights topology (gateway → switch → access point branches), and the banner draws the gateway before the switch rack. Without Insights, or for other brands, nothing changes (#34).

## 1.8.0 - 2026-12-13

### Features
- **DNS: NextDNS** ([built-in integration](https://www.home-assistant.io/integrations/nextdns/)) is a new DNS filter source: all queries, blocked queries and blocked ratio (matched by translation key, whatever the language), its relayed queries and encrypted, validated, IPv6 and per-protocol ratios as details, its security and privacy settings as chips (the per-app and per-category parental blocks are left out), and its buttons. NextDNS has no master switch, so no protection pill nor « protection off » alert is shown for it (#33).

### Fixes
- The DNS line of the overview no longer says « protection on » when the filter has no switch to tell; percentages in the DNS details now carry their « % ».

## 1.7.0 - 2026-12-13

### Features
- New icon, in the shared style of the ha-* integrations: a rounded tile in the colour of its family, a white pictogram that says what it does and a round badge for the detail (mdi:lan + mdi:wifi).

## 1.6.0 - 2026-12-12

### Features
- **Speed: UniFi WAN** ([holdestmade/Unifi-WAN](https://github.com/holdestmade/Unifi-WAN)) is a new speed test source: the test run by the UniFi gateway itself (download, upload, ping), not limited by the link of the Home Assistant host. Its gateway-wide results are read by unique id, never its live WAN traffic nor the per-WAN results of a multi-WAN gateway; **Run a test** presses its *Run UniFi Speedtest* button. It is preferred when it has a result, then Speedtest.net and Fast.com as before; a source list already chosen in the options is left as it is (add UniFi WAN to it) (#25).

### Fixes
- **Network chain: hosts named "switch"**: a device the internet box tracks (Freebox, Livebox, FRITZ!Box…) is no longer shown as a network switch because its name says *switch* (a Meross Smart Switch, a Nintendo Switch); only the box itself is kept from a box integration, and a real switch it tracks can still be picked in the options (#27).
- **Internet state**: the box's connection state sensor (the Freebox's `connection_state`: up, down) now decides whether internet is up, before any other sensor: a Freebox with its Wi-Fi switched off is no longer shown *Internet down* while its connection is up (#26).

## 1.5.4 - 2026-12-12

### Fixes
- **The top bar folds on scroll, as on the other ha-\* panels**: past a few pixels of scroll the illustrated bar and the text tabs fold into one sticky bar — icon, title and line, the tabs as round icon pills, the status pill and the refresh button — and unfold back at the top; the content does not jump. On a narrow screen the pills take a row of their own under the bar and the status pill turns into a dot.

## 1.5.3 - 2026-12-12

### Fixes
- **Outlined buttons and underlined tabs, as in the other ha-\* panels and cards**: the panel buttons (Run a test, filters, the Cancel / Confirm of the confirmation) are no longer filled — an outline on a see-through face, tinted lightly on hover; the main action is outlined in the accent color, a risky one in red. The tabs are plain text with the active one underlined (no filled pill), the confirmation opens at the top of the panel instead of its middle, and the tiles take the 10 px radius of the other tiles.

## 1.5.2 - 2026-12-09

### Fixes
- The page background a theme sets behind every page (`ha-panel-background`, e.g. the ha-christmas scenery) now really shows behind the panel: Home Assistant paints the custom panel's wrapper with the page color, which hid it; the panel makes that wrapper transparent.

## 1.5.1 - 2026-12-09

### Fixes
- The panel page is transparent, so the background a theme sets behind every page (`ha-panel-background`, Home Assistant 2026.12+, e.g. the ha-christmas scenery) shows behind the panel instead of being hidden by a flat color. Unchanged with themes that set no such background.

## 1.5.0 - 2026-12-01

### Features
- **UniFi Insights** is a new source, read for its Wi-Fi networks and their switches (its other devices are the UniFi Network integration's).

### Fixes
- UniFi (#18): with a read-only UniFi account (no WLAN control switch), each Wi-Fi network is now shown from its clients sensor, with its client count; the same Wi-Fi network read by both integrations, or listed twice by UniFi without two switches, is shown once, with its switch when there is one (networks of the same name on two UniFi sites, or with two switches, stay apart).
- Wi-Fi & switches tab: the switch cards of a row have the same height, a switch's front panel no longer grows with its card, and switches show their model and firmware in the header like access points (their uptime moves to a chip).

## 1.4.2 - 2026-11-30

### Fixes
- UniFi (#12): the clients UniFi tracks are no longer listed as routers in the Wi-Fi & switches tab, its UPS and PDUs (UPS Tower, SmartPower) are no longer taken for switches, and its Wi-Fi networks (WLAN control switches) now appear in the Wi-Fi & switches tab.
- UniFi's raw model codes are recognized: access points such as U7PRO, U6LR or U7PIW, switches such as USF5P (Flex), USL16LP or USMINI.

## 1.4.1 - 2026-11-30

### Fixes
- With an internet box device chosen in the options, the box found automatically (an ISP box in front of a firewall, say) stays in view as an upstream router instead of disappearing; a chosen device that no source brings leaves the box found in place.
- A firewall (OPNsense, pfSense, Firewalla) chosen as the internet box keeps its firewall drawing.
- The internet box device picker lists only the devices of the supported box and router integrations.

## 1.4.0 - 2026-11-30

### Features
- Optional **Internet box device** in the integration's options: the device shown as the internet box instead of the one found automatically, e.g. a router or firewall such as OPNsense; empty by default, so existing installations are unchanged.

## 1.3.0 - 2026-11-29

### Features
- New **Insights** tab, off by default (Settings → Show the Insights tab): internet rates and the 30-day speed test average, switch ports and access point health, connected devices per Wi-Fi network and per access point, and the leased devices per configured network with their share of static addresses.
- Optional enrichment in the integration's options: name aliases (entity ID, IP address or host name), a DHCP leases sensor (lease IP address, host name and vendor in the Devices tab), a DHCP reservations sensor (**Static** badge) and IPv4 networks (CIDR) with a label; checked when saved.
- Settings: how many sources are connected.

### Fixes
- One device reads in the singular (« 1 device », « 1 device connected »).
- A switch byte counter is scaled in base 1024 (KiB, MiB, GiB); a counter in another unit is shown as it is.
- Contrast: the cards stand out from the page with a deeper soft shadow (raised cards with a thin edge in a dark theme) and their rows from the cards; the Static badge and the network bars read better in a light theme.

## 1.2.0 - 2026-11-29

### Features
- OpenWrt through the [openwrt_ubus](https://github.com/FUjr/homeassistant-openwrt-ubus) custom integration: its nodes only (not the devices it makes for each client and each virtual SSID), with its CPU and memory percentages.

### Fixes
- Speed test: the Speedtest.net integration (`speedtestdotnet`) is found; the panel looked for a `speedtestdotcom` domain that does not exist.
- DNS: the blocked queries are AdGuard Home's DNS figure, no longer its parental control or safe browsing counter.
- OPNsense: the traffic is read from its WAN interface (`inbytes` / `outbytes` rate sensors), which were not found.
- An internet box without WAN or rate sensor shows as online while its uptime is live; a router or access point with no client no longer shows « 0 clients ».

## 1.1.0 - 2026-11-28

### Features
- Tabs at the level of the cards (internet box, router, switch, DNS filter, speed test and Reverse Proxy cards).
- Overview: the network drawn as a plan with each device's figures and status; **Needs attention** with its action (named port down, proxy upstream offline, certificate to renew, firmware update to install, missed calls to mark as read, DNS protection off); the last 24 hours of traffic; devices split wired / Wi-Fi / guest; a line per service.
- New **Internet** tab: the box with its connection type, external IP, uptime, rates over 24 hours, last speed test, temperatures, fans, Wi-Fi, missed calls, disk and Restart.
- Wi-Fi & switches: named ports, received / sent over 24 hours, uptime and power of each switch; firmware, update, CPU, memory and temperature of each access point, with Install and Restart; clients per Wi-Fi network.
- DNS: the last 24 hours behind each figure, settings as chips, detailed counters, update and buttons.
- Speed: a dial against the week's best, jitter, packet loss, server, a status, the 7-day average and the slowest test.
- Proxy: Renew on an expiring certificate, a switch per rule (Reverse Proxy's `toggle_proxy_rule`) and Zoraxy's controls.
- A click on a tile opens the entity's details; restarts and update installs are asked first.

## 1.0.2 - 2026-11-27

### Fixes
- Proxy: each host is a rule domain of Reverse Proxy, counted once, instead of every entity of the integration (counters, switches, certificates…); an upstream check reads offline when its problem sensor is on, not when it is off, and not monitored when unknown.
- Proxy tab reworked like the other tabs: the proxy's state pill and its active rules, online hosts, hosts in error and expiring certificates, then the hosts as cards, problems first, each with its certificate expiry and a link to the domain.

## 1.0.1 - 2026-11-27

### Fixes
- The box is the box itself, not a host it tracks: a NAS or another device that shares its device with its own integration no longer replaces the Freebox (and the status pill no longer reads "No internet box").
- Only the box integration's own entities are read on a device shared with another integration.
- Switch ports set up as SNMP sensors in YAML (no device) are found by the switch's name (`sensor.<switch>_port_<n>_status`), and an SNMP port reading 2 (down) is no longer shown up.
- Switches chosen in the settings no longer fail on Home Assistant versions without a device's main config entry.

## 1.0.0 - 2026-11-27

### Features
- **Network** sidebar panel (administrators only) on top of the integrations of the network gear: internet box, routers, firewalls and mesh access points, several switches, Wi-Fi networks, connected devices, DNS filter (AdGuard Home, Pi-hole), speed tests (Speedtest.net, Fast.com) and reverse proxy.
- Illustrated top bar with the box, the switches' rack and the router, day and night, and a status pill.
- Tabs: Overview (topology, speed, Wi-Fi, devices, DNS, proxy), Devices (search and filters), Wi-Fi & switches (Wi-Fi switches, routers and access points, each switch's front panel with its port links), DNS, Speed (30-day peaks, run a test), Proxy and Settings; tabs without a source are hidden.
- Config flow and options: the integrations read, and the devices shown as switches whatever their integration.
- 22 languages.
