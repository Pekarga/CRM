import { useState } from 'react';
import { useApp } from '../App.jsx';
import { api, isDesktop, isWeb, canBackup, getLatestDirectory } from '../lib/api.js';
import { PARTS, bundledDirectory, combineDirectories, describeReport, parseDirectory, updateDirectory } from '../lib/directory-update.js';
import { XOF_PER_EUR, ACTIVITIES } from '../lib/domain.js';
import { Head, ConfirmButton } from '../components/ui.jsx';
import { buildSample } from '../lib/sample.js';
import { CATERING_PER_PAX_EUR } from '../lib/estimate.js';

export default function Settings() {
  const { data, setSettings, replaceAll, reload, notify } = useApp();
  const [company, setCompany] = useState(data.settings.company);
  const [usd, setUsd] = useState(data.settings.rates.USD);
  const [cat, setCat] = useState(data.settings.cateringPerPax || CATERING_PER_PAX_EUR);
  const set = (k, v) => setCompany(c => ({ ...c, [k]: v }));
  const empty = { ...data, operators: data.operators, clients: [], aircraft: [], deals: [], flights: [], crew: [], quotes: [], invoices: [], settings: { ...data.settings, counters: { quote: 0, invoice: 0 } } };

  return (
    <>
      <Head title="Réglages" kpis={[{ value: `v${__APP_VERSION__}`, label: "version de l'application" }]} />
      <div className="grid">
        <section className="panel"><h2>Votre société (en-tête des devis PDF)</h2>
          <div className="form">
            <label>Nom<input value={company.name} onChange={e => set('name', e.target.value)} /></label>
            <label>Téléphone<input value={company.phone} onChange={e => set('phone', e.target.value)} /></label>
            <label className="full">Adresse<input value={company.address} onChange={e => set('address', e.target.value)} /></label>
            <label className="full">E-mail<input value={company.email} onChange={e => set('email', e.target.value)} /></label>
            <label className="full">Conditions en pied de devis<textarea value={company.footer} onChange={e => set('footer', e.target.value)} /></label>
          </div>
          <div className="acts"><button className="btn" onClick={async () => { await setSettings({ company }); notify('Société enregistrée.'); }}>Enregistrer</button></div>
        </section>
        <DirectoryUpdate />
        <section className="panel"><h2>Devises</h2>
          <div className="form">
            <label>1 € en dollars US<input type="number" step="0.0001" value={usd} onChange={e => setUsd(e.target.value)} /></label>
            <label>1 € en francs CFA<input value={XOF_PER_EUR.toLocaleString('fr-FR')} disabled /><span className="sub">Parité fixe de l'euro.</span></label>
          </div>
          <p className="sub">Chaque devis, facture et affaire garde sa propre devise. Le taux ne sert qu'à convertir les totaux affichés (choix €, $ ou FCFA en haut à droite).</p>
          <div className="acts"><button className="btn" onClick={async () => { const n = Number(usd); if (!(n > 0)) return notify('Taux invalide.'); await setSettings({ rates: { ...data.settings.rates, USD: n } }); notify('Taux enregistré.'); }}>Enregistrer le taux</button></div>
        </section>
        <section className="panel"><h2>Estimation des devis</h2>
          <div className="form">
            <label>Restauration à bord, par passager et par vol (€)<input type="number" step="1" value={cat} onChange={e => setCat(e.target.value)} /></label>
          </div>
          <p className="sub">Sert à remplir la ligne « Restauration à bord » des devis estimés automatiquement. Les redevances viennent des grilles des FBO de l'annuaire et les taxes passagers de la taxe de solidarité (départs de France).</p>
          <div className="acts"><button className="btn" onClick={async () => { const n = Number(cat); if (!(n >= 0)) return notify('Montant invalide.'); await setSettings({ cateringPerPax: n }); notify('Montant enregistré.'); }}>Enregistrer</button></div>
        </section>
        <section className="panel"><h2>Activités suivies</h2>
          <p className="sub">One Sky CRM est réglé pour un broker. Cochez les autres activités si vous les exercez aussi : elles apparaîtront dans le Pipeline et la Vue d'ensemble.</p>
          <div className="checks">{Object.entries(ACTIVITIES).map(([k, a]) => {
            const list = data.settings.activities || ['broker'];
            const on = list.includes(k);
            return <label key={k} style={{ display: 'flex', gap: 8, alignItems: 'center', border: '1px solid var(--line)', borderRadius: 999, padding: '4px 12px', cursor: 'pointer' }}><input type="checkbox" checked={on} disabled={on && list.length === 1} onChange={() => setSettings({ activities: on ? list.filter(x => x !== k) : [...list, k] })} />{a.label}</label>;
          })}</div>
        </section>
        <section className="panel"><h2>Données et sauvegardes</h2>
          <p className="sub">{isWeb
            ? "Vos données sont sur votre hébergement, hors de portée sans mot de passe. Une copie datée est gardée chaque jour (14 derniers jours) sur le serveur. Exportez aussi une sauvegarde de temps en temps."
            : 'Vos données restent sur cet ordinateur. Une copie datée est gardée chaque jour (14 derniers jours) dans le dossier des données.'}</p>
          <div className="acts">
            <button className="btn ghost" disabled={!canBackup} onClick={async () => { const p = await api.exportData(); if (p) notify('Sauvegarde exportée : ' + p); }}>Exporter une sauvegarde</button>
            <button className="btn ghost" disabled={!canBackup} onClick={async () => { try { const d = await api.importData(); if (d) { await reload(); notify('Sauvegarde restaurée.'); } } catch (e) { notify('Erreur : ' + e.message); } }}>Restaurer une sauvegarde</button>
            {!isWeb && <button className="btn ghost" disabled={!isDesktop} onClick={() => api.openDataFolder()}>Ouvrir le dossier des données</button>}
          </div>
          <div className="acts">
            <button className="btn ghost" onClick={async () => { await replaceAll({ ...buildSample(data.settings, data.operators), opAircraft: data.opAircraft, fbos: data.fbos }); notify("Données d'exemple chargées."); }}>Charger les données d'exemple</button>
            <ConfirmButton onConfirm={async () => { await replaceAll(empty); notify('Toutes les données ont été effacées.'); }}>Tout effacer</ConfirmButton>
          </div>
          <p className="sub">Charger l'exemple ou tout effacer remplace les données actuelles, sauf l'annuaire des opérateurs. Exportez une sauvegarde avant.</p>
        </section>
        {isWeb && <WebAccount notify={notify} />}
      </div>
    </>
  );
}

// « Mise à jour de l'annuaire »: operators, fleets and FBO, one part at a time or all three.
// Uses the directory published with the latest release when online, else the one in the app.
function DirectoryUpdate() {
  const { data, replaceAll, notify } = useApp();
  const [busy, setBusy] = useState('');
  const [results, setResults] = useState({});
  const log = data.settings.directoryUpdates || {};
  const counts = {
    operators: `${data.operators.length.toLocaleString('fr-FR')} opérateurs`,
    fleets: `${data.opAircraft.length.toLocaleString('fr-FR')} appareils`,
    fbos: `${data.fbos.length.toLocaleString('fr-FR')} FBO`
  };
  const day = iso => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

  const run = async parts => {
    setBusy(parts.length > 1 ? 'all' : parts[0]);
    try {
      const online = parseDirectory(await getLatestDirectory());
      const directory = combineDirectories(bundledDirectory(), online);
      let d = data;
      const out = {};
      for (const part of parts) {
        const r = updateDirectory(d, part, directory);
        d = r.data;
        out[part] = describeReport(part, r.report);
      }
      await replaceAll(d);
      setResults(x => ({ ...x, ...out }));
      notify(online ? 'Annuaire mis à jour depuis la dernière version publiée.' : "Hors ligne : annuaire mis à jour avec la version de l'application.");
    } catch (e) { notify('Erreur : ' + (e.message || e)); }
    finally { setBusy(''); }
  };

  return (
    <section className="panel dir-update"><h2>Mise à jour de l'annuaire</h2>
      <p className="sub">Ajoute les nouveaux opérateurs, appareils et FBO et complète les fiches. Vos modifications et vos propres fiches sont gardées.</p>
      <ul className="dir-rows">{Object.entries(PARTS).map(([k, label]) => (
        <li key={k}>
          <div>
            <strong>{label}</strong>
            <span className="sub">{counts[k]}{log[k]?.at ? ` · mis à jour le ${day(log[k].at)}` : ''}</span>
            {results[k] && <span className="sub dir-result">{results[k]}</span>}
          </div>
          <button className="btn ghost" disabled={!!busy} onClick={() => run([k])}>{busy === k ? 'Mise à jour…' : 'Mettre à jour'}</button>
        </li>
      ))}</ul>
      <div className="acts"><button className="btn" disabled={!!busy} onClick={() => run(Object.keys(PARTS))}>{busy === 'all' ? 'Mise à jour…' : 'Tout mettre à jour'}</button></div>
    </section>
  );
}

// Web version: change the password (signs out other open sessions) and sign out.
function WebAccount({ notify }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const change = async () => {
    if (next.length < 10) return notify('Le nouveau mot de passe doit faire au moins 10 caractères.');
    try { await api.changePassword(current, next); setCurrent(''); setNext(''); notify('Mot de passe changé.'); }
    catch (e) { notify('Erreur : ' + e.message); }
  };
  return (
    <section className="panel"><h2>Accès en ligne</h2>
      <div className="form">
        <label>Mot de passe actuel<input type="password" autoComplete="current-password" value={current} onChange={e => setCurrent(e.target.value)} /></label>
        <label>Nouveau mot de passe<input type="password" autoComplete="new-password" value={next} onChange={e => setNext(e.target.value)} /></label>
      </div>
      <p className="sub">Changer le mot de passe déconnecte les autres navigateurs ouverts.</p>
      <div className="acts">
        <button className="btn" disabled={!current || !next} onClick={change}>Changer le mot de passe</button>
        <button className="btn ghost" onClick={async () => { await api.logout(); window.dispatchEvent(new Event('onesky-logout')); }}>Se déconnecter</button>
      </div>
    </section>
  );
}
