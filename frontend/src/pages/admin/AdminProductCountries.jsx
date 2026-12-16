import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { geoApi } from '../../api/geo.api';
import CountryPicker from '../../components/admin/CountryPicker';

const inputCls = 'px-3 py-2 rounded-lg border border-stone-200 text-sm bg-white outline-none focus:ring-2 focus:ring-rose-300';
const btnCls = 'px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm text-stone-700 hover:bg-stone-50 disabled:opacity-40';

export default function AdminProductCountries() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({ search: '', country: '', restricted: '', page: 1 });
  const [ids, setIds] = useState([]);
  const [codes, setCodes] = useState([]);
  const [busy, setBusy] = useState(false);
  const [detected, setDetected] = useState('');

  const overview = useQuery({ queryKey: ['geo-overview'], queryFn: geoApi.overview });
  const list = useQuery({
    queryKey: ['geo-products', filters],
    queryFn: () => geoApi.products({ ...filters, limit: 20 }),
  });

  const rows = list.data?.data || [];
  const countries = overview.data?.countries || [];
  const setFilter = (patch) => { setFilters((f) => ({ ...f, page: 1, ...patch })); setIds([]); };
  const allChecked = rows.length > 0 && rows.every((p) => ids.includes(p.id));

  const apply = async (mode, question) => {
    if (question && !window.confirm(question)) return;
    setBusy(true);
    try {
      const result = await geoApi.bulk({ productIds: ids, mode, countryCodes: codes });
      toast.success(`${result.updated} produit(s) mis à jour`);
      setIds([]);
      queryClient.invalidateQueries({ queryKey: ['geo-overview'] });
      queryClient.invalidateQueries({ queryKey: ['geo-products'] });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const testCountry = async () => {
    try {
      const d = await geoApi.detect();
      setDetected(d.country ? `Pays détecté : ${d.country} (${d.source})` : 'Pays non détecté');
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4">
      <div className="pl-12 lg:pl-0">
        <h1 className="text-2xl font-bold text-stone-900">Disponibilité par pays</h1>
        <p className="text-sm text-stone-500 mt-1">Un produit sans pays est disponible partout.</p>
      </div>

      {overview.data && (
        <div className="bg-white rounded-2xl border border-stone-200 p-4 text-sm text-stone-600 space-y-2">
          <p>
            Filtrage {overview.data.filterEnabled ? 'activé' : 'désactivé'}. Produits actifs : {overview.data.totalActive},
            dont {overview.data.restricted} limités à certains pays.
          </p>
          <p>{countries.filter((c) => c.listedProducts > 0).map((c) => `${c.name} : ${c.listedProducts}`).join(', ')}</p>
          <button type="button" className={btnCls} onClick={testCountry}>Tester mon pays détecté</button>
          {detected && <span className="ml-3">{detected}</span>}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <input className={`${inputCls} flex-1 min-w-48`} placeholder="Rechercher un produit"
          value={filters.search} onChange={(e) => setFilter({ search: e.target.value })} />
        <select className={inputCls} value={filters.country} onChange={(e) => setFilter({ country: e.target.value })}>
          <option value="">Tous les pays</option>
          {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
        <select className={inputCls} value={filters.restricted} onChange={(e) => setFilter({ restricted: e.target.value })}>
          <option value="">Tous les produits</option>
          <option value="true">Limités</option>
          <option value="false">Disponibles partout</option>
        </select>
      </div>

      {ids.length > 0 && (
        <div className="bg-white rounded-2xl border border-rose-200 p-4 space-y-3">
          <p className="text-sm font-medium text-stone-900">{ids.length} produit(s) sélectionné(s)</p>
          <CountryPicker countries={countries} value={codes} onChange={setCodes} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnCls} disabled={busy || !codes.length}
              onClick={() => apply('set', 'Remplacer les pays des produits sélectionnés ?')}>Remplacer</button>
            <button type="button" className={btnCls} disabled={busy || !codes.length} onClick={() => apply('add')}>Ajouter</button>
            <button type="button" className={btnCls} disabled={busy || !codes.length}
              onClick={() => apply('remove', 'Retirer ces pays ? Un produit sans aucun pays redevient disponible partout.')}>Retirer</button>
            <button type="button" className={btnCls} disabled={busy}
              onClick={() => apply('clear', 'Rendre ces produits disponibles partout ?')}>Disponible partout</button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-stone-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-stone-500 border-b border-stone-100">
            <tr>
              <th className="p-3 w-10">
                <input type="checkbox" aria-label="Tout sélectionner" checked={allChecked}
                  onChange={() => setIds(allChecked ? [] : rows.map((p) => p.id))} />
              </th>
              <th className="p-3">Produit</th>
              <th className="p-3">Pays</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="p-3">
                  <input type="checkbox" aria-label={p.name} checked={ids.includes(p.id)}
                    onChange={() => setIds(ids.includes(p.id) ? ids.filter((i) => i !== p.id) : [...ids, p.id])} />
                </td>
                <td className="p-3 font-medium text-stone-900">{p.name}</td>
                <td className="p-3 text-stone-600">{p.countries.map((c) => c.name).join(', ') || 'Partout'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.isLoading && <p className="p-4 text-sm text-stone-400">Chargement...</p>}
        {list.isError && <p className="p-4 text-sm text-red-500">{list.error.message}</p>}
        {list.isSuccess && !rows.length && <p className="p-4 text-sm text-stone-400">Aucun produit pour ces filtres.</p>}
      </div>

      <div className="flex gap-2 items-center">
        <button type="button" className={btnCls} disabled={filters.page === 1}
          onClick={() => setFilter({ page: filters.page - 1 })}>Précédent</button>
        <span className="text-sm text-stone-500">Page {filters.page}</span>
        <button type="button" className={btnCls} disabled={rows.length < 20}
          onClick={() => setFilter({ page: filters.page + 1 })}>Suivant</button>
      </div>
    </div>
  );
}