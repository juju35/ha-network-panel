"""Constants for the Network Panel integration."""

DOMAIN = "network_panel"
VERSION = "2.4.2"

# Files served by the integration, and the sidebar panel (its own path, not /network_panel, so the frontend's panel
# route never shadows the files)
URL_BASE = f"/{DOMAIN}"
PANEL_URL = f"{URL_BASE}/network-panel.js"
I18N_URL = f"{URL_BASE}/i18n"
PANEL_PATH = "network"
PANEL_TITLE = "Network"
PANEL_ICON = "mdi:lan"

# The Home Assistant integrations the panel reads, by role. Each one is offered as a source in the config flow when
# it has an entry; its devices and entities are found in the registries (translation key, device class, entity id).
BOX_PLATFORMS = (
    "freebox",
    "livebox",
    "sfr_box",
    "bbox",
    "fritz",
    "vodafone_station",
    "huawei_lte",
    "starlink",
    "swisscom",
    "sagemcom_fast",
    "zte_hyperbox",
)
ROUTER_PLATFORMS = (
    "unifi",
    "tplink_omada",
    "tplink_deco",
    "opnsense",
    "pfsense",
    "asuswrt",
    "netgear",
    "mikrotik",
    "keenetic_ndms2",
    "firewalla",
    "openwrt",
    "luci",
    "ubus",
    "openwrt_ubus",
    "eero",
    "glinet",
)
# Integrations that read any device, through the protocol it speaks (SNMP Device, juju35/ha-snmp-device): only the
# network gear is taken, and not the gear another integration already brought
SNMP_PLATFORMS = ("snmp_device",)
# Integrations read for their Wi-Fi networks only (UniFi Insights: its "WiFi Network" devices; its network devices are
# the UniFi Network integration's)
WIFI_PLATFORMS = ("unifi_insights",)
DNS_PLATFORMS = ("adguard", "pi_hole", "nextdns", "technitiumdns")
# UniFi WAN (holdestmade/Unifi-WAN): the speed test run by the UniFi gateway itself, not limited by the link of the
# Home Assistant host; preferred when it has a result
SPEED_PLATFORMS = ("unifi_wan", "speedtestdotnet", "speedtestdotcom", "fastdotcom")
PROXY_PLATFORMS = ("reverse_proxy", "nginx_proxy_manager", "npm")
SOURCE_PLATFORMS = (
    *BOX_PLATFORMS,
    *ROUTER_PLATFORMS,
    *SNMP_PLATFORMS,
    *WIFI_PLATFORMS,
    *DNS_PLATFORMS,
    *SPEED_PLATFORMS,
    *PROXY_PLATFORMS,
)
# Their names in the config flow (brand names: the same in every language)
SOURCE_NAMES = {
    "freebox": "Freebox",
    "livebox": "Livebox",
    "sfr_box": "SFR Box",
    "bbox": "Bbox",
    "fritz": "FRITZ!Box",
    "vodafone_station": "Vodafone Station",
    "huawei_lte": "Huawei LTE",
    "starlink": "Starlink",
    "swisscom": "Swisscom Internet-Box",
    "sagemcom_fast": "Sagemcom F@st",
    "zte_hyperbox": "ZTE Hyperbox",
    "unifi": "UniFi Network",
    "tplink_omada": "TP-Link Omada",
    "tplink_deco": "TP-Link Deco",
    "opnsense": "OPNsense",
    "pfsense": "pfSense",
    "asuswrt": "ASUSWRT",
    "netgear": "NETGEAR",
    "mikrotik": "MikroTik",
    "keenetic_ndms2": "Keenetic",
    "firewalla": "Firewalla",
    "openwrt": "OpenWrt",
    "luci": "OpenWrt (LuCI)",
    "ubus": "OpenWrt (ubus)",
    "openwrt_ubus": "OpenWrt (openwrt_ubus)",
    "eero": "eero",
    "glinet": "GL.iNet",
    "snmp_device": "SNMP Device",
    "unifi_insights": "UniFi Insights",
    "adguard": "AdGuard Home",
    "pi_hole": "Pi-hole",
    "technitiumdns": "Technitium DNS",
    "nextdns": "NextDNS",
    "unifi_wan": "UniFi WAN",
    "speedtestdotnet": "Speedtest.net",
    "speedtestdotcom": "Speedtest.net",
    "fastdotcom": "Fast.com",
    "reverse_proxy": "Reverse Proxy",
    "nginx_proxy_manager": "Nginx Proxy Manager",
    "npm": "Nginx Proxy Manager",
}

# Options of the config entry: the sources not read (integration domains; an integration added later is read, as is one
# this panel learns to read) and the devices shown as switches besides the ones recognised by their model (a generic
# switch, its ports as entities). The form asks for the sources read.
CONF_SOURCES = "sources"
CONF_EXCLUDED_SOURCES = "excluded_sources"
CONF_SWITCHES = "switches"
# Optional: the device to show as the internet box (empty = automatic detection).
CONF_BOX_DEVICE = "box_device"

# Optional identity enrichment, set in the options flow and empty by default: nothing is read without them.
# `aliases` maps an IP address, host name or entity id to a label; the two sensors list DHCP leases and static
# reservations in a `rows` (or `leases`) attribute, as a Kea or REST sensor can; `vlan_map` maps IPv4 CIDRs to labels.
CONF_ALIASES = "aliases"
CONF_LEASES_SENSOR = "leases_sensor"
CONF_RESERVATIONS_SENSOR = "reservations_sensor"
CONF_VLAN_MAP = "vlan_map"
ENRICHMENT_DEFAULTS = {
    CONF_ALIASES: {},
    CONF_LEASES_SENSOR: "",
    CONF_RESERVATIONS_SENSOR: "",
    CONF_VLAN_MAP: {},
}

# Settings (also options of the entry), edited in the panel's Settings tab. The panel is for administrators only.
CONF_SHOW_AWAY = "show_away"
CONF_CONFIRM_ACTIONS = "confirm_actions"
CONF_SHOW_INSIGHTS = "show_insights"
# The header on phones: "normal" (90 px) or "tall" (118 px, the scene under the title)
CONF_PHONE_HEADER = "phone_header"
PHONE_HEADERS = ("normal", "tall")
DEFAULTS = {
    CONF_SHOW_AWAY: True,
    CONF_CONFIRM_ACTIONS: True,
    CONF_SHOW_INSIGHTS: False,
    CONF_PHONE_HEADER: "normal",
}
