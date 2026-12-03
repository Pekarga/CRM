import { useMemo, useState } from 'react';
import { useApp } from '../App.jsx';
import { api } from '../lib/api.js';
import { AIRCRAFT_TYPES, TYPE_BY_KEY, rangeKm, NM_TO_KM, CABIN, CABIN_SOURCE, FT_TO_M, standUp, AMENITIES, AMENITY_SOURCE } from '../lib/aircraft-types.js';
import { AIRCRAFT_CATEGORIES } from '../lib/operators-seed.js';
import { Head, FormModal, Empty, Modal } from '../components/ui.jsx';

const MAX_NM = Math.max(...AIRCRAFT_TYPES.map(t => t.rangeNm || 0));
const km = n => n.toLocaleString('fr-FR');

function Link({ href, children }) {
  return <a href={href} onClick={e => { e.preventDefault(); e.stopPropagation(); api.openExternal(href); }} style={{ color: 'inherit' }}>{children}</a>;
}

// Range of one type: bar, km and NM, or "à compléter" when no sourced figure exists.
export function RangeCell({ type, need }) {
  if (!type?.rangeNm) return <span className="sub">à compléter</span>;
  const ok = !need || rangeKm(type) >= need;
  return (
    <div style={{ minWidth: 150 }}>
      <b style={{ color: ok ? undefined : 'var(--mute)' }}>{km(rangeKm(type))} km</b> <span className="sub">{km(type.rangeNm)} NM</span>
      <div className="track" style={{ marginTop: 4, height: 6 }}><div style={{ width: `${(type.rangeNm / MAX_NM) * 100}%`, background: ok ? 'var(--s1)' : 'var(--mute)' }} /></div>
    </div>
  );
}


const cm = ft => Math.round(ft * FT_TO_M * 100);
const m1 = ft => (Math.round(ft * FT_TO_M * 10) / 10).toLocaleString('fr-FR');

function aircraftFields(data) {
  return [
    { key: 'operatorId', label: 'Opérateur', type: 'select', required: true, options: [...data.operators].sort((a, b) => a.name.localeCompare(b.name, 'fr')).map(o => ({ value: o.id, label: `${o.name}${o.country ? ` (${o.country})` : ''}` })) },
    { key: 'typeKey', label: 'Type d’appareil', type: 'select', required: true, options: AIRCRAFT_TYPES.map(t => ({ value: t.key, label: t.label })),
      hint: v => { const t = TYPE_BY_KEY[v.typeKey]; return t ? (t.rangeNm ? `Rayon d'action : ${km(rangeKm(t))} km (${km(t.rangeNm)} NM), source : ${t.source.label}` : 'Rayon d’action non renseigné pour ce type.') : ''; } },
    { key: 'registration', label: 'Immatriculation (si connue)' },
    { key: 'count', label: 'Nombre d’appareils de ce type', type: 'number' },
    { key: 'wifi', label: 'Wi-Fi à bord (si l’opérateur l’a confirmé)', type: 'select', blank: true, options: ['Oui', 'Non'] },
    { key: 'notes', label: 'Notes (configuration, base, disponibilité…)', type: 'textarea' }
  ];
}

export function AircraftForm({ initial, onClose }) {
  const { data, save, remove } = useApp();
  return <FormModal title={initial.id ? 'Modifier l’appareil' : 'Appareil d’un opérateur'} fields={aircraftFields(data)} initial={initial} onClose={onClose}
    onSave={v => save('opAircraft', v)} onDelete={initial.id ? () => remove('opAircraft', initial.id) : null} />;
}

// One aircraft model of an operator: range, passengers, Wi-Fi, cabin and lavatory, each with its source.
function ModelCard({ a, need, onEdit }) {
  const type = TYPE_BY_KEY[a.typeKey];
  const cab = CABIN[a.typeKey];
  const am = AMENITIES[type?.category];
  const up = standUp(cab);
  const line = (label, value) => <div style={{ display: 'grid', gridTemplateColumns: '120px minmax(0,1fr)', gap: 10, padding: '5px 0', borderTop: '1px solid var(--line)' }}><span className="sub">{label}</span><span>{value}</span></div>;
  return (
    <div className="panel" style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
        <b style={{ fontSize: 15.5 }}>{type?.label || a.typeKey}</b>
        <span className="sub">{[type?.category, a.registration, a.count ? `${a.count} appareil${a.count > 1 ? 's' : ''}` : 'nombre non publié'].filter(Boolean).join(' · ')}</span>
        <span className="spacer" />
        <button className="btn ghost small" onClick={onEdit}>Modifier</button>
      </div>
      {line('Rayon d’action', <RangeCell type={type} need={need} />)}
      {line('Passagers', type?.seats ? `jusqu’à ${type.seats} places` : <span className="sub">à compléter</span>)}
      {line('Wi-Fi', a.wifi ? `${a.wifi} (confirmé par l’opérateur)` : <>selon l’appareil, à confirmer avec l’opérateur{am ? <div className="sub">Habituel pour cette catégorie : {am.wifi}</div> : null}</>)}
      {line('Cabine', cab ? <>
        hauteur {cm(cab.h)} cm · largeur {cm(cab.w)} cm · longueur {m1(cab.l)} m{cab.vol ? ` · volume ${km(Math.round(cab.vol * 0.0283168))} m³` : ''}
        <div className="sub">{up ? 'On peut s’y tenir debout.' : 'On ne s’y tient pas debout.'}{cab.note ? ` ${cab.note}.` : ''}</div>
      </> : <span className="sub">à compléter</span>)}
      {line('Toilettes', am ? <>{am.lav}<div className="sub">Habituel pour cette catégorie, à confirmer selon l’appareil.</div></> : <span className="sub">selon l’appareil, à confirmer avec l’opérateur</span>)}
      {a.notes && line('Notes', a.notes)}
      <p className="sub" style={{ margin: '6px 0 0' }}>
        Sources : rayon {type?.source ? <Link href={type.source.url}>{type.source.label}</Link> : '—'}{type?.basis ? ` (${type.basis})` : ''}
        {cab ? <> · cabine <Link href={CABIN_SOURCE.url}>{CABIN_SOURCE.label}</Link></> : null}
        {am ? <> · Wi-Fi et toilettes <Link href={AMENITY_SOURCE.url}>{AMENITY_SOURCE.label}</Link></> : null}
      </p>
    </div>
  );
}

export function OperatorAircraftModal({ op, need = 0, onClose }) {
  const { data } = useApp();
  const [form, setForm] = useState(null);
  const fleet = data.opAircraft.filter(a => a.operatorId === op.id)
    .sort((a, b) => (TYPE_BY_KEY[b.typeKey]?.rangeNm || 0) - (TYPE_BY_KEY[a.typeKey]?.rangeNm || 0));
  if (form) return <AircraftForm initial={form} onClose={() => setForm(null)} />;
  return (
    <Modal title={`Appareils de ${op.name}`} kicker={[op.city, op.country].filter(Boolean).join(' · ')} onClose={onClose} className="wide">
      {fleet.length === 0 ? <p className="sub">Aucun appareil renseigné pour cet opérateur.{op.fleet ? ` Flotte annoncée : ${op.fleet}` : ''}</p>
        : fleet.map(a => <ModelCard key={a.id} a={a} need={need} onEdit={() => setForm(a)} />)}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <button className="btn ghost" onClick={() => setForm({ operatorId: op.id, count: 1 })}>+ Ajouter un appareil</button>
        <span className="sub">Rayon d’action sans vent avec réserves réglementaires. 1 NM = 1,852 km.</span>
      </div>
    </Modal>
  );
}

export default function Fleet() {
  const { data } = useApp();
  const [q, setQ] = useState('');
  const [country, setCountry] = useState('');
  const [cat, setCat] = useState('');
  const [dist, setDist] = useState('');
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState(null);
  const need = Number(dist) || 0;

  const byOp = useMemo(() => {
    const m = new Map();
    for (const a of data.opAircraft) { if (!m.has(a.operatorId)) m.set(a.operatorId, []); m.get(a.operatorId).push(a); }
    return m;
  }, [data.opAircraft]);
  const countries = useMemo(() => [...new Set(data.operators.filter(o => byOp.has(o.id)).map(o => o.country).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr')), [data.operators, byOp]);

  const rows = data.operators.filter(o => byOp.has(o.id)).map(o => {
    let list = byOp.get(o.id);
    if (cat) list = list.filter(a => TYPE_BY_KEY[a.typeKey]?.category === cat);
    if (need) list = list.filter(a => (rangeKm(TYPE_BY_KEY[a.typeKey]) || 0) >= need);
    const best = Math.max(0, ...list.map(a => TYPE_BY_KEY[a.typeKey]?.rangeNm || 0));
    return { o, list, best };
  }).filter(r => r.list.length)
    .filter(r => !country || r.o.country === country)
    .filter(r => !q || [r.o.name, r.o.city, r.o.country, ...r.list.map(a => `${TYPE_BY_KEY[a.typeKey]?.label} ${a.registration || ''}`)].join(' ').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.best - a.best || a.o.name.localeCompare(b.o.name, 'fr'));

  const total = data.opAircraft.reduce((s, a) => s + (Number(a.count) || 1), 0);
  const longest = Math.max(0, ...data.opAircraft.map(a => TYPE_BY_KEY[a.typeKey]?.rangeNm || 0));
  const models = list => [...new Set(list.map(a => TYPE_BY_KEY[a.typeKey]?.label || a.typeKey))];

  return (
    <>
      <Head title="Flotte" kpis={[
        { value: km(total), label: 'appareils d’opérateurs (au moins)' },
        { value: byOp.size, label: 'opérateurs avec flotte' },
        { value: longest ? `${km(Math.round(longest * NM_TO_KM))} km` : '—', label: 'plus long rayon d’action' }
      ]} />
      <div className="bar">
        <input className="search" placeholder="Opérateur, appareil, immatriculation…" value={q} onChange={e => setQ(e.target.value)} />
        <select className="search" style={{ width: 170 }} value={country} onChange={e => setCountry(e.target.value)} aria-label="Pays"><option value="">Tous les pays</option>{countries.map(c => <option key={c}>{c}</option>)}</select>
        <select className="search" style={{ width: 190 }} value={cat} onChange={e => setCat(e.target.value)} aria-label="Catégorie"><option value="">Toutes les catégories</option>{AIRCRAFT_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
        <label className="sub" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>Distance du vol
          <input className="search" style={{ width: 110 }} type="number" min="0" step="100" placeholder="km" value={dist} onChange={e => setDist(e.target.value)} aria-label="Distance du vol en km" /></label>
        <span className="spacer" />
        <button className="btn" onClick={() => setForm({ count: 1 })}>+ Appareil d’un opérateur</button>
      </div>
      {need > 0 && <p className="sub" style={{ margin: '0 0 10px' }}>{rows.length} opérateur(s) ont au moins un appareil capable de faire {km(need)} km ({km(Math.round(need / NM_TO_KM))} NM) sans escale, d'après le rayon d'action maximal publié. Gardez une marge : vent, charge et réserves réduisent la distance réelle.</p>}
      {data.opAircraft.length === 0 ? <Empty title="Aucun appareil d'opérateur" text="Ajoutez les appareils des opérateurs de votre annuaire." /> : (
        <div className="panel"><div className="scroll"><table>
          <thead><tr><th>Opérateur</th><th>Localisation</th><th>Modèles</th><th>Plus long rayon</th><th /></tr></thead>
          <tbody>{rows.map(({ o, list, best }) => (
            <tr key={o.id} className="click" onClick={() => setOpen(o)}>
              <td><b>{o.name}</b></td>
              <td>{o.city || '—'}<div className="sub">{o.country}</div></td>
              <td style={{ maxWidth: 360 }}>{models(list).join(', ')}<div className="sub">{list.reduce((s, a) => s + (Number(a.count) || 1), 0)} appareil(s) au moins</div></td>
              <td style={{ whiteSpace: 'nowrap' }}>{best ? <><b>{km(Math.round(best * NM_TO_KM))} km</b> <span className="sub">{km(best)} NM</span></> : <span className="sub">à compléter</span>}</td>
              <td className="n"><button className="btn small" onClick={e => { e.stopPropagation(); setOpen(o); }}>Voir les appareils</button></td>
            </tr>
          ))}</tbody></table></div>
          {rows.length === 0 && <p className="sub">Aucun opérateur ne correspond à ces filtres.</p>}
          <p className="sub" style={{ marginTop: 10 }}>Cliquez sur « Voir les appareils » pour le rayon d'action, les passagers, le Wi-Fi, la cabine et les toilettes de chaque modèle, avec leurs sources.</p>
        </div>
      )}
      {open && <OperatorAircraftModal op={open} need={need} onClose={() => setOpen(null)} />}
      {form && <AircraftForm initial={form} onClose={() => setForm(null)} />}
    </>
  );
}
