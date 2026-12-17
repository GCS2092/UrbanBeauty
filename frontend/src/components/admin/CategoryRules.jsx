import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '../../api/axios';
import BlockPanel from './BlockPanel';

export default function CategoryRules() {
  const queryClient = useQueryClient();
  const [id, setId] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useQuery({
    queryKey: ['geo-categories'],
    queryFn: () => api.get('/api/admin/geo/categories').then((r) => r.data),
  });
  const categories = list.data || [];
  const selected = categories.find((c) => c.id === id);

  const apply = async (countryCodes) => {
    if (!window.confirm(`Modifier la règle de la catégorie ${selected.name} ?`)) return;
    setBusy(true);
    try {
      await api.put(`/api/admin/geo/categories/${id}`, { countryCodes });
      toast.success('Règle enregistrée');
      queryClient.invalidateQueries({ queryKey: ['geo-categories'] });
      queryClient.invalidateQueries({ queryKey: ['geo-products'] });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3">
      <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-stone-900">
        Règle par catégorie
        <select className="px-3 py-2 rounded-lg border border-stone-200 bg-white" value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Choisir une catégorie</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.count} produits{c.codes.length ? `, bloquée dans ${c.codes.length} pays` : ''})
            </option>
          ))}
        </select>
      </label>
      {list.isError && <p className="text-sm text-red-500">{list.error.message}</p>}
      {selected && <BlockPanel key={id + selected.codes.join()} initial={selected.codes} busy={busy} onApply={apply} />}
    </div>
  );
}