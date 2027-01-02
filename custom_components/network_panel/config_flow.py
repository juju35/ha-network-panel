"""Config flow: one entry, the sources read, the extra switches and the optional enrichment (also in the options)."""

from __future__ import annotations

import ipaddress
from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import selector

from .const import (
    BOX_PLATFORMS,
    CONF_ALIASES,
    CONF_BOX_DEVICE,
    CONF_EXCLUDED_SOURCES,
    CONF_LEASES_SENSOR,
    CONF_RESERVATIONS_SENSOR,
    CONF_SOURCES,
    CONF_SWITCHES,
    CONF_VLAN_MAP,
    DEFAULTS,
    DOMAIN,
    ENRICHMENT_DEFAULTS,
    ROUTER_PLATFORMS,
    SOURCE_NAMES,
    SOURCE_PLATFORMS,
)


def available_sources(hass: HomeAssistant) -> list[str]:
    """The supported integrations that have an entry, in the order of SOURCE_PLATFORMS."""
    return [domain for domain in SOURCE_PLATFORMS if hass.config_entries.async_entries(domain)]


def _suggested(value: Any) -> dict[str, Any]:
    """A field pre-filled with its current value, which may still be cleared (an empty optional field)."""
    return {"suggested_value": value} if value else {}


def _schema(hass: HomeAssistant, current: dict[str, Any]) -> vol.Schema:
    sources = available_sources(hass)
    excluded = current.get(CONF_EXCLUDED_SOURCES) or []
    # The form sent again with an error: as it was sent
    chosen = [s for s in sources if s in current[CONF_SOURCES]] if CONF_SOURCES in current else []
    chosen = chosen or [s for s in sources if s not in excluded]
    fields: dict[Any, Any] = {}
    if sources:
        fields[vol.Optional(CONF_SOURCES, default=chosen)] = selector.SelectSelector(
            selector.SelectSelectorConfig(
                options=[selector.SelectOptionDict(value=s, label=SOURCE_NAMES.get(s, s)) for s in sources],
                multiple=True,
                mode=selector.SelectSelectorMode.LIST,
            )
        )
    fields[vol.Optional(CONF_SWITCHES, default=list(current.get(CONF_SWITCHES, [])))] = selector.DeviceSelector(
        selector.DeviceSelectorConfig(multiple=True)
    )
    fields[vol.Optional(CONF_BOX_DEVICE, description=_suggested(current.get(CONF_BOX_DEVICE)))] = (
        selector.DeviceSelector(
            selector.DeviceSelectorConfig(
                filter=[selector.DeviceFilterSelectorConfig(integration=p) for p in (*BOX_PLATFORMS, *ROUTER_PLATFORMS)]
            )
        )
    )
    # Optional identity enrichment: empty by default, so an existing installation reads exactly as before
    sensor = selector.EntitySelector(selector.EntitySelectorConfig(domain="sensor"))
    fields[vol.Optional(CONF_ALIASES, description=_suggested(current.get(CONF_ALIASES)))] = selector.ObjectSelector()
    fields[vol.Optional(CONF_LEASES_SENSOR, description=_suggested(current.get(CONF_LEASES_SENSOR)))] = sensor
    fields[vol.Optional(CONF_RESERVATIONS_SENSOR, description=_suggested(current.get(CONF_RESERVATIONS_SENSOR)))] = (
        sensor
    )
    fields[vol.Optional(CONF_VLAN_MAP, description=_suggested(current.get(CONF_VLAN_MAP)))] = selector.ObjectSelector()
    return vol.Schema(fields)


def _labels(value: Any) -> dict[str, str] | None:
    """A mapping of non-empty strings to non-empty strings (trimmed), or None when it is not one."""
    if value in (None, ""):
        return {}
    if not isinstance(value, dict):
        return None
    out: dict[str, str] = {}
    for key, label in value.items():
        if not isinstance(key, str) or not isinstance(label, str) or not key.strip() or not label.strip():
            return None
        out[key.strip()] = label.strip()
    return out


def _vlans(value: Any) -> dict[str, str] | None:
    """The CIDR map with every key an IPv4 network (normalised, e.g. 192.168.1.0/24), or None."""
    labels = _labels(value)
    if labels is None:
        return None
    out: dict[str, str] = {}
    for cidr, label in labels.items():
        try:
            out[str(ipaddress.IPv4Network(cidr, strict=False))] = label
        except ValueError:
            return None
    return out


def _excluded(hass: HomeAssistant, user_input: dict[str, Any], before: list[str]) -> list[str]:
    """The sources unticked in the form (none ticked means every one), and those left out before it did not offer."""
    sources = available_sources(hass)
    chosen = user_input.get(CONF_SOURCES) or sources
    return [s for s in SOURCE_PLATFORMS if (s not in chosen if s in sources else s in before)]


def _clean(
    hass: HomeAssistant, user_input: dict[str, Any] | None, before: list[str]
) -> tuple[dict[str, Any] | None, dict[str, str]]:
    """The options to store (None until the form is sent and valid), and the errors of the invalid fields."""
    if user_input is None:
        return None, {}
    errors: dict[str, str] = {}
    aliases = _labels(user_input.get(CONF_ALIASES))
    if aliases is None:
        errors[CONF_ALIASES] = "invalid_aliases"
    vlans = _vlans(user_input.get(CONF_VLAN_MAP))
    if vlans is None:
        errors[CONF_VLAN_MAP] = "invalid_vlan_map"
    if errors:
        return None, errors
    return {
        CONF_EXCLUDED_SOURCES: _excluded(hass, user_input, before),
        CONF_SWITCHES: list(user_input.get(CONF_SWITCHES, [])),
        CONF_BOX_DEVICE: str(user_input.get(CONF_BOX_DEVICE) or ""),
        CONF_ALIASES: aliases or {},
        CONF_LEASES_SENSOR: str(user_input.get(CONF_LEASES_SENSOR) or ""),
        CONF_RESERVATIONS_SENSOR: str(user_input.get(CONF_RESERVATIONS_SENSOR) or ""),
        CONF_VLAN_MAP: vlans or {},
    }, errors


class NetworkPanelConfigFlow(ConfigFlow, domain=DOMAIN):
    """Add the network panel to the sidebar."""

    VERSION = 1
    MINOR_VERSION = 2

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        options, errors = _clean(self.hass, user_input, [])
        if options is not None:
            return self.async_create_entry(
                title="Network Panel", data={}, options={**DEFAULTS, **ENRICHMENT_DEFAULTS, **options}
            )
        found = available_sources(self.hass)
        return self.async_show_form(
            step_id="user",
            data_schema=_schema(self.hass, user_input or {}),
            description_placeholders={"count": str(len(found))},
            errors=errors,
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return NetworkPanelOptionsFlow()


class NetworkPanelOptionsFlow(OptionsFlow):
    """Change the sources, the extra switches and the enrichment; the display settings stay in the panel."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        before = self.config_entry.options.get(CONF_EXCLUDED_SOURCES) or []
        options, errors = _clean(self.hass, user_input, before)
        if options is not None:
            return self.async_create_entry(data={**self.config_entry.options, **options})
        current = {**self.config_entry.options, **(user_input or {})}
        return self.async_show_form(step_id="init", data_schema=_schema(self.hass, current), errors=errors)
