import { NetworkPanel } from "./panel.js";
import {
  networkEsc,
  networkRate,
  networkDuration,
  networkValue,
} from "./core.js";
import { networkRouterKind, networkRouterPicture } from "./models.js";
import { QRCodeModel, QRErrorCorrectLevel } from "./qr-code-engine.js";

export const vDay = 86400000;
export function vIntervals(rows, start, end) {
  const spans = [];
  let from = start,
    value = null;
  for (const row of [...rows, { lu: end / 1000, s: "unknown" }]) {
    const t = Math.min(end, Math.max(start, 1000 * (row.lu ?? row.lc)));
    if (!Number.isFinite(t) || t < from) continue;
    if (t > from && value !== null) {
      const prev = spans.at(-1);
      if (prev?.value === value && prev.end === from) prev.end = t;
      else spans.push({ from, end: t, value });
    }
    from = t;
    value = /^(on|up|online|connected|home|true|ok)$/i.test(row.s)
      ? 1
      : /^(off|down|offline|disconnected|not_home|false)$/i.test(row.s)
        ? 0
        : null;
  }
  return spans;
}
export function vStats(spans, start, end) {
  let known = 0,
    down = 0;
  for (const s of spans) {
    const ms = Math.max(0, Math.min(end, s.end) - Math.max(start, s.from));
    known += ms;
    if (!s.value) down += ms;
  }
  return {
    known,
    down,
    pct: known ? (100 - (100 * down) / known).toFixed(2) + " %" : "—",
  };
}
const vGrid = (items) =>
  `<div class="vgrid">${items.map(([a, b, c = ""]) => `<div class="vt ${c}"><span class="s m">${networkEsc(a)}</span><strong>${networkEsc(b)}</strong></div>`).join("")}</div>`;
const vCard = (title, body) =>
  `<section class="c vc"><div class="h">${networkEsc(title)}</div>${body}</section>`;
Object.assign(NetworkPanel.prototype, {
  _filters() {
    return this._inv.filters?.length
      ? this._inv.filters
      : this._inv.dns
        ? [this._inv.dns]
        : [];
  },
  _keyV() {
    return "network-v2-" + (this._hass.user?.id || "local");
  },
  _prefs() {
    if (!this._vp) {
      try {
        this._vp = JSON.parse(localStorage.getItem(this._keyV())) || {};
      } catch {
        this._vp = {};
      }
    }
    return this._vp;
  },
  _formatRate(lang, bits) {
    return this._prefs().bytes && bits != null
      ? networkRate(lang, bits / 8).replace(
          "b/s",
          lang === "fr" ? "o/s" : "B/s",
        )
      : networkRate(lang, bits);
  },
  _portWatchV(sw, n, fallback) {
    const list = this._prefs()[sw.id + "watch"];
    return list ? list.split(/[, ]+/).includes(String(n)) : fallback;
  },
  _customSwitch(sw, ports) {
    const p = this._prefs(),
      src = p[sw.id + "img"];
    if (!src?.startsWith("/local/")) return "";
    const positions = String(p[sw.id + "xy"] || "").split(";");
    return `<div style="position:relative"><img style="width:100%" src="${networkEsc(src)}" alt="">${ports
      .map((port, i) => {
        const [x, y] = positions[i]?.split(",").map(Number) || [];
        return `<b title="${networkEsc(port.title)}" style="position:absolute;transform:translate(-50%,-50%);left:${x >= 0 && x <= 100 ? x : (100 * (i + 0.5)) / ports.length}%;top:${y >= 0 && y <= 100 ? y : 50}%;background:${port.state === "up" ? "#08765b" : port.watched && port.state === "down" ? "#c34b37" : "#555"};color:white;padding:2px;border-radius:4px">${networkEsc(port.label)}</b>`;
      })
      .join("")}</div>`;
  },
  _tab_switches() {
    this._fetch24();
    const { details } = this._wifiInventory();
    return (
      '<div class="balanced">' +
      this._inv.switches
        .map((sw, i) => this._switchCard(sw, i, details.equipment.get(sw)))
        .join("") +
      "</div>"
    );
  },
  _valuesV(device, keys) {
    const labels = {
      ip: "WAN IP",
      ipv6: "IPv6",
      raid: "RAID",
      latency: "Ping",
      loss: this._t("loss"),
      disk: this._t("storage"),
    };
    const items = [];
    for (const key of keys) {
      const s = this._st(device.entities[key]);
      if (s)
        items.push([
          labels[key],
          s.state + " " + (s.attributes.unit_of_measurement || ""),
          key === "disk" &&
          s.attributes.unit_of_measurement === "%" &&
          +s.state >= (+this._prefs().disk || 85)
            ? "warn"
            : "",
        ]);
    }
    return items.length ? vGrid(items) : "";
  },
  _tab_routers() {
    this._fetch24();
    const { details } = this._wifiInventory();
    return (
      '<div class="grid2">' +
      this._inv.routers
        .map((r) => {
          const type = networkRouterKind(r);
          const title = {
            router: this._t("v_kind_router"),
            firewall: this._t("v_kind_firewall"),
            ap: this._t("v_kind_ap"),
            mesh: this._t("v_kind_mesh"),
          }[type];
          return `<div class="c vc"><div class="h"><span>${title}</span><img width="90" height="52" src="${networkEsc(networkRouterPicture(r))}" alt=""></div>${this._valuesV(r, ["ip", "ipv6", "latency", "loss", "disk"])}${this._apCard(r, details.equipment.get(r))}</div>`;
        })
        .join("") +
      "</div>"
    );
  },
  _vHistory(ids, start) {
    const key = ids.join(",") + "-" + start;
    const cache = (this._vh ??= new Map());
    let item = cache.get(key);
    if (ids.length && (!item || this._now() - item.at > 300000)) {
      item = { at: this._now(), rows: item?.rows };
      if (cache.size >= 4) cache.delete(cache.keys().next().value);
      cache.set(key, item);
      this._hass
        .callWS({
          type: "history/history_during_period",
          start_time: new Date(start).toISOString(),
          entity_ids: ids,
          minimal_response: true,
          no_attributes: true,
        })
        .then((rows) => {
          item.rows = rows;
          this._render(true);
        })
        .catch(() => {
          item.rows = {};
        });
    }
    return item?.rows || {};
  },
  _month() {
    const box = this._inv.box,
      e = box.entities,
      id = this._prefs().wan || e.link || e.wan;
    const extra = this._valuesV(box, ["ipv6", "raid"]);
    if (!id || !this._st(id)) return extra;
    const end = this._now(),
      today = new Date(end),
      date = new Date(today.getFullYear(), today.getMonth(), 1),
      start = +date;
    const spans = vIntervals(this._vHistory([id], start)[id] || [], start, end),
      stats = vStats(spans, start, end),
      events = spans.filter((s) => !s.value);
    const days = [];
    for (let i = 0; i < (date.getDay() + 6) % 7; i++) days.push("<i></i>");
    while (date <= today) {
      const a = +date,
        n = date.getDate();
      date.setDate(n + 1);
      const b = Math.min(end, +date),
        d = vStats(spans, a, b);
      days.push(
        `<div class="${d.down ? (d.down >= 3600000 ? "red" : "amber") : d.known && d.known >= b - a ? "green" : ""}" title="${d.pct}">${n}</div>`,
      );
    }
    const dur = (ms) =>
      ms >= 3600000
        ? Math.floor(ms / 3600000) +
          " h " +
          Math.floor((ms % 3600000) / 60000) +
          " min"
        : ms < 60000
          ? Math.round(ms / 1000) + " s"
          : Math.floor(ms / 60000) + " min";
    return (
      vCard(
        this._t("v_availability") +
          " · " +
          today.toLocaleDateString(this._lang, {
            month: "long",
            year: "numeric",
          }),
        `<div class="grid2"><div><div class="vdays">${days.join("")}</div><div class="s m">${this._t("legend")}</div></div><div>${vGrid(
          [
            [this._t("v_availability"), stats.pct],
            [this._t("v_outages"), stats.known ? String(events.length) : "—"],
            [
              this._t("v_longest"),
              events.length
                ? dur(Math.max(...events.map((s) => s.end - s.from)))
                : "—",
            ],
            [
              this._t("coverage"),
              Math.round((100 * stats.known) / (end - start || 1)) + " %",
            ],
          ],
        )}<div style="max-height:130px;overflow:auto">${events
          .reverse()
          .map(
            (s) =>
              `<div class="arow"><span class="grow">${new Date(s.from).toLocaleString(this._lang)}</span><b>${dur(s.end - s.from)}</b></div>`,
          )
          .join("")}</div></div></div>`,
      ) + extra
    );
  },
  _uses() {
    const { down, up, ping } = this._speedLast(),
      e = this._inv.speed.entities;
    if (down === null) return "";
    const jitter = networkValue(this._st(e.jitter)) ?? 0,
      loss = networkValue(this._st(e.loss)) ?? 0;
    const grade = (a, b) =>
      a
        ? this._t("v_q_great")
        : b
          ? this._t("v_q_good")
          : this._t("v_q_too_slow");
    return vCard(
      this._t("v_uses"),
      vGrid([
        [
          this._t("v_use_streaming"),
          down >= 25e6
            ? "4K"
            : down >= 5e6
              ? "HD"
              : down >= 3e6
                ? "SD"
                : this._t("v_q_too_slow"),
        ],
        [
          this._t("v_use_work"),
          up === null || ping === null
            ? "—"
            : grade(
                down >= 25e6 &&
                  up >= 10e6 &&
                  ping <= 50 &&
                  jitter <= 20 &&
                  loss <= 0.5,
                down >= 4e6 &&
                  up >= 3e6 &&
                  ping <= 150 &&
                  jitter <= 40 &&
                  loss <= 2,
              ),
        ],
        [
          this._t("v_use_gaming"),
          ping === null
            ? "—"
            : grade(
                ping <= 30 && jitter <= 10 && !loss,
                ping <= 70 && jitter <= 25 && loss <= 1,
              ),
        ],
      ]),
    );
  },
  /** The monitored entities that are up or down (the others expire), and the last 24 hours. */
  _monitorChecks() {
    const end = this._now();
    const checks = Object.keys(this._inv.monitors || {}).filter(
      (id) =>
        id.startsWith("binary_sensor.") ||
        /^(up|down|pending|maintenance)$/i.test(this._st(id)?.state),
    );
    return { checks, end, start: Math.floor(end / 300000) * 300000 - vDay };
  },
  _tab_monitor() {
    const inv = this._inv.monitors || {},
      ids = Object.keys(inv),
      { checks, start, end } = this._monitorChecks();
    const rows = this._vHistory(checks, start),
      groups = new Map();
    for (const id of ids) {
      const s = this._st(id);
      if (!s) continue;
      const a = s.attributes,
        tags = a.tags,
        group =
          (Array.isArray(tags) ? tags[0]?.name || tags[0] : tags) || inv[id];
      if (!groups.has(group)) groups.set(group, []);
      const spans = vIntervals(rows[id] || [], end - vDay, end),
        stats = vStats(spans, end - vDay, end);
      const days = Math.ceil((Date.parse(s.state) - end) / vDay);
      const expiry =
        ["cert_expiry", "whois"].includes(inv[id]) &&
        /^\d{4}-/.test(s.state) &&
        Number.isFinite(days);
      const bad =
        /^(off|down|offline)$/i.test(s.state) ||
        (expiry && days <= (+this._prefs().expiry || 30));
      const text =
        s.state === "on"
          ? this._t("online")
          : s.state === "off"
            ? this._t("offline")
            : expiry
              ? new Intl.NumberFormat(this._lang, {
                  style: "unit",
                  unit: "day",
                  unitDisplay: "short",
                }).format(days) +
                " · " +
                s.state.slice(0, 10)
              : s.state + " " + (a.unit_of_measurement || "");
      const bars = checks.includes(id)
        ? `<div class="vbar">${Array.from({ length: 48 }, (_, i) => {
            const t = end - vDay + i * 1800000,
              d = vStats(spans, t, t + 1800000);
            return `<i title="${new Date(t).toLocaleTimeString(this._lang)} · ${d.pct}" class="${d.down ? "red" : d.known === 1800000 ? "green" : ""}"></i>`;
          }).join("")}</div>`
        : "";
      groups
        .get(group)
        .push(
          `<button class="arow" data-act="more" data-arg="${networkEsc(id)}"><span class="grow"><b>${networkEsc(a.friendly_name || id)}</b>${bars}<small>${bars ? stats.pct + " · 24 h · ↓ " + (stats.known ? networkDuration(this._lang, stats.down / 1000) : "—") : ""} ${networkEsc(a.registrar || "")}</small></span><b style="color:${bad ? "#e76a46" : "inherit"}">${networkEsc(text)}</b></button>`,
        );
    }
    return (
      '<div class="grid2">' +
      [...groups]
        .map(([name, list]) => vCard(String(name), list.join("")))
        .join("") +
      "</div>"
    );
  },
  _versions(d) {
    const versions = (d.updates || [])
      .map((id) => this._st(id)?.attributes)
      .filter((a) => a?.installed_version)
      .map((a) => [a.friendly_name || d.title, a.installed_version]);
    const sw = d.platform === "pi_hole" && d.switches[0];
    const buttons =
      sw && this._st(sw)?.state === "on"
        ? [5, 15, 30, 60, 120]
            .map((m) =>
              this._actBtn(
                "v2pause",
                sw + "|" + m,
                this._t("v_pause") + " · " + m + " min",
              ),
            )
            .join("")
        : "";
    return versions.length || buttons
      ? vCard(d.title, (versions.length ? vGrid(versions) : "") + buttons)
      : "";
  },
  _configV() {
    const f = (id, label, type = "number", placeholder = "") =>
      `<label>${networkEsc(label)}<input name="${id}" type="${type}" placeholder="${placeholder}" min="0" value="${networkEsc(this._prefs()[id] ?? "")}"></label>`;
    return vCard(
      this._t("preferences"),
      `<form class="vform"><div class="vgrid">${f("plan", this._t("v_plan_download"))}${f("wan", this._t("v_outage_entity"), "text", "binary_sensor.wan")}${f("cpu", "CPU %", "number", "75")}${f("ram", "RAM %", "number", "80")}${f("temp", "°C", "number", "70")}${f("disk", this._t("storage") + " %", "number", "85")}${f("expiry", this._t("v_ssl_warning_days"), "number", "30")}<label><input type="checkbox" name="bytes" ${this._prefs().bytes ? "checked" : ""}> ${this._lang === "fr" ? "o/s" : "B/s"}</label></div>${this._inv.switches.map((sw) => `<details><summary>${networkEsc(sw.name)}</summary><div class="vgrid">${f(sw.id + "watch", this._t("v_watched_ports"), "text", "1,3,7")}${f(sw.id + "img", this._t("v_image"), "text", "/local/switch.png")}${f(sw.id + "xy", "X,Y %", "text", "10,50;20,50")}</div></details>`).join("")}<button type="button" class="b on" data-act="v2save">${this._t("save")}</button></form>`,
    );
  },
  async _vAction(act, arg, el) {
    if (act === "v2pause") {
      const [entity_id, n] = arg.split("|");
      if (confirm(el.textContent + " ?"))
        try {
          await this._hass.callService("pi_hole", "disable", {
            entity_id,
            duration: [Math.floor(n / 60), n % 60, 0]
              .map((x) => String(x).padStart(2, "0"))
              .join(":"),
          });
        } catch (err) {
          alert(err.message);
        }
      return;
    }
    const form = el.closest(".vform");
    if (act === "v2save") {
      if (!form.reportValidity()) return;
      const values = Object.fromEntries(new FormData(form));
      try {
        localStorage.setItem(this._keyV(), JSON.stringify(values));
        this._vp = values;
        el.textContent = "✓";
      } catch (err) {
        alert(err.message);
      }
      return;
    }
    const pw = form.querySelector("input[type=password],input[name=pw]");
    if (act === "v2show") {
      pw.type = pw.type === "password" ? "text" : "password";
      el.textContent = this._t(
        pw.type === "password" ? "v_show_password" : "v_hide_password",
      );
      clearTimeout(this._maskTimer);
      this._maskTimer = setTimeout(() => {
        pw.type = "password";
        el.textContent = this._t("v_show_password");
      }, 30000);
    }
    if (act === "v2copy")
      try {
        await navigator.clipboard.writeText(pw.value);
        el.textContent = "✓";
      } catch {
        pw.select();
      }
    if (act === "v2qr") {
      const esc = (x) => x.replace(/[\\;,:"]/g, "\\$&"),
        ssid = form.querySelector("[name=ssid]").value;
      if (
        !ssid ||
        !pw.value ||
        new TextEncoder().encode(ssid).length > 32 ||
        new TextEncoder().encode(pw.value).length > 64
      )
        return alert(this._t("invalid"));
      const qr = new QRCodeModel(15, QRErrorCorrectLevel.L);
      qr.addData("WIFI:T:WPA;S:" + esc(ssid) + ";P:" + esc(pw.value) + ";;");
      qr.make();
      const dlg = form.querySelector("dialog"),
        canvas = dlg.querySelector("canvas"),
        ctx = canvas.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 850, 850);
      ctx.fillStyle = "black";
      qr.modules.forEach((row, y) => {
        row.forEach((on, x) => {
          if (on) ctx.fillRect(40 + x * 10, 40 + y * 10, 10, 10);
        });
      });
      pw.type = "password";
      dlg.showModal();
      dlg.onclick = () => dlg.close();
      dlg.onclose = () => ctx.clearRect(0, 0, 850, 850);
      const timer = setTimeout(() => dlg.close(), 30000);
      dlg.addEventListener("close", () => clearTimeout(timer), { once: true });
    }
  },
  _extras() {
    const style = `<style>.vc{margin-bottom:14px}.vgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr));gap:10px;margin:12px 0}.vt,.vdays div,.vbar i{background:color-mix(in srgb,currentColor 6%,transparent);border-radius:10px;padding:12px;overflow-wrap:anywhere}.vt strong{display:block;font-size:19px;margin-top:6px}.vdays{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin:12px 0;text-align:center}.vdays div{padding:9px 0}.vbar{display:flex;gap:2px;margin:8px 0}.vbar i{flex:1;padding:0;height:18px;border-radius:2px}.vc .green{background:#13876b;color:white}.vc .red{background:#c64e38;color:white}.vc .amber{background:#ffbf62;color:#472e11}.vform input:not([type=checkbox]){background:transparent;color:inherit;border:1px solid var(--divider-color);border-radius:8px;padding:10px;width:100%;box-sizing:border-box;margin:5px 0}.vform summary{cursor:pointer;padding:10px 0}.vc .b{margin:4px}.vform dialog::backdrop{background:#081528cf}.vform dialog{border:none;border-radius:18px}.tabs{overflow-x:auto}.tabs .tab{flex-shrink:0}</style>`;
    switch (this._tab) {
      case "settings":
        return style + this._configV();
      case "speed":
        return style + this._uses();
      case "internet":
        return style + this._month();
      case "wifi":
        return (
          style +
          vCard(
            this._t("share"),
            `<div class="vform"><div class="vgrid"><input name="ssid" placeholder="SSID" maxlength="32" autocomplete="off"><input name="pw" autocomplete="new-password" type="password" maxlength="64" placeholder="WPA / WPA2"></div>${this._actBtn("v2show", "wifi", this._t("v_show_password"))}${this._actBtn("v2copy", "wifi", this._t("v_copy_password"))}${this._actBtn("v2qr", "wifi", "QR Code · 30 s", "on")}<dialog><canvas width="850" height="850" style="width:min(78vw,75vh)"></canvas></dialog></div>`,
          )
        );
      default:
        return style;
    }
  },
});
