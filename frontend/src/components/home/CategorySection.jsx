import ProductCard from '../shared/ProductCard';
import CategoryBanner from './CategoryBanner';
import { getCategoryTheme } from '../../utils/categoryTheme';

// toolbar : contenu optionnel (onglets de sous-categories) affiche entre la banniere et les produits
export default function CategorySection({ category, products, loading, totalCount, toolbar }) {
  const empty = !products || products.length === 0;
  if (!category || (empty && !loading && !toolbar)) {
    return null;
  }

  return (
    <section
      className="mb-12 animate-fade-in-up rounded-3xl p-3 sm:p-5"
      style={{
        background: getCategoryTheme(category).color + '12',
        border: '1px solid ' + getCategoryTheme(category).color + '28',
      }}
    >
      <CategoryBanner category={category} totalCount={totalCount} />
      {toolbar}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-stone-100 rounded-2xl aspect-square animate-pulse" />
          ))}
        </div>
      ) : empty ? (
        <p className="text-center text-sm text-stone-400 py-10">Aucun produit pour le moment.</p>
      ) : (
        <>
          {/* Mobile: carrousel horizontal */}
          <div className="lg:hidden overflow-x-auto pb-4 -mx-4 px-4 scrollbar-hide">
            <div className="flex gap-4" style={{ width: 'max-content' }}>
              {products.slice(0, 8).map((product) => (
                <div key={product.id} className="w-36 flex-shrink-0">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>

          {/* Desktop: grille classique */}
          <div className="hidden lg:grid grid-cols-4 gap-4">
            {products.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}