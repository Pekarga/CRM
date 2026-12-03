import { useMemo, useState } from 'react';
import { useApp } from '../App.jsx';
import { api } from '../lib/api.js';
import { AIRCRAFT_STATUS, CURRENCIES } from '../lib/domain.js';
import { AIRCRAFT_TYPES, TYPE_BY_KEY, rangeKm, NM_TO_KM } from '../lib/aircraft-types.js';
import { AIRCRAFT_CATEGORIES } from '../lib/operators-seed.js';
import { Head, FormModal, Empty } from '../components/ui.jsx';

const COLOR = { 'Exploité': 'var(--s1)', 'Partenaire': 'var(--s3)', 'À vendre': 'var(--s2)', 'Vendu': 'var(--s4)' };
const OWN_FIELDS = [
  { key: 'registration', label: 'Immatriculation', required: true },
  { key: 'type', label: 'Type (ex. Citation XLS+)', required: true },
  { key: 'seats', label: 'Places passagers', type: 'number' },
  { key: 'year', label: 'Année', type: 'number' },
  { key: 'status', label: 'Statut', type: 'select', options: AIRCRAFT_STATUS },
  { key: 'base', label: "Base d'attache" },
  { key: 'askingPrice', label: 'Prix demandé (si à vendre)', type: 'number' },
  { key: 'currency', label: 'Devise du prix', type: 'select', options: Object.entries(CURRENCIES).map(([k, c]) => ({ value: k, label: `${c.label} (${c.symbol})` })) },
  { key: 'notes', label: 'Notes (heures cellule, prochaine visite, propriétaire…)', type: 'textarea' }
];
const MAX_NM = Math.max(...AIRCRAFT_TYPES.map(t => t.rangeNm || 0));
const km = n => n.toLocaleString('fr-FR');

function Plane({ color }) {
  return (
    <svg viewBox="0 0 240 64" style={{ width: '100%', height: 60 }} aria-hidden="true">
      <path d="M20 34 Q30 24 70 24 L190 24 Q222 26 230 34 Q222 42 190 42 L70 42 Q30 42 20 34Z" fill={color} />
      <path d="M110 42 L150 42 L120 62 L104 62Z M110 24 L150 24 L120 4 L104 4Z" fill={color} opacity=".75" />
      <path d="M28 28 L14 6 L28 6 L46 24Z" fill={color} opacity=".85" />
      {[0, 1, 2, 3, 4].map(i => <circle key={i} cx={84 + i * 18} cy="31" r="3" fill="var(--panel)" />)}
    </svg>
  );
}

function Link({ href, children }) {
  return <a href={href} onClick={e => { e.preventDefault(); e.stopPropagation(); api.openExternal(href); }} style={{ color: 'inherit' }}>{children}</a>;
}

// Range of one type: bar, km and NM, or "à compléter" when no sourced figure exists.
export function RangeCell({ type, need }) {
  if (!type?.rangeNm) return <span className="sub">à compléter</span>;
  const ok = !need || rangeKm(type) >= need;
  return (
    <div style={{ minWidth: 150 }}>
      <b style={{ color: ok ? undefined : 'var(--s2)' }}>{km(rangeKm(type))} km</b> <span className="sub">{km(type.rangeNm)} NM</span>
      <div className="track" style={{ marginTop: 4, height: 6 }}><div style={{ width: `${(type.rangeNm / MAX_NM) * 100}%`, background: ok ? 'var(--s1)' : 'var(--s2)' }} /></div>
    </div>
  );
}

function OperatorFleet() {
  const { data, save, remove } = useApp();
  const [q, setQ] = useState('');
  const [country, setCountry] = useState('');
  const [cat, setCat] = useState('');
  const [dist, setDist] = useState('');
  const [form, setForm] = useState(null);
  const ops = useMemo(() => Object.fromEntries(data.operators.map(o => [o.id, o])), [data.operators]);
  const countries = useMemo(() => [...new Set(data.opAircraft.map(a => ops[a.operatorId]?.country).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr')), [data.opAircraft, ops]);
  const need = Number(dist) || 0;

  const rows = data.opAircraft.map(a => ({ ...a, op: ops[a.operatorId], type: TYPE_BY_KEY[a.typeKey] }))
    .filter(a => a.op)
    .filter(a => !q || [a.op.name, a.op.city, a.type?.label, a.registration, a.notes].join(' ').toLowerCase().includes(q.toLowerCase()))
    .filter(a => !country || a.op.country === country)
    .filter(a => !cat || a.type?.category === cat);
  const shown = need ? rows.filter(a => a.type?.rangeNm && rangeKm(a.type) >= need) : rows;
  shown.sort((a, b) => (b.type?.rangeNm || 0) - (a.type?.rangeNm || 0) || a.op.name.localeCompare(b.op.name, 'fr'));
  const unknown = need ? rows.filter(a => !a.type?.rangeNm).length : 0;
  const count = list => list.reduce((s, a) => s + (Number(a.count) || 1), 0);

  const FIELDS = [
    { key: 'operatorId', label: 'Opérateur', type: 'select', required: true, options: [...data.operators].sort((a, b) => a.name.localeCompare(b.name, 'fr')).map(o => ({ value: o.id, label: `${o.name}${o.country ? ` (${o.country})` : ''}` })) },
    { key: 'typeKey', label: 'Type d’appareil', type: 'select', required: true, options: AIRCRAFT_TYPES.map(t => ({ value: t.key, label: t.label })),
      hint: v => { const t = TYPE_BY_KEY[v.typeKey]; return t ? (t.rangeNm ? `Rayon d'action : ${km(rangeKm(t))} km (${km(t.rangeNm)} NM), source : ${t.source.label}` : 'Rayon d’action non renseigné pour ce type.') : ''; } },
    { key: 'registration', label: 'Immatriculation (si connue)' },
    { key: 'count', label: 'Nombre d’appareils de ce type', type: 'number' },
    { key: 'notes', label: 'Notes (configuration, base, disponibilité…)', type: 'textarea' }
  ];

  return (
    <>
      <div className="bar">
        <input className="search" placeholder="Opérateur, type, immatriculation…" value={q} onChange={e => setQ(e.target.value)} />
        <select className="search" style={{ width: 170 }} value={country} onChange={e => setCountry(e.target.value)} aria-label="Pays"><option value="">Tous les pays</option>{countries.map(c => <option key={c}>{c}</option>)}</select>
        <select className="search" style={{ width: 190 }} value={cat} onChange={e => setCat(e.target.value)} aria-label="Catégorie"><option value="">Toutes les catégories</option>{AIRCRAFT_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
        <label className="sub" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>Distance du vol
          <input className="search" style={{ width: 110 }} type="number" min="0" step="100" placeholder="km" value={dist} onChange={e => setDist(e.target.value)} aria-label="Distance du vol en km" /></label>
        <span className="spacer" />
        <button className="btn" onClick={() => setForm({ count: 1 })}>+ Appareil d’un opérateur</button>
      </div>
      {need > 0 && <p className="sub" style={{ margin: '0 0 10px' }}>{count(shown)} appareil(s) peuvent faire {km(need)} km ({km(Math.round(need / NM_TO_KM))} NM) sans escale, d'après le rayon d'action maximal publié.{unknown ? ` ${unknown} ligne(s) masquée(s) faute de rayon d'action connu.` : ''} Gardez une marge : vent, charge et réserves réduisent la distance réelle.</p>}
      {data.opAircraft.length === 0 ? <Empty title="Aucun appareil d'opérateur" text="Ajoutez les appareils des opérateurs de votre annuaire." /> : (
        <div className="panel"><div className="scroll"><table>
          <thead><tr><th>Appareil</th><th>Opérateur</th><th>Immatriculation</th><th className="n">Nb</th><th className="n">Places</th><th>Rayon d'action</th><th>Source du rayon</th></tr></thead>
          <tbody>{shown.map(a => (
            <tr key={a.id} className="click" onClick={() => setForm(a)}>
              <td><b>{a.type?.label || a.typeKey}</b><div className="sub">{a.type?.category}</div></td>
              <td>{a.op.name}<div className="sub">{[a.op.city, a.op.country].filter(Boolean).join(', ')}</div></td>
              <td>{a.registration || <span className="sub">—</span>}{a.notes && <div className="sub" style={{ maxWidth: 220 }}>{a.notes}</div>}</td>
              <td className="n">{a.count ?? <span className="sub" title="Nombre non publié">?</span>}</td>
              <td className="n">{a.type?.seats ?? '—'}</td>
              <td><RangeCell type={a.type} need={need} /></td>
              <td style={{ maxWidth: 220 }}>{a.type?.source ? <span className="sub"><Link href={a.type.source.url}>{a.type.source.label}</Link>{a.type.basis ? ` · ${a.type.basis}` : ''}</span> : <span className="sub">—</span>}</td>
            </tr>
          ))}</tbody></table></div>
          {shown.length === 0 && <p className="sub">Aucun appareil ne correspond à ces filtres.</p>}
          <p className="sub" style={{ marginTop: 10 }}>Rayon d'action : portée maximale publiée par le constructeur ou par une fiche technique citée, sans vent et avec réserves réglementaires. Les sources ne mesurent pas toutes de la même façon (tous sièges occupés ou quelques passagers) : la base de calcul est indiquée sous chaque source. 1 NM = 1,852 km.</p>
        </div>
      )}
      {form && <FormModal title={form.id ? 'Modifier l’appareil' : 'Appareil d’un opérateur'} fields={FIELDS} initial={form} onClose={() => setForm(null)}
        onSave={v => save('opAircraft', v)} onDelete={form.id ? () => remove('opAircraft', form.id) : null} />}
    </>
  );
}

function OwnFleet() {
  const { data, save, remove, native } = useApp();
  const [form, setForm] = useState(null);
  return (
    <>
      <div className="bar"><span className="sub">Les appareils que vous exploitez, ceux de vos partenaires et ceux que vous avez à vendre.</span><span className="spacer" /><button className="btn" onClick={() => setForm({ status: 'Exploité', currency: 'EUR' })}>+ Nouvel appareil</button></div>
      {data.aircraft.length === 0 ? <Empty title="Aucun appareil" text="Ajoutez les appareils que vous exploitez, ceux de vos partenaires et ceux que vous avez à vendre." /> : (
        <div className="cards">{data.aircraft.map(a => (
          <section key={a.id} className="panel" onClick={() => setForm(a)}>
            <Plane color={COLOR[a.status]} />
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}><h2 style={{ margin: 0 }}>{a.type}</h2><span className="st" style={{ background: COLOR[a.status], color: a.status === 'Vendu' ? '#1c1b19' : '#fff' }}>{a.status}</span></div>
            <p className="sub" style={{ margin: '4px 0 0' }}>{[a.registration, a.seats && `${a.seats} places`, a.year, a.base].filter(Boolean).join(' · ')}</p>
            {a.askingPrice ? <p style={{ margin: '6px 0 0' }}><b>{native(a.askingPrice, a.currency)}</b> <span className="sub">prix demandé</span></p> : null}
          </section>
        ))}</div>
      )}
      {form && <FormModal title={form.id ? 'Modifier l’appareil' : 'Nouvel appareil'} fields={OWN_FIELDS} initial={form} onClose={() => setForm(null)}
        onSave={v => save('aircraft', v)} onDelete={form.id ? () => remove('aircraft', form.id) : null} />}
    </>
  );
}

export default function Fleet() {
  const { data } = useApp();
  const [view, setView] = useState('operators');
  const withRange = data.opAircraft.filter(a => TYPE_BY_KEY[a.typeKey]?.rangeNm);
  const longest = withRange.reduce((m, a) => Math.max(m, TYPE_BY_KEY[a.typeKey].rangeNm), 0);
  return (
    <>
      <Head title="Flotte" kpis={[
        { value: data.opAircraft.reduce((s, a) => s + (Number(a.count) || 1), 0), label: 'appareils d’opérateurs (au moins)' },
        { value: new Set(data.opAircraft.map(a => a.operatorId)).size, label: 'opérateurs avec flotte' },
        { value: longest ? `${km(Math.round(longest * NM_TO_KM))} km` : '—', label: 'plus long rayon d’action' },
        { value: data.aircraft.length, label: 'mes appareils' }
      ]} />
      <div className="seg" style={{ marginBottom: 12, width: 'fit-content' }}>
        <button aria-pressed={view === 'operators'} onClick={() => setView('operators')}>Appareils des opérateurs</button>
        <button aria-pressed={view === 'own'} onClick={() => setView('own')}>Mes appareils</button>
      </div>
      {view === 'operators' ? <OperatorFleet /> : <OwnFleet />}
    </>
  );
}
