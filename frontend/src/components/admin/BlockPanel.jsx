import { useState } from 'react';
import CountryPicker from './CountryPicker';

const EUROPE = 'AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA'.split(' ');
const OTHERS = ['US', 'CA', 'BR', 'CN', 'IN', 'AE', 'SA'];
const names = new Intl.DisplayNames(['fr'], { type: 'region' });
const btn = 'px-3 py-2 rounded-xl text-sm border border-stone-200 bg-white text-stone-700 disabled:opacity-40';

export default function BlockPanel({ initial, busy, onApply }) {
  const [codes, setCodes] = useState(initial);
  const all = [...new Set([...EUROPE, ...OTHERS, ...initial])].map((code) => ({ code, name: names.of(code) }));

  return (
    <div className="rounded-xl border border-stone-200 p-3 space-y-2">
      <p className="text-sm font-semibold text-stone-900">Bloquer dans des pays (visible partout ailleurs)</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={() => setCodes([...new Set([...codes, ...EUROPE])])}>Toute l’Europe</button>
        <button type="button" className={btn} onClick={() => setCodes([])}>Vider le choix</button>
      </div>
      <div className="max-h-32 overflow-y-auto">
        <CountryPicker countries={all} value={codes} onChange={setCodes} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btn} !bg-stone-900 !text-white`} disabled={busy || !codes.length}
          onClick={() => onApply(codes)}>Bloquer ces pays ({codes.length})</button>
        <button type="button" className={btn} disabled={busy} onClick={() => onApply([])}>Tout débloquer</button>
      </div>
    </div>
  );
}