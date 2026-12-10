/*
 * Average Environment Card for Home Assistant
 * Average temperature, humidity and air quality across many sensors. Tap a
 * row to expand it and see every individual reading.
 * Single file, no build step, no dependencies.
 */
const CARD_VERSION = '1.0.0';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

// Section definitions. status(value, config, unit) -> [tone, label]
const SECTIONS = {
  temperature: {
    title: 'Temperature', icon: 'mdi:thermometer', unitLabel: 'Degrees', dec: 1,
    fmt: (v) => `${v.toFixed(1)}°`,
    thresholds: (c, unit) => (unit === '°F' ? [c.cool_below ?? 64, c.warm_above ?? 75] : [c.cool_below ?? 18, c.warm_above ?? 24]),
    status: (v, [lo, hi]) => (v < lo ? ['cold', 'Cool'] : v <= hi ? ['ok', 'Comfortable'] : ['warm', 'Warm']),
  },
  humidity: {
    title: 'Humidity', icon: 'mdi:water-percent', unitLabel: 'Percent', dec: 0,
    fmt: (v) => `${v.toFixed(0)}%`,
    thresholds: (c) => [c.dry_below ?? 30, c.humid_above ?? 60],
    status: (v, [lo, hi]) => (v < lo ? ['dry', 'Dry'] : v <= hi ? ['ok', 'Comfortable'] : ['humid', 'Humid']),
  },
  air_quality: {
    title: 'Air Quality', icon: 'mdi:air-filter', unitLabel: null, dec: 1,
    fmt: (v, unit) => `${v.toFixed(1)}${unit ? ` ${unit}` : ''}`,
    thresholds: (c) => [c.good_max ?? 12, c.moderate_max ?? 35],
    status: (v, [lo, hi]) => (v <= lo ? ['ok', 'Good'] : v <= hi ? ['mod', 'Moderate'] : ['poor', 'Poor']),
  },
};
const ORDER = ['temperature', 'humidity', 'air_quality'];
const DOT = { ok: '#22c55e', cold: '#38bdf8', humid: '#38bdf8', warm: '#ff8a3d', dry: '#fbbf24', mod: '#fbbf24', poor: '#ff4d4f', na: '#9a9da6' };

const STYLE = `
:host{display:block}
ha-card{overflow:hidden;container-type:inline-size;background:var(--ha-card-background,var(--card-background-color,transparent));color:var(--primary-text-color);line-height:1.4}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}
.sec{--c:var(--success-color,#2e9e5b)}
.sec.cold,.sec.humid{--c:var(--info-color,#2b9af9)}
.sec.warm{--c:var(--state-climate-heat-color,#ff8c00)}
.sec.dry,.sec.mod{--c:var(--warning-color,#e6a700)}
.sec.poor{--c:var(--error-color,#e5484d)}
.sec.na{--c:var(--disabled-text-color,#9a9da6)}
.bright .sec{--c:#22c55e}
.bright .sec.cold,.bright .sec.humid{--c:#38bdf8}
.bright .sec.warm{--c:#ff8a3d}
.bright .sec.dry,.bright .sec.mod{--c:#fbbf24}
.bright .sec.poor{--c:#ff4d4f}
.bright .sec.na{--c:#9a9da6}
.sec+.sec{border-top:1px solid var(--divider-color)}
.main{display:grid;grid-template-columns:40px minmax(0,1fr) auto;grid-template-areas:"bd name val" "bd pill val";column-gap:10px;row-gap:3px;align-items:center;padding:9px 12px;width:100%;text-align:left}
.bd{grid-area:bd;width:40px;height:40px;border-radius:50%;background:var(--c);display:grid;place-items:center;margin-top:1px;transition:background .3s}
.bd ha-icon{--mdc-icon-size:22px;color:#111;display:inline-flex}
.name{grid-area:name;align-self:end;font-size:16px;font-weight:700;line-height:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pill{grid-area:pill;justify-self:start;align-self:start;white-space:nowrap;padding:2px 11px;border-radius:999px;font-size:12px;line-height:1.4;background:color-mix(in srgb,var(--c) 20%,transparent);color:var(--c);transition:background .3s}
.bright .pill{background:var(--c);color:#111;font-weight:600}
.val{grid-area:val;display:flex;align-items:center;gap:4px;font-size:26px;font-weight:700;line-height:1;letter-spacing:-.5px}
.vn{display:flex;flex-direction:column;align-items:flex-end}
.num{font-variant-numeric:tabular-nums;line-height:1}
.un{margin-top:3px;font-size:10px;line-height:12px;font-weight:400;letter-spacing:.04em;text-transform:uppercase;color:var(--secondary-text-color)}
.un.nc{text-transform:none}
.chev{--mdc-icon-size:20px;color:var(--secondary-text-color);display:inline-flex;transition:transform .25s}
.sec.open .chev{transform:rotate(180deg)}
.panel{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s ease}
.sec.open .panel{grid-template-rows:1fr}
.inner{overflow:hidden;min-height:0}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:2px 12px 12px}
.it{display:flex;align-items:center;gap:8px;background:var(--secondary-background-color,rgba(127,127,127,.15));border-radius:12px;padding:4px 10px;min-width:0;cursor:pointer}
.it i{width:8px;height:8px;border-radius:50%;background:var(--d);flex:none}
.it div{min-width:0;flex:1}
.it small{display:block;color:var(--secondary-text-color);font-size:10px;line-height:12px;text-transform:uppercase;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.it b{display:block;font-size:14px;line-height:18px;font-weight:500;white-space:nowrap}
.it.ex{opacity:.55}
.empty{padding:16px;text-align:center;color:var(--secondary-text-color)}
@container (max-width:410px){
 .main{grid-template-columns:36px minmax(0,1fr) auto;column-gap:8px;padding:9px 10px}
 .bd{width:36px;height:36px}.bd ha-icon{--mdc-icon-size:20px}.val{font-size:24px}
 .grid{padding:2px 10px 12px}
}
`;

class AverageEnvironmentCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._open = null;
    this.shadowRoot.addEventListener('click', (e) => this._onClick(e));
  }

  static getStubConfig(_hass, entities) {
    const t = (entities || []).find((e) => e.startsWith('sensor.') && /temperature/.test(e));
    return { temperature: { entities: [{ entity: t || '' }] } };
  }

  static getConfigForm() {
    const thr = (name, label) => ({ name, label, selector: { number: { mode: 'box', step: 'any' } } });
    const section = (name, extra) => ({
      type: 'expandable',
      name,
      title: SECTIONS[name].title,
      schema: [
        {
          name: 'entities',
          selector: {
            object: {
              multiple: true,
              label_field: 'name',
              fields: {
                entity: { label: 'Sensor', required: true, selector: { entity: { domain: 'sensor' } } },
                name: { label: 'Name', selector: { text: {} } },
                average: { label: 'Include in average', selector: { boolean: {} } },
              },
            },
          },
        },
        ...extra,
      ],
    });
    return {
      schema: [
        { name: 'pill_style', selector: { select: { mode: 'dropdown', options: [{ value: 'bright', label: 'Bright' }, { value: 'soft', label: 'Soft' }] } } },
        section('temperature', [thr('cool_below', 'Cool below'), thr('warm_above', 'Warm above')]),
        section('humidity', [thr('dry_below', 'Dry below'), thr('humid_above', 'Humid above')]),
        section('air_quality', [thr('good_max', 'Good up to'), thr('moderate_max', 'Moderate up to')]),
      ],
      computeLabel: (s) => s.label || s.name.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()),
    };
  }

  setConfig(config) {
    if (!config) throw new Error('Invalid configuration');
    const sections = {};
    ORDER.forEach((key) => {
      const s = config[key];
      if (!s) return;
      const list = Array.isArray(s) ? s : s.entities;
      if (!Array.isArray(list) || !list.length) throw new Error(`"${key}" needs a non-empty "entities" list.`);
      const entities = list.map((e, i) => {
        const o = typeof e === 'string' ? { entity: e } : e;
        if (!o || !o.entity) throw new Error(`${key}.entities[${i}] needs an "entity".`);
        return o;
      });
      sections[key] = { ...(Array.isArray(s) ? {} : s), entities };
    });
    if (!Object.keys(sections).length) throw new Error('Add at least one of "temperature", "humidity" or "air_quality".');
    this._config = { pill_style: 'bright', ...config, sections };
    this._open = ORDER.includes(config.expanded) ? config.expanded : null;
    this._render();
  }

  getCardSize() { return Object.keys(this._config?.sections || {}).length; }

  _ids() { return Object.values(this._config.sections).flatMap((s) => s.entities.map((e) => e.entity)); }

  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    if (!this._config) return;
    if (!old || this._ids().some((id) => old.states[id] !== hass.states[id])) this._render();
  }

  _onClick(e) {
    const more = e.target.closest('[data-more]');
    if (more) {
      this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: more.dataset.more }, bubbles: true, composed: true }));
      return;
    }
    const b = e.target.closest('button[data-k]');
    if (!b) return;
    const key = b.dataset.k;
    this._open = this._open === key ? null : key;
    this.shadowRoot.querySelectorAll('.sec').forEach((s) => s.classList.toggle('open', s.dataset.k === this._open));
  }

  _section(key, cfg) {
    const def = SECTIONS[key];
    const items = cfg.entities.map((e) => {
      const st = this._hass.states[e.entity];
      const v = st ? num(st.state) : null;
      return {
        id: e.entity, include: e.average !== false, v,
        name: e.name || st?.attributes?.friendly_name || e.entity,
        unit: st?.attributes?.unit_of_measurement || '',
      };
    });
    const used = items.filter((i) => i.include && i.v !== null);
    const first = items.find((i) => i.v !== null);
    const unit = cfg.unit ?? first?.unit ?? '';
    const th = def.thresholds(cfg, unit);
    const avg = used.length ? used.reduce((a, i) => a + i.v, 0) / used.length : null;
    const [tone, label] = avg === null ? ['na', 'No data'] : def.status(avg, th);
    const unitLabel = def.unitLabel || unit;
    const tiles = items.map((i) => {
      const t = i.v === null ? 'na' : def.status(i.v, th)[0];
      const val = i.v === null ? '—' : def.fmt(i.v, i.unit || unit);
      return `<div class="it ${i.include ? '' : 'ex'}" style="--d:${DOT[t] || DOT.na}" data-more="${esc(i.id)}"><i></i><div><small>${esc(i.name)}${i.include ? '' : ' · not averaged'}</small><b>${esc(val)}</b></div></div>`;
    }).join('');
    return `<div class="sec ${tone === 'ok' ? '' : tone} ${this._open === key ? 'open' : ''}" data-k="${key}">
      <button class="main" data-k="${key}"><div class="bd"><ha-icon icon="${def.icon}"></ha-icon></div><div class="name">${esc(cfg.name || def.title)}</div><div class="pill">${esc(label)}</div>
        <div class="val"><div class="vn"><span class="num">${avg === null ? '—' : avg.toFixed(1)}</span><small class="un ${def.unitLabel ? '' : 'nc'}">${esc(unitLabel)}</small></div><ha-icon class="chev" icon="mdi:chevron-down"></ha-icon></div></button>
      <div class="panel"><div class="inner"><div class="grid">${tiles}</div></div></div></div>`;
  }

  _render() {
    const c = this._config;
    if (!c || !this._hass) return;
    const html = ORDER.filter((k) => c.sections[k]).map((k) => this._section(k, c.sections[k])).join('');
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card class="${c.pill_style === 'soft' ? '' : 'bright'}">${html}</ha-card>`;
  }
}

if (!customElements.get('average-environment-card')) customElements.define('average-environment-card', AverageEnvironmentCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: 'average-environment-card',
  name: 'Average Environment Card',
  description: 'Average temperature, humidity and air quality across many sensors, with an expandable list of every reading.',
  preview: true,
});

console.info(`%c AVERAGE-ENVIRONMENT-CARD %c ${CARD_VERSION}`, 'color:white;background:blue;font-weight:700', 'color:blue;background:white;font-weight:700');
