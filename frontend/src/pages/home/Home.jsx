import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Sparkles, TrendingUp } from 'lucide-react';
import { categoriesApi } from '../../api/categories.api';
import { productsApi } from '../../api/products.api';
import { STORE_ID } from '../../utils/constants';
import CategorySection from '../../components/home/CategorySection';
import ProductCard from '../../components/shared/ProductCard';
import { useState, useEffect, useRef } from 'react';

export default function Home() {
  const [visibleSections, setVisibleSections] = useState(new Set([0])); // Section 0 visible par défaut
  const sectionRefs = useRef([]);

  // Récupérer les catégories principales actives (sans parent) avec sous-catégories
  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories', { storeId: STORE_ID }],
    queryFn: () => categoriesApi.getAll({ storeId: STORE_ID, includeChildren: 'true' }).then((r) => r.data),
  });

  // Récupérer les nouveautés (isFeatured ou récents)
  const { data: featuredProducts, isLoading: featuredLoading } = useQuery({
    queryKey: ['featured-products', { storeId: STORE_ID }],
    queryFn: () =>
      productsApi
        .getAll({
          page: 1,
          limit: 8,
          storeId: STORE_ID,
          sort: 'createdAt',
        })
        .then((r) => r.data),
  });

  // Filtrer uniquement les catégories principales (sans parent)
  const mainCategories = categories
    ?.filter((c) => c.isActive && !c.parentId)
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)) || [];

  // Pour chaque catégorie principale, récupérer les produits (de toutes ses sous-catégories incluses)
  const categorySlugs = mainCategories.flatMap(cat =>
    [cat.slug, ...(cat.children?.map(c => c.slug) || [])]
  );

  const categoryQueries = mainCategories.map((category) => ({
    queryKey: ['products', { category: category.slug, storeId: STORE_ID, limit: 8 }],
    queryFn: () =>
      productsApi
        .getAll({
          page: 1,
          limit: 8,
          category: category.slug,
          storeId: STORE_ID,
        })
        .then((r) => r.data),
  }));

  // Utiliser useQuery pour chaque catégorie (mais lazy loading)
  const productQueries = categoryQueries.map((query, index) => {
    const isVisible = visibleSections.has(index + 1); // +1 car 0 est pour featured
    return useQuery({
      ...query,
      enabled: isVisible,
    });
  });

  // Intersection Observer pour lazy loading
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = parseInt(entry.target.dataset.index);
            setVisibleSections((prev) => new Set([...prev, index]));
          }
        });
      },
      { threshold: 0.1 }
    );

    sectionRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, [mainCategories]);

  const featured = featuredProducts?.data || [];
  const hasProducts = featured.length > 0 || mainCategories.some((_, i) => productQueries[i]?.data?.data?.length > 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Hero Section */}
      <div className="mb-12 animate-fade-in">
        <h1 className="text-4xl font-bold text-stone-800 mb-2">Bienvenue sur SonShop</h1>
        <p className="text-lg text-stone-600">
          Découvrez notre univers de vêtements, chaussures, accessoires et soins
        </p>
      </div>

      {/* Section Nouveautés / Tendances */}
      {featured.length > 0 && (
        <section ref={(el) => (sectionRefs.current[0] = el)} data-index="0" className="mb-12 animate-fade-in-up">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Sparkles className="text-rose-500" size={24} />
              <h2 className="text-2xl font-bold text-stone-800">Nouveautés</h2>
            </div>
            <Link
              to="/products?sort=newest"
              className="flex items-center gap-1 text-sm font-medium text-rose-600 hover:text-rose-700 transition-colors"
            >
              Voir tout
            </Link>
          </div>

          {featuredLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="bg-stone-100 rounded-2xl aspect-square animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4">
              {featured.slice(0, 8).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Sections par catégorie principale */}
      {categoriesLoading ? (
        <div className="space-y-12">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-8 bg-stone-200 rounded mb-6 w-48" />
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4">
                {[...Array(8)].map((_, j) => (
                  <div key={j} className="bg-stone-100 rounded-2xl aspect-square" />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : mainCategories.length > 0 ? (
        <div className="space-y-12">
          {mainCategories.map((category, index) => {
            const products = productQueries[index]?.data?.data || [];
            const loading = productQueries[index]?.isLoading;
            const totalCount = productQueries[index]?.data?.total || 0;
            return (
              <div
                key={category.id}
                ref={(el) => (sectionRefs.current[index + 1] = el)}
                data-index={index + 1}
              >
                <CategorySection
                  category={category}
                  products={products}
                  loading={loading}
                  totalCount={totalCount}
                />
              </div>
            );
          })}
        </div>
      ) : !categoriesLoading && !hasProducts && (
        /* État vide */
        <div className="text-center py-16 animate-fade-in">
          <div className="bg-stone-50 rounded-2xl p-12 max-w-lg mx-auto">
            <TrendingUp className="mx-auto text-stone-400 mb-4" size={48} />
            <h2 className="text-2xl font-bold text-stone-800 mb-2">Bientôt disponible</h2>
            <p className="text-stone-600 mb-6">
              Nous préparons notre sélection de produits pour vous. Revenez bientôt !
            </p>
            <Link
              to="/products"
              className="inline-block bg-stone-900 text-white px-6 py-3 rounded-xl font-medium hover:bg-stone-800 transition-colors"
            >
              Explorer la boutique
            </Link>
          </div>
        </div>
      )}

      {/* Footer CTA */}
      <div className="mt-16 text-center animate-fade-in-up">
        <div className="bg-rose-50 rounded-2xl p-8">
          <h2 className="text-2xl font-bold text-stone-800 mb-2">Livraison rapide partout au Sénégal</h2>
          <p className="text-stone-600 mb-4">
            Commandez maintenant et recevez vos articles en quelques jours
          </p>
          <Link
            to="/products"
            className="inline-block bg-rose-500 text-white px-6 py-3 rounded-xl font-medium hover:bg-rose-600 transition-colors"
          >
            Voir tous les produits
          </Link>
        </div>
      </div>
    </div>
  );
}
