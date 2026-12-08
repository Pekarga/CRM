// A route set like a flight strip: departure and arrival codes in mono, joined by a short line that lands on a red dot.
export function Route({ from, to }) {
  return <span className="route" aria-label={`${from || '?'} → ${to || '?'}`}><span>{from || '?'}</span><i aria-hidden="true" /><span>{to || '?'}</span></span>;
}
