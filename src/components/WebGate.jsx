import { useEffect, useState } from 'react';
import { server } from '../lib/api.js';
import logoUrl from '../assets/logo.png';

// Web version only: nothing from the CRM loads before the password is checked by the server.
// First visit after upload: the owner creates the password (setup closes once it exists).
export default function WebGate({ children }) {
  const [state, setState] = useState('loading'); // loading | setup | login | in | error
  const [error, setError] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  const check = () => server('status').then(s => setState(s.logged ? 'in' : s.setup ? 'setup' : 'login'), e => { setError(e.message); setState('error'); });
  useEffect(() => {
    check();
    const out = () => { setPassword(''); setState('login'); };
    window.addEventListener('onesky-logout', out);
    return () => window.removeEventListener('onesky-logout', out);
  }, []);

  if (state === 'in') return children;
  if (state === 'loading') return <div className="empty">Chargement…</div>;

  const submit = async e => {
    e.preventDefault();
    setError('');
    if (state === 'setup' && password !== confirm) return setError('Les deux mots de passe ne sont pas identiques.');
    setBusy(true);
    try { await server(state === 'setup' ? 'setup' : 'login', { password }); setPassword(''); setConfirm(''); setState('in'); }
    catch (err) { setError(err.message); if (/déjà créé/.test(err.message)) setState('login'); }
    finally { setBusy(false); }
  };

  return (
    <div className="gate">
      <form className="gate-card" onSubmit={submit}>
        <img src={logoUrl} alt="One Sky, Many Worlds" className="gate-logo" />
        {state === 'error' ? <>
          <h1>Serveur injoignable</h1>
          <p className="sub">{error}</p>
          <button type="button" className="btn" onClick={() => { setState('loading'); check(); }}>Réessayer</button>
        </> : <>
          <h1>{state === 'setup' ? 'Créer le mot de passe' : 'Connexion'}</h1>
          <p className="sub">{state === 'setup'
            ? 'Première ouverture : choisissez le mot de passe qui protégera vos clients et vos devis (10 caractères minimum). Il sera demandé à chaque connexion.'
            : 'Saisissez votre mot de passe One Sky CRM.'}</p>
          <label>Mot de passe<input type="password" autoFocus autoComplete={state === 'setup' ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} required minLength={state === 'setup' ? 10 : undefined} /></label>
          {state === 'setup' && <label>Confirmer le mot de passe<input type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} required /></label>}
          {error && <p className="gate-error" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>{state === 'setup' ? 'Créer et ouvrir' : 'Se connecter'}</button>
        </>}
      </form>
    </div>
  );
}
