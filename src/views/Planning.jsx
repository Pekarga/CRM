import { TYPE_BY_KEY } from '../lib/aircraft-types.js';
import { Route } from '../components/Route.jsx';
import { Icon } from '../components/Icon.jsx';
import { useState } from 'react';
import { useApp } from '../App.jsx';
import { FLIGHT_STATUS, flightConflicts, formatDate, today, addDays } from '../lib/domain.js';
import { Head, FormModal, Empty } from '../components/ui.jsx';

export function flightFields(data) {
  return [
    { key: 'date', label: 'Date', type: 'date', required: true },
    { key: 'time', label: 'Heure de départ', type: 'time' },
    { key: 'from', label: 'Départ (code OACI ou ville)', required: true },
    { key: 'to', label: 'Arrivée (code OACI ou ville)', required: true },
    { key: 'clientId', label: 'Client', type: 'select', blank: true, options: data.clients.map(c => ({ value: c.id, label: c.name })) },
    { key: 'aircraftId', label: 'Appareil', type: 'select', blank: true, options: [...data.aircraft.filter(a => a.status !== 'Vendu').map(a => ({ value: a.id, label: `${a.registration} · ${a.type}` })), ...data.opAircraft.map(a => ({ value: a.id, label: aircraftLabel(data, a.id) })).sort((x, y) => x.label.localeCompare(y.label, 'fr'))] },
    { key: 'blockHours', label: 'Temps de vol (heures)', type: 'number', hint: 'Compte dans les heures des 28 derniers jours de l’équipage.' },
    { key: 'passengers', label: 'Passagers', type: 'number' },
    { key: 'status', label: 'Statut', type: 'select', options: FLIGHT_STATUS },
    { key: 'crewIds', label: 'Équipage', type: 'multi', options: data.crew.map(c => ({ value: c.id, label: `${c.name} (${c.role})` })),
      hint: v => { const r = flightConflicts(v, data.flights); const names = r.crew.map(id => data.crew.find(c => c.id === id)?.name); return [names.length ? `Déjà affecté ce jour-là : ${names.join(', ')}.` : '', r.aircraft ? 'L’appareil vole déjà ce jour-là.' : ''].join(' ').trim() || ' '; } },
    { key: 'notes', label: 'Notes (catering, handling, slots…)', type: 'textarea' }
  ];
}

// Label of a flight's aircraft: one of the user's own aircraft, or an operator's aircraft from the directory.
export function aircraftLabel(data, id) {
  if (!id) return '';
  const own = data.aircraft.find(a => a.id === id);
  if (own) return own.registration || own.type;
  const a = data.opAircraft.find(x => x.id === id);
  if (!a) return '';
  const op = data.operators.find(o => o.id === a.operatorId);
  return [op?.name, TYPE_BY_KEY[a.typeKey]?.label || a.typeKey, a.registration].filter(Boolean).join(' · ');
}

export default function Planning() {
  const { data, save, remove, byId } = useApp();
  const [form, setForm] = useState(null);
  const [past, setPast] = useState(false);
  const t = today();
  const list = data.flights.filter(f => past ? f.date < t : f.date >= t).sort((a, b) => (past ? -1 : 1) * (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  const days = Array.from({ length: 14 }, (_, i) => addDays(t, i));
  const booked = new Set(data.flights.filter(f => f.date >= t && f.date <= addDays(t, 13) && f.status !== 'Annulé').map(f => f.aircraftId));
  const fleet = [...data.aircraft.filter(a => a.status === 'Exploité' || a.status === 'Partenaire'), ...data.opAircraft.filter(a => booked.has(a.id))]
    .map(a => ({ id: a.id, name: a.registration || aircraftLabel(data, a.id) }));

  return (
    <>
      <Head title="Planning" kpis={[
        { value: data.flights.filter(f => f.date >= t && f.status === 'Planifié').length, label: 'vols planifiés' },
        { value: data.flights.filter(f => f.date >= t && f.date <= addDays(t, 6) && f.status !== 'Annulé').length, label: 'dans les 7 jours' }
      ]} />
      <div className="bar">
        <div className="seg"><button aria-pressed={!past} onClick={() => setPast(false)}>À venir</button><button aria-pressed={past} onClick={() => setPast(true)}>Passés</button></div>
        <span className="spacer" /><button className="btn" onClick={() => setForm({ date: t, status: 'Planifié', crewIds: [] })}><Icon name="plus" size={16} />Nouveau vol</button>
      </div>
      <div className="grid">
        <section className="panel"><h2>{past ? 'Vols passés' : 'Vols à venir'}</h2>
          {list.length === 0 ? <Empty title="Aucun vol" text="Ajoutez un vol avec son appareil et son équipage." /> :
            <ul className="list">{list.map(f => {
              const conf = flightConflicts(f, data.flights);
              return (
                <li key={f.id} className="click" tabIndex={0} onClick={() => setForm(f)}>
                  <span className="when">{formatDate(f.date)}</span>
                  <div><Route from={f.from} to={f.to} /> {f.status !== 'Planifié' && <span className="sub">· {f.status}</span>}
                    <div className="sub">{byId('clients', f.clientId)?.name || 'Sans client'} · {aircraftLabel(data, f.aircraftId) || 'appareil à définir'}{f.blockHours ? ` · ${f.blockHours} h` : ''}</div>
                    <div className="sub">Équipage : {(f.crewIds || []).map(id => byId('crew', id)?.name).filter(Boolean).join(', ') || 'à affecter'}</div>
                    {(conf.crew.length > 0 || conf.aircraft) && <div className="warn" style={{ fontSize: 12.5 }}>Conflit de planning ce jour-là</div>}
                  </div>
                  <span className="sub">{f.time}</span>
                </li>
              );
            })}</ul>}
        </section>
        <section className="panel"><h2>Disponibilité de la flotte <span className="sub">· 14 prochains jours</span></h2>
          {fleet.length === 0 ? <p className="sub">Choisissez l'appareil d'un opérateur dans vos vols pour suivre ici ses jours occupés.</p> : <>
            <div className="scroll"><div className="cal" style={{ gridTemplateColumns: `88px repeat(14, minmax(16px, 1fr))` }}>
              <span />{days.map(d => <span key={d} className="d">{Number(d.slice(8))}</span>)}
              {fleet.map(a => [<span key={a.id} title={aircraftLabel(data, a.id)} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.name}</span>, ...days.map(d => {
                const fl = data.flights.find(f => f.aircraftId === a.id && f.date === d && f.status !== 'Annulé');
                return <span key={a.id + d} className={'c' + (fl ? ' on' : '')} title={fl ? `${formatDate(d)} : ${fl.from} → ${fl.to}` : `${formatDate(d)} : libre`} />;
              })])}
            </div></div>
            <p className="sub" style={{ marginTop: 12 }}><span className="key on" /> en vol <span className="key" /> libre</p>
          </>}
        </section>
      </div>
      {form && <FormModal wide title={form.id ? 'Modifier le vol' : 'Nouveau vol'} fields={flightFields(data)} initial={form} onClose={() => setForm(null)}
        onSave={v => save('flights', v)} onDelete={form.id ? () => remove('flights', form.id) : null} />}
    </>
  );
}
