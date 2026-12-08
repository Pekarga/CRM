import { useState } from 'react';
import { Route } from '../components/Route.jsx';
import { Icon } from '../components/Icon.jsx';
import { useApp } from '../App.jsx';
import { ACTIVITIES, CLIENT_TYPES, CIVILITIES, isOpen, invoiceStatus, formatDate, addressee, withCivility } from '../lib/domain.js';
import { Head, FormModal, Modal, Empty } from '../components/ui.jsx';
import { DealSheet } from './Pipeline.jsx';

const FIELDS = [
  { key: 'name', label: 'Nom (société ou personne)', required: true, full: true },
  { key: 'type', label: 'Type', type: 'select', options: CLIENT_TYPES },
  { key: 'civility', label: 'Civilité (du client ou du contact)', type: 'select', blank: true, options: CIVILITIES.map(c => ({ value: c.value, label: `${c.label} (${c.long})` })) },
  { key: 'city', label: 'Ville / pays' },
  { key: 'contactName', label: 'Contact principal' },
  { key: 'contactRole', label: 'Fonction du contact' },
  { key: 'phone', label: 'Téléphone' },
  { key: 'email', label: 'E-mail', type: 'email' },
  { key: 'notes', label: 'Notes (préférences, habitudes de vol…)', type: 'textarea' }
];

export default function Clients() {
  const { data, save, remove, money, inCur, cur } = useApp();
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [deal, setDeal] = useState(null);
  const [q, setQ] = useState('');

  const rows = data.clients
    .filter(c => !q || (c.name + ' ' + (c.city || '') + ' ' + (c.contactName || '')).toLowerCase().includes(q.toLowerCase()))
    .map(c => { const ds = data.deals.filter(d => d.clientId === c.id); return { c, ds, open: ds.filter(isOpen).reduce((s, d) => s + inCur(d.amount, d.currency), 0) }; })
    .sort((a, b) => a.c.name.localeCompare(b.c.name, 'fr'));

  const sel = view && data.clients.find(c => c.id === view);

  return (
    <>
      <Head title="Clients" kpis={[
        { value: data.clients.length, label: 'clients' },
        ...CLIENT_TYPES.map(t => ({ value: data.clients.filter(c => c.type === t).length, label: t.toLowerCase() + 's' }))
      ]} />
      <div className="bar"><input className="search" placeholder="Rechercher un client" value={q} onChange={e => setQ(e.target.value)} /><span className="spacer" /><button className="btn" onClick={() => setForm({ type: 'Société' })}><Icon name="plus" size={16} />Nouveau client</button></div>
      {data.clients.length === 0 ? <Empty title="Aucun client" text="Ajoutez votre premier client pour pouvoir créer des affaires, des vols et des factures." /> : (
        <div className="panel"><div className="scroll"><table>
          <thead><tr><th>Client</th><th>Type</th><th>Ville</th><th>Contact</th><th className="n">Affaires</th><th className="n">En cours</th></tr></thead>
          <tbody>{rows.map(({ c, ds, open }) => (
            <tr key={c.id} className="click" tabIndex={0} onClick={() => setView(c.id)}><td><b>{addressee(c) === c.name ? withCivility(c.name, c.civility) : c.name}</b></td><td>{c.type}</td><td>{c.city}</td><td>{addressee(c) === c.name ? c.contactName : withCivility(c.contactName, c.civility)}{c.phone ? <div className="sub">{c.phone}</div> : null}</td><td className="n">{ds.length}</td><td className="n">{open ? money(open, cur) : '—'}</td></tr>
          ))}</tbody></table></div></div>
      )}
      {sel && !form && !deal && (
        <Modal title={addressee(sel) === sel.name ? withCivility(sel.name, sel.civility) : sel.name} kicker={[sel.type, sel.city].filter(Boolean).join(' · ')} onClose={() => setView(null)} className="wide">
          <p>{[addressee(sel) === sel.name ? sel.contactName : withCivility(sel.contactName, sel.civility), sel.contactRole].filter(Boolean).join(', ')}{sel.phone && <> · {sel.phone}</>}{sel.email && <> · {sel.email}</>}</p>
          {sel.notes && <p className="sub">{sel.notes}</p>}
          <h3 style={{ fontSize: 15, margin: '16px 0 8px' }}>Affaires</h3>
          <ul className="list">{data.deals.filter(d => d.clientId === sel.id).map(d => <li key={d.id} className="click" tabIndex={0} onClick={() => setDeal(d)}><span className="when">{formatDate(d.closeDate)}</span><div>{d.title}<div className="sub">{ACTIVITIES[d.activity].label} · {d.lost ? 'Perdue' : ACTIVITIES[d.activity].stages[d.stage]}</div></div><b>{money(d.amount, d.currency)}</b></li>)}</ul>
          <h3 style={{ fontSize: 15, margin: '16px 0 8px' }}>Vols</h3>
          <ul className="list">{data.flights.filter(f => f.clientId === sel.id).map(f => <li key={f.id}><span className="when">{formatDate(f.date)}</span><div><Route from={f.from} to={f.to} /><div className="sub">{f.status}</div></div><span /></li>)}</ul>
          <h3 style={{ fontSize: 15, margin: '16px 0 8px' }}>Factures</h3>
          <ul className="list">{data.invoices.filter(i => i.clientId === sel.id).map(i => <li key={i.id}><span className="when">{i.number.slice(-4)}</span><div>{i.label || 'Facture'}<div className="sub">{invoiceStatus(i)} · échéance {formatDate(i.dueDate)}</div></div><b>{money(i.amount, i.currency)}</b></li>)}</ul>
          <div className="acts"><button className="btn" onClick={() => setForm(sel)}>Modifier</button></div>
        </Modal>
      )}
      {deal && <DealSheet deal={deal} onClose={() => setDeal(null)} />}
      {form && <FormModal title={form.id ? 'Modifier le client' : 'Nouveau client'} fields={FIELDS} initial={form} onClose={() => setForm(null)}
        onSave={v => save('clients', v)}
        onDelete={form.id ? async () => {
          const used = ['deals', 'flights', 'invoices', 'quotes'].some(k => data[k].some(x => x.clientId === form.id));
          if (used) throw new Error('client lié à des affaires, vols ou factures');
          await remove('clients', form.id); setView(null);
        } : null} />}
    </>
  );
}
