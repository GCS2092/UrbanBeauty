import ProductCard from '../shared/ProductCard';
import CategoryBanner from './CategoryBanner';

export default function CategorySection({ category, products, loading, totalCount }) {
  if (!category || (!products || products.length === 0) && !loading) {
    return null;
  }

  return (
    <section className="mb-12 animate-fade-in-up">
      <CategoryBanner category={category} totalCount={totalCount} />

      {/* Grille de produits - carrousel sur mobile, grille sur desktop */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-stone-100 rounded-2xl aspect-square animate-pulse" />
          ))}
        </div>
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