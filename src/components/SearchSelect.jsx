import { useId, useMemo, useRef, useState } from 'react';
import { searchOptions, typedKm } from '../lib/search.js';

// A list you can type in to search: options [{ value, label }], `all` is the label of the
// empty choice. With `custom` (n => label), a typed distance becomes a choice of its own.
// `compact`: toolbar version (rounded, no visible label, `width` in px). Without `all` there is
// no empty choice (e.g. a sort order).
export function SearchSelect({ label, value, onChange, options, all, custom, placeholder = 'Tapez pour rechercher', compact = false, width }) {
  const id = useId();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef(null);
  const n = custom ? typedKm(q) : null;
  const list = useMemo(() => [
    ...(n ? [{ value: String(n), label: custom(n) }] : []),
    ...(q.trim() || all == null ? [] : [{ value: '', label: all }]),
    ...searchOptions(options, n ? '' : q).filter(o => !n || o.value !== String(n))
  ], [options, q, n, all, custom]);
  const current = (value === '' || value == null) && all != null ? all
    : options.find(o => String(o.value) === String(value))?.label || (custom && typedKm(value) ? custom(Number(value)) : String(value));
  const pick = o => { onChange(o.value); setQ(''); setOpen(false); input.current?.blur(); };
  const key = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(a => Math.min(a + 1, list.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (open && list[active]) pick(list[active]); }
    else if (e.key === 'Escape') { setQ(''); setOpen(false); }
  };
  return (
    <div className={compact ? 'ss ss-compact' : 'rf-field ss'} style={width ? { width } : undefined}>
      {!compact && <label htmlFor={id}>{label}</label>}
      <div className="ss-box">
        <input ref={input} id={id} aria-label={compact ? label : undefined} role="combobox" aria-expanded={open} aria-controls={id + '-list'} aria-autocomplete="list"
          value={open ? q : current} placeholder={open ? current : placeholder}
          onFocus={() => { setOpen(true); setQ(''); setActive(0); }} onBlur={() => { setOpen(false); setQ(''); }}
          onChange={e => { setQ(e.target.value); setOpen(true); setActive(0); }} onKeyDown={key} />
        {all != null && value !== '' && value != null && !open && <button type="button" className="ss-x" aria-label={`Effacer ${label}`} onClick={() => onChange('')}>×</button>}
        {open && <ul className="ss-list" id={id + '-list'} role="listbox">
          {list.length ? list.map((o, i) => <li key={o.value + ':' + i} id={id + '-o' + i} role="option" aria-selected={i === active} className={String(o.value) === String(value ?? '') ? 'on' : ''}
            onMouseDown={e => { e.preventDefault(); pick(o); }} onMouseEnter={() => setActive(i)}>{o.label}</li>)
            : <li className="ss-none">Aucun résultat</li>}
        </ul>}
      </div>
    </div>
  );
}
