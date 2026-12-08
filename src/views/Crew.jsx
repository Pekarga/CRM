import { useState } from 'react';
import { Icon } from '../components/Icon.jsx';
import { useApp } from '../App.jsx';
import { CREW_ROLES, FTL_LIMIT_28D, crewHours28, crewAlerts, formatDate, daysBetween, today } from '../lib/domain.js';
import { Head, FormModal, Empty } from '../components/ui.jsx';

const FIELDS = [
  { key: 'name', label: 'Nom', required: true },
  { key: 'role', label: 'Fonction', type: 'select', options: CREW_ROLES },
  { key: 'qualifications', label: 'Qualifications de type', full: true, hint: 'ex. Citation XLS+, Phenom 300' },
  { key: 'totalHours', label: "Heures de vol totales (avant l'outil)", type: 'number' },
  { key: 'phone', label: 'Téléphone' },
  { key: 'licenceExpiry', label: 'Licence / qualification valable jusqu’au', type: 'date' },
  { key: 'medicalExpiry', label: 'Certificat médical valable jusqu’au', type: 'date' },
  { key: 'notes', label: 'Notes', type: 'textarea' }
];

function DateCell({ iso }) {
  if (!iso) return <span className="sub">—</span>;
  const left = daysBetween(today(), iso);
  return <span className={left < 0 ? 'crit' : left <= 30 ? 'warn' : ''}>{formatDate(iso, true)}</span>;
}

export default function Crew() {
  const { data, save, remove } = useApp();
  const [form, setForm] = useState(null);
  const alerts = crewAlerts(data.crew, data.flights);
  const logged = id => data.flights.filter(f => f.status === 'Effectué' && (f.crewIds || []).includes(id)).reduce((s, f) => s + (Number(f.blockHours) || 0), 0);

  return (
    <>
      <Head title="Équipages" kpis={[
        { value: data.crew.filter(c => c.role !== 'Personnel de cabine').length, label: 'pilotes' },
        { value: data.crew.length, label: 'membres au total' },
        { value: alerts.length, label: 'alertes' }
      ]} />
      <div className="bar"><span className="spacer" /><button className="btn" onClick={() => setForm({ role: 'Commandant de bord' })}><Icon name="plus" size={16} />Nouveau membre</button></div>
      {alerts.length > 0 && <div className="panel"><h2>À surveiller</h2><ul className="list">{alerts.map((a, i) => (
        <li key={i} className="click" tabIndex={0} onClick={() => setForm(data.crew.find(c => c.id === a.crewId))}>
          <span className={'when ' + (a.level === 'critical' ? 'crit' : 'warn')}>{a.date ? formatDate(a.date) : `${a.hours.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} h`}</span>
          <div>{a.name}<div className="sub">{a.label}</div></div>
          <span className="sub">{a.left != null ? `dans ${a.left} j` : ''}</span>
        </li>))}</ul></div>}
      {data.crew.length === 0 ? <Empty title="Aucun membre d'équipage" text="Ajoutez vos pilotes et votre personnel de cabine pour suivre leurs heures et leurs échéances." /> : (
        <div className="panel"><div className="scroll"><table>
          <thead><tr><th>Nom</th><th>Fonction</th><th>Qualifications</th><th style={{ minWidth: 170 }}>Heures sur 28 j (limite {FTL_LIMIT_28D})</th><th className="n">Total</th><th>Licence</th><th>Médical</th></tr></thead>
          <tbody>{data.crew.map(c => {
            const h = crewHours28(c.id, data.flights);
            return (
              <tr key={c.id} className="click" tabIndex={0} onClick={() => setForm(c)}>
                <td><b>{c.name}</b></td><td>{c.role}</td><td>{c.qualifications}</td>
                <td><div className="hb" style={{ gridTemplateColumns: 'minmax(0,1fr) auto', margin: 0, '--c': h >= FTL_LIMIT_28D * .85 ? 'var(--s2)' : 'var(--s1)' }}><div className="track"><div style={{ width: `${Math.min(100, h / FTL_LIMIT_28D * 100)}%` }} /></div><b>{h.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} h</b></div></td>
                <td className="n">{c.totalHours !== '' && c.totalHours != null ? (Number(c.totalHours) + logged(c.id)).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' h' : '—'}</td>
                <td><DateCell iso={c.licenceExpiry} /></td><td><DateCell iso={c.medicalExpiry} /></td>
              </tr>
            );
          })}</tbody></table></div>
          <p className="sub" style={{ marginTop: 12 }}>Les heures sur 28 jours viennent des vols du Planning (temps de vol). Limite européenne : {FTL_LIMIT_28D} h de vol sur 28 jours consécutifs. Le total ajoute les vols effectués aux heures saisies sur la fiche.</p>
        </div>
      )}
      {form && <FormModal title={form.id ? 'Modifier le membre' : "Nouveau membre d'équipage"} fields={FIELDS} initial={form} onClose={() => setForm(null)}
        onSave={v => save('crew', v)} onDelete={form.id ? () => remove('crew', form.id) : null} />}
    </>
  );
}
