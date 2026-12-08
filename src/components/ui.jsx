import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon.jsx';

export function Modal({ title, onClose, children, className = '', kicker }) {
  const box = useRef(null);
  // Move focus into the window when it opens (first field, else the window) and give it back on close.
  useEffect(() => {
    const before = document.activeElement;
    const first = box.current?.querySelector('input:not([disabled]), select, textarea');
    (first || box.current)?.focus();
    return () => { if (before instanceof HTMLElement && document.contains(before)) before.focus(); };
  }, []);
  useEffect(() => {
    const k = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} tabIndex={-1} className={'modal ' + className} role="dialog" aria-modal="true" aria-label={title} onKeyDown={e => {
        // Keep Tab inside the open window.
        if (e.key !== 'Tab') return;
        const f = [...box.current.querySelectorAll('button:not([disabled]), input:not([disabled]), select, textarea, a[href], [tabindex="0"]')];
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }}>
        <header>
          <div>{kicker && <div className="kicker">{kicker}</div>}<h2>{title}</h2></div>
          <button className="x" onClick={onClose} aria-label="Fermer"><Icon name="x" size={18} /></button>
        </header>
        {children}
      </div>
    </div>
  );
}

// Generic add / edit form. `fields`: [{ key, label, type, options, full, required }]
export function FormModal({ title, fields, initial, onSave, onDelete, onClose, wide }) {
  const [v, setV] = useState(() => ({ ...initial }));
  const [error, setError] = useState('');
  const set = (k, val) => setV(o => ({ ...o, [k]: val }));
  const submit = async e => {
    e.preventDefault();
    const missing = fields.filter(f => f.required && (v[f.key] === undefined || v[f.key] === ''));
    if (missing.length) { setError('À remplir : ' + missing.map(f => f.label).join(', ')); return; }
    const out = { ...v };
    for (const f of fields) if (f.type === 'number' && out[f.key] !== '' && out[f.key] != null) out[f.key] = Number(out[f.key]);
    try { await onSave(out); onClose(); } catch (err) { setError('Impossible d\u2019enregistrer : ' + (err.message || err)); }
  };
  return (
    <Modal title={title} onClose={onClose} className={wide ? 'wide' : ''}>
      <form className="form" onSubmit={submit}>
        {fields.map(f0 => { const f = typeof f0.options === 'function' ? { ...f0, options: f0.options(v) } : f0; return (
          <label key={f.key} className={f.full || f.type === 'textarea' || f.type === 'multi' ? 'full' : ''}>
            {f.label}{f.required ? ' *' : ''}
            {f.type === 'select' ? (
              <select value={v[f.key] ?? ''} onChange={e => set(f.key, f.numeric ? Number(e.target.value) : e.target.value)}>
                {f.blank && <option value="">—</option>}
                {f.options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
              </select>
            ) : f.type === 'textarea' ? (
              <textarea value={v[f.key] ?? ''} onChange={e => set(f.key, e.target.value)} />
            ) : f.type === 'multi' ? (
              <div className="checks">
                {f.options.length === 0 && <span className="sub">Aucun élément.</span>}
                {f.options.map(o => {
                  const on = (v[f.key] || []).includes(o.value);
                  return (
                    <label key={o.value}><input type="checkbox" checked={on} onChange={() => set(f.key, on ? v[f.key].filter(x => x !== o.value) : [...(v[f.key] || []), o.value])} />{o.label}</label>
                  );
                })}
              </div>
            ) : (
              <input type={f.type || 'text'} step={f.type === 'number' ? 'any' : undefined} value={v[f.key] ?? ''} onChange={e => set(f.key, e.target.value)} />
            )}
            {f.hint && <span className="sub">{typeof f.hint === 'function' ? f.hint(v) : f.hint}</span>}
          </label>
        ); })}
        {error && <div className="err full" style={{ gridColumn: '1/-1' }}>{error}</div>}
        <div className="acts" style={{ gridColumn: '1/-1', justifyContent: 'space-between' }}>
          <span>{onDelete && <ConfirmButton onConfirm={async () => { try { await onDelete(); onClose(); } catch (err) { setError('Suppression impossible : ' + (err.message || err)); } }}>Supprimer</ConfirmButton>}</span>
          <span style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn ghost" onClick={onClose}>Annuler</button>
            <button type="submit" className="btn">Enregistrer</button>
          </span>
        </div>
      </form>
    </Modal>
  );
}

// Two-step delete: first click asks, second click confirms.
export function ConfirmButton({ onConfirm, children }) {
  const [ask, setAsk] = useState(false);
  return ask
    ? <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><span className="sub">Confirmer ?</span><button type="button" className="btn danger" onClick={onConfirm}>Oui, supprimer</button><button type="button" className="btn ghost" onClick={() => setAsk(false)}>Non</button></span>
    : <button type="button" className="btn danger" onClick={() => setAsk(true)}>{children}</button>;
}

export function Head({ title, kpis = [] }) {
  return (
    <div className="head">
      <h1>{title}</h1>
      <div className="kpis">
        {kpis.map(k => <div className="kpi" key={k.label}><b>{k.value}{k.tag ? <span className="tag">{k.tag}</span> : null}</b><span>{k.label}</span></div>)}
      </div>
    </div>
  );
}

export function HBar({ label, value, max, color, text }) {
  return (
    <div className="hb" style={{ '--c': color }}>
      <span>{label}</span>
      <div className="track"><div style={{ width: `${max > 0 && value > 0 ? Math.max(2, (value / max) * 100) : 0}%` }} /></div>
      <b>{text}</b>
    </div>
  );
}

export function Empty({ title, text, action, onAction }) {
  return <div className="empty"><h2>{title}</h2><p>{text}</p>{action && <button className="btn" onClick={onAction}>{action}</button>}</div>;
}
