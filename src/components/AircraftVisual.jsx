import { useRef, useState } from 'react';
import { useApp } from '../App.jsx';
import { api } from '../lib/api.js';
import { TYPE_PHOTOS } from '../lib/aircraft-photos.js';

// Fuselage length and engine style by category, for the drawing shown when no photo can be shown.
const SHAPE = {
  'Turbopropulseur': { len: 150, prop: true },
  'Jet très léger': { len: 150 }, 'Jet léger': { len: 165 }, 'Jet léger supérieur': { len: 175 },
  'Jet moyen': { len: 185 }, 'Jet moyen supérieur': { len: 195 }, 'Gros porteur': { len: 210 }, 'Long-courrier': { len: 225 }
};

function Drawing({ category }) {
  const s = SHAPE[category] || SHAPE['Jet moyen'];
  const x0 = (260 - s.len) / 2, x1 = x0 + s.len, y = 62;
  const win = Math.max(4, Math.round(s.len / 26));
  return (
    <svg viewBox="0 0 260 120" role="img" aria-label={category || 'appareil'} style={{ width: '100%', height: '100%', display: 'block' }}>
      <rect width="260" height="120" fill="#f7f7f8" />
      <path d={`M${x0 + 6} ${y} Q${x0} ${y - 6} ${x0 + 18} ${y - 12} L${x1 - 30} ${y - 12} Q${x1 - 4} ${y - 10} ${x1} ${y} Q${x1 - 6} ${y + 8} ${x1 - 30} ${y + 9} L${x0 + 22} ${y + 9} Q${x0 + 4} ${y + 6} ${x0 + 6} ${y}Z`} fill="#d0112b" />
      <path d={`M${x0 + 20} ${y - 12} L${x0 + 2} ${y - 40} L${x0 + 18} ${y - 40} L${x0 + 44} ${y - 12}Z`} fill="#a50d22" />
      <path d={`M${x0 + s.len * .42} ${y + 4} L${x0 + s.len * .58} ${y + 4} L${x0 + s.len * .46} ${y + 26} L${x0 + s.len * .38} ${y + 26}Z`} fill="#a50d22" />
      {s.prop
        ? <><rect x={x0 + s.len * .5} y={y - 4} width="16" height="7" rx="3" fill="#2a2a30" /><rect x={x0 + s.len * .5 + 15} y={y - 16} width="2" height="30" fill="#2a2a30" /></>
        : <rect x={x0 + 24} y={y - 20} width={s.len * .16} height="10" rx="5" fill="#2a2a30" />}
      {Array.from({ length: win }, (_, i) => <circle key={i} cx={x0 + s.len * .28 + i * 11} cy={y - 3} r="2.6" fill="#fff" />)}
      <path d={`M${x1 - 22} ${y - 9} Q${x1 - 8} ${y - 8} ${x1 - 5} ${y - 2} L${x1 - 22} ${y - 2}Z`} fill="#fff" opacity=".85" />
      <line x1="20" x2="240" y1="104" y2="104" stroke="#e5e5e8" strokeWidth="2" />
    </svg>
  );
}

// Resize a picked image to at most 800 px wide, as JPEG, so it stays small in the data file.
function toSmallJpeg(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const w = Math.min(800, img.width), h = Math.round(img.height * w / img.width);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

// Photo of an aircraft model: the user's own photo if added, else a real photo of the model from Wikimedia Commons
// (with its author and licence), else a drawing by category (offline, or a model without a photo).
export function AircraftVisual({ type, height = 150, editable = false }) {
  const { data, setSettings, notify } = useApp();
  const input = useRef(null);
  const [failed, setFailed] = useState(false);
  const own = type && data.settings.typePhotos?.[type.key];
  const stock = !own && !failed && type ? TYPE_PHOTOS[type.key] : null;
  const pick = async e => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const url = await toSmallJpeg(f);
      await setSettings({ typePhotos: { ...(data.settings.typePhotos || {}), [type.key]: url } });
      notify?.(`Photo enregistrée pour ${type.label}.`);
    } catch { notify?.('Image illisible.'); }
  };
  const drop = async () => {
    const next = { ...(data.settings.typePhotos || {}) };
    delete next[type.key];
    await setSettings({ typePhotos: next });
  };
  const open = (e, url) => { e.preventDefault(); e.stopPropagation(); api.openExternal(url); };
  return (
    <div className="ac-visual" style={{ height }}>
      {own ? <img src={own} alt={type.label} />
        : stock ? <img src={stock.url} alt={`${type.label} (photo du modèle)`} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
        : <Drawing category={type?.category} />}
      {stock && <div className="ac-credit" title="Photo du modèle, pas forcément l’appareil de l’opérateur">
        Photo : <a href={stock.page} onClick={e => open(e, stock.page)}>{stock.author}</a>
        {' · '}<a href={stock.licenseUrl} onClick={e => open(e, stock.licenseUrl)}>{stock.license}</a>
      </div>}
      {editable && type && <div className="ac-photo-btns">
        <button className="btn small" onClick={() => input.current.click()}>{own ? 'Changer la photo' : stock ? 'Remplacer la photo' : 'Ajouter une photo'}</button>
        {own && <button className="btn ghost small" style={{ background: '#fff' }} onClick={drop}>Retirer</button>}
        <input ref={input} type="file" accept="image/*" hidden onChange={pick} />
      </div>}
    </div>
  );
}
