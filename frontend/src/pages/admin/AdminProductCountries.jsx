import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Globe, Lock, Package, Search, MapPin, X } from 'lucide-react';
import { geoApi } from '../../api/geo.api';
import CountryPicker from '../../components/admin/CountryPicker';
import BlockPanel from '../../components/admin/BlockPanel';
import GeoInsights from '../../components/admin/GeoInsights';
import CategoryRules from '../../components/admin/CategoryRules';

const btn = 'px-4 py-2 rounded-xl text-sm font-medium border transition-colors disabled:opacity-40';
const plain = `${btn} bg-white border-stone-200 text-stone-700 hover:bg-stone-50`;
const primary = `${btn} bg-rose-500 border-rose-500 text-white hover:bg-rose-600`;
const chip = (on) => `${btn} ${on ? 'bg-stone-900 border-stone-900 text-white' : 'bg-white border-stone-200 text-stone-600 hover:border-stone-400'}`;

export default function AdminProductCountries() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({ search: '', country: '', restricted: '', page: 1 });
  const [ids, setIds] = useState([]);
  const [codes, setCodes] = useState([]);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [detected, setDetected] = useState('');

  const overview = useQuery({ queryKey: ['geo-overview'], queryFn: geoApi.overview });
  const list = useQuery({
    queryKey: ['geo-products', filters],
    queryFn: () => geoApi.products({ ...filters, limit: 50 }),
  });

  const stats = overview.data;
  const countries = stats?.countries || [];
  const rows = list.data?.data || [];
  const allChecked = rows.length > 0 && rows.every((p) => ids.includes(p.id));
  const setFilter = (patch) => { setFilters((f) => ({ ...f, page: 1, ...patch })); setIds([]); };
  const toggle = (id) => setIds((v) => (v.includes(id) ? v.filter((i) => i !== id) : [...v, id]));

  const run = async (action, question) => {
    if (question && !window.confirm(question)) return;
    setBusy(true);
    try {
      await action();
      toast.success('Disponibilité mise à jour');
      setIds([]);
      setCodes([]);
      setEditing(null);
      ['geo-overview', 'geo-products', 'geo-product'].forEach((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const setVisible = (productIds, isActive) => run(
    () => geoApi.visibility(productIds, isActive),
    isActive ? null : 'Masquer sur la boutique, dans tous les pays ?');
  const bulk = (mode, question) => run(() => geoApi.bulk({ productIds: ids, mode, countryCodes: codes }), question);

  const testCountry = async () => {
    try {
      const d = await geoApi.detect();
      setDetected(d.country ? `Vous êtes détecté : ${d.country}` : 'Pays non détecté');
    } catch (e) {
      toast.error(e.message);
    }
  };

  const cards = [
    { label: 'Produits actifs', value: stats?.totalActive, icon: Package, restricted: '' },
    { label: 'Disponibles partout', value: stats?.everywhere, icon: Globe, restricted: 'false' },
    { label: 'Limités à des pays', value: stats?.restricted, icon: Lock, restricted: 'true' },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-5 pb-28">
      <div className="pl-12 lg:pl-0 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Disponibilité par pays</h1>
          <p className="text-sm text-stone-500 mt-1">Choisissez où chaque produit peut être vu et commandé.</p>
        </div>
        <div className="flex items-center gap-3">
          {stats && (
            <span className={`text-sm px-3 py-1 rounded-full font-medium ${stats.filterEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
              {stats.filterEnabled ? 'Filtre activé' : 'Filtre désactivé'}
            </span>
          )}
          <button type="button" className={plain} onClick={testCountry}>
            <MapPin size={14} className="inline mr-1.5" />{detected || 'Tester mon pays'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {cards.map(({ label, value, icon: Icon, restricted }) => (
          <button key={label} type="button" onClick={() => setFilter({ restricted, country: '' })}
            aria-pressed={filters.restricted === restricted && !filters.country}
            className={`text-left bg-white rounded-2xl border p-4 ${filters.restricted === restricted && !filters.country ? 'border-rose-500 ring-2 ring-rose-200' : 'border-stone-200 hover:border-stone-400'}`}>
            <Icon size={18} className="text-rose-500" />
            <div className="text-3xl font-bold text-stone-900 mt-2">{value ?? '-'}</div>
            <div className="text-sm text-stone-500">{label}</div>
          </button>
        ))}
      </div>

      <CategoryRules />

      <GeoInsights />

      <div className="relative">
        <Search size={16} className="absolute left-3 top-3 text-stone-400" />
        <input className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 bg-white text-sm outline-none focus:ring-2 focus:ring-rose-300"
          placeholder="Rechercher un produit" value={filters.search} onChange={(e) => setFilter({ search: e.target.value })} />
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className={chip(!filters.country)} onClick={() => setFilter({ country: '' })}>Tous les pays</button>
        {countries.map((c) => (
          <button key={c.code} type="button" className={chip(filters.country === c.code)}
            onClick={() => setFilter({ country: c.code, restricted: '' })}>
            {c.name} ({c.listedProducts})
          </button>
        ))}
      </div>
      {filters.country && <p className="text-sm text-stone-500">Produits explicitement limités à ce pays (hors produits disponibles partout).</p>}

      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <label className="flex items-center gap-3 px-4 py-3 bg-stone-50 border-b border-stone-200 text-sm font-medium text-stone-700">
          <input type="checkbox" className="w-4 h-4 accent-rose-500" checked={allChecked}
            onChange={() => setIds(allChecked ? [] : rows.map((p) => p.id))} />
          Tout sélectionner ({rows.length})
        </label>
        <ul className="divide-y divide-stone-100">
          {rows.map((p) => (
            <li key={p.id} className={`flex items-center gap-3 px-4 py-3 ${ids.includes(p.id) ? 'bg-rose-50' : 'hover:bg-stone-50'}`}>
              <input type="checkbox" className="w-4 h-4 accent-rose-500" aria-label={p.name}
                checked={ids.includes(p.id)} onChange={() => toggle(p.id)} />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-stone-900 truncate">
                  {p.name}
                  {!p.isActive && <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Masqué</span>}
                  {p.status === 'DRAFT' && <span className="ml-2 text-xs text-stone-400">Brouillon</span>}
                </div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {p.blocked?.length > 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-stone-900 text-white">Bloqué dans {p.blocked.length} pays</span>}
                  {p.countries.length === 0 && !p.blocked?.length && <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">Partout</span>}
                  {p.countries.map((c) => <span key={c.code} className="text-xs px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">{c.name}</span>)}
                </div>
              </div>
              <button type="button" className={plain} disabled={busy}
                onClick={() => setVisible([p.id], !p.isActive)}>{p.isActive ? 'Masquer' : 'Afficher'}</button>
              <button type="button" className={plain}
                onClick={() => setEditing({ id: p.id, name: p.name, codes: p.countries.map((c) => c.code), blocked: p.blocked || [] })}>Gérer</button>
            </li>
          ))}
        </ul>
        {list.isLoading && <p className="p-4 text-sm text-stone-400">Chargement...</p>}
        {list.isError && <p className="p-4 text-sm text-red-500">{list.error.message}</p>}
        {list.isSuccess && !rows.length && <p className="p-4 text-sm text-stone-500">Aucun produit pour ces filtres.</p>}
      </div>

      {(filters.page > 1 || rows.length === 50) && (
        <div className="flex gap-2 items-center">
          <button type="button" className={plain} disabled={filters.page === 1} onClick={() => setFilter({ page: filters.page - 1 })}>Précédent</button>
          <span className="text-sm text-stone-500">Page {filters.page}</span>
          <button type="button" className={plain} disabled={rows.length < 50} onClick={() => setFilter({ page: filters.page + 1 })}>Suivant</button>
        </div>
      )}

      {ids.length > 0 && (
        <div className="sticky bottom-3 z-10 bg-white rounded-2xl border-2 border-rose-500 shadow-xl p-4 space-y-3 max-h-[60vh] overflow-y-auto">
          <div className="flex justify-between items-center">
            <p className="font-semibold text-stone-900">{ids.length} produit(s) : choisissez les pays</p>
            <button type="button" aria-label="Annuler la sélection" onClick={() => setIds([])}><X size={18} /></button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} disabled={busy} onClick={() => setVisible(ids, false)}>Masquer</button>
            <button type="button" className={plain} disabled={busy} onClick={() => setVisible(ids, true)}>Afficher</button>
          </div>
          <BlockPanel key={ids.join()} initial={[]} busy={busy}
            onApply={(list) => run(() => geoApi.block(ids, list), 'Modifier le blocage des produits sélectionnés ?')} />
          <CountryPicker countries={countries} value={codes} onChange={setCodes} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} disabled={busy || !codes.length}
              onClick={() => bulk('set', 'Limiter les produits sélectionnés à ces pays uniquement ?')}>Limiter à ces pays</button>
            <button type="button" className={plain} disabled={busy || !codes.length} onClick={() => bulk('add')}>Ajouter ces pays</button>
            <button type="button" className={plain} disabled={busy || !codes.length}
              onClick={() => bulk('remove', 'Retirer ces pays ? Un produit sans aucun pays redevient disponible partout.')}>Retirer ces pays</button>
            <button type="button" className={plain} disabled={busy}
              onClick={() => run(async () => {
                await geoApi.bulk({ productIds: ids, mode: 'clear' });
                await geoApi.block(ids, []);
              }, 'Rendre ces produits disponibles partout ?')}>Disponible partout</button>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" className="bg-white rounded-2xl p-5 w-full max-w-md max-h-[85vh] overflow-y-auto space-y-4">
            <h2 className="text-lg font-semibold text-stone-900">{editing.name}</h2>
            <CountryPicker countries={countries} value={editing.codes} onChange={(next) => setEditing({ ...editing, codes: next })} />
            <p className="text-sm text-stone-500">
              {editing.codes.length ? `Visible uniquement dans ${editing.codes.length} pays.` : 'Aucun pays choisi : visible partout.'}
            </p>
            <BlockPanel initial={editing.blocked} busy={busy}
              onApply={(list) => run(() => geoApi.block([editing.id], list))} />
            <div className="flex justify-end gap-2">
              <button type="button" className={plain} onClick={() => setEditing(null)}>Annuler</button>
              <button type="button" className={primary} disabled={busy}
                onClick={() => run(() => geoApi.save(editing.id, editing.codes))}>Enregistrer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}