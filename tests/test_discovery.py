"""The inventory read from the device and entity registries of the network integrations."""

from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.network_panel.const import (
    CONF_BOX_DEVICE,
    CONF_EXCLUDED_SOURCES,
    CONF_SWITCHES,
    DEFAULTS,
    DOMAIN,
    SOURCE_PLATFORMS,
)
from custom_components.network_panel.discovery import AP_RE, POWER_RE, SWITCH_RE, async_inventory
from custom_components.network_panel.panel import cached_inventory


def _but(*read):
    """The sources left out when only these are read."""
    return [s for s in SOURCE_PLATFORMS if s not in read]


def _entry(hass, domain, title=None):
    entry = MockConfigEntry(domain=domain, title=title or domain)
    entry.add_to_hass(hass)
    return entry


def _device(hass, entry, ident, name, model="", manufacturer=""):
    return dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers={(entry.domain, ident)},
        name=name,
        model=model,
        manufacturer=manufacturer,
    )


def _entity(hass, entry, device, domain, object_id, *, key=None, device_class=None, name=None, category=None):
    return (
        er.async_get(hass)
        .async_get_or_create(
            domain,
            entry.domain,
            f"{entry.entry_id}_{object_id}",
            config_entry=entry,
            device_id=device.id if device else None,
            suggested_object_id=object_id,
            translation_key=key,
            original_device_class=device_class,
            original_name=name,
            entity_category=category,
        )
        .entity_id
    )


def test_device_kinds_by_model():
    for model in ("USW Lite 8 PoE", "US-8-60W", "TL-SG2008P", "GS308E", "CRS326-24G", "Switch Flex Mini"):
        assert SWITCH_RE.search(model), model
    for model in ("USF5P", "USL16LP", "USMINI", "USPM16P", "US24P250"):
        assert SWITCH_RE.search(model), model
    for model in ("U6 Lite", "U7 Pro", "UAP-AC-Lite", "EAP650", "Deco X50", "Mesh node", "U7PRO", "U6LR", "U7PIW"):
        assert AP_RE.search(model), model
    for model in ("UPS Tower", "USPPDUP", "USPRPS", "UniFi SmartPower"):
        assert POWER_RE.search(model), model
    for model in ("UDR7", "UDM Pro", "USPM16P"):
        assert not POWER_RE.search(model), model
        assert not AP_RE.search(model), model
    for model in ("Freebox v9", "UDM Pro", "OPNsense"):
        assert not SWITCH_RE.search(model), model


async def test_box_switch_and_access_point(hass: HomeAssistant):
    box_entry = _entry(hass, "freebox", "Freebox Server")
    box = _device(hass, box_entry, "box", "Freebox Server", "Freebox v9 (r1)", "Freebox SAS")
    down = _entity(
        hass, box_entry, box, "sensor", "freebox_download_speed", key="download_rate", device_class="data_rate"
    )
    up = _entity(hass, box_entry, box, "sensor", "freebox_upload_speed", key="upload_rate", device_class="data_rate")
    wan = _entity(hass, box_entry, box, "binary_sensor", "freebox_wan_status", device_class="connectivity")
    wifi = _entity(hass, box_entry, box, "switch", "freebox_wifi", key="wifi_state")

    unifi = _entry(hass, "unifi", "Home network")
    sw = _device(hass, unifi, "sw", "Office switch", "USW Lite 8 PoE", "Ubiquiti")
    ports = [_entity(hass, unifi, sw, "binary_sensor", f"office_switch_port_{n}", name=f"Port {n}") for n in (2, 1)]
    poe = _entity(hass, unifi, sw, "switch", "office_switch_port_1_poe")
    ap = _device(hass, unifi, "ap", "Living room AP", "U6 Lite", "Ubiquiti")
    clients = _entity(hass, unifi, ap, "sensor", "living_room_ap_clients")
    guest = _entity(hass, unifi, ap, "switch", "guest_wifi")
    # A device without entities is skipped
    _device(hass, unifi, "empty", "Phone")

    inv = async_inventory(hass)
    assert inv.box["name"] == "Freebox Server"
    assert inv.box["kind"] == "box"
    assert inv.box["entities"]["rate_down"] == down
    assert inv.box["entities"]["rate_up"] == up
    assert inv.box["entities"]["wan"] == wan
    assert inv.box["wifi"] == [wifi]

    assert [s["name"] for s in inv.switches] == ["Office switch"]
    # One port per number, in order, the link sensor before the PoE switch
    assert [(p["n"], p["entity"]) for p in inv.switches[0]["ports"]] == [(1, ports[1]), (2, ports[0])]
    assert poe not in [p["entity"] for p in inv.switches[0]["ports"]]

    assert [(r["name"], r["kind"]) for r in inv.routers] == [("Living room AP", "ap")]
    assert inv.routers[0]["entities"]["clients"] == clients
    assert inv.wifi == [wifi, guest]
    assert {s["platform"] for s in inv.sources} == {"freebox", "unifi"}


async def test_box_not_taken_from_a_tracked_host(hass: HomeAssistant):
    """The Freebox tracks the hosts of the network: a NAS sharing its device with its own integration (more entities,
    listed first) stays a host, the box is the device the hosts hang from."""
    nas_entry = _entry(hass, "ugreen", "UGREEN NAS")
    box_entry = _entry(hass, "freebox", "Freebox")
    reg = dr.async_get(hass)
    nas = reg.async_get_or_create(
        config_entry_id=nas_entry.entry_id,
        identifiers={("ugreen", "nas")},
        connections={(dr.CONNECTION_NETWORK_MAC, "aa:bb:cc:dd:ee:ff")},
        name="UGREEN DXP480T Plus",
        model="UGREEN DXP480T Plus",
    )
    for key in ("cpu", "ram", "temperature", "pool_1_total_size"):
        _entity(hass, nas_entry, nas, "sensor", f"nas_{key}")
    box = _device(hass, box_entry, "box", "Freebox v9 (r1)", "Freebox v9 (r1)", "Freebox SAS")
    host = reg.async_get_or_create(
        config_entry_id=box_entry.entry_id, connections={(dr.CONNECTION_NETWORK_MAC, "aa:bb:cc:dd:ee:ff")}
    )
    reg.async_update_device(host.id, via_device_id=box.id)
    _entity(hass, box_entry, nas, "device_tracker", "nas_tracker")
    wan = _entity(hass, box_entry, box, "binary_sensor", "freebox_wan_status", device_class="connectivity")

    inv = async_inventory(hass)
    assert inv.box["name"] == "Freebox v9 (r1)"
    assert inv.box["entities"]["wan"] == wan
    assert not inv.routers and not inv.switches


async def test_box_hosts_named_switch_are_not_switches(hass: HomeAssistant):
    """The Freebox tracks a Wi-Fi light switch, a games console: hosts, not network switches (#27). A real switch the
    box tracks is still shown when picked in the options."""
    box_entry = _entry(hass, "freebox", "Freebox")
    box = _device(hass, box_entry, "box", "Freebox Delta", "Freebox v7 (r1)", "Freebox SAS")
    _entity(hass, box_entry, box, "sensor", "freebox_download_speed", key="download_rate", device_class="data_rate")
    hosts = []
    for ident, name, model in (
        ("meross", "Meross Smart Switch", "mss710 4.0.0"),
        ("console", "Nintendo Switch", ""),
        ("gs308", "Office switch", "GS308E"),
    ):
        host = _device(hass, box_entry, ident, name, model)
        dr.async_get(hass).async_update_device(host.id, via_device_id=box.id)
        _entity(hass, box_entry, host, "device_tracker", f"{ident}_tracker")
        hosts.append(host)

    inv = async_inventory(hass)
    assert inv.box["name"] == "Freebox Delta"
    assert inv.switches == []

    MockConfigEntry(domain=DOMAIN, options={**DEFAULTS, CONF_SWITCHES: [hosts[2].id]}).add_to_hass(hass)
    assert [s["name"] for s in async_inventory(hass).switches] == ["Office switch"]


async def test_box_connection_state(hass: HomeAssistant):
    """The Freebox's connection_state sensor (up / down) is the internet link, whatever its Wi-Fi does (#26)."""
    box_entry = _entry(hass, "freebox", "Freebox")
    box = _device(hass, box_entry, "box", "Freebox Delta", "Freebox v7 (r1)", "Freebox SAS")
    link = _entity(hass, box_entry, box, "sensor", "freebox_connection_state")
    conn = _entity(hass, box_entry, box, "sensor", "freebox_connection_type")
    _entity(hass, box_entry, box, "switch", "freebox_wifi", key="wifi_state")

    inv = async_inventory(hass)
    assert inv.box["entities"]["link"] == link
    assert inv.box["entities"]["connection"] == conn


async def test_dns_speed_and_proxy(hass: HomeAssistant):
    adguard = _entry(hass, "adguard", "AdGuard Home")
    dev = _device(hass, adguard, "adg", "AdGuard Home")
    queries = _entity(hass, adguard, dev, "sensor", "adguard_home_dns_queries", key="dns_queries")
    blocked = _entity(hass, adguard, dev, "sensor", "adguard_home_dns_queries_blocked", key="dns_queries_blocked")
    ratio = _entity(
        hass, adguard, dev, "sensor", "adguard_home_dns_queries_blocked_ratio", key="dns_queries_blocked_ratio"
    )
    protection = _entity(hass, adguard, dev, "switch", "adguard_home_protection", key="protection")
    # Its other "blocked" counters are not the DNS figure
    _entity(hass, adguard, dev, "sensor", "adguard_home_safe_browsing_blocked", key="safe_browsing_blocked")

    speed = _entry(hass, "speedtestdotnet", "Speedtest.net")
    sdev = _device(hass, speed, "st", "Speedtest.net")
    download = _entity(hass, speed, sdev, "sensor", "speedtest_download", key="download")
    upload = _entity(hass, speed, sdev, "sensor", "speedtest_upload", key="upload")
    ping = _entity(hass, speed, sdev, "sensor", "speedtest_ping", key="ping")

    proxy = _entry(hass, "nginx_proxy_manager", "Proxy")
    pdev = _device(hass, proxy, "npm", "Proxy")
    host = _entity(hass, proxy, pdev, "binary_sensor", "proxy_home", name="home.example.org")
    _entity(hass, proxy, pdev, "sensor", "proxy_version", category=er.EntityCategory.DIAGNOSTIC)

    inv = async_inventory(hass)
    assert inv.dns["entities"]["queries"] == queries
    assert inv.dns["entities"]["blocked"] == blocked
    assert inv.dns["entities"]["ratio"] == ratio
    assert inv.dns["switches"] == [protection]
    assert inv.speed["entities"] == {"download": download, "upload": upload, "ping": ping}
    assert inv.proxy["hosts"] == [{"id": host, "name": "home.example.org", "upstream": host, "problem": False}]
    assert inv.box is None


async def test_adguard_protection_is_never_the_dhcp_server(hass: HomeAssistant):
    """Its switches come in any order, the DHCP server first (#61)."""
    adguard = _entry(hass, "adguard", "AdGuard Home")
    dev = _device(hass, adguard, "adg", "AdGuard Home")
    _entity(hass, adguard, dev, "sensor", "adguard_home_dns_queries", key="dns_queries")
    dhcp = _entity(hass, adguard, dev, "switch", "adguard_home_dhcp")
    protection = _entity(hass, adguard, dev, "switch", "adguard_home_protection", key="protection")
    filtering = _entity(hass, adguard, dev, "switch", "adguard_home_filtering", key="filtering")

    inv = async_inventory(hass)
    assert inv.dns["protection"] == protection
    assert inv.dns["switches"] == [dhcp, protection, filtering]

    # Disabled: nothing stands in for it
    er.async_get(hass).async_update_entity(protection, disabled_by=er.RegistryEntryDisabler.USER)
    assert async_inventory(hass).dns["protection"] is None


async def test_protection_of_the_other_filters(hass: HomeAssistant):
    pihole = _entry(hass, "pi_hole", "Pi-hole")
    only = _entity(hass, pihole, _device(hass, pihole, "pi", "Pi-hole"), "switch", "pi_hole")
    nextdns = _entry(hass, "nextdns", "Home")
    _entity(hass, nextdns, _device(hass, nextdns, "nd", "Home"), "switch", "home_block_page", key="block_page")
    found = {f["platform"]: f["protection"] for f in async_inventory(hass).filters}
    assert found == {"pi_hole": only, "nextdns": None}


async def test_nextdns_discovery(hass: HomeAssistant):
    nextdns = _entry(hass, "nextdns", "Maison")
    dev = _device(hass, nextdns, "ndns", "Maison", manufacturer="NextDNS Inc.")
    diag = er.EntityCategory.DIAGNOSTIC
    config = er.EntityCategory.CONFIG

    def sensor(key: str) -> str:
        return _entity(hass, nextdns, dev, "sensor", f"maison_{key}", key=key, category=diag)

    def switch(key: str) -> str:
        return _entity(hass, nextdns, dev, "switch", f"maison_{key}", key=key, category=config)

    # Registered in the integration's order: the protocols' counts and ratios come before the ones the panel shows
    queries = sensor("all_queries")
    blocked = sensor("blocked_queries")
    relayed = sensor("relayed_queries")
    ratio = sensor("blocked_queries_ratio")
    sensor("doh_queries")
    sensor("tcp_queries")
    doh_ratio = sensor("doh_queries_ratio")
    encrypted_ratio = sensor("encrypted_queries_ratio")
    block_page = switch("block_page")
    ai = switch("ai_threat_detection")
    csam = switch("block_csam")
    switch("block_youtube")
    safesearch = switch("safesearch")
    clear_logs = _entity(hass, nextdns, dev, "button", "maison_clear_logs", key="clear_logs", category=config)

    inv = async_inventory(hass)
    assert inv.dns is not None
    assert inv.dns["platform"] == "nextdns"
    assert inv.dns["entities"]["queries"] == queries
    assert inv.dns["entities"]["blocked"] == blocked
    assert inv.dns["entities"]["ratio"] == ratio
    # Its chosen details in their order, not the protocols' counts
    assert inv.dns["details"] == [relayed, encrypted_ratio, doh_ratio]
    # Its security block_* switches stay, its parental ones go
    assert inv.dns["switches"] == [block_page, ai, csam, safesearch]
    assert inv.dns["buttons"] == [clear_logs]


async def test_nextdns_ratio_slot_is_the_blocked_ratio(hass: HomeAssistant):
    nextdns = _entry(hass, "nextdns", "Maison")
    dev = _device(hass, nextdns, "ndns", "Maison", manufacturer="NextDNS Inc.")
    diag = er.EntityCategory.DIAGNOSTIC
    _entity(hass, nextdns, dev, "sensor", "maison_doh_queries_ratio", key="doh_queries_ratio", category=diag)
    ratio = _entity(
        hass, nextdns, dev, "sensor", "maison_blocked_queries_ratio", key="blocked_queries_ratio", category=diag
    )

    inv = async_inventory(hass)
    assert inv.dns["entities"]["ratio"] == ratio


async def test_openwrt_ubus_keeps_its_nodes(hass: HomeAssistant):
    ubus = _entry(hass, "openwrt_ubus", "OpenWrt")
    node = _device(hass, ubus, "node", "Main router", "Linksys E8450", "OpenWrt")
    load = _entity(hass, ubus, node, "sensor", "main_router_load_1")
    cpu = _entity(hass, ubus, node, "sensor", "main_router_cpu_usage")
    _entity(hass, ubus, node, "sensor", "main_router_total_memory")
    ram = _entity(hass, ubus, node, "sensor", "main_router_memory_usage")
    _entity(hass, ubus, node, "sensor", "main_router_uptime", key="uptime")
    # A device per client seen (rx/tx counters only) and per virtual SSID: not nodes of the network
    client = _device(hass, ubus, "client", "aa:bb:cc:dd:ee:ff")
    _entity(hass, ubus, client, "sensor", "aa_bb_cc_dd_ee_ff_rx", device_class="data_rate")
    ssid = _device(hass, ubus, "ssid", "Guest", "Access point")
    _entity(hass, ubus, ssid, "sensor", "guest_clients")
    # A real access point running OpenWrt is a node too
    ap = _device(hass, ubus, "ap", "Office AP", "Access point")
    _entity(hass, ubus, ap, "sensor", "office_ap_uptime", key="uptime")

    inv = async_inventory(hass)
    assert [r["name"] for r in inv.routers] == ["Main router", "Office AP"]
    assert inv.routers[0]["entities"]["cpu"] == cpu != load
    assert inv.routers[0]["entities"]["ram"] == ram


async def test_opnsense_traffic_is_the_wan_interface(hass: HomeAssistant):
    opn = _entry(hass, "opnsense", "OPNsense")
    fw = _device(hass, opn, "fw", "OPNsense", "OPNsense")
    for ifname in ("lan", "wan"):
        for way in ("inbytes", "outbytes"):
            _entity(
                hass,
                opn,
                fw,
                "sensor",
                f"opnsense_interface_{ifname}_{way}_kilobytes_per_second",
                device_class="data_rate",
            )

    inv = async_inventory(hass)
    entities = inv.routers[0]["entities"]
    assert entities["rate_down"] == "sensor.opnsense_interface_wan_inbytes_kilobytes_per_second"
    assert entities["rate_up"] == "sensor.opnsense_interface_wan_outbytes_kilobytes_per_second"


async def test_sources_and_switches_from_the_options(hass: HomeAssistant):
    unifi = _entry(hass, "unifi")
    ap = _device(hass, unifi, "ap", "Hallway", "Gateway Max")
    _entity(hass, unifi, ap, "sensor", "hallway_clients")
    other = _entry(hass, "snmp_switch")
    generic = _device(hass, other, "gen", "Rack switch", "Generic")
    port = _entity(hass, other, generic, "binary_sensor", "rack_port_3")
    MockConfigEntry(
        domain=DOMAIN, options={**DEFAULTS, CONF_EXCLUDED_SOURCES: _but("unifi"), CONF_SWITCHES: [ap.id, generic.id]}
    ).add_to_hass(hass)

    inv = async_inventory(hass)
    # A device chosen as a switch is one, whatever its model; another integration's switch is added too
    assert [s["name"] for s in inv.switches] == ["Hallway", "Rack switch"]
    assert inv.switches[1]["platform"] == "snmp_switch"
    assert inv.switches[1]["ports"][0]["entity"] == port
    assert inv.routers == []

    hass.config_entries.async_update_entry(
        hass.config_entries.async_entries(DOMAIN)[0], options={CONF_EXCLUDED_SOURCES: _but("freebox")}
    )
    inv = async_inventory(hass)
    assert inv.switches == []
    assert inv.sources == []


async def test_reverse_proxy_hosts_by_rule_domain(hass: HomeAssistant):
    """Reverse Proxy: one host per rule domain (upstream check, certificate, expiring flag), its counters apart."""
    entry = _entry(hass, "reverse_proxy", "Zoraxy")
    dev = _device(hass, entry, "zoraxy", "Zoraxy")
    reg = er.async_get(hass)

    def add(domain, key, uid):
        return reg.async_get_or_create(
            domain,
            "reverse_proxy",
            f"{entry.entry_id}_{uid}",
            config_entry=entry,
            device_id=dev.id,
            translation_key=key,
        ).entity_id

    rules = add("sensor", "proxy_rules", "proxy_rules")
    active = add("sensor", "active_rules", "active_rules")
    running = add("binary_sensor", "proxy_running", "proxy_running")
    up_a = add("binary_sensor", "upstream_problem", "upstream_problem_a_example_org")
    cert_a = add("sensor", "certificate", "cert_expiry_a_example_org")
    exp_a = add("binary_sensor", "certificate_expiring", "cert_expiring_a_example_org")
    up_b = add("binary_sensor", "upstream_problem", "upstream_problem_b_example_org")
    add("switch", "https_redirect", "https_redirect")

    inv = async_inventory(hass)
    assert inv.proxy["summary"] == {"running": running, "rules": rules, "active": active}
    assert inv.proxy["hosts"] == [
        {"id": "a_example_org", "problem": True, "upstream": up_a, "cert": cert_a, "expiring": exp_a},
        {"id": "b_example_org", "problem": True, "upstream": up_b},
    ]


async def test_what_the_cards_show(hass: HomeAssistant):
    """Besides the rates: connection, calls, temperatures, fans, gauges, update, named ports, DNS and proxy extras."""
    box_entry = _entry(hass, "freebox", "Freebox Server")
    box = _device(hass, box_entry, "box", "Freebox Server", "Freebox v9 (r1)")
    conn = _entity(hass, box_entry, box, "sensor", "freebox_connection_type")
    missed = _entity(hass, box_entry, box, "sensor", "freebox_missed_calls", key="missed")
    mark = _entity(hass, box_entry, box, "button", "freebox_mark_calls_as_read", key="mark_calls_as_read")
    reboot = _entity(hass, box_entry, box, "button", "freebox_restart", device_class="restart")
    temp = _entity(hass, box_entry, box, "sensor", "freebox_cpu_temperature", device_class="temperature")
    fan = _entity(hass, box_entry, box, "sensor", "freebox_fan_speed", key="fan_speed")

    unifi = _entry(hass, "unifi", "Home network")
    ap = _device(hass, unifi, "ap", "Upstairs AP", "U6 Pro")
    cpu = _entity(hass, unifi, ap, "sensor", "upstairs_ap_cpu_utilization")
    ram = _entity(hass, unifi, ap, "sensor", "upstairs_ap_memory_utilization")
    update = _entity(hass, unifi, ap, "update", "upstairs_ap")
    sw = _device(hass, unifi, "sw", "Office switch", "USW Lite 8 PoE")
    _entity(hass, unifi, sw, "binary_sensor", "office_switch_port_1", name="Port 1")
    p2 = _entity(hass, unifi, sw, "binary_sensor", "office_switch_port_2", name="Port 2")
    er.async_get(hass).async_update_entity(p2, name="NAS")

    adguard = _entry(hass, "adguard", "AdGuard Home")
    adev = _device(hass, adguard, "adg", "AdGuard Home")
    _entity(hass, adguard, adev, "sensor", "adguard_home_dns_queries", key="dns_queries")
    rules = _entity(hass, adguard, adev, "sensor", "adguard_home_rules_count", key="rules_count")
    refresh = _entity(hass, adguard, adev, "button", "adguard_home_refresh_filters")
    dns_update = _entity(hass, adguard, adev, "update", "adguard_home")

    proxy = _entry(hass, "reverse_proxy", "Zoraxy")
    pdev = _device(hass, proxy, "zoraxy", "Zoraxy")
    reg = er.async_get(hass)

    def add(domain, key, uid):
        return reg.async_get_or_create(
            domain,
            "reverse_proxy",
            f"{proxy.entry_id}_{uid}",
            config_entry=proxy,
            device_id=pdev.id,
            translation_key=key,
        ).entity_id

    up = add("binary_sensor", "upstream_problem", "upstream_problem_a_example_org")
    renew = add("button", "renew", "renew_a_example_org")
    redirect = add("switch", "https_redirect", "https_redirect")
    dev_mode = add("switch", "development_mode", "development_mode")

    inv = async_inventory(hass)
    e = inv.box["entities"]
    assert (e["connection"], e["missed_calls"], e["mark_calls"], e["reboot"]) == (conn, missed, mark, reboot)
    assert inv.box["temps"] == [temp]
    assert inv.box["fans"] == [fan]
    # A CPU load, not the CPU temperature
    assert "cpu" not in e
    r = inv.routers[0]["entities"]
    assert (r["cpu"], r["ram"], r["update"]) == (cpu, ram, update)
    assert [(p["n"], p["named"]) for p in inv.switches[0]["ports"]] == [(1, False), (2, True)]
    assert rules in inv.dns["details"]
    assert inv.dns["buttons"] == [refresh]
    assert inv.dns["updates"] == [dns_update]
    assert inv.proxy["hosts"] == [{"id": "a_example_org", "problem": True, "upstream": up, "renew": renew}]
    assert inv.proxy["controls"] == [redirect, dev_mode]


async def test_slots_take_whole_words_and_skip_ports(hass: HomeAssistant):
    """A download counter is no CPU load, a program no memory, a port's PoE switch no power switch of the device."""
    unifi = _entry(hass, "unifi", "Home network")
    sw = _device(hass, unifi, "sw", "Office switch", "USW Lite 8 PoE")
    _entity(hass, unifi, sw, "sensor", "office_switch_total_download")
    _entity(hass, unifi, sw, "sensor", "office_switch_led_program")
    _entity(hass, unifi, sw, "switch", "office_switch_port_3_power")
    _entity(hass, unifi, sw, "sensor", "office_switch_fan_temperature", device_class="temperature")
    load = _entity(hass, unifi, sw, "sensor", "office_switch_system_load")
    ram = _entity(hass, unifi, sw, "sensor", "office_switch_memory_utilization")
    fan = _entity(hass, unifi, sw, "sensor", "office_switch_fan_level")

    e = async_inventory(hass).switches[0]
    assert e["entities"]["cpu"] == load
    assert e["entities"]["ram"] == ram
    assert "power" not in e["entities"]
    assert e["fans"] == [fan]


async def test_opt_in_box_device(hass: HomeAssistant):
    """A device chosen in the options is the internet box; without it the same device stays a router."""
    entry = _entry(hass, "opnsense", "OPNsense")
    box = _device(hass, entry, "fw", "OPNsense", "OPNsense", "Deciso B.V.")
    uptime = _entity(hass, entry, box, "sensor", "opnsense_uptime", key="uptime")
    panel = _entry(hass, DOMAIN, "Network Panel")

    hass.config_entries.async_update_entry(panel, options={CONF_EXCLUDED_SOURCES: _but("opnsense")})
    inv = async_inventory(hass)
    assert inv.box is None
    assert [r["name"] for r in inv.routers] == ["OPNsense"]

    hass.config_entries.async_update_entry(
        panel, options={CONF_EXCLUDED_SOURCES: _but("opnsense"), CONF_BOX_DEVICE: box.id}
    )
    inv = async_inventory(hass)
    assert inv.box["name"] == "OPNsense"
    assert inv.box["entities"]["uptime"] == uptime
    assert inv.routers == []


async def test_opt_in_box_device_keeps_the_box_found_as_a_router(hass: HomeAssistant):
    """With a chosen box, the box found automatically stays in view as an upstream router, in either order."""
    isp = _entry(hass, "freebox", "Freebox")
    box = _device(hass, isp, "box", "Freebox Server", "Freebox v9 (r1)", "Freebox SAS")
    _entity(hass, isp, box, "binary_sensor", "freebox_wan_status", device_class="connectivity")
    fw_entry = _entry(hass, "opnsense", "OPNsense")
    fw = _device(hass, fw_entry, "fw", "OPNsense", "OPNsense", "Deciso B.V.")
    _entity(hass, fw_entry, fw, "sensor", "opnsense_uptime", key="uptime")
    panel = _entry(hass, DOMAIN, "Network Panel")

    hass.config_entries.async_update_entry(panel, options={CONF_EXCLUDED_SOURCES: _but("freebox", "opnsense")})
    inv = async_inventory(hass)
    assert inv.box["name"] == "Freebox Server"
    assert [r["name"] for r in inv.routers] == ["OPNsense"]

    hass.config_entries.async_update_entry(
        panel, options={CONF_EXCLUDED_SOURCES: _but("freebox", "opnsense"), CONF_BOX_DEVICE: fw.id}
    )
    inv = async_inventory(hass)
    assert inv.box["name"] == "OPNsense"
    assert [(r["name"], r["kind"]) for r in inv.routers] == [("Freebox Server", "router")]


async def test_opt_in_box_device_not_found_falls_back(hass: HomeAssistant):
    """A chosen box that no source brings (removed, or from another integration) leaves the box found in place."""
    isp = _entry(hass, "freebox", "Freebox")
    box = _device(hass, isp, "box", "Freebox Server", "Freebox v9 (r1)", "Freebox SAS")
    _entity(hass, isp, box, "binary_sensor", "freebox_wan_status", device_class="connectivity")
    panel = _entry(hass, DOMAIN, "Network Panel")
    hass.config_entries.async_update_entry(
        panel, options={CONF_EXCLUDED_SOURCES: _but("freebox"), CONF_BOX_DEVICE: "gone"}
    )
    inv = async_inventory(hass)
    assert inv.box["name"] == "Freebox Server"
    assert inv.routers == []


def _uid_entity(hass, entry, device, domain, uid, object_id, **kw):
    return (
        er.async_get(hass)
        .async_get_or_create(
            domain, entry.domain, uid, config_entry=entry, device_id=device.id, suggested_object_id=object_id, **kw
        )
        .entity_id
    )


async def test_unifi_clients_power_devices_and_wlans(hass: HomeAssistant):
    """#12: UniFi clients and its UPS are not network gear; its Wi-Fi networks (service devices) are Wi-Fi networks."""
    unifi = _entry(hass, "unifi", "Home network")
    gw = _device(hass, unifi, "gw", "Gateway", "UDR7", "Ubiquiti Networks")
    _uid_entity(hass, unifi, gw, "sensor", "device_state-aa", "gateway_state")
    _uid_entity(hass, unifi, gw, "sensor", "port_rx-aa_1", "gateway_port_1_rx")
    sw = _device(hass, unifi, "sw", "Flex", "USF5P", "Ubiquiti Networks")
    state = _uid_entity(hass, unifi, sw, "sensor", "device_state-bb", "renamed_sensor")
    _uid_entity(hass, unifi, sw, "switch", "poe-bb_2", "flex_port_2_poe")
    ap = _device(hass, unifi, "ap", "Office AP", "U7PRO", "Ubiquiti Networks")
    _uid_entity(hass, unifi, ap, "sensor", "device_state-cc", "office_ap_state")
    ups = _device(hass, unifi, "ups", "Rack UPS", "UPS Tower", "Ubiquiti Networks")
    _uid_entity(hass, unifi, ups, "sensor", "device_state-dd", "rack_ups_state")
    _uid_entity(hass, unifi, ups, "switch", "outlet-dd_1", "rack_ups_outlet_1")
    pdu = _device(hass, unifi, "pdu", "Rack", "UXX", "Ubiquiti Networks")
    _uid_entity(hass, unifi, pdu, "sensor", "ac_power_budget-ee", "rack_budget")
    phone = _device(hass, unifi, "phone", "Phone")
    _uid_entity(hass, unifi, phone, "device_tracker", "default-ff", "phone")
    _uid_entity(hass, unifi, phone, "sensor", "rx-ff", "phone_rx")
    wlan = dr.async_get(hass).async_get_or_create(
        config_entry_id=unifi.entry_id,
        identifiers={("unifi", "wlan1")},
        name="Home",
        model="UniFi WLAN",
        entry_type=dr.DeviceEntryType.SERVICE,
    )
    home = _uid_entity(hass, unifi, wlan, "switch", "wlan-wlan1", "home")
    clients = _uid_entity(hass, unifi, wlan, "sensor", "wlan_clients-wlan1", "home_clients")
    MockConfigEntry(domain=DOMAIN, options={**DEFAULTS, CONF_EXCLUDED_SOURCES: _but("unifi")}).add_to_hass(hass)
    inv = async_inventory(hass)
    assert {(r["name"], r["kind"]) for r in inv.routers} == {("Gateway", "router"), ("Office AP", "ap")}
    assert [s["name"] for s in inv.switches] == ["Flex"]
    assert inv.switches[0]["entities"]["device_state"] == state
    assert inv.wifi == [home]
    assert inv.wlan_counts == {home: clients}


def _wlan_device(hass, entry, ident, name, model):
    return dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers={(entry.domain, ident)},
        name=name,
        model=model,
        entry_type=dr.DeviceEntryType.SERVICE if entry.domain == "unifi" else None,
    )


async def test_unifi_wlans_without_admin_rights(hass: HomeAssistant):
    """#18: a read-only UniFi account has no WLAN switch: the clients sensor of each network stands for it, a network
    listed twice is shown once."""
    unifi = _entry(hass, "unifi", "Home network")
    home = _wlan_device(hass, unifi, "wlan1", "Home", "UniFi WLAN")
    home_clients = _uid_entity(hass, unifi, home, "sensor", "wlan_clients-wlan1", "home")
    twin = _wlan_device(hass, unifi, "wlan1b", "Home", "UniFi WLAN")
    _uid_entity(hass, unifi, twin, "sensor", "wlan_clients-wlan1b", "home_2")
    iot = _wlan_device(hass, unifi, "wlan2", "IoT", "UniFi WLAN")
    iot_clients = _uid_entity(hass, unifi, iot, "sensor", "wlan_clients-wlan2", "iot")
    MockConfigEntry(domain=DOMAIN, options={**DEFAULTS, CONF_EXCLUDED_SOURCES: _but("unifi")}).add_to_hass(hass)
    inv = async_inventory(hass)
    assert inv.wifi == [home_clients, iot_clients]
    assert inv.routers == []


async def test_unifi_insights_wifi_networks(hass: HomeAssistant):
    """#18: UniFi Insights brings its Wi-Fi networks with a switch: it replaces the clients sensor of the same network,
    and its other devices are left to the UniFi Network integration."""
    unifi = _entry(hass, "unifi", "Home network")
    home = _wlan_device(hass, unifi, "wlan1", "Home", "UniFi WLAN")
    _uid_entity(hass, unifi, home, "sensor", "wlan_clients-wlan1", "home")
    insights = _entry(hass, "unifi_insights", "UniFi Insights")
    wifi = _wlan_device(hass, insights, "wifi_1", "WiFi: Home", "WiFi Network")
    home_switch = _uid_entity(hass, insights, wifi, "switch", "site_1_wifi_switch", "wifi_home")
    _uid_entity(hass, insights, wifi, "sensor", "site_1_client_count", "wifi_home_clients")
    guest = _wlan_device(hass, insights, "wifi_2", "WiFi: Guest", "WiFi Network")
    guest_switch = _uid_entity(hass, insights, guest, "switch", "site_2_wifi_switch", "wifi_guest")
    camera = _device(hass, insights, "cam", "Doorbell", "G4 Doorbell", "Ubiquiti")
    _uid_entity(hass, insights, camera, "sensor", "cam_uptime", "doorbell_uptime")
    MockConfigEntry(domain=DOMAIN, options={**DEFAULTS, CONF_EXCLUDED_SOURCES: []}).add_to_hass(hass)
    inv = async_inventory(hass)
    assert inv.wifi == [home_switch, guest_switch]
    assert inv.routers == [] and inv.switches == []


async def test_a_box_chosen_in_the_options_stays_whatever_its_name(hass: HomeAssistant):
    box_entry = _entry(hass, "freebox", "Freebox")
    box = _device(hass, box_entry, "box", "Box UPS", "Freebox v9")
    _entity(hass, box_entry, box, "sensor", "box_uptime", key="uptime")
    MockConfigEntry(
        domain=DOMAIN, options={**DEFAULTS, CONF_EXCLUDED_SOURCES: _but("freebox"), CONF_BOX_DEVICE: box.id}
    ).add_to_hass(hass)
    inv = async_inventory(hass)
    assert inv.box is not None and inv.box["name"] == "Box UPS"


async def test_wlans_of_the_same_name_that_are_distinct_networks(hass: HomeAssistant):
    """Two WLAN switches of the same name in one UniFi entry, or the same name on two UniFi sites, stay apart."""
    site_a = _entry(hass, "unifi", "Site A")
    one = _uid_entity(hass, site_a, _wlan_device(hass, site_a, "w1", "Home", "UniFi WLAN"), "switch", "wlan-w1", "a1")
    two = _uid_entity(hass, site_a, _wlan_device(hass, site_a, "w2", "Home", "UniFi WLAN"), "switch", "wlan-w2", "a2")
    site_b = _entry(hass, "unifi", "Site B")
    b = _uid_entity(
        hass, site_b, _wlan_device(hass, site_b, "w3", "Home", "UniFi WLAN"), "sensor", "wlan_clients-w3", "b"
    )
    MockConfigEntry(domain=DOMAIN, options={**DEFAULTS, CONF_EXCLUDED_SOURCES: _but("unifi")}).add_to_hass(hass)
    assert async_inventory(hass).wifi == [one, two, b]


def _wan_entity(hass, entry, domain, key, object_id, device_class=None):
    return (
        er.async_get(hass)
        .async_get_or_create(
            domain,
            entry.domain,
            f"{entry.entry_id}_{key}",
            config_entry=entry,
            suggested_object_id=object_id,
            original_device_class=device_class,
        )
        .entity_id
    )


async def test_unifi_wan_speed_test(hass: HomeAssistant):
    """UniFi WAN: the gateway's own speed test (by unique id, never its live traffic nor a per-WAN result), preferred
    over Speedtest.net when it has a result (#25)."""
    gw = _entry(hass, "unifi_wan", "UDM Pro")
    _wan_entity(hass, gw, "sensor", "wan_download", "unifi_wan_download", "data_rate")
    down = _wan_entity(hass, gw, "sensor", "speedtest_down", "unifi_speedtest_download", "data_rate")
    up = _wan_entity(hass, gw, "sensor", "speedtest_up", "unifi_speedtest_upload", "data_rate")
    ping = _wan_entity(hass, gw, "sensor", "speedtest_ping", "unifi_speedtest_ping", "duration")
    _wan_entity(hass, gw, "sensor", "wan2_speedtest_down", "unifi_wan2_speedtest_download", "data_rate")
    _wan_entity(hass, gw, "button", "run_speedtest_wan2", "run_unifi_speedtest_wan2")
    run = _wan_entity(hass, gw, "button", "run_speedtest", "run_unifi_speedtest")
    st = _entry(hass, "speedtestdotnet", "SpeedTest")
    _wan_entity(hass, st, "sensor", "download", "speedtest_download", "data_rate")

    # No result yet: the other speed test
    hass.states.async_set(down, "unknown")
    assert async_inventory(hass).speed["platform"] == "speedtestdotnet"

    hass.states.async_set(down, "2310.5")
    speed = async_inventory(hass).speed
    assert speed == {
        "platform": "unifi_wan",
        "title": "UDM Pro",
        "entities": {"download": down, "upload": up, "ping": ping},
        "button": run,
    }

    # Alone without a result: still shown
    MockConfigEntry(domain=DOMAIN, options={**DEFAULTS, CONF_EXCLUDED_SOURCES: _but("unifi_wan")}).add_to_hass(hass)
    hass.states.async_set(down, "unknown")
    assert async_inventory(hass).speed["platform"] == "unifi_wan"


async def test_multiple_filters_and_service_monitors(hass: HomeAssistant):
    for name in ("primary", "secondary"):
        entry = _entry(hass, "technitiumdns", name)
        dev = _device(hass, entry, name, name)
        _entity(hass, entry, dev, "sensor", f"{name}_total_queries")
        _entity(hass, entry, dev, "sensor", f"{name}_blocked_queries")
    ping = _entry(hass, "ping")
    host = _device(hass, ping, "host", "Host")
    status = _entity(hass, ping, host, "binary_sensor", "host_online")
    inv = async_inventory(hass)
    assert inv.dns == inv.filters[0]
    assert len(inv.filters) == 2
    for item in inv.filters:
        assert item["entities"]["queries"] == f"sensor.{item['title']}_total_queries"
        assert item["entities"]["blocked"] == f"sensor.{item['title']}_blocked_queries"
    assert inv.monitors == {status: "ping"}


def _snmp(hass, name, model="", manufacturer="", *, profile=(), ports=0, mac=None):
    """A device as SNMP Device makes it: unique ids "<entry>|<interface>|<key>", names in English."""
    entry = _entry(hass, "snmp_device", name)
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers={("snmp_device", entry.entry_id)},
        connections={(dr.CONNECTION_NETWORK_MAC, mac)} if mac else set(),
        name=name,
        model=model,
        manufacturer=manufacturer,
    )
    ids = {}

    def add(domain, key, label, interface="", translation_key=None):
        ids[interface + key] = (
            er.async_get(hass)
            .async_get_or_create(
                domain,
                "snmp_device",
                f"{entry.entry_id}|{interface}|{key}",
                config_entry=entry,
                device_id=device.id,
                original_name=label,
                translation_key=translation_key,
            )
            .entity_id
        )

    add("binary_sensor", "online", "Online", translation_key="online")
    for key, label in (("last_restart", "Last restart"), ("cpu", "CPU usage"), ("memory", "Memory usage")):
        add("sensor", key, label, translation_key=key)
    for key in profile:
        add("sensor", f"profile_{key}", key.replace("_", " ").capitalize())
    for n in range(1, ports + 1):
        add("binary_sensor", "link", f"Port {n}", f"g{n}", "link")
        add("sensor", "received", f"Port {n} received", f"g{n}", "received")
        add("sensor", "received_rate", f"Port {n} receive rate", f"g{n}", "received_rate")
        add("sensor", "sent_rate", f"Port {n} send rate", f"g{n}", "sent_rate")
    if ports:
        add("binary_sensor", "link", "LAG 1", "LAG1", "link")
    return device, ids


async def test_snmp_device_switch(hass: HomeAssistant):
    device, ids = _snmp(hass, "Lab", "GS308T", "Netgear", profile=("temperature", "poe_power"), ports=2)
    er.async_get(hass).async_update_entity(ids["g2link"], name="NAS")
    inv = async_inventory(hass)
    assert [s["id"] for s in inv.switches] == [device.id]
    switch = inv.switches[0]
    assert switch["entities"] == {
        "device_state": ids["online"],
        "uptime": ids["last_restart"],
        "cpu": ids["cpu"],
        "ram": ids["memory"],
        "temperature": ids["profile_temperature"],
        "poe": ids["profile_poe_power"],
    }
    assert switch["ports"] == [
        {
            "n": n,
            "entity": ids[f"g{n}link"],
            "label": label,
            "named": named,
            "rate_down": ids[f"g{n}received_rate"],
            "rate_up": ids[f"g{n}sent_rate"],
        }
        for n, label, named in ((1, "Port 1", False), (2, "NAS", True))
    ]
    assert inv.sources[0]["platform"] == "snmp_device"


async def test_snmp_device_kinds(hass: HomeAssistant):
    _snmp(hass, "core", "Unknown box", ports=5)
    _snmp(hass, "edge", "FortiGate 60F", "Fortinet")
    _snmp(hass, "roof", "UAP-AC-Lite", "Ubiquiti")
    # No network gear: a UPS, a printer, a NAS (one named like a switch), a server
    _snmp(hass, "rack", "Smart-UPS 1500", "APC", profile=("battery_charge",))
    _snmp(hass, "hall", "LaserJet", "HP", profile=("printed_pages",))
    _snmp(hass, "switch closet nas", "DS923+", "Synology", profile=("disk_temperature",), ports=4)
    _snmp(hass, "box", "Linux box 6.1")
    inv = async_inventory(hass)
    assert [s["name"] for s in inv.switches] == ["core"]
    assert {(r["name"], r["kind"]) for r in inv.routers} == {("edge", "router"), ("roof", "ap")}


async def test_snmp_device_beside_the_switch_own_integration(hass: HomeAssistant):
    """The same hardware (its MAC address) in both: shown once, through its own integration."""
    mac = "00:00:00:00:01:01"
    entry = _entry(hass, "tplink_omada")
    dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers={("tplink_omada", "sw")},
        connections={(dr.CONNECTION_NETWORK_MAC, mac)},
        name="Omada switch",
        model="TL-SG2008P",
    )
    _snmp(hass, "Same switch", "TL-SG2008P", "TP-Link", ports=3, mac=mac)
    assert [s["platform"] for s in async_inventory(hass).switches] == ["tplink_omada"]


async def test_snmp_device_in_place_of_the_host_chosen_as_a_switch(hass: HomeAssistant):
    """The switch was chosen as a host of the box (no port): SNMP Device, set up since, takes its place."""
    mac = "00:00:00:00:02:01"
    freebox = _entry(hass, "freebox")
    connections = {(dr.CONNECTION_NETWORK_MAC, mac)}
    host = dr.async_get(hass).async_get_or_create(
        config_entry_id=freebox.entry_id, identifiers={("freebox", mac)}, connections=connections, name="Lab"
    )
    _entity(hass, freebox, host, "device_tracker", "lab")
    other = _entry(hass, "generic_switch")
    generic = dr.async_get(hass).async_get_or_create(
        config_entry_id=other.entry_id, identifiers={("generic_switch", "lab")}, connections=connections, name="Lab"
    )
    options = {**DEFAULTS, CONF_SWITCHES: [host.id]}
    panel = MockConfigEntry(domain=DOMAIN, options=options)
    panel.add_to_hass(hass)
    assert [s["platform"] for s in async_inventory(hass).switches] == ["freebox"]
    _snmp(hass, "Lab", "GS308T", "Netgear", ports=8, mac=mac)
    for chosen in ([host.id], [host.id, generic.id]):
        hass.config_entries.async_update_entry(panel, options={**options, CONF_SWITCHES: chosen})
        (switch,) = async_inventory(hass).switches
        assert (switch["platform"], len(switch["ports"])) == ("snmp_device", 8)
    # SNMP Device left out: the devices chosen again
    options[CONF_EXCLUDED_SOURCES] = ["snmp_device"]
    hass.config_entries.async_update_entry(panel, options=options)
    assert [s["platform"] for s in async_inventory(hass).switches] == ["freebox"]


async def test_livebox_fibre_traffic(hass: HomeAssistant):
    """#53: on fibre the unused xDSL line still has its rates, at zero: the WAN interface's are shown."""
    entry = _entry(hass, "livebox", "Livebox")
    box = _device(hass, entry, "box", "Livebox", "Livebox 7", "Orange")
    rate = {"device_class": "data_rate"}
    xdsl = _entity(hass, entry, box, "sensor", "livebox_download", key="down_rate", **rate)
    _entity(hass, entry, box, "sensor", "livebox_upload", key="up_rate", **rate)
    for name in ("eth1", "wan_xgspon_internet", "wan_ds_lite_tunnel"):
        _entity(hass, entry, box, "sensor", f"livebox_{name}_rate_rx", key="interface_rate_rx", **rate)
    down = _entity(hass, entry, box, "sensor", "livebox_debit_recu_wan_xgspon", key="interface_rate_rx", **rate)
    up = _entity(hass, entry, box, "sensor", "livebox_wan_xgspon_rate_tx", key="interface_rate_tx", **rate)
    wan = _entity(hass, entry, box, "binary_sensor", "livebox_wan_status", device_class="connectivity")
    slots = async_inventory(hass).box["entities"]
    assert (slots["rate_down"], slots["rate_up"]) == (down, up)
    # The box says its line is a copper one: its own rates
    hass.states.async_set(wan, "unavailable")
    assert cached_inventory(hass)["box"]["entities"]["rate_down"] == down
    hass.states.async_set(wan, "on", {"link_type": "vdsl"})
    assert async_inventory(hass).box["entities"]["rate_down"] == xdsl
    # Told after the first scan: the inventory kept is not the one of before
    assert (found := cached_inventory(hass))["box"]["entities"]["rate_down"] == xdsl
    assert cached_inventory(hass) is found


async def test_unifi_ports_that_are_devices(hass: HomeAssistant):
    """#54: each port is a device inside the switch's; only its link speed tells a link."""
    unifi = _entry(hass, "unifi", "Home network")
    sw = _device(hass, unifi, "sw", "Flex", "USWED35", "Ubiquiti Networks")
    _uid_entity(hass, unifi, sw, "sensor", "device_state-aa:bb", "flex_state")
    registry = dr.async_get(hass)
    speeds = {}
    for n in range(1, 6):
        child = registry.async_get_or_create_child(
            config_entry_id=unifi.entry_id,
            identifiers={("unifi", f"port-aa:bb_{n}")},
            name=f"Port {n}",
            parent_device_id=sw.id,
        )
        _uid_entity(hass, unifi, child, "switch", f"port-aa:bb_{n}", f"bureau_prise_{n}")
        _uid_entity(hass, unifi, child, "sensor", f"port_rx-aa:bb_{n}", f"bureau_debit_{n}")
        if n != 5:
            speeds[n] = _uid_entity(hass, unifi, child, "sensor", f"port_link_speed-aa:bb_{n}", f"bureau_vitesse_{n}")
        if n == 2:
            registry.async_update_child_device(child.id, name_by_user="NAS")
    (found,) = async_inventory(hass).switches
    assert [(p["n"], p["entity"], p["label"], p["named"]) for p in found["ports"]] == [
        (1, speeds[1], "Port 1", False),
        (2, speeds[2], "NAS", True),
        (3, speeds[3], "Port 3", False),
        (4, speeds[4], "Port 4", False),
        # Enabled, with traffic counters: nothing tells whether something is plugged in
        (5, "", "Port 5", False),
    ]
