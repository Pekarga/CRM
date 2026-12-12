import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useApp } from '../App.jsx';
import { getTraffic } from '../lib/api.js';
import { Head } from '../components/ui.jsx';
import { Icon } from '../components/Icon.jsx';
import { fetchType, WORLD_TYPES, fetchTrace, currentLeg, colouredRuns, ALT_STOPS, fetchJets, distanceNm, knownRegistrations, matchKnown, altitudeLabel, trendLabel, SOURCES } from '../lib/jets.js';
import { findAirport, suggestAirports, airportLabel as codeLabel, nearestAirport, AIRPORT_ROWS, cityFr } from '../lib/search.js';

const airportLabel = a => !a ? '' : a.self ? `Ma position${a.name ? ' (' + a.name + ')' : ''}` : codeLabel(a);

const PREFS_KEY = 'onesky-jets';
const REFRESH_S = 20;          // the networks allow one request per second; 20 s is gentle
const RETRY_S = 60;
const RADII = [50, 100, 150, 250];
const PRESETS = ['LFPB', 'LSGG', 'LFMN', 'GMMN', 'GOBD', 'DIAP', 'DFFD', 'OMDB'];

// Map backgrounds: the French OpenStreetMap style (place names in French, attribution required,
// no bulk download); « Simple » is the bundled outline map and works offline.
const OSMFR = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">contributeurs OpenStreetMap</a> · tuiles <a href="https://www.openstreetmap.fr" target="_blank" rel="noopener">OpenStreetMap France</a>';
const BASEMAPS = {
  plan: { label: 'Plan', url: 'https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png', max: 13, subdomains: 'abc', attribution: OSMFR },
  sombre: { label: 'Plan sombre', url: 'https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png', max: 13, subdomains: 'abc', className: 'jets-tiles-dim', attribution: OSMFR },
  simple: { label: 'Simple', url: null, max: 11, attribution: '' }
};
const TRACE_REFRESH_MS = 60000;
const LIST_MAX = 200;
const DOTS_ABOVE = 300; // beyond this many jets, far zooms draw light dots instead of plane symbols
const hhmm = t => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const duration = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };

const loadPrefs = () => { try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || {}; } catch { return {}; } };

// Plane symbol pointing north, rotated to the aircraft's track.
const PLANE = 'M12 2c.7 0 1.2.6 1.2 1.4v5.4l7.3 4.4v2l-7.3-2.2v4.6l2.2 1.6V21L12 20.1 8.6 21v-1.8l2.2-1.6V13l-7.3 2.2v-2l7.3-4.4V3.4C10.8 2.6 11.3 2 12 2Z';
function planeIcon(j, { known, selected }) {
  const size = selected ? 30 : 24;
  const cls = ['jet-icon', known ? 'known' : '', selected ? 'on' : ''].filter(Boolean).join(' ');
  return L.divIcon({
    className: cls, iconSize: [size, size], iconAnchor: [size / 2, size / 2],
    html: `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="transform:rotate(${Math.round(j.track || 0)}deg)" aria-hidden="true"><path d="${PLANE}"/></svg>`
  });
}

function AirportPicker({ value, onPick }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const list = useMemo(() => suggestAirports(q, 8), [q]);
  return (
    <div className="ss ss-compact jets-picker">
      <div className="ss-box">
        <input aria-label="Centre de la carte (aéroport ou ville)" value={open ? q : airportLabel(value)} placeholder={open ? airportLabel(value) : 'Aéroport ou ville'}
          onFocus={() => { setOpen(true); setQ(''); }} onBlur={() => setOpen(false)} onChange={e => setQ(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { const a = list[0] || findAirport(q); if (a) { onPick(a); e.currentTarget.blur(); } } if (e.key === 'Escape') e.currentTarget.blur(); }} />
        {open && q.length > 1 && <ul className="ss-list" role="listbox">
          {list.length ? list.map(a => <li key={a.code} role="option" aria-selected="false" onMouseDown={e => { e.preventDefault(); onPick(a); e.currentTarget.closest('.ss')?.querySelector('input')?.blur(); }}><span className="ja-code">{airportLabel(a)}</span><span className="sub">{a.name}{a.country ? ` · ${a.country}` : ''}</span></li>)
            : <li className="ss-none">Aucun aéroport</li>}
        </ul>}
      </div>
    </div>
  );
}

export default function JetsAround() {
  const { data, notify } = useApp();
  const saved = useRef(loadPrefs()).current;
  const [center, setCenter] = useState(() => (saved.center && { ...saved.center }) || findAirport(saved.code || 'LFPB'));
  const [nm, setNm] = useState(RADII.includes(saved.nm) ? saved.nm : 150);
  const [mode, setMode] = useState(['mine', 'world'].includes(saved.mode) ? saved.mode : 'zone');
  const [query, setQuery] = useState('');
  const [view, setView] = useState(null); // map bounds and zoom, for the list in « Monde entier »
  const world = useRef({ i: 0, map: new Map(), round: 0 });
  const [ground, setGround] = useState(!!saved.ground);
  const [basemap, setBasemap] = useState(BASEMAPS[saved.basemap] ? saved.basemap : 'plan');
  const [trace, setTrace] = useState(null); // { hex, points, at, host } | { hex, error } | { hex, loading }
  const [jets, setJets] = useState([]);
  const [status, setStatus] = useState({ state: 'loading' });
  const [selected, setSelected] = useState(null);
  const [tick, setTick] = useState(0);
  const trails = useRef(new Map());
  const known = useMemo(() => knownRegistrations(data), [data]);
  const regs = useMemo(() => [...known.values()].map(k => k.registration).filter(Boolean), [known]);

  useEffect(() => { try { localStorage.setItem(PREFS_KEY, JSON.stringify({ center: center && { code: center.code, self: center.self, iata: center.iata, name: center.name, city: center.city, country: center.country, lat: center.lat, lon: center.lon }, nm, mode, ground, basemap })); } catch { /* ignore */ } }, [center, nm, mode, ground, basemap]);

  // ---- Data: one request, then again every REFRESH_S seconds while the window is visible ----
  const load = useCallback(async () => {
    if (mode === 'world') {
      // One type per call, about one call per second; the map fills in as types answer.
      const w = world.current, type = WORLD_TYPES[w.i];
      try {
        const r = await fetchType(type, getTraffic, { airborneOnly: !ground });
        const now = Date.now();
        for (const [hex, j] of w.map) if (j.type === type) w.map.delete(hex);
        for (const j of r.jets) { j.at = now; w.map.set(j.hex, j); }
        w.i = (w.i + 1) % WORLD_TYPES.length;
        if (w.i === 0) { w.round++; for (const [hex, j] of w.map) if (now - j.at > 4 * 60000) w.map.delete(hex); }
        setJets([...w.map.values()]);
        setStatus({ state: 'ok', at: new Date(), source: r.source, progress: w.round ? null : `${w.i}/${WORLD_TYPES.length}` });
        return w.i === 0 ? 20 : 1.1;
      } catch (e) {
        w.i = (w.i + 1) % WORLD_TYPES.length;
        if (e.message === 'limited') { setStatus(st => ({ ...st, state: 'error', message: 'Les réseaux ADS-B limitent le nombre de requêtes. Reprise dans une minute.' })); return RETRY_S; }
        setStatus(st => w.map.size ? st : { ...st, state: 'error', message: 'Aucun réseau ADS-B ne répond. Vérifiez la connexion Internet.' });
        return 2;
      }
    }
    if (mode === 'mine' && !regs.length) { setJets([]); setStatus({ state: 'ok', at: new Date(), source: null }); return REFRESH_S; }
    try {
      const r = await fetchJets(mode === 'mine' ? { regs } : { lat: center.lat, lon: center.lon, nm }, getTraffic, { airborneOnly: !ground });
      const now = Date.now();
      for (const j of r.jets) {
        const t = trails.current.get(j.hex) || [];
        const last = t[t.length - 1];
        if (!last || last[0] !== j.lat || last[1] !== j.lon) t.push([j.lat, j.lon]);
        trails.current.set(j.hex, t.slice(-60));
        j.at = now;
      }
      setJets(r.jets);
      setStatus({ state: 'ok', at: new Date(), source: r.source });
      return REFRESH_S;
    } catch (e) {
      setStatus(s => ({ ...s, state: 'error', message: e.message || String(e) }));
      return RETRY_S;
    }
  }, [mode, regs, center, nm, ground]);

  useEffect(() => {
    let stop = false, timer = null;
    setStatus(s => ({ ...s, state: s.at ? 'refresh' : 'loading' }));
    const loop = async () => {
      if (stop) return;
      if (document.hidden) { timer = setTimeout(loop, 5000); return; }
      const wait = await load();
      if (!stop) timer = setTimeout(loop, wait * 1000);
    };
    loop();
    return () => { stop = true; clearTimeout(timer); };
  }, [load, tick]);
  useEffect(() => { trails.current.clear(); setSelected(null); }, [mode, center, nm]);
  useEffect(() => { if (mode !== 'world') world.current = { i: 0, map: new Map(), round: 0 }; }, [mode, ground]);

  // Seconds since the last update, for the status line.
  const [, setNow] = useState(0);
  useEffect(() => { const t = setInterval(() => setNow(n => n + 1), 1000); return () => clearInterval(t); }, []);

  const rows = useMemo(() => jets.map(j => ({ ...j, known: matchKnown(j, known), dist: mode === 'zone' && center ? distanceNm(center, j) : null }))
    .sort((a, b) => (b.known ? 1 : 0) - (a.known ? 1 : 0) || (a.dist ?? 0) - (b.dist ?? 0) || (a.callsign || a.reg).localeCompare(b.callsign || b.reg)), [jets, known, center, mode]);
  // The list: search, then (Monde entier) only what the map shows, at most LIST_MAX rows. The
  // nearest airport is worked out for listed rows only: thousands of jets would be slow.
  const q = query.trim().toLowerCase();
  const matching = useMemo(() => rows.filter(j => !q || `${j.callsign} ${j.reg} ${j.type} ${j.typeLabel} ${j.owner} ${j.known?.operator || ''}`.toLowerCase().includes(q)), [rows, q]);
  const inView = useMemo(() => mode !== 'world' || !view || q ? matching : matching.filter(j => view.bounds.contains([j.lat, j.lon])), [matching, view, mode, q]);
  const listed = useMemo(() => inView.slice(0, LIST_MAX).map(j => ({ ...j, near: nearestAirport(j.lat, j.lon) })), [inView]);
  const selRow = rows.find(r => r.hex === selected);
  const sel = useMemo(() => selRow ? { ...selRow, near: nearestAirport(selRow.lat, selRow.lon) } : null, [selRow]);

  // ---- Map ----
  const box = useRef(null);
  const map = useRef(null);
  const layers = useRef({});
  useEffect(() => {
    const m = L.map(box.current, { preferCanvas: true, zoomControl: true, worldCopyJump: true, minZoom: 2, maxZoom: 13, attributionControl: true });
    m.attributionControl.setPrefix(false);
    // The outline map sits under the tiles: it shows while they load, and offline.
    m.createPane('base').style.zIndex = 150;
    map.current = m;
    layers.current.trace = L.layerGroup().addTo(m);
    layers.current.zone = L.layerGroup().addTo(m);
    layers.current.trails = L.layerGroup().addTo(m);
    layers.current.jets = L.layerGroup().addTo(m);
    layers.current.airports = L.layerGroup();
    m.setView(center ? [center.lat, center.lon] : [30, 5], 6);
    // Countries drawn from Natural Earth (public domain), bundled: no map tiles to download.
    let alive = true;
    Promise.all([import('world-atlas/countries-50m.json'), import('topojson-client')]).then(([topo, { feature, mesh }]) => {
      if (!alive) return;
      const t = topo.default || topo;
      const r = L.svg({ pane: 'base' });
      L.geoJSON(feature(t, t.objects.countries), { pane: 'base', renderer: r, style: { stroke: false, fillColor: '#ffffff', fillOpacity: 1 }, interactive: false }).addTo(m);
      L.geoJSON(mesh(t, t.objects.countries, (a, b) => a !== b), { pane: 'base', renderer: r, style: { color: '#c9c9cf', weight: 0.8, fill: false }, interactive: false }).addTo(m);
    });
    // Large airports, shown once zoomed in enough to read them.
    const big = AIRPORT_ROWS.filter(a => a.large);
    const drawAirports = () => {
      const g = layers.current.airports;
      g.clearLayers();
      if (m.getZoom() < 6 || m.getZoom() > 9) { g.remove(); return; }
      const b = m.getBounds().pad(0.2);
      for (const a of big) if (b.contains([a.lat, a.lon])) L.circleMarker([a.lat, a.lon], { radius: 3, color: '#71717a', weight: 1, fillColor: '#ffffff', fillOpacity: 1, interactive: true })
        .bindTooltip(`${a.code}${a.iata ? ' / ' + a.iata : ''} · ${cityFr(a.city) || a.name}`, { direction: 'top', offset: [0, -4], className: 'jets-tip' }).addTo(g);
      g.addTo(m);
      layers.current.jets.remove(); layers.current.jets.addTo(m);
    };
    m.on('moveend zoomend', drawAirports);
    const track = () => setView({ bounds: m.getBounds(), zoom: m.getZoom() });
    m.on('moveend zoomend', track);
    track();
    drawAirports();
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(box.current);
    return () => { alive = false; ro.disconnect(); m.remove(); map.current = null; };
  }, []);

  // Background map.
  useEffect(() => {
    const m = map.current, b = BASEMAPS[basemap];
    if (!m) return;
    layers.current.tiles?.remove();
    layers.current.tiles = b.url ? L.tileLayer(b.url, { maxZoom: b.max, subdomains: b.subdomains || 'abc', attribution: b.attribution, className: b.className || '', crossOrigin: false }).addTo(m) : null;
    m.attributionControl.removeAttribution('Fond de carte : Natural Earth');
    if (!b.url) m.attributionControl.addAttribution('Fond de carte : Natural Earth');
    m.setMaxZoom(b.max);
  }, [basemap]);

  // Today's full trajectory of the selected jet, fetched on selection and once a minute after.
  useEffect(() => {
    if (!selected) { setTrace(null); return; }
    let stop = false;
    const get = () => fetchTrace(selected, getTraffic)
      .then(r => { if (!stop) setTrace({ hex: selected, points: currentLeg(r.legs), at: Date.now(), host: r.host }); })
      .catch(e => { if (!stop) setTrace(t => t?.hex === selected && t.points ? t : { hex: selected, error: e.message }); });
    setTrace(t => t?.hex === selected ? t : { hex: selected, loading: true });
    get();
    const timer = setInterval(get, TRACE_REFRESH_MS);
    return () => { stop = true; clearInterval(timer); };
  }, [selected]);

  // First trajectory of a selection: the view takes in the whole trip.
  const fitted = useRef(null);
  useEffect(() => {
    if (!trace?.points?.length || fitted.current === trace.hex || !map.current) return;
    fitted.current = trace.hex;
    const live = jets.find(j => j.hex === trace.hex);
    map.current.fitBounds(L.latLngBounds([...trace.points.map(p => [p.lat, p.lon]), ...(live ? [[live.lat, live.lon]] : [])]).pad(0.1), { maxZoom: 9, animate: false, paddingTopLeft: [30, 60], paddingBottomRight: [30, 120] });
  }, [trace, jets]);
  useEffect(() => { if (!selected) fitted.current = null; }, [selected]);

  // Draws the trajectory, coloured by altitude, joined to the live position.
  useEffect(() => {
    const g = layers.current.trace;
    if (!g) return;
    g.clearLayers();
    if (!trace?.points?.length || trace.hex !== selected) return;
    const runs = colouredRuns(trace.points);
    const all = trace.points.map(p => [p.lat, p.lon]);
    L.polyline(all, { color: '#ffffff', weight: 6, opacity: 0.8, interactive: false }).addTo(g);
    for (const r of runs) L.polyline(r.path, { color: r.color, weight: 3.5, opacity: 1, interactive: false, lineCap: 'round' }).addTo(g);
    const live = rows.find(r => r.hex === selected);
    if (live) L.polyline([all[all.length - 1], [live.lat, live.lon]], { color: '#18181b', weight: 1.5, dashArray: '3 5', interactive: false }).addTo(g);
    const dep = trace.points[0];
    L.circleMarker([dep.lat, dep.lon], { radius: 4, color: '#18181b', weight: 2, fillColor: '#ffffff', fillOpacity: 1 }).bindTooltip(`Départ ${hhmm(dep.t)}`, { className: 'jets-tip' }).addTo(g);
  }, [trace, selected, rows]);

  // Zone: centre and radius circle; the view fits the circle when they change.
  useEffect(() => {
    const m = map.current, g = layers.current.zone;
    if (!m) return;
    g.clearLayers();
    if (mode !== 'zone' || !center) return;
    const c = L.circle([center.lat, center.lon], { radius: nm * 1852, color: '#d0112b', weight: 1.2, dashArray: '4 6', fill: true, fillColor: '#d0112b', fillOpacity: 0.03, interactive: false }).addTo(g);
    L.circleMarker([center.lat, center.lon], { radius: 5, color: '#d0112b', weight: 2, fillColor: '#ffffff', fillOpacity: 1 }).bindTooltip(airportLabel(center), { className: 'jets-tip' }).addTo(g);
    m.fitBounds(c.getBounds(), { padding: [20, 20] });
  }, [center, nm, mode]);

  // Jets and their trails.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const gj = layers.current.jets, gt = layers.current.trails;
    gj.clearLayers(); gt.clearLayers();
    // Many jets on a far zoom: light canvas dots (fast); plane symbols once zoomed in.
    const dots = matching.length > DOTS_ABOVE && (view?.zoom ?? m.getZoom()) < 6;
    const b = m.getBounds().pad(0.3);
    for (const j of matching) {
      const isSel = j.hex === selected;
      if (dots && !isSel) {
        L.circleMarker([j.lat, j.lon], { radius: j.known ? 4 : 2.5, stroke: false, fillColor: j.known ? '#8c0b1d' : '#d0112b', fillOpacity: 0.85 })
          .bindTooltip(`${j.callsign || j.reg || j.hex.toUpperCase()} · ${j.typeLabel}`, { direction: 'top', className: 'jets-tip' })
          .on('click', () => setSelected(j.hex)).addTo(gj);
        continue;
      }
      if (!isSel && matching.length > DOTS_ABOVE && !b.contains([j.lat, j.lon])) continue;
      const t = trails.current.get(j.hex);
      if (t && t.length > 1 && !(isSel && trace?.points)) L.polyline(t, { color: j.known ? '#8c0b1d' : '#d0112b', weight: isSel ? 2.5 : 1.5, opacity: isSel ? 0.9 : 0.45, interactive: false }).addTo(gt);
      L.marker([j.lat, j.lon], { icon: planeIcon(j, { known: !!j.known, selected: isSel }), keyboard: false, zIndexOffset: isSel ? 1000 : j.known ? 500 : 0 })
        .bindTooltip(`${j.callsign || j.reg || j.hex.toUpperCase()} · ${j.typeLabel}`, { direction: 'top', offset: [0, -12], className: 'jets-tip' })
        .on('click', () => setSelected(j.hex)).addTo(gj);
    }
  }, [matching, selected, trace, view]);

  const focus = j => { setSelected(j.hex); if (fitted.current !== j.hex) map.current?.setView([j.lat, j.lon], Math.max(map.current.getZoom(), 7), { animate: false }); };
  // « Mes appareils » : once, when that mode opens, the view takes in every aircraft found.
  const fitPending = useRef(false);
  useEffect(() => { fitPending.current = mode === 'mine'; if (mode === 'world') map.current?.setView([30, -20], 2); }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!fitPending.current || !rows.length || !map.current) return;
    fitPending.current = false;
    map.current.fitBounds(L.latLngBounds(rows.map(r => [r.lat, r.lon])).pad(0.3), { maxZoom: 7 });
  }, [rows]);

  const locate = () => {
    if (!navigator.geolocation) { notify('Position indisponible : choisissez un aéroport.'); return; }
    navigator.geolocation.getCurrentPosition(
      p => { const near = nearestAirport(p.coords.latitude, p.coords.longitude, { large: false }); setCenter({ code: '', self: true, name: near ? `près de ${near.airport.code}` : '', city: 'Ma position', lat: p.coords.latitude, lon: p.coords.longitude }); setMode('zone'); },
      () => notify('Position indisponible : choisissez un aéroport.'), { timeout: 8000, maximumAge: 600000 });
  };

  const ago = status.at ? Math.max(0, Math.round((Date.now() - status.at) / 1000)) : null;
  const knownCount = rows.filter(r => r.known).length;
  const source = status.source;

  return (
    <div className="jets">
      <Head title="Jet autour de moi" kpis={[
        { label: ground ? 'Jets d’affaires (vol et sol)' : 'Jets d’affaires en vol', value: rows.length },
        { label: 'Dans votre annuaire', value: knownCount },
        mode === 'world' ? { label: 'Hors de votre annuaire', value: rows.length - knownCount }
          : { label: mode === 'zone' ? 'Rayon' : 'Immatriculations suivies', value: mode === 'zone' ? `${nm} NM` : regs.length }
      ]} />

      <div className="jets-bar">
        <div className="seg" role="group" aria-label="Que montrer">
          <button aria-pressed={mode === 'zone'} onClick={() => setMode('zone')}>Autour d’un lieu</button>
          <button aria-pressed={mode === 'world'} onClick={() => setMode('world')}>Monde entier</button>
          <button aria-pressed={mode === 'mine'} onClick={() => setMode('mine')}>Mes appareils</button>
        </div>
        {mode === 'zone' && <>
          <AirportPicker value={center} onPick={a => setCenter(a)} />
          <button className="btn ghost small" onClick={locate} title="Centrer sur votre position"><Icon name="pin" size={14} />Ma position</button>
          <div className="seg" role="group" aria-label="Rayon">
            {RADII.map(r => <button key={r} aria-pressed={nm === r} onClick={() => setNm(r)}>{r} NM</button>)}
          </div>
        </>}
        <label className="jets-check"><input type="checkbox" checked={ground} onChange={e => setGround(e.target.checked)} /> Inclure les jets au sol</label>
      </div>
      {mode === 'zone' && <div className="jets-presets" aria-label="Lieux rapides">
        {PRESETS.map(c => findAirport(c)).filter(Boolean).map(a => <button key={a.code} className={'jets-preset' + (center?.code === a.code ? ' on' : '')} onClick={() => setCenter(a)}>{cityFr(a.city)?.split(/[\s/(]/)[0] || a.code} <span className="chip">{a.code}</span></button>)}
      </div>}

      <div className="jets-body">
        <div className="jets-map-wrap">
          <div ref={box} className="jets-map" role="region" aria-label="Carte des jets d'affaires" />
          <div className="jets-status" role="status">
            <span className={'jets-dot ' + (status.state === 'error' ? 'bad' : status.state === 'ok' ? 'ok' : '')} />
            {status.state === 'loading' ? 'Recherche des jets…'
              : status.state === 'error' ? status.message
              : status.progress ? `Tour du monde en cours : ${status.progress} modèles · ${rows.length} jets trouvés`
              : `Mis à jour il y a ${ago ?? 0} s${source ? ` · données ${source.label}` : ''}`}
            <button className="btn ghost small" onClick={() => setTick(t => t + 1)} title="Actualiser maintenant">Actualiser</button>
          </div>
          <div className="jets-basemap seg" role="group" aria-label="Fond de carte">
            {Object.entries(BASEMAPS).map(([k, b]) => <button key={k} aria-pressed={basemap === k} onClick={() => setBasemap(k)}>{b.label}</button>)}
          </div>
          {trace?.points && trace.hex === selected && <div className="jets-legend" aria-label="Couleur de la trajectoire selon l'altitude">
            <span className="sub">Altitude</span>
            <span className="jets-ramp" style={{ background: `linear-gradient(90deg, ${ALT_STOPS.map(([a, c]) => `${c} ${a / 400}%`).join(', ')})` }} />
            <span className="jets-ramp-labels"><span>Sol</span><span>FL100</span><span>FL200</span><span>FL300</span><span>FL400</span></span>
          </div>}
        </div>

        <aside className="jets-list panel" aria-label="Liste des jets">
          <div className="jets-search"><Icon name="search" size={15} /><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Indicatif, immatriculation, modèle…" aria-label="Chercher un jet" /></div>
          {sel && <div className="jets-detail">
            <div className="jets-detail-head">
              <div><b className="mono">{sel.callsign || sel.reg || sel.hex.toUpperCase()}</b> <span className="sub">{sel.reg}</span></div>
              <button className="jets-x" aria-label="Fermer la fiche" onClick={() => setSelected(null)}><Icon name="x" size={16} /></button>
            </div>
            <div className="jets-type">{sel.typeLabel}{sel.size ? <span className="sub"> · {sel.size}</span> : null}</div>
            {sel.known && <div className="jets-known">Dans votre annuaire : {[sel.known.operator, sel.known.label].filter(Boolean).join(' · ')}</div>}
            {sel.owner && <div className="sub">Exploitant déclaré : {sel.owner}</div>}
            {(() => {
              if (!trace || trace.hex !== sel.hex) return null;
              if (trace.loading) return <div className="sub">Chargement de la trajectoire…</div>;
              if (!trace.points) return <div className="sub">{trace.error} La trace s'affiche depuis l'ouverture de l'écran.</div>;
              const d = trace.points[0], dn = nearestAirport(d.lat, d.lon);
              const fromGround = d.ground || (d.alt != null && d.alt < 3000);
              return <div className="jets-trip">
                <div><span className="sub">Départ</span> <b>{fromGround && dn && dn.km < 15 ? `${dn.airport.code} · ${cityFr(dn.airport.city) || dn.airport.name}` : 'avant la couverture radar'}</b> <span className="sub">à {hhmm(d.t)}</span></div>
                <div className="sub">En vol depuis {duration(Date.now() - d.t)} · trajet tracé par {trace.host.replace(/^globe\./, '')}</div>
              </div>;
            })()}
            <dl className="jets-facts">
              <dt>Altitude</dt><dd>{altitudeLabel(sel)}{trendLabel(sel) ? ` · ${trendLabel(sel)}` : ''}</dd>
              <dt>Vitesse sol</dt><dd>{sel.speedKts != null ? `${sel.speedKts} kt` : '—'}</dd>
              <dt>Cap</dt><dd>{sel.track != null ? `${Math.round(sel.track)}°` : '—'}</dd>
              <dt>Position</dt><dd>{sel.near ? `${sel.near.km} km de ${sel.near.airport.code} (${cityFr(sel.near.airport.city) || sel.near.airport.name})` : `${sel.lat.toFixed(2)}, ${sel.lon.toFixed(2)}`}</dd>
              {sel.dist != null && <><dt>Distance du centre</dt><dd>{Math.round(sel.dist)} NM</dd></>}
              {sel.squawk && <><dt>Transpondeur</dt><dd className="mono">{sel.squawk}</dd></>}
            </dl>
            {trace?.points && trace.hex === sel.hex && <button className="btn ghost small" onClick={() => map.current?.fitBounds(L.latLngBounds([...trace.points.map(p => [p.lat, p.lon]), [sel.lat, sel.lon]]).pad(0.1), { paddingTopLeft: [30, 60], paddingBottomRight: [30, 120] })}>Voir tout le trajet</button>}
          </div>}

          {mode === 'mine' && !regs.length
            ? <div className="jets-empty"><b>Aucune immatriculation enregistrée.</b><p className="sub">Ajoutez l'immatriculation des appareils dans Flotte (« Voir les appareils ») pour les suivre ici, où qu'ils volent.</p></div>
            : !inView.length && status.state !== 'loading'
              ? <div className="jets-empty"><b>{status.state === 'error' ? 'Données indisponibles' : q ? 'Aucun jet ne correspond' : 'Aucun jet d’affaires pour le moment'}</b><p className="sub">{status.state === 'error' ? status.message : mode === 'zone' ? 'Élargissez le rayon ou choisissez un autre lieu.' : 'Aucun de vos appareils ne transmet sa position en ce moment.'}</p></div>
              : <ul className="jets-rows">
                {listed.map(j => (
                  <li key={j.hex}>
                    <button className={'jets-row' + (j.hex === selected ? ' on' : '')} onClick={() => focus(j)}>
                      <span className="jets-row-top"><b className="mono">{j.callsign || j.reg || j.hex.toUpperCase()}</b><span className="chip">{altitudeLabel(j)}{j.speedKts != null ? ` · ${j.speedKts} kt` : ''}</span></span>
                      <span className="jets-row-type">{j.typeLabel}{j.reg && j.callsign ? <span className="sub"> · {j.reg}</span> : null}</span>
                      <span className="sub">{j.near ? `Près de ${j.near.airport.code} · ${cityFr(j.near.airport.city) || j.near.airport.name}` : ''}{j.dist != null ? ` · ${Math.round(j.dist)} NM du centre` : ''}</span>
                      {j.known && <span className="jets-known">Annuaire : {j.known.operator || j.known.label}</span>}
                    </button>
                  </li>
                ))}
              </ul>}
          {inView.length > LIST_MAX && <p className="jets-more sub">{LIST_MAX} jets affichés sur {inView.length}. Zoomez sur la carte ou cherchez un indicatif, une immatriculation ou un modèle.</p>}
          {mode === 'world' && !q && view && inView.length < rows.length && inView.length <= LIST_MAX && <p className="jets-more sub">La liste montre les jets visibles sur la carte ({inView.length} sur {rows.length}).</p>}
          <p className="jets-note sub">Positions ADS-B publiques ({SOURCES.map(s => s.label).join(', ')}), sans garantie. Les vols qui masquent leur identité ou volent hors couverture n'apparaissent pas.</p>
        </aside>
      </div>
    </div>
  );
}
