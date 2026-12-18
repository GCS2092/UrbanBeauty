import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { productsApi } from '../../../api/products.api';
import { STORE_ID } from '../../../utils/constants';
import { getCategoryTheme } from '../../../utils/categoryTheme';
import CategorySection from '../../home/CategorySection';
import CategoryUniverses from './CategoryUniverses';

const GENDERS = [['', 'Tous'], ['femme', 'Femmes'], ['homme', 'Hommes'], ['mixte', 'Mixte']];

function Pill({ on, color, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-300 hover:shadow-md"
      style={on ? { background: color, borderColor: color, color: '#fff', transform: 'scale(1.05)' } : { borderColor: color + '55', color, backgroundColor: color + '08' }}
    >
      {children}
    </button>
  );
}

// Filtres par genre uniquement (Femmes / Hommes / Mixte)
function Toolbar({ category, gender, onGender }) {
  const color = getCategoryTheme(category).color;
  return (
    <div className="mb-3">
      <div className="flex gap-2 overflow-x-auto scrollbar-hide">
        {GENDERS.map(([v, label]) => (
          <Pill key={v || 'all'} on={gender === v} color={color} onClick={() => onGender(v)}>{label}</Pill>
        ))}
      </div>
    </div>
  );
}

function CategoryBlock({ category }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [gender, setGender] = useState('');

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

  const { data, isLoading } = useQuery({
    queryKey: ['products', 'category-block', { category: category.slug, gender, storeId: STORE_ID }],
    queryFn: () =>
      productsApi
        .getAll({ page: 1, limit: 8, category: category.slug, gender: gender || undefined, storeId: STORE_ID })
        .then((r) => r.data),
    enabled: visible,
    staleTime: 60000,
  });

  const products = data?.data || (Array.isArray(data) ? data : []);
  const loading = !visible || isLoading;

  // Categorie entierement vide (sans filtre actif) : on ne l'affiche pas
  if (visible && !isLoading && !gender && products.length === 0) return null;

  return (
    <div ref={ref} id={`cat-${category.slug}`} className="scroll-mt-24">
      <CategorySection
        category={category}
        products={products}
        loading={loading}
        totalCount={data?.total || products.length}
        toolbar={<Toolbar category={category} gender={gender} onGender={setGender} />}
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
      <CategoryUniverses categories={main} />
      {main.map((category) => (
        <CategoryBlock key={category.id} category={category} />
      ))}
    </div>
  );
}