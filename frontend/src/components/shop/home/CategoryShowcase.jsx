import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { productsApi } from '../../../api/products.api';
import { STORE_ID } from '../../../utils/constants';
import { getCategoryTheme } from '../../../utils/categoryTheme';
import CategorySection from '../../home/CategorySection';
import CategoryUniverses from './CategoryUniverses';

// Onglets : "Tout" (categorie + sous-categories) ou une seule sous-categorie, sans melange
function Tabs({ category, active, onChange }) {
  const color = getCategoryTheme(category).color;
  const items = [{ slug: null, name: 'Tout' }, ...(category.children || [])];
  return (
    <div className="flex gap-2 overflow-x-auto pb-3 mb-3 scrollbar-hide">
      {items.map((it) => {
        const on = (it.slug || null) === active;
        return (
          <button
            key={it.slug || 'all'}
            type="button"
            onClick={() => onChange(it.slug || null)}
            className="shrink-0 px-4 py-1.5 rounded-full text-sm font-medium border transition-colors"
            style={on ? { background: color, borderColor: color, color: '#fff' } : { borderColor: color + '55', color }}
          >
            {it.name}
          </button>
        );
      })}
    </div>
  );
}

function CategoryBlock({ category }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); return undefined; }
    const io = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); io.disconnect(); } },
      { rootMargin: '300px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  const slug = active || category.slug;
  const { data, isLoading } = useQuery({
    queryKey: ['products', 'category-block', { category: slug, storeId: STORE_ID }],
    queryFn: () =>
      productsApi.getAll({ page: 1, limit: 8, category: slug, storeId: STORE_ID }).then((r) => r.data),
    enabled: visible,
    staleTime: 60000,
  });

  const products = data?.data || (Array.isArray(data) ? data : []);
  const loading = !visible || isLoading;

  // Categorie entierement vide : on ne l'affiche pas
  if (visible && !isLoading && active === null && products.length === 0) return null;

  const hasChildren = (category.children || []).length > 0;
  return (
    <div ref={ref} id={`cat-${category.slug}`} className="scroll-mt-24">
      <CategorySection
        category={category}
        products={products}
        loading={loading}
        totalCount={data?.total || products.length}
        toolbar={hasChildren ? <Tabs category={category} active={active} onChange={setActive} /> : null}
      />
    </div>
  );
}

export default function CategoryShowcase({ categories = [] }) {
  const main = categories
    .filter((c) => c.isActive !== false && !c.parentId)
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
  if (!main.length) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
      <CategoryUniverses categories={main} />
      {main.map((category) => (
        <CategoryBlock key={category.id} category={category} />
      ))}
    </div>
  );
}