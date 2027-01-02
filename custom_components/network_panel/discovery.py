"""Inventory of the home network, read from the device and entity registries.

Every supported integration (const.py) is read the same way: its devices, and for each device the entities the panel
needs, told by their translation key, device class or entity id, whatever the language. The panel then reads their
states. The connected devices are the router device trackers, read by the panel straight from the states.

- box: the internet box (the first device of a box integration): throughput, WAN link, uptime, external IP, Wi-Fi;
- routers: routers, firewalls, mesh nodes and access points, with their client count and Wi-Fi switches;
- switches: the switches (told by their model, or chosen in the options), with their ports;
- dns: AdGuard Home or Pi-hole, its query counters and its protection switches;
- speed: the speed test sensors (Speedtest.net, Fast.com);
- proxy: a reverse proxy's counters and its hosts (rule domains: upstream check, certificate).
"""

from __future__ import annotations

import re
from collections.abc import Iterable
from dataclasses import asdict, dataclass, field
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

from .const import (
    BOX_PLATFORMS,
    CONF_BOX_DEVICE,
    CONF_EXCLUDED_SOURCES,
    CONF_SWITCHES,
    DNS_PLATFORMS,
    DOMAIN,
    PROXY_PLATFORMS,
    ROUTER_PLATFORMS,
    SNMP_PLATFORMS,
    SOURCE_PLATFORMS,
    SPEED_PLATFORMS,
    WIFI_PLATFORMS,
)

# A device is a switch when its model or name says so (UniFi USW / US-8, Omada TL-SG / SG, Netgear GS / XS, MikroTik
# CRS / CSS, or the word itself), an access point when it is one (UniFi U6 / U7 / UAP, Omada EAP, mesh nodes).
SWITCH_RE = re.compile(
    r"switch|\busw|\bus-?\d|\bus(?:l|f|c|pm)\d|\busmini|\busxg|\busagg|tl-?sg|\bsg\d{3}|\bgs\d{3}|\bxs\d{3}|\bes\d{3}"
    r"|\bcrs\d|\bcss\d",
    re.IGNORECASE,
)
# UniFi gives its raw model codes too: U6LR, U7PRO, U7PIW for access points, USF5P (Flex), USL16LP for switches.
AP_RE = re.compile(
    r"\bu[67]\b|\bu[67][-\s]|\bu[67][a-z]+\d*\b|\buap|\beap\d|access ?point|\bap\b|mesh|\bdeco\b", re.IGNORECASE
)
# Power devices some network integrations list beside the network gear: a UPS, a PDU (UniFi UPS Tower, SmartPower
# USP-*). Not switches, not routers: left out.
POWER_RE = re.compile(r"\bups\b|\bups[-\s]|\busp(?!m)|\bpdu\b|smartpower", re.IGNORECASE)
# UniFi's unique ids say what an entity belongs to: a network device (its state, restart, ports, outlets), a client of
# the network (block, bandwidth, uptime, link speed) or a Wi-Fi network (WLAN control, its clients).
UNIFI_CLIENT_UID = re.compile(r"^(block|rx|tx|uptime|wired_speed)-")
UNIFI_OUTLET_UID = re.compile(r"^(outlet|outlet_power|ac_power_budget|ac_power_conumption)-")
UNIFI_PORT_UID = re.compile(r"^(port_link_speed|port|poe|poe_power|port_rx|port_tx|power_cycle)-")
# A port's own entities end with its number; its link speed is the only one that tells whether something is plugged in
UNIFI_PORT_N = re.compile(r"^(port_link_speed|port|poe|poe_power|port_rx|port_tx|power_cycle)-.+_(\d{1,2})$")
UNIFI_WLAN_MODEL = "UniFi WLAN"
# A Wi-Fi network device of UniFi Network (WLAN switch, clients sensor) or UniFi Insights (WiFi switch, client count):
# the switch when there is one, else the clients sensor (a read-only account gets no switch, only the client count).
WLAN_MODELS = {
    "unifi": (UNIFI_WLAN_MODEL, re.compile(r"^wlan-"), re.compile(r"^wlan_clients-")),
    "unifi_insights": ("WiFi Network", re.compile(r"_wifi_switch$"), re.compile(r"_client_count$")),
}
WLAN_NAME_PREFIX = re.compile(r"^wi-?fi\s*:\s*", re.IGNORECASE)

# The Livebox has the same rate sensors for every interface (the interface is told by the entity id), and keeps those of
# its unused xDSL line beside them on fibre: the WAN interface alone, never a part of it (wan_gpon_internet) nor a
# tunnel.
LIVEBOX_FIBRE_KEYS = {"rate_down": "interface_rate_rx", "rate_up": "interface_rate_tx"}
LIVEBOX_FIBRE_RE = re.compile(
    r"(^|_)((?:wan_)?xgs_?pon|wan_(gpon|sfp)|veip0|optical_ont|fiber)(_rate_[rt]x)?(_\d+)?$", re.IGNORECASE
)
LIVEBOX_FIBRE_OLD_RE = {
    "rate_down": re.compile(r"^((?:wan_)?xgs_?pon|wan_(gpon|sfp)|fiber)_rate_rx$", re.IGNORECASE),
    "rate_up": re.compile(r"^((?:wan_)?xgs_?pon|wan_(gpon|sfp)|fiber)_rate_tx$", re.IGNORECASE),
}

# Entity slots, by domain: a regular expression tried on the translation key, then on the entity id (object id).
SLOTS: dict[str, tuple[str, str | None, re.Pattern[str]]] = {
    "rate_down": (
        "sensor",
        "data_rate",
        re.compile(r"down|_rx\b|rate_rx|receiv|download|kb_s_received|stream_down|inbytes", re.IGNORECASE),
    ),
    "rate_up": (
        "sensor",
        "data_rate",
        re.compile(r"(?<!down)up|_tx\b|rate_tx|sent|upload|kb_s_sent|stream_up|outbytes", re.IGNORECASE),
    ),
    "wan": ("binary_sensor", "connectivity", re.compile(r"wan|connect|link|internet|status", re.IGNORECASE)),
    # The state of the internet connection as a word (Freebox connection_state: up, down, going_up…): read before the
    # WAN binary sensor, so that nothing else (the box's Wi-Fi switched off) is taken for the link
    "link": (
        "sensor",
        None,
        re.compile(r"connection_state$|connection_status$|internet_state$|internet_status$", re.IGNORECASE),
    ),
    "uptime": ("sensor", None, re.compile(r"uptime|boot|last_restart|sys_uptime", re.IGNORECASE)),
    "ip": ("sensor", None, re.compile(r"external_ip(v4)?$|wan_ip|public_ip|ip_address$", re.IGNORECASE)),
    "clients": ("sensor", None, re.compile(r"clients|connected_devices|devices_connected|^devices$", re.IGNORECASE)),
    "temperature": ("sensor", "temperature", re.compile(r".", re.IGNORECASE)),
    "reboot": ("button", "restart", re.compile(r".", re.IGNORECASE)),
    # What the box, router and switch cards show besides: connection type, missed calls (and the button marking them
    # read), system gauges, the firmware update, a switch's power and its byte counters
    "connection": (
        "sensor",
        None,
        re.compile(r"connection_type|link_type|wan_type|access_type|line_type|media", re.IGNORECASE),
    ),
    "missed_calls": ("sensor", None, re.compile(r"missed", re.IGNORECASE)),
    "mark_calls": ("button", None, re.compile(r"missed|mark_.*read|calls", re.IGNORECASE)),
    # Whole words only: "load" is not "download", "ram" is not "program"
    "cpu": ("sensor", "-temperature", re.compile(r"cpu|processor|(?:^|_)(?:system_)?load(?:_|$)", re.IGNORECASE)),
    "ram": ("sensor", "-temperature", re.compile(r"memory|(?:^|_)(?:mem|ram)(?:_|$)", re.IGNORECASE)),
    "raid": ("sensor", None, re.compile(r"raid.*(state|status)|raid$", re.IGNORECASE)),
    "ipv6": ("sensor", None, re.compile(r"ipv6(_address)?$", re.IGNORECASE)),
    "latency": ("sensor", None, re.compile(r"latency|ping_time|round_trip", re.IGNORECASE)),
    "loss": ("sensor", None, re.compile(r"packet_loss", re.IGNORECASE)),
    "disk": ("sensor", "-temperature", re.compile(r"disk|storage|partition|hdd", re.IGNORECASE)),
    "update": ("update", None, re.compile(r".", re.IGNORECASE)),
    "power": ("switch", None, re.compile(r"^power$|_power$|^power_|poe_?all|device_power", re.IGNORECASE)),
    "rx_total": ("sensor", "data_size", re.compile(r"rx|receiv|download|in_?octets|bytes_in", re.IGNORECASE)),
    "tx_total": ("sensor", "data_size", re.compile(r"tx|sent|upload|out_?octets|bytes_out", re.IGNORECASE)),
}
# SNMP Device names its entities in English in every language, and gives those of every device a translation key; the
# sensors of a maker's profile only have their name, which ends their unique id ("…|profile_poe_power").
SNMP_SLOTS = {"online": "device_state", "last_restart": "uptime", "cpu": "cpu", "memory": "ram"}
SNMP_PROFILE_SLOTS = {"cpu": "cpu", "memory": "ram", "temperature": "temperature", "poe_power": "poe"}
# The rates of a port, added up for the traffic of the switch
SNMP_RATES = {"received_rate": "rate_down", "sent_rate": "rate_up"}
SNMP_PORT_NAME = re.compile(r"^port \d+$", re.IGNORECASE)
# What a profile tells of a machine that is no network gear: a UPS, a PDU, a printer, a NAS
SNMP_OTHER = re.compile(r"\|profile_(battery_|ups_|pdu_|output_source|printed_pages|disk_temperature|system_status)")
SNMP_ROUTER_RE = re.compile(r"fortinet|fortigate|mikrotik|routeros|teltonika|juniper|zyxel", re.IGNORECASE)
FAN_RE = re.compile(r"fan", re.IGNORECASE)
WIFI_RE = re.compile(r"wi-?fi|wlan|ssid|guest", re.IGNORECASE)
PORT_RE = re.compile(r"port[ _-]?(\d{1,2})(?!\d)", re.IGNORECASE)
# NextDNS: its block_* switches are mostly parental controls per app or category (disabled by default); these ones are
# security and privacy settings, kept with the other switches
NEXTDNS_SECURITY_BLOCKS = {
    "block_page",
    "block_csam",
    "block_ddns",
    "block_nrd",
    "block_parked_domains",
    "block_data_drop_services",
    "block_decentralized_web_gateways",
    "block_free_hosting_domains",
    "block_residential_hosting",
    "block_tunneling_endpoints",
    "block_disguised_trackers",
    "block_bypass_methods",
}
# NextDNS: all its counters are diagnostic; the details shown, in this order (the query protocols' counts left out)
NEXTDNS_DETAILS = (
    "relayed_queries",
    "encrypted_queries_ratio",
    "validated_queries_ratio",
    "ipv6_queries_ratio",
    "doh_queries_ratio",
    "doh3_queries_ratio",
    "dot_queries_ratio",
    "doq_queries_ratio",
)
DNS_SLOTS = {
    "queries": re.compile(r"^(dns_)?queries(_today)?$|dns_queries_today|^dns_queries$|^all_queries$", re.IGNORECASE),
    "blocked": re.compile(r"dns_queries_blocked$|ads_blocked(_today)?$|^blocked_queries$", re.IGNORECASE),
    "ratio": re.compile(r"ratio|percentage|percent", re.IGNORECASE),
    "speed": re.compile(r"processing|average|speed|response", re.IGNORECASE),
    "clients": re.compile(r"clients", re.IGNORECASE),
}
SPEED_SLOTS = {
    "download": re.compile(r"download", re.IGNORECASE),
    "upload": re.compile(r"upload", re.IGNORECASE),
    "ping": re.compile(r"ping|latency", re.IGNORECASE),
    "jitter": re.compile(r"jitter", re.IGNORECASE),
    "loss": re.compile(r"loss", re.IGNORECASE),
}


@dataclass
class Device:
    """A box, router, access point or switch, with the entity ids the panel reads."""

    id: str
    name: str
    platform: str
    kind: str
    model: str = ""
    manufacturer: str = ""
    sw_version: str = ""
    url: str = ""
    entities: dict[str, str] = field(default_factory=dict)
    wifi: list[str] = field(default_factory=list)
    ports: list[dict[str, Any]] = field(default_factory=list)
    temps: list[str] = field(default_factory=list)
    fans: list[str] = field(default_factory=list)


@dataclass
class Inventory:
    """What the panel shows; `sources` lists the integrations read and whether each one is loaded."""

    box: dict[str, Any] | None = None
    routers: list[dict[str, Any]] = field(default_factory=list)
    switches: list[dict[str, Any]] = field(default_factory=list)
    wifi: list[str] = field(default_factory=list)
    wlan_counts: dict[str, str] = field(default_factory=dict)
    filters: list[dict[str, Any]] = field(default_factory=list)
    monitors: dict[str, str] = field(default_factory=dict)
    dns: dict[str, Any] | None = None
    speed: dict[str, Any] | None = None
    proxy: dict[str, Any] | None = None
    sources: list[dict[str, Any]] = field(default_factory=list)

    def as_dict(self) -> dict[str, Any]:
        return asdict(self)


def _key(entry: er.RegistryEntry) -> str:
    return entry.translation_key or ""


def _object_id(entry: er.RegistryEntry) -> str:
    return entry.entity_id.split(".", 1)[1]


def _class(entry: er.RegistryEntry) -> str | None:
    return entry.device_class or entry.original_device_class


def _match(entry: er.RegistryEntry, pattern: re.Pattern[str]) -> bool:
    return bool(pattern.search(_key(entry)) or pattern.search(_object_id(entry)))


def on_dsl(hass: HomeAssistant, entities: Iterable[er.RegistryEntry]) -> bool:
    """A Livebox tells that its line is xDSL (the `link_type` of its WAN status)."""
    states = (hass.states.get(e.entity_id) for e in entities if e.domain == "binary_sensor")
    return any("dsl" in str(s.attributes.get("link_type", "")).lower() for s in states if s)


def _livebox_fibre(entry: er.RegistryEntry, slot: str) -> bool:
    """The rate of the Livebox's fibre WAN interface."""
    if _key(entry) == LIVEBOX_FIBRE_KEYS[slot]:
        return bool(LIVEBOX_FIBRE_RE.search(_object_id(entry)))
    return bool(LIVEBOX_FIBRE_OLD_RE[slot].search(_key(entry)))


def _slots(entities: list[er.RegistryEntry], platform: str = "", dsl: bool = False) -> dict[str, str]:
    """The first entity of each slot (translation key first, then entity id); `dsl`: the box says its line is xDSL."""
    found: dict[str, str] = {}
    # A port's own entities (its PoE switch, its counters) are never the device's
    entities = [e for e in entities if not (PORT_RE.search(_key(e)) or PORT_RE.search(_object_id(e)))]
    for slot, (domain, device_class, pattern) in SLOTS.items():
        # A device class "-x" keeps every class but x (a CPU load, not the CPU temperature)
        if device_class and device_class.startswith("-"):
            candidates = [e for e in entities if e.domain == domain and _class(e) != device_class[1:]]
        else:
            candidates = [
                e for e in entities if e.domain == domain and (device_class is None or _class(e) == device_class)
            ]
        by_key = [e for e in candidates if pattern.search(_key(e))]
        by_id = [e for e in candidates if pattern.search(_object_id(e))]
        if platform == "openwrt_ubus" and slot in ("cpu", "ram"):
            # openwrt_ubus reports memory in MB and load averages next to its percentage sensors: only the
            # percentages are what the gauges show, and a load average never stands for CPU usage.
            suffix = "_cpu_usage" if slot == "cpu" else "_memory_usage"
            preferred = [e for e in by_key + by_id if _object_id(e).endswith(suffix)]
            if preferred or slot == "cpu":
                by_key, by_id = preferred, []
        if platform == "opnsense" and slot in ("rate_down", "rate_up"):
            # OPNsense has the same rate sensors for every interface: the WAN one is the traffic of the network.
            preferred = [e for e in by_key + by_id if "_wan_" in _object_id(e)]
            if preferred:
                by_key, by_id = preferred, []
        if platform == "livebox" and slot in LIVEBOX_FIBRE_KEYS and not dsl:
            preferred = [e for e in candidates if _livebox_fibre(e, slot)]
            if preferred:
                by_key, by_id = preferred, []
        if pick := (by_key or by_id):
            pick = [e for e in pick if e.entity_id not in found.values()]
            if not pick:
                continue
            found[slot] = pick[0].entity_id
    return found


def _ports(entities: list[er.RegistryEntry], children: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Port entities (switch or binary sensor named after a port number), one per port, in port order. `children`: the
    ports that are devices of their own, by id."""
    ports: dict[int, dict[str, Any]] = {}
    rates: dict[int, dict[str, str]] = {}
    for e in entities:
        if e.domain not in ("switch", "binary_sensor", "sensor"):
            continue
        entity_id = e.entity_id
        label = e.name or e.original_name or ""
        named = bool(e.name)
        if e.platform == "unifi" and (uid := UNIFI_PORT_N.match(e.unique_id or "")):
            n = int(uid.group(2))
            # Only the link speed tells a link: a port enabled, its PoE or its traffic say nothing of it (unknown)
            rank = 0 if uid.group(1) == "port_link_speed" else 3
            if rank:
                entity_id = ""
            # A port that is a device of its own has its name there
            if child := (children or {}).get(e.device_id):
                label, named = child.name_by_user or child.name or label, bool(child.name_by_user)
        else:
            m = PORT_RE.search(_key(e)) or PORT_RE.search(_object_id(e)) or PORT_RE.search(e.original_name or "")
            if not m:
                continue
            n = int(m.group(1))
            if slot := SNMP_RATES.get(_key(e)):
                rates.setdefault(n, {})[slot] = e.entity_id
            # A link binary sensor wins over a PoE switch or a counter of the same port
            rank = {"binary_sensor": 0, "switch": 1, "sensor": 2}[e.domain]
        if n not in ports or rank < ports[n]["rank"]:
            # A port the user named (a NAS, a camera) is one they watch: it going down needs attention
            ports[n] = {"n": n, "entity": entity_id, "label": label, "named": named, "rank": rank}
    return [{k: v for k, v in p.items() if k != "rank"} | rates.get(n, {}) for n, p in sorted(ports.items())]


def _unifi_role(entities: list[er.RegistryEntry]) -> str:
    """What a UniFi device is, from its entities' unique ids: a client of the network (a phone, a NAS: only trackers
    and client sensors), a power device (outlets, no network port) or a network device."""
    uids = [e.unique_id or "" for e in entities if e.domain != "device_tracker"]
    if all(UNIFI_CLIENT_UID.match(u) for u in uids):
        return "client"
    if any(UNIFI_OUTLET_UID.match(u) for u in uids) and not any(UNIFI_PORT_UID.match(u) for u in uids):
        return "power"
    return "device"


def _snmp_kind(device: dr.DeviceEntry, entities: list[er.RegistryEntry]) -> str | None:
    """What an SNMP device is; None when nothing tells that it is network gear (a UPS, a printer, a NAS, a server)."""
    if any(SNMP_OTHER.search(e.unique_id or "") for e in entities):
        return None
    text = " ".join(filter(None, (device.model, device.name, device.name_by_user)))
    if POWER_RE.search(text):
        return None
    if AP_RE.search(text) and not SWITCH_RE.search(text):
        return "ap"
    if SNMP_ROUTER_RE.search(f"{device.manufacturer or ''} {text}") and not SWITCH_RE.search(text):
        return "router"
    links = [e for e in entities if _key(e) == "link" and SNMP_PORT_NAME.match(e.original_name or "")]
    return "switch" if SWITCH_RE.search(text) or len(links) > 2 else None


def _snmp_slots(entities: list[er.RegistryEntry]) -> dict[str, str]:
    """The entities of the device itself, never those of a port."""
    found: dict[str, str] = {}
    for e in entities:
        slot = SNMP_SLOTS.get(_key(e))
        if slot is None and "|profile_" in e.unique_id:
            slot = SNMP_PROFILE_SLOTS.get(e.unique_id.rpartition("|profile_")[2])
        if slot:
            found.setdefault(slot, e.entity_id)
    return found


def _kind(platform: str, device: dr.DeviceEntry, switches: set[str]) -> str:
    text = " ".join(filter(None, (device.model, device.name, device.name_by_user)))
    if device.id in switches:
        return "switch"
    if POWER_RE.search(text):
        return "power"
    # A box integration makes a device per host it tracks: "Meross Smart Switch", "Nintendo Switch"… are hosts, not
    # network switches. Only the box itself is kept (box_id); a real switch it tracks is picked in the options.
    if platform in BOX_PLATFORMS:
        return "box"
    if SWITCH_RE.search(text):
        return "switch"
    if AP_RE.search(text):
        return "ap"
    return "router"


def _device(
    platform: str,
    device: dr.DeviceEntry,
    entities: list[er.RegistryEntry],
    switches: set[str],
    *,
    ports: tuple[list[er.RegistryEntry], dict[str, Any]] = ([], {}),
    dsl: bool = False,
) -> Device:
    kind = _kind(platform, device, switches)
    snmp = platform in SNMP_PLATFORMS
    if snmp and device.id not in switches:
        kind = _snmp_kind(device, entities) or "other"
    slots = _snmp_slots(entities) if snmp else _slots(entities, platform, dsl)
    # Entity IDs can be localized or renamed. A device state is not a client presence tracker.
    for entity in entities:
        if entity.platform == "unifi" and entity.domain == "sensor" and entity.unique_id.startswith("device_state-"):
            slots["device_state"] = entity.entity_id
            break
    return Device(
        id=device.id,
        name=device.name_by_user or device.name or device.model or platform,
        platform=platform,
        kind=kind,
        model=device.model or "",
        manufacturer=device.manufacturer or "",
        sw_version=device.sw_version or "",
        url=device.configuration_url or "",
        entities=slots,
        wifi=[
            e.entity_id for e in entities if e.domain == "switch" and _match(e, WIFI_RE) and not PORT_RE.search(_key(e))
        ],
        ports=_ports(entities + ports[0], ports[1]) if kind == "switch" else [],
        temps=[e.entity_id for e in entities if e.domain == "sensor" and _class(e) == "temperature"],
        fans=[
            e.entity_id
            for e in entities
            if e.domain == "sensor"
            and _class(e) != "temperature"
            and (FAN_RE.search(_key(e)) or FAN_RE.search(_object_id(e)))
        ],
    )


# UniFi WAN's gateway-wide speed test, by unique id ("<entry id>_<key>"): never its live WAN traffic (download, upload)
# nor the per-WAN results of a multi-WAN gateway ("<entry id>_wan2_speedtest_down")
UNIFI_WAN_SPEED = {"download": "speedtest_down", "upload": "speedtest_up", "ping": "speedtest_ping"}
UNIFI_WAN_BUTTON = "run_speedtest"


def _unifi_wan_speed(
    hass: HomeAssistant, entry: ConfigEntry, entities: list[er.RegistryEntry]
) -> dict[str, Any] | None:
    """The speed test source of UniFi WAN, with "result": whether its download sensor holds a measure."""
    by_uid = {e.unique_id: e for e in entities}
    found = {
        slot: by_uid[uid].entity_id
        for slot, key in UNIFI_WAN_SPEED.items()
        if (uid := f"{entry.entry_id}_{key}") in by_uid and by_uid[uid].domain == "sensor"
    }
    if "download" not in found:
        return None
    button = by_uid.get(f"{entry.entry_id}_{UNIFI_WAN_BUTTON}")
    state = hass.states.get(found["download"])
    return {
        "platform": "unifi_wan",
        "title": entry.title,
        "entities": found,
        "button": button.entity_id if button and button.domain == "button" else None,
        "result": state is not None and state.state not in ("unknown", "unavailable", ""),
    }


def _first(entities: list[er.RegistryEntry], domain: str, slots: dict[str, re.Pattern[str]]) -> dict[str, str]:
    found: dict[str, str] = {}
    for slot, pattern in slots.items():
        for e in entities:
            if e.domain == domain and _match(e, pattern) and e.entity_id not in found.values():
                found[slot] = e.entity_id
                break
    return found


def _protection(platform: str, entities: list[er.RegistryEntry]) -> str | None:
    """The one switch that says whether the filter protects, and that turns it back on: None when it can't be told.

    AdGuard Home registers its DHCP server next to its protection, in any order (#61): never the first switch there.
    """
    switches = [e for e in entities if e.domain == "switch"]
    if platform == "adguard":
        switches = [e for e in switches if _key(e) == "protection"]
    elif platform == "nextdns":
        return None
    return switches[0].entity_id if len(switches) == 1 else None


def _nextdns(entities: list[er.RegistryEntry], slots: dict[str, str]) -> tuple[list[str], list[str]]:
    """NextDNS: its blocked ratio in the ratio slot, its switches without the parental ones, its chosen details."""
    sensors = {_key(e): e.entity_id for e in entities if e.domain == "sensor"}
    if "blocked_queries_ratio" in sensors:
        slots["ratio"] = sensors["blocked_queries_ratio"]
    switches = [
        e.entity_id
        for e in entities
        if e.domain == "switch" and (not _key(e).startswith("block_") or _key(e) in NEXTDNS_SECURITY_BLOCKS)
    ]
    details = [sensors[k] for k in NEXTDNS_DETAILS if k in sensors and sensors[k] not in slots.values()]
    return switches, details


# Reverse Proxy (juju35/ha-reverse-proxy): the proxy's counters, and per rule domain its upstream check (a problem
# sensor, on when an upstream is offline), its certificate's expiry (timestamp) and its expiring flag.
PROXY_SUMMARY = {
    "running": "proxy_running",
    "rules": "proxy_rules",
    "active": "active_rules",
    "certificates": "tls_certificates",
    "version": "version",
}
PROXY_HOST_KEYS = {
    "upstream_problem": "upstream",
    "certificate": "cert",
    "certificate_expiring": "expiring",
    "renew": "renew",
}
PROXY_HOST_ID = re.compile(r"_(?:upstream_problem|cert_expiry|cert_expiring|renew)_(.+)$")
# Zoraxy's controls (HTTPS redirect, port 80, development mode)
PROXY_CONTROLS = ("https_redirect", "port_80", "development_mode")


def _proxy(entry: Any, entities: list[er.RegistryEntry]) -> dict[str, Any]:
    """The proxy's summary entities and its hosts: one per rule domain (Reverse Proxy), else one per binary sensor
    or sensor of the integration (a problem sensor is bad when on, any other when off)."""
    keyed = {e.translation_key: e.entity_id for e in entities if e.translation_key in PROXY_SUMMARY.values()}
    summary = {slot: keyed[key] for slot, key in PROXY_SUMMARY.items() if key in keyed}
    hosts: dict[str, dict[str, Any]] = {}
    for e in entities:
        role = PROXY_HOST_KEYS.get(e.translation_key or "")
        m = PROXY_HOST_ID.search(e.unique_id or "")
        if role and m:
            hosts.setdefault(m.group(1), {"id": m.group(1), "problem": True})[role] = e.entity_id
    if hosts:
        out = [h for h in hosts.values() if "upstream" in h or "cert" in h or "renew" in h]
    else:
        out = [
            {
                "id": e.entity_id,
                "name": e.name or e.original_name or _object_id(e),
                "upstream": e.entity_id,
                "problem": (e.device_class or e.original_device_class) == "problem",
            }
            for e in entities
            if e.domain in ("binary_sensor", "sensor") and not e.entity_category
        ]
    controls = {
        e.translation_key: e.entity_id for e in entities if e.domain == "switch" and e.translation_key in PROXY_CONTROLS
    }
    return {
        "summary": summary,
        "controls": [controls[k] for k in PROXY_CONTROLS if k in controls],
        "hosts": sorted(out, key=lambda h: str(h.get("name") or h["id"])),
    }


def _wlan(platform: str, device: dr.DeviceEntry, entities: list[er.RegistryEntry]) -> tuple[str, int, str] | None:
    """A Wi-Fi network device's name, rank (0 its switch, 1 its clients sensor) and entity, or None."""
    model, switch_uid, clients_uid = WLAN_MODELS[platform]
    if device.model != model:
        return None
    for rank, domain, uid in ((0, "switch", switch_uid), (1, "sensor", clients_uid)):
        for e in entities:
            if e.domain == domain and uid.search(e.unique_id or ""):
                name = WLAN_NAME_PREFIX.sub("", device.name_by_user or device.name or "").strip()
                return name.casefold() or e.entity_id, rank, e.entity_id
    return None


def _add_wlan(
    wifi: list[str],
    wlans: dict[str, tuple[str, str, int, int]],
    platform: str,
    entry_id: str,
    name: str,
    rank: int,
    entity_id: str,
) -> None:
    """Add a Wi-Fi network once per network. The same name read by UniFi Network and UniFi Insights is one network
    (its switch kept), as is the same name listed twice by one UniFi entry without two switches (#18); two switches of
    one entry, or two entries (UniFi sites) with the same network name, are distinct networks, all kept."""
    prev = wlans.get(name)
    if prev is not None:
        p_platform, p_entry, p_rank, index = prev
        if p_platform != platform or (p_entry == entry_id and (rank or p_rank)):
            if rank < p_rank:
                wlans[name] = (platform, entry_id, rank, index)
                wifi[index] = entity_id
            return
    else:
        wlans[name] = (platform, entry_id, rank, len(wifi))
    wifi.append(entity_id)


def _box_id(entry_devices: list[dr.DeviceEntry], device_entities: Any) -> str | None:
    """The box among a box integration's devices: not behind another of its devices (the hosts it tracks are, and
    their device can carry another integration's name), with more than presence trackers, the most entities first."""
    ids = {d.id for d in entry_devices}
    best: tuple[int, int, str] | None = None
    for device in entry_devices:
        if device.entry_type is dr.DeviceEntryType.SERVICE:
            continue
        own = device_entities(device.id)
        if not own or all(e.domain == "device_tracker" for e in own):
            continue
        rank = (0 if device.via_device_id in ids else 1, len(own), device.id)
        if best is None or rank > best:
            best = rank
    return best[2] if best else None


def _macs(device: dr.DeviceEntry | None) -> set[str]:
    return {value for kind, value in device.connections if kind == dr.CONNECTION_NETWORK_MAC} if device else set()


@callback
def async_inventory(hass: HomeAssistant) -> Inventory:
    """Scan the registries for the sources chosen in the options (every supported one but those left out)."""
    entries = hass.config_entries.async_entries(DOMAIN)
    options = entries[0].options if entries else {}
    chosen = set(SOURCE_PLATFORMS) - set(options.get(CONF_EXCLUDED_SOURCES) or [])
    switches = set(options.get(CONF_SWITCHES) or [])
    box_device = options.get(CONF_BOX_DEVICE) or None
    devices = dr.async_get(hass)
    entities = er.async_get(hass)
    inv = Inventory()
    for platform in ("uptime_kuma", "ping", "healthchecksio", "cert_expiry", "whois", "dnsip"):
        for entry in hass.config_entries.async_entries(platform):
            for entity in er.async_entries_for_config_entry(entities, entry.entry_id):
                if not entity.disabled_by and entity.domain in ("sensor", "binary_sensor"):
                    inv.monitors[entity.entity_id] = platform
    seen: set[str] = set()
    auto_boxes: list[Device] = []
    # Wi-Fi networks of UniFi / UniFi Insights by name: where they come from, their rank and their place in inv.wifi
    wlans: dict[str, tuple[str, str, int, int]] = {}

    def device_entities(device_id: str, entry_id: str | None = None) -> list[er.RegistryEntry]:
        """A device's enabled entities; with entry_id, only that entry's (a device can be shared by integrations)."""
        return [
            e
            for e in er.async_entries_for_device(entities, device_id)
            if not e.disabled_by and (entry_id is None or e.config_entry_id == entry_id)
        ]

    def port_devices(device_id: str) -> tuple[list[er.RegistryEntry], dict[str, Any]]:
        """The entities of a switch's ports that are devices of their own, and these devices."""
        children = {c.id: c for c in dr.async_entries_for_parent_device(devices, device_id)}
        return [e for child in children for e in device_entities(child)], children

    # A device chosen in the options that is also read by SNMP Device (the switch as a host of the box, without its
    # ports): the SNMP one is shown in its place
    snmp_macs: set[str] = set()
    for platform in chosen.intersection(SNMP_PLATFORMS):
        for entry in hass.config_entries.async_entries(platform):
            for device in dr.async_entries_for_config_entry(devices, entry.entry_id):
                if device.id in switches or _snmp_kind(device, device_entities(device.id, entry.entry_id)) == "switch":
                    snmp_macs |= _macs(device)
    replaced = {device_id for device_id in switches if _macs(devices.async_get(device_id)) & snmp_macs}

    unifi_wan_speed: dict[str, Any] | None = None
    for platform in SOURCE_PLATFORMS:
        if platform not in chosen:
            continue
        for entry in hass.config_entries.async_entries(platform):
            inv.sources.append(
                {"platform": platform, "title": entry.title, "state": entry.state.value, "entry_id": entry.entry_id}
            )
            entry_entities = [
                e for e in er.async_entries_for_config_entry(entities, entry.entry_id) if not e.disabled_by
            ]
            if platform in DNS_PLATFORMS:
                dns_slots = _first(entry_entities, "sensor", DNS_SLOTS)
                if platform == "technitiumdns":
                    for sensor in entry_entities:
                        if sensor.domain == "sensor" and sensor.entity_id.endswith("_total_queries"):
                            dns_slots["queries"] = sensor.entity_id
                        if sensor.domain == "sensor" and sensor.entity_id.endswith("_blocked_queries"):
                            dns_slots["blocked"] = sensor.entity_id
                dns_switches = [e.entity_id for e in entry_entities if e.domain == "switch"]
                dns_details = [
                    e.entity_id
                    for e in entry_entities
                    if e.domain == "sensor" and e.entity_id not in dns_slots.values() and not e.entity_category
                ][:8]
                if platform == "nextdns":
                    dns_switches, dns_details = _nextdns(entry_entities, dns_slots)
                dns = {
                    "platform": platform,
                    "title": entry.title,
                    "entities": dns_slots,
                    "switches": dns_switches,
                    "protection": _protection(platform, entry_entities),
                    # The other counters (parental, safe browsing, rules, clients…), its buttons (refresh the
                    # filters) and pending updates, as ha-dns-filter-card shows them
                    "details": dns_details,
                    "buttons": [e.entity_id for e in entry_entities if e.domain == "button"],
                    "updates": [e.entity_id for e in entry_entities if e.domain == "update"],
                }
                inv.filters.append(dns)
                if inv.dns is None:
                    inv.dns = dns
                continue
            if platform in SPEED_PLATFORMS:
                if inv.speed is None:
                    speed = _unifi_wan_speed(hass, entry, entry_entities) if platform == "unifi_wan" else None
                    if platform == "unifi_wan":
                        # The gateway's test when it has a result, else the next speed test source (kept as a
                        # fallback when there is none)
                        if speed and not speed.pop("result"):
                            unifi_wan_speed = unifi_wan_speed or speed
                        elif speed:
                            inv.speed = speed
                        continue
                    inv.speed = {
                        "platform": platform,
                        "title": entry.title,
                        "entities": _first(entry_entities, "sensor", SPEED_SLOTS),
                        "button": next((e.entity_id for e in entry_entities if e.domain == "button"), None),
                    }
                continue
            if platform in PROXY_PLATFORMS:
                if inv.proxy is None:
                    inv.proxy = {"platform": platform, "title": entry.title, **_proxy(entry, entry_entities)}
                continue
            entry_devices = dr.async_entries_for_config_entry(devices, entry.entry_id)
            box_id = (
                _box_id(entry_devices, lambda d, eid=entry.entry_id: device_entities(d, eid))
                if platform in BOX_PLATFORMS
                else None
            )
            for device in entry_devices:
                if device.id in seen:
                    continue
                if (
                    platform in WLAN_MODELS
                    and device.model == WLAN_MODELS[platform][0]
                    and (wlan := _wlan(platform, device, (members := device_entities(device.id))))
                ):
                    _add_wlan(inv.wifi, wlans, platform, entry.entry_id, *wlan)
                    for member in members:
                        if member.domain == "sensor" and WLAN_MODELS[platform][2].search(member.unique_id):
                            inv.wlan_counts[wlan[2]] = member.entity_id
                            break
                    continue
                if device.entry_type is dr.DeviceEntryType.SERVICE or platform in WIFI_PLATFORMS:
                    continue
                own = device_entities(device.id, entry.entry_id)
                if not own and not SWITCH_RE.search(device.model or ""):
                    continue
                forced_box = box_device is not None and device.id == box_device
                if platform in BOX_PLATFORMS and device.id in replaced and device.id != box_id and not forced_box:
                    continue
                # The same hardware read by its own integration: that one stays
                if platform in SNMP_PLATFORMS and any(_macs(device) & _macs(devices.async_get(d)) for d in seen):
                    continue
                # UniFi also makes a device per client it tracks, and lists its UPS and PDUs: only the network gear
                # (a device chosen in the options stays, whatever it looks like)
                picked = forced_box or device.id in switches
                if platform == "unifi" and own and not picked and _unifi_role(own) != "device":
                    continue
                item = _device(
                    platform,
                    device,
                    own,
                    switches,
                    ports=port_devices(device.id),
                    dsl=platform == "livebox" and on_dsl(hass, own),
                )
                if forced_box:
                    item.kind = "box"
                elif item.kind in ("power", "other"):
                    continue
                # A box integration also tracks the hosts of the network (a NAS, a phone…): only the box itself
                # openwrt_ubus also makes a device per client it sees (rx/tx counters) and per virtual SSID of each
                # node (its clients): keep the nodes themselves, routers or access points, told by their system
                # figures.
                if platform == "openwrt_ubus" and not any(k in item.entities for k in ("cpu", "ram", "uptime")):
                    continue
                if item.kind == "box" and device.id != box_id and not forced_box:
                    continue
                seen.add(device.id)
                if forced_box:
                    inv.box = asdict(item)
                elif item.kind == "box":
                    # The box found automatically: kept aside, the box chosen in the options may still come
                    auto_boxes.append(item)
                elif item.kind == "switch":
                    inv.switches.append(asdict(item))
                elif item.kind != "box" and platform in (*ROUTER_PLATFORMS, *SNMP_PLATFORMS):
                    inv.routers.append(asdict(item))
                for wifi in item.wifi:
                    if wifi not in inv.wifi:
                        inv.wifi.append(wifi)

    # UniFi WAN without a result yet, and no other speed test: its gateway's test all the same
    if inv.speed is None and unifi_wan_speed is not None:
        inv.speed = unifi_wan_speed

    # Without a chosen box (or when it is not found), the first box found is the box; with one, the box found
    # automatically stays in view as an upstream router (an ISP box in front of a firewall, say)
    if inv.box is None and auto_boxes:
        inv.box = asdict(auto_boxes.pop(0))
    elif box_device is not None:
        for item in auto_boxes:
            item.kind = "router"
            inv.routers.append(asdict(item))

    # Switches chosen in the options that no supported integration brought (a generic switch, its ports as entities)
    for device_id in switches - seen - replaced:
        if (device := devices.async_get(device_id)) is None:
            continue
        entry_id = (
            device.config_entry_id
            if hasattr(type(device), "config_entry_id")
            else next(iter(device.config_entries), None)
        )
        entry = hass.config_entries.async_get_entry(entry_id) if entry_id else None
        item = _device(
            entry.domain if entry else "", device, device_entities(device_id), switches, ports=port_devices(device_id)
        )
        inv.switches.append(asdict(item))
    inv.wlan_counts = {key: value for key, value in inv.wlan_counts.items() if key in inv.wifi}
    return inv
