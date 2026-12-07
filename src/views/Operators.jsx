import { useMemo, useState } from 'react';
import { useApp } from '../App.jsx';
import { api } from '../lib/api.js';
import { formatDate } from '../lib/domain.js';
import { AIRCRAFT_CATEGORIES, MARKET_RATES } from '../lib/operators-seed.js';
import { Head, FormModal, Modal, Empty } from '../components/ui.jsx';
import { TYPE_BY_KEY } from '../lib/aircraft-types.js';
import { OperatorAircraftModal } from './Fleet.jsx';

export const OQ_STATUS = ['Demandée', 'Reçue', 'Retenue', 'Refusée'];

const FIELDS = [
  { key: 'name', label: 'Nom de l’opérateur', required: true },
  { key: 'country', label: 'Pays' },
  { key: 'city', label: 'Ville / base' },
  { key: 'airports', label: 'Aéroports (codes OACI)' },
  { key: 'aocCountry', label: 'Pays du CTA (AOC)' },
  { key: 'aocNumber', label: 'N° de CTA' },
  { key: 'fleet', label: 'Flotte (types et immatriculations)', type: 'textarea' },
  { key: 'categories', label: 'Catégories d’appareils', type: 'multi', options: AIRCRAFT_CATEGORIES.map(c => ({ value: c, label: c })) },
  { key: 'specialties', label: 'Particularités (évasan, pistes courtes, Afrique, animaux, VIP…)', type: 'textarea' },
  { key: 'regions', label: 'Zones desservies' },
  { key: 'safety', label: 'Audits de sécurité (ARGUS, Wyvern, IS-BAO) et date de vérification' },
  { key: 'phone', label: 'Téléphone' },
  { key: 'email', label: 'E-mail charter', type: 'email' },
  { key: 'website', label: 'Site web' },
  { key: 'myRating', label: 'Votre note', type: 'select', numeric: true, options: [0, 1, 2, 3, 4, 5].map(n => ({ value: n, label: n ? '★'.repeat(n) : 'Pas encore notée' })) },
  { key: 'notes', label: 'Notes (réactivité, qualité de service, conditions de paiement…)', type: 'textarea' }
];

export function Stars({ value = 0, onChange }) {
  return (
    <span aria-label={`Note ${value} sur 5`} style={{ whiteSpace: 'nowrap', letterSpacing: 1 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <span key={n} role={onChange ? 'button' : undefined} title={onChange ? `${n} sur 5` : undefined} aria-label={onChange ? `Noter ${n} sur 5` : undefined}
          tabIndex={onChange ? 0 : undefined}
          onClick={onChange ? e => { e.stopPropagation(); onChange(n === value ? 0 : n); } : undefined}
          onKeyDown={onChange ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onChange(n === value ? 0 : n); } } : undefined}
          style={{ cursor: onChange ? 'pointer' : 'default', color: n <= value ? 'var(--s1)' : '#d4d4d8', fontSize: 16 }}>★</span>
      ))}
    </span>
  );
}

// Market range for the cheapest and dearest category the operator flies, per hour.
export function marketRange(categories = []) {
  const r = categories.map(c => MARKET_RATES.categories[c]).filter(Boolean);
  if (!r.length) return null;
  return [Math.min(...r.map(x => x[0])), Math.max(...r.map(x => x[1]))];
}

export const operatorQuotes = (data, operatorId) =>
  data.deals.flatMap(d => (d.operatorQuotes || []).filter(q => q.operatorId === operatorId).map(q => ({ ...q, deal: d })));

function Link({ href, children }) {
  return <a href={href} onClick={e => { e.preventDefault(); api.openExternal(href); }} style={{ color: 'inherit' }}>{children}</a>;
}

function OperatorSheet({ op, onClose, onEdit }) {
  const { data, save, money, cur, native } = useApp();
  const o = data.operators.find(x => x.id === op.id) || op;
  const range = marketRange(o.categories);
  const fleet = data.opAircraft.filter(a => a.operatorId === o.id);
  const [planes, setPlanes] = useState(false);
  if (planes) return <OperatorAircraftModal op={o} onClose={() => setPlanes(false)} />;
  const hist = operatorQuotes(data, o.id).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const row = (label, value) => value ? <div style={{ display: 'grid', gridTemplateColumns: '150px minmax(0,1fr)', gap: 12, padding: '6px 0', borderTop: '1px solid var(--line)' }}><span className="sub">{label}</span><span>{value}</span></div> : null;
  return (
    <Modal title={o.name} kicker={[o.city, o.country].filter(Boolean).join(' · ')} onClose={onClose} className="wide">
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
        <Stars value={o.myRating} onChange={n => save('operators', { id: o.id, myRating: n })} /><span className="sub">votre note</span>
        <span className="spacer" />
        {o.phone && <button className="btn ghost small" onClick={() => api.openExternal('tel:' + o.phone.replace(/\s/g, ''))}>Appeler {o.phone}</button>}
        {o.email && <button className="btn ghost small" onClick={() => api.openExternal('mailto:' + o.email)}>Écrire</button>}
        {o.website && <button className="btn ghost small" onClick={() => api.openExternal(o.website)}>Site web</button>}
      </div>
      {row('Localisation', [o.city, o.country].filter(Boolean).join(', '))}
      {row('Aéroports', o.airports)}
      {row('CTA', [o.aocCountry, o.aocNumber].filter(Boolean).join(' · '))}
      {row('Flotte', o.fleet)}
      {row('Catégories', (o.categories || []).join(', '))}
      {row('Appareils', fleet.length ? <>{[...new Set(fleet.map(a => TYPE_BY_KEY[a.typeKey]?.label || a.typeKey))].join(', ')} <button className="btn small" style={{ marginLeft: 8 }} onClick={() => setPlanes(true)}>Voir les appareils</button></> : null)}
      {row('Particularités', o.specialties)}
      {row('Zones', o.regions)}
      {row('Sécurité', o.safety || <span className="warn">Non vérifiée : consulter les registres ARGUS et Wyvern</span>)}
      {row('Tarif marché', range ? <>{money(range[0])} à {money(range[1])} / heure <span className="sub">· fourchette du marché pour ces catégories, pas le tarif de l'opérateur</span></> : null)}
      {row('Contact', [o.phone, o.email].filter(Boolean).join(' · '))}
      {row('Notes', o.notes)}
      {row('Sources', o.sources?.length ? <span>{o.sources.map((s, i) => <span key={i}>{i ? ' · ' : ''}<Link href={s.url}>{s.label}</Link></span>)}{o.checkedOn ? <span className="sub"> (vérifié le {formatDate(o.checkedOn, true)})</span> : null}</span> : null)}
      <h3 style={{ fontSize: 15, margin: '18px 0 6px' }}>Cotations reçues de cet opérateur</h3>
      {hist.length === 0 ? <p className="sub">Aucune pour l'instant. Ajoutez-en depuis une affaire du Pipeline.</p> :
        <ul className="list">{hist.map(q => <li key={q.id}><span className="when">{formatDate(q.date)}</span><div>{q.deal.title}<div className="sub">{q.aircraft || 'appareil non précisé'} · {q.status}</div></div><b>{q.price ? native(q.price, q.currency) : '—'}</b></li>)}</ul>}
      <div className="acts"><button className="btn" onClick={() => onEdit(o)}>Modifier</button></div>
    </Modal>
  );
}

export default function Operators() {
  const { data, save, remove, money } = useApp();
  const [q, setQ] = useState('');
  const [country, setCountry] = useState('');
  const [cat, setCat] = useState('');
  const [sort, setSort] = useState('rating');
  const [view, setView] = useState(null);
  const [form, setForm] = useState(null);
  const [planes, setPlanes] = useState(null);

  const countries = useMemo(() => [...new Set(data.operators.map(o => o.country).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr')), [data.operators]);
  const list = data.operators
    .filter(o => !q || [o.name, o.city, o.airports, o.fleet, o.specialties, o.regions].join(' ').toLowerCase().includes(q.toLowerCase()))
    .filter(o => !country || o.country === country)
    .filter(o => !cat || (o.categories || []).includes(cat))
    .sort((a, b) => sort === 'rating' ? (b.myRating || 0) - (a.myRating || 0) || a.name.localeCompare(b.name, 'fr') : sort === 'country' ? (a.country || '').localeCompare(b.country || '', 'fr') || a.name.localeCompare(b.name, 'fr') : a.name.localeCompare(b.name, 'fr'));

  return (
    <>
      <Head title="Opérateurs" kpis={[
        { value: data.operators.length, label: 'opérateurs' },
        { value: countries.length, label: 'pays' },
        { value: data.operators.filter(o => !o.safety).length, label: 'audits sécurité à vérifier' }
      ]} />
      <div className="bar">
        <input className="search" placeholder="Nom, ville, appareil, particularité…" value={q} onChange={e => setQ(e.target.value)} />
        <select className="search" style={{ width: 170 }} value={country} onChange={e => setCountry(e.target.value)} aria-label="Pays"><option value="">Tous les pays</option>{countries.map(c => <option key={c}>{c}</option>)}</select>
        <select className="search" style={{ width: 200 }} value={cat} onChange={e => setCat(e.target.value)} aria-label="Catégorie"><option value="">Toutes les catégories</option>{AIRCRAFT_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
        <select className="search" style={{ width: 170 }} value={sort} onChange={e => setSort(e.target.value)} aria-label="Tri"><option value="rating">Tri : votre note</option><option value="name">Tri : nom</option><option value="country">Tri : pays</option></select>
        <span className="spacer" />
        <button className="btn" onClick={() => setForm({ categories: [], myRating: 0, sources: [] })}>+ Nouvel opérateur</button>
      </div>
      {data.operators.length === 0 ? <Empty title="Aucun opérateur" text="Ajoutez les opérateurs avec qui vous travaillez." /> : (
        <div className="panel"><div className="scroll"><table>
          <thead><tr><th>Opérateur</th><th>Localisation</th><th>Flotte</th><th>Sécurité</th><th>Votre note</th><th className="n">Tarif marché / h</th><th>Appareils</th></tr></thead>
          <tbody>{list.map(o => {
            const r = marketRange(o.categories);
            return (
              <tr key={o.id} className="click" tabIndex={0} onClick={() => setView(o)}>
                <td><b>{o.name}</b>{o.specialties && <div className="sub clamp2" style={{ maxWidth: 280 }} title={o.specialties}>{o.specialties}</div>}</td>
                <td>{o.city || '—'}<div className="sub">{o.country}</div></td>
                <td style={{ maxWidth: 300 }}>{o.fleet || '—'}</td>
                <td className="nowrap">{o.safety || <span className="sub">à vérifier</span>}</td>
                <td><Stars value={o.myRating} onChange={n => save('operators', { id: o.id, myRating: n })} /></td>
                <td className="n">{r ? `${money(r[0])} – ${money(r[1])}` : '—'}</td>
                <td><button className="btn small ghost" onClick={e => { e.stopPropagation(); setPlanes(o); }}>Voir les appareils</button></td>
              </tr>
            );
          })}</tbody></table></div>
          {list.length === 0 && <p className="sub">Aucun opérateur ne correspond à ces filtres.</p>}
          <p className="sub" style={{ marginTop: 10 }}>Tarif marché : fourchette horaire indicative par catégorie d'appareil, d'après <Link href={MARKET_RATES.source.url}>{MARKET_RATES.source.label}</Link>. Le vrai prix est celui de la cotation que l'opérateur vous envoie. Les audits de sécurité ne sont pas pré-remplis : vérifiez-les sur les registres ARGUS et Wyvern avant de les saisir.</p>
        </div>
      )}
      {planes && <OperatorAircraftModal op={planes} onClose={() => setPlanes(null)} />}
      {view && !form && <OperatorSheet op={view} onClose={() => setView(null)} onEdit={o => setForm(o)} />}
      {form && <FormModal wide title={form.id ? `Modifier ${form.name}` : 'Nouvel opérateur'} fields={FIELDS} initial={form} onClose={() => setForm(null)}
        onSave={v => save('operators', v)}
        onDelete={form.id ? async () => {
          if (operatorQuotes(data, form.id).length) throw new Error('cet opérateur a des cotations dans vos affaires');
          for (const a of data.opAircraft.filter(x => x.operatorId === form.id)) await remove('opAircraft', a.id);
          await remove('operators', form.id); setView(null);
        } : null} />}
    </>
  );
}
