import { useState } from 'react';
import { useApp } from '../App.jsx';
import { AIRCRAFT_STATUS, CURRENCIES } from '../lib/domain.js';
import { Head, FormModal, Empty } from '../components/ui.jsx';

const COLOR = { 'Exploité': 'var(--s1)', 'Partenaire': 'var(--s3)', 'À vendre': 'var(--s2)', 'Vendu': 'var(--s4)' };
const FIELDS = [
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

export default function Fleet() {
  const { data, save, remove, native } = useApp();
  const [form, setForm] = useState(null);
  const count = s => data.aircraft.filter(a => a.status === s).length;
  return (
    <>
      <Head title="Flotte" kpis={AIRCRAFT_STATUS.map(s => ({ value: count(s), label: s.toLowerCase() }))} />
      <div className="bar"><span className="spacer" /><button className="btn" onClick={() => setForm({ status: 'Exploité', currency: 'EUR' })}>+ Nouvel appareil</button></div>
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
      {form && <FormModal title={form.id ? 'Modifier l’appareil' : 'Nouvel appareil'} fields={FIELDS} initial={form} onClose={() => setForm(null)}
        onSave={v => save('aircraft', v)} onDelete={form.id ? () => remove('aircraft', form.id) : null} />}
    </>
  );
}
