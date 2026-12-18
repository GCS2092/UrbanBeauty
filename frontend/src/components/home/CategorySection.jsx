import ProductCard from '../shared/ProductCard';
import CategoryBanner from './CategoryBanner';
import { getCategoryTheme } from '../../utils/categoryTheme';

// toolbar : contenu optionnel (onglets de sous-categories) affiche entre la banniere et les produits
export default function CategorySection({ category, products, loading, totalCount, toolbar }) {
  const empty = !products || products.length === 0;
  if (!category || (empty && !loading && !toolbar)) {
    return null;
  }

  const theme = getCategoryTheme(category);

  return (
    <section
      className="mb-16 animate-fade-in-up rounded-3xl p-4 sm:p-6 lg:p-8 shadow-sm hover:shadow-md transition-shadow duration-300"
      style={{
        background: theme.color + '0D',
        border: '1px solid ' + theme.color + '20',
      }}
    >
      <CategoryBanner category={category} totalCount={totalCount} />
      {toolbar}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4 sm:gap-5">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-stone-100/80 rounded-2xl aspect-square animate-pulse" />
          ))}
        </div>
      ) : empty ? (
        <div className="text-center py-12">
          <p className="text-sm text-stone-400">Aucun produit pour le moment.</p>
        </div>
      ) : (
        <>
          {/* Mobile: carrousel horizontal */}
          <div className="lg:hidden overflow-x-auto pb-5 -mx-4 px-4 scrollbar-hide">
            <div className="flex gap-4" style={{ width: 'max-content' }}>
              {products.slice(0, 8).map((product) => (
                <div key={product.id} className="w-36 flex-shrink-0">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>

          {/* Desktop: grille classique */}
          <div className="hidden lg:grid grid-cols-4 gap-5">
            {products.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}