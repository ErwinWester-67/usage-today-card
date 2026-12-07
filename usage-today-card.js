/*
 * Usage Today card for Home Assistant.
 *
 * Today's usage of a meter (gas, electricity, water), with costs, tariff and
 * a bar chart per hour. The numbers come from Home Assistant's statistics, so
 * it works with any meter sensor that keeps statistics: a meter reading from a
 * P1 dongle or a sensor with today's usage. No other cards are needed.
 *
 * https://github.com/ErwinWester-67/usage-today-card  (GPL-3.0)
 */

const CARD_VERSION = "0.1.0";
const REFRESH_MS = 5 * 60 * 1000;

const TEXT = {
  nl: {
    description: "Verbruik van vandaag van een meter (gas, stroom, water) met kosten en een grafiek per uur.",
    not_found: "Entiteit niet gevonden",
    no_statistics: "Geen statistieken voor deze sensor",
    hour: "uur",
    entity: "Meter (sensor met meterstand of dagverbruik)",
    name: "Naam (leeg = naam van de sensor)",
    cost_entity: "Kosten van vandaag (sensor, optioneel)",
    tariff_entity: "Tarief (sensor, optioneel)",
    price: "Vaste prijs per eenheid (als er geen tarief-sensor is)",
    decimals: "Decimalen",
    color: "Kleur van de tegel",
    bar_color: "Kleur van de staafjes",
    show_chart: "Grafiek per uur tonen",
    language: "Taal",
    language_auto: "Automatisch (taal van Home Assistant)",
  },
  en: {
    description: "Today's usage of a meter (gas, electricity, water) with costs and a chart per hour.",
    not_found: "Entity not found",
    no_statistics: "No statistics for this sensor",
    hour: "",
    entity: "Meter (sensor with meter reading or today's usage)",
    name: "Name (empty = the sensor's name)",
    cost_entity: "Today's costs (sensor, optional)",
    tariff_entity: "Tariff (sensor, optional)",
    price: "Fixed price per unit (when there is no tariff sensor)",
    decimals: "Decimals",
    color: "Tile colour",
    bar_color: "Bar colour",
    show_chart: "Show chart per hour",
    language: "Language",
    language_auto: "Automatic (Home Assistant's language)",
  },
};

const DEFAULTS = {
  decimals: 2,
  color: [152, 117, 31],
  bar_color: [255, 255, 255],
  show_chart: true,
  language: "auto",
};

function languageOf(config, hass) {
  const choice = config?.language || "auto";
  const lang = choice === "auto" ? (hass?.locale?.language || hass?.language || "en") : choice;
  return lang.toLowerCase().startsWith("nl") ? "nl" : "en";
}

function cssColour(value, fallback) {
  if (Array.isArray(value) && value.length === 3) return `rgb(${value.join(",")})`;
  if (typeof value === "string" && value.trim()) return value.trim();
  return `rgb(${fallback.join(",")})`;
}

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

class UsageTodayCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement("usage-today-card-editor");
  }

  static getStubConfig(hass) {
    const states = hass?.states || {};
    const meter = Object.keys(states).find((id) => id.startsWith("sensor.")
      && ["gas", "energy", "water"].includes(states[id].attributes?.device_class)
      && String(states[id].attributes?.state_class || "").startsWith("total"));
    return { entity: meter || "" };
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error("Choose a meter sensor (entity: sensor.xxx)");
    this._config = { ...DEFAULTS, ...config };
    this._data = null;
    this._key = null;
    this._lastFetch = 0;
    this._render();
    this._fetchSoon(0);
  }

  set hass(hass) {
    const before = this._hass?.states?.[this._config?.entity];
    this._hass = hass;
    const now = hass?.states?.[this._config?.entity];
    // A new meter value: fetch the statistics again (at most once a minute).
    if (now && now !== before) this._fetchSoon(Math.max(0, 60000 - (Date.now() - this._lastFetch)));
    this._render();
  }

  connectedCallback() {
    this._timer = setInterval(() => this._fetchSoon(0), REFRESH_MS);
    this._fetchSoon(0);
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    clearTimeout(this._fetchTimer);
  }

  getCardSize() {
    return this._config?.show_chart === false ? 2 : 3;
  }

  _fetchSoon(delay) {
    if (this._fetchTimer) return;
    this._fetchTimer = setTimeout(() => {
      this._fetchTimer = null;
      this._fetch();
    }, delay);
  }

  // Today's usage and the change per hour, from the statistics.
  async _fetch() {
    if (!this._hass || !this._config) return;
    const id = this._config.entity;
    const midnight = startOfToday();
    const now = new Date();
    const hourStart = new Date(now);
    hourStart.setMinutes(0, 0, 0);
    this._lastFetch = Date.now();
    try {
      const [today, hours, current] = await Promise.all([
        this._hass.callWS({
          type: "recorder/statistic_during_period",
          statistic_id: id,
          fixed_period: { start_time: midnight.toISOString(), end_time: now.toISOString() },
          types: ["change"],
        }),
        this._config.show_chart === false ? null : this._hass.callWS({
          type: "recorder/statistics_during_period",
          statistic_ids: [id],
          start_time: midnight.toISOString(),
          end_time: hourStart.toISOString(),
          period: "hour",
          types: ["change"],
        }),
        this._config.show_chart === false ? null : this._hass.callWS({
          type: "recorder/statistic_during_period",
          statistic_id: id,
          fixed_period: { start_time: hourStart.toISOString(), end_time: now.toISOString() },
          types: ["change"],
        }),
      ]);
      const perHour = new Array(24).fill(null);
      for (const row of hours?.[id] || []) {
        const start = new Date(typeof row.start === "number" ? row.start : Date.parse(row.start));
        if (start >= midnight && Number.isFinite(Number(row.change))) {
          perHour[start.getHours()] = Math.max(0, Number(row.change));
        }
      }
      if (current && Number.isFinite(Number(current.change))) {
        perHour[now.getHours()] = Math.max(0, Number(current.change));
      }
      const total = Number(today?.change);
      this._data = {
        today: Number.isFinite(total) ? Math.max(0, total) : null,
        perHour,
        currentHour: now.getHours(),
        day: midnight.getTime(),
        error: null,
      };
    } catch (err) {
      this._data = { today: null, perHour: new Array(24).fill(null), currentHour: now.getHours(),
        day: midnight.getTime(), error: err?.message || String(err) };
    }
    this._key = null;
    this._render();
  }

  _render() {
    if (!this._config || !this._hass) return;
    const cfg = this._config;
    const states = this._hass.states;
    const stateObj = states[cfg.entity];
    const costObj = cfg.cost_entity ? states[cfg.cost_entity] : null;
    const tariffObj = cfg.tariff_entity ? states[cfg.tariff_entity] : null;
    const lang = languageOf(cfg, this._hass);
    const key = [stateObj, costObj, tariffObj, this._data, cfg, lang, this._selected];
    if (this._key && key.every((v, i) => v === this._key[i])) return;
    this._key = key;

    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.addEventListener("click", (e) => this._click(e));
    }
    const tx = TEXT[lang];
    if (!stateObj) {
      this.shadowRoot.innerHTML = `${STYLE}<ha-card class="missing">${esc(tx.not_found)}: ${esc(cfg.entity)}</ha-card>`;
      return;
    }

    const locale = lang === "nl" ? "nl-NL" : "en-GB";
    const number = (v, d) => Number(v).toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d });
    const currency = this._hass.config?.currency || "EUR";
    const money = (v, d = 2) => new Intl.NumberFormat(locale, {
      style: "currency", currency, minimumFractionDigits: d, maximumFractionDigits: d,
    }).format(v);
    const unit = stateObj.attributes.unit_of_measurement || "";
    const decimals = Math.max(0, Math.min(4, Number(cfg.decimals ?? 2)));

    // Usage today: from the statistics. A sensor without statistics (no state_class)
    // can only be a sensor with today's usage: then its own value is used.
    let usage = this._data?.today;
    if ((usage === null || usage === undefined) && this._data?.error && !stateObj.attributes.state_class) {
      const own = Number(stateObj.state);
      usage = Number.isFinite(own) ? own : null;
    }
    const tariff = tariffObj ? Number(tariffObj.state) : Number(cfg.price);
    let cost = costObj ? Number(costObj.state) : NaN;
    if (!costObj && Number.isFinite(tariff) && Number.isFinite(usage)) cost = usage * tariff;

    const name = cfg.name || stateObj.attributes.friendly_name || cfg.entity;
    const usageText = Number.isFinite(usage) ? `${number(usage, decimals)} ${esc(unit)}` : "\u2014";
    const costText = cfg.cost_entity || Number.isFinite(tariff)
      ? (Number.isFinite(cost) ? money(cost) : "\u2014") : "";
    const tariffText = Number.isFinite(tariff) ? `${money(tariff, 3)}/${esc(unit)}` : "";

    this.shadowRoot.innerHTML = `${STYLE}
      <ha-card style="background:${cssColour(cfg.color, DEFAULTS.color)}">
        <div class="top">
          <div class="name">${esc(name)}</div>
          <div class="tariff">${tariffText}</div>
        </div>
        <div class="main">
          <div class="usage">${usageText}</div>
          <div class="cost">${costText}</div>
        </div>
        ${cfg.show_chart === false ? "" : this._chart(tx, number, decimals, unit)}
      </ha-card>`;
  }

  _chart(tx, number, decimals, unit) {
    const data = this._data;
    const perHour = data?.perHour || new Array(24).fill(null);
    const max = Math.max(...perHour.map((v) => v || 0));
    const colour = cssColour(this._config.bar_color, DEFAULTS.bar_color);
    const bars = perHour.map((v, h) => {
      const height = v && max > 0 ? Math.max(2, (v / max) * 100) : 0;
      const current = data && h === data.currentHour ? " current" : "";
      const selected = this._selected === h ? " selected" : "";
      return `<div class="slot${current}${selected}" data-hour="${h}">
        <div class="bar" style="height:${height}%;background:${colour}"></div></div>`;
    }).join("");
    const labels = Array.from({ length: 12 }, (_, i) =>
      `<span>${String(i * 2).padStart(2, "0")}</span>`).join("");
    let tip = "";
    if (this._selected !== undefined && this._selected !== null) {
      const h = this._selected;
      const v = perHour[h];
      const range = `${String(h).padStart(2, "0")}\u2013${String((h + 1) % 24).padStart(2, "0")}${tx.hour ? " " + tx.hour : ":00"}`;
      tip = `<div class="tip">${range}: ${v === null ? "\u2014" : `${number(v, decimals)} ${esc(unit)}`}</div>`;
    }
    const note = data?.error ? `<div class="note">${esc(tx.no_statistics)}</div>` : "";
    return `<div class="chart">${tip}${note}<div class="bars">${bars}</div><div class="labels">${labels}</div></div>`;
  }

  _click(e) {
    const slot = e.target.closest?.(".slot");
    if (slot) {
      e.stopPropagation();
      const hour = Number(slot.dataset.hour);
      this._selected = this._selected === hour ? null : hour;
      clearTimeout(this._tipTimer);
      this._tipTimer = setTimeout(() => { this._selected = null; this._key = null; this._render(); }, 5000);
      this._render();
      return;
    }
    this.dispatchEvent(new CustomEvent("hass-more-info", {
      detail: { entityId: this._config.entity }, bubbles: true, composed: true,
    }));
  }
}

const STYLE = `<style>
  :host { display: block; cursor: pointer; }
  ha-card {
    display: block; box-sizing: border-box; padding: 12px 18px 10px;
    border-radius: 16px; border: none; color: white; overflow: hidden;
  }
  ha-card.missing { color: var(--primary-text-color); background: var(--card-background-color); }
  .top, .main { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
  .name { font-size: 15px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tariff { font-size: 12px; opacity: .9; white-space: nowrap; }
  .main { margin-top: 4px; align-items: center; }
  .usage { font-size: 32px; font-weight: 600; line-height: 1.1; white-space: nowrap; }
  .cost { font-size: 21px; font-weight: 500; white-space: nowrap; }
  .chart { position: relative; margin-top: 10px; }
  .bars { display: flex; align-items: flex-end; gap: 2px; height: 56px; }
  .slot { flex: 1; height: 100%; display: flex; align-items: flex-end; }
  .bar { width: 100%; border-radius: 2px 2px 0 0; }
  .slot.current .bar { opacity: .6; }
  .slot.selected .bar { outline: 2px solid rgba(0, 0, 0, .35); }
  .labels { display: flex; margin-top: 3px; }
  .labels span { flex: 2; font-size: 10px; font-weight: 600; opacity: .9; }
  .tip, .note { position: absolute; top: -2px; right: 0; font-size: 11px; font-weight: 600;
                background: rgba(0, 0, 0, .35); border-radius: 6px; padding: 1px 6px; }
  .note { left: 0; right: auto; font-weight: 400; }
</style>`;

class UsageTodayCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...DEFAULTS, ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _render() {
    if (!this._hass || !this._config) return;
    const tx = TEXT[languageOf({ language: "auto" }, this._hass)];
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.addEventListener("value-changed", (e) => {
        this._config = e.detail.value;
        this.dispatchEvent(new CustomEvent("config-changed", {
          detail: { config: this._config }, bubbles: true, composed: true,
        }));
      });
      this.appendChild(this._form);
    }
    this._form.computeLabel = (schema) => tx[schema.name] || schema.name;
    this._form.schema = [
      { name: "entity", required: true, selector: { entity: { domain: "sensor" } } },
      { name: "name", selector: { text: {} } },
      { name: "cost_entity", selector: { entity: { domain: "sensor" } } },
      { name: "tariff_entity", selector: { entity: { domain: "sensor" } } },
      { name: "price", selector: { number: { min: 0, step: 0.001, mode: "box" } } },
      { name: "decimals", selector: { number: { min: 0, max: 4, step: 1, mode: "box" } } },
      { name: "color", selector: { color_rgb: {} } },
      { name: "bar_color", selector: { color_rgb: {} } },
      { name: "show_chart", selector: { boolean: {} } },
      {
        name: "language",
        selector: {
          select: {
            mode: "dropdown",
            options: [
              { value: "auto", label: tx.language_auto },
              { value: "nl", label: "Nederlands" },
              { value: "en", label: "English" },
            ],
          },
        },
      },
    ];
    this._form.hass = this._hass;
    this._form.data = this._config;
  }
}

if (!customElements.get("usage-today-card")) {
  customElements.define("usage-today-card", UsageTodayCard);
  customElements.define("usage-today-card-editor", UsageTodayCardEditor);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "usage-today-card",
    name: "Usage today",
    description: TEXT.en.description,
    preview: true,
    documentationURL: "https://github.com/ErwinWester-67/usage-today-card",
  });
  console.info(`%c USAGE-TODAY-CARD %c ${CARD_VERSION} `, "background:#98751f;color:#fff", "background:#444;color:#fff");
}
