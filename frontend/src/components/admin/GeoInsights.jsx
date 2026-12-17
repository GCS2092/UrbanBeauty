import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../api/axios';

const CODES = ['SN', 'CI', 'ML', 'GN', 'FR', 'BE', 'CH', 'GB', 'ES', 'IT', 'DE', 'US', 'CA'];
const names = new Intl.DisplayNames(['fr'], { type: 'region' });

export default function GeoInsights() {
  const [country, setCountry] = useState('SN');
  const [view, setView] = useState('');
  const report = useQuery({
    queryKey: ['geo-products', 'report', country],
    queryFn: () => api.get('/api/admin/geo/report', { params: { country } }).then((r) => r.data),
  });
  const all = report.data || [];
  const views = {
    visible: { label: 'Visibles', rows: all.filter((p) => !p.reason) },
    invisible: { label: 'Invisibles', rows: all.filter((p) => p.reason) },
    hidden: { label: 'Masqués', rows: all.filter((p) => !p.isActive) },
    blocked: { label: 'Bloqués (au moins un pays)', rows: all.filter((p) => p.blocked.length) },
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3">
      <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-stone-900">
        Aperçu pour un client de
        <select className="px-3 py-2 rounded-lg border border-stone-200 bg-white" value={country}
          onChange={(e) => setCountry(e.target.value)}>
          {CODES.map((c) => <option key={c} value={c}>{names.of(c)}</option>)}
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        {Object.entries(views).map(([key, v]) => (
          <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(view === key ? '' : key)}
            className={`px-3 py-2 rounded-xl text-sm border ${view === key ? 'bg-stone-900 text-white border-stone-900' : 'border-stone-200 text-stone-700'}`}>
            {v.label} ({v.rows.length})
          </button>
        ))}
      </div>
      {report.isError && <p className="text-sm text-red-500">{report.error.message}</p>}
      {view && (
        <ul className="max-h-60 overflow-y-auto divide-y divide-stone-100 text-sm">
          {views[view].rows.map((p) => (
            <li key={p.id} className="py-2 flex justify-between gap-3">
              <span className="text-stone-900">{p.name}</span>
              <span className="text-stone-500">{p.reason || 'Visible'}</span>
            </li>
          ))}
          {!views[view].rows.length && <li className="py-2 text-stone-500">Aucun produit.</li>}
        </ul>
      )}
    </div>
  );
}