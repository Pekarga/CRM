import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon.jsx';
import { useApp } from '../App.jsx';
import { SearchSelect } from '../components/SearchSelect.jsx';
import { api } from '../lib/api.js';
import { formatDate } from '../lib/domain.js';
import { Stars } from './Operators.jsx';
import { Head, FormModal, Modal, Empty } from '../components/ui.jsx';

const FIELDS = [
  { key: 'name', label: 'Nom du FBO / salon', required: true },
  { key: 'network', label: 'Réseau (Jetex, Signature, ExecuJet…)' },
  { key: 'airport', label: 'Aéroport (codes OACI / IATA)', required: true },
  { key: 'airportName', label: 'Nom de l’aéroport' },
  { key: 'city', label: 'Ville' },
  { key: 'country', label: 'Pays' },
  { key: 'address', label: 'Adresse / terminal' },
  { key: 'phone', label: 'Téléphone' },
  { key: 'email', label: 'E-mail', type: 'email' },
  { key: 'website', label: 'Site web' },
  { key: 'hours', label: 'Horaires' },
  { key: 'services', label: 'Prestations (salon, douane, carburant, hangar, conciergerie…)', type: 'textarea' },
  { key: 'fees', label: 'Tarifs publiés (laisser vide si sur devis)', type: 'textarea', hint: 'Indiquez la source du tarif dans les notes ou les sources.' },
  { key: 'myRating', label: 'Votre note', type: 'select', numeric: true, options: [0, 1, 2, 3, 4, 5].map(n => ({ value: n, label: n ? '★'.repeat(n) : 'Pas encore notée' })) },
  { key: 'notes', label: 'Notes', type: 'textarea' }
];

function Link({ href, children }) {
  return <a href={href} onClick={e => { e.preventDefault(); e.stopPropagation(); api.openExternal(href); }} style={{ color: 'inherit' }}>{children}</a>;
}

function FboSheet({ fbo, onClose, onEdit }) {
  const { data, save } = useApp();
  const f = data.fbos.find(x => x.id === fbo.id) || fbo;
  const deals = data.deals.filter(d => d.depFboId === f.id || d.arrFboId === f.id);
  const row = (label, value) => value ? <div style={{ display: 'grid', gridTemplateColumns: '150px minmax(0,1fr)', gap: 12, padding: '8px 0', borderTop: '1px solid var(--line)' }}><span className="sub">{label}</span><span>{value}</span></div> : null;
  return (
    <Modal title={f.name} kicker={[f.airport, f.city, f.country].filter(Boolean).join(' · ')} onClose={onClose} className="wide">
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
        <Stars value={f.myRating} onChange={n => save('fbos', { id: f.id, myRating: n })} /><span className="sub">votre note</span>
        <span className="spacer" />
        {f.phone && <button className="btn ghost small" onClick={() => api.openExternal('tel:' + f.phone.replace(/[^+\d]/g, ''))}>Appeler {f.phone}</button>}
        {f.email && <button className="btn ghost small" onClick={() => api.openExternal('mailto:' + f.email)}>Écrire</button>}
        {f.website && <button className="btn ghost small" onClick={() => api.openExternal(f.website)}>Site web</button>}
      </div>
      {row('Réseau', f.network)}
      {row('Aéroport', [f.airport, f.airportName].filter(Boolean).join(' · '))}
      {row('Localisation', [f.address, f.city, f.country].filter(Boolean).join(', '))}
      {row('Horaires', f.hours)}
      {row('Prestations', f.services)}
      {row('Tarifs', f.fees || <span className="sub">Non publiés : sur devis auprès du FBO</span>)}
      {row('Contact', [f.phone, f.email].filter(Boolean).join(' · ') || <span className="sub">à compléter</span>)}
      {row('Notes', f.notes)}
      {row('Sources', f.sources?.length ? <span>{f.sources.map((s, i) => <span key={i}>{i ? ' · ' : ''}<Link href={s.url}>{s.label}</Link></span>)}{f.checkedOn ? <span className="sub"> (vérifié le {formatDate(f.checkedOn, true)})</span> : null}</span> : null)}
      {row('Affaires', deals.length ? deals.map(d => d.title).join(' · ') : null)}
      <div className="acts"><button className="btn" onClick={() => onEdit(f)}>Modifier</button></div>
    </Modal>
  );
}

export default function Fbos() {
  const { data, save, remove } = useApp();
  const [q, setQ] = useState('');
  const [country, setCountry] = useState('');
  const [view, setView] = useState(null);
  const [form, setForm] = useState(null);
  const countries = useMemo(() => [...new Set(data.fbos.map(f => f.country).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr')), [data.fbos]);
  const list = data.fbos
    .filter(f => !q || [f.name, f.network, f.airport, f.airportName, f.city, f.services].join(' ').toLowerCase().includes(q.toLowerCase()))
    .filter(f => !country || f.country === country)
    .sort((a, b) => (a.country || '').localeCompare(b.country || '', 'fr') || (a.city || '').localeCompare(b.city || '', 'fr') || a.name.localeCompare(b.name, 'fr'));

  return (
    <>
      <Head title="FBO" kpis={[
        { value: data.fbos.length, label: 'FBO et salons privés' },
        { value: countries.length, label: 'pays' },
        { value: data.fbos.filter(f => f.fees).length, label: 'avec tarifs publiés' }
      ]} />
      <div className="bar">
        <input className="search" placeholder="Ville, code OACI, réseau…" value={q} onChange={e => setQ(e.target.value)} />
        <SearchSelect compact width={180} label="Pays" all="Tous les pays" value={country} onChange={setCountry} options={countries.map(c => ({ value: c, label: c }))} />
        <span className="spacer" />
        <button className="btn" onClick={() => setForm({ myRating: 0, sources: [] })}><Icon name="plus" size={16} />Nouveau FBO</button>
      </div>
      {data.fbos.length === 0 ? <Empty title="Aucun FBO" text="Ajoutez les terminaux et salons privés que vous utilisez." /> : (
        <div className="panel"><div className="scroll"><table>
          <thead><tr><th>FBO</th><th>Aéroport</th><th>Prestations</th><th>Tarifs</th><th>Contact</th></tr></thead>
          <tbody>{list.map(f => (
            <tr key={f.id} className="click" tabIndex={0} onClick={() => setView(f)}>
              <td><b>{f.name}</b>{f.network && <div className="sub">{f.network}</div>}</td>
              <td>{f.airport}<div className="sub">{[f.city, f.country].filter(Boolean).join(', ')}</div></td>
              <td style={{ maxWidth: 280 }}>{f.services || '—'}</td>
              <td style={{ maxWidth: 260 }}>{f.fees || <span className="sub">sur devis</span>}</td>
              <td>{f.phone || <span className="sub">—</span>}{f.email && <div className="sub">{f.email}</div>}</td>
            </tr>
          ))}</tbody></table></div>
          {list.length === 0 && <p className="sub">Aucun FBO ne correspond à ces filtres.</p>}
          <p className="sub" style={{ marginTop: 12 }}>Les tarifs ne sont indiqués que lorsque le FBO ou l'aéroport les publie, avec la source. Sinon, demandez un devis : les frais varient selon l'appareil, l'heure et les services. Choisissez le FBO de départ et d'arrivée dans chaque affaire du Pipeline.</p>
        </div>
      )}
      {view && !form && <FboSheet fbo={view} onClose={() => setView(null)} onEdit={f => setForm(f)} />}
      {form && <FormModal wide title={form.id ? `Modifier ${form.name}` : 'Nouveau FBO'} fields={FIELDS} initial={form} onClose={() => setForm(null)}
        onSave={v => save('fbos', v)}
        onDelete={form.id ? async () => {
          if (data.deals.some(d => d.depFboId === form.id || d.arrFboId === form.id)) throw new Error('ce FBO est choisi dans une affaire');
          await remove('fbos', form.id); setView(null);
        } : null} />}
    </>
  );
}
