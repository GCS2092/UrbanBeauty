import { useQuery } from '@tanstack/react-query';
import { geoApi } from '../../api/geo.api';
import useAuthStore from '../../store/authStore';
import CountryPicker from './CountryPicker';

// value reste vide (null/undefined) tant que l'admin ne touche pas aux pays
function Field({ productId, value, onChange }) {
  const overview = useQuery({ queryKey: ['geo-overview'], queryFn: geoApi.overview });
  const current = useQuery({
    queryKey: ['geo-product', productId],
    queryFn: () => geoApi.product(productId),
    enabled: !!productId,
    gcTime: 0,
  });

  if (overview.isError || current.isError) {
    return <p className="text-xs text-red-500">Pays indisponibles : ils ne seront pas modifiés.</p>;
  }
  if (overview.isLoading || (productId && current.isLoading)) {
    return <p className="text-xs text-stone-400">Chargement des pays...</p>;
  }
  const selected = value ?? current.data?.countries.map((c) => c.code) ?? [];

  return (
    <div className="rounded-xl border border-stone-200 p-3 space-y-2">
      <p className="text-sm font-medium text-stone-700">Pays où le produit est disponible</p>
      <CountryPicker countries={overview.data.countries} value={selected} onChange={onChange} />
      <p className="text-xs text-stone-500">
        {selected.length === 0 ? 'Aucun pays choisi : disponible partout.' : `Limité à ${selected.length} pays.`}
      </p>
    </div>
  );
}

export default function ProductCountryField(props) {
  const role = useAuthStore((s) => s.user?.role);
  return role === 'ADMIN' ? <Field {...props} /> : null;
}

export async function saveCountries(res, productId, codes, showToast) {
  if (!Array.isArray(codes)) return;
  try {
    let id = productId;
    if (!id) {
      const body = await res.json();
      id = body?.id || body?.data?.id || body?.product?.id;
    }
    if (!id) throw new Error('identifiant introuvable');
    await geoApi.save(id, codes);
  } catch (e) {
    showToast(`Produit enregistré, mais pas ses pays : ${e.message}`, 'error');
  }
}