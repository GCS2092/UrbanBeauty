import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ProductCard from '../shared/ProductCard';

export default function CategorySection({ category, products, loading, totalCount }) {
  if (!category || (!products || products.length === 0) && !loading) {
    return null;
  }

  const themeColor = category.themeColor || '#e11d48';

  // Convert hex to rgba for opacity
  const hexToRgba = (hex, alpha) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const gradientFrom = hexToRgba(themeColor, 0.2);
  const gradientTo = hexToRgba(themeColor, 0.1);
  const backgroundColor = hexToRgba(themeColor, 0.15);
  const backgroundColorHover = hexToRgba(themeColor, 0.25);
  const borderColor = hexToRgba(themeColor, 0.3);

  return (
    <section className="mb-12 animate-fade-in-up">
      {/* Bannière de catégorie avec thème */}
      {category.bannerUrl ? (
        <div className="relative mb-6 rounded-2xl overflow-hidden">
          <img
            src={category.bannerUrl}
            alt={category.name}
            className="w-full h-40 sm:h-52 object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6">
            <h2 className="text-white text-3xl sm:text-4xl font-bold mb-2">{category.name}</h2>
            {category.description && (
              <p className="text-white/90 text-sm sm:text-base">{category.description}</p>
            )}
          </div>
        </div>
      ) : (
        /* Header sans bannière avec thème de couleur */
        <div
          className="flex items-center justify-between mb-6 p-4 rounded-2xl"
          style={{
            background: `linear-gradient(135deg, ${gradientFrom}, ${gradientTo})`,
            border: `1px solid ${borderColor}`,
          }}
        >
          <div>
            <h2
              className="text-2xl font-bold"
              style={{ color: themeColor }}
            >
              {category.name}
            </h2>
            {category.description && (
              <p className="text-sm text-stone-600 mt-1">{category.description}</p>
            )}
          </div>
          <Link
            to={`/products?category=${category.slug}`}
            className="flex items-center gap-1 text-sm font-medium transition-colors px-4 py-2 rounded-xl"
            style={{
              color: themeColor,
              backgroundColor,
            }}
            onMouseEnter={(e) => e.target.style.backgroundColor = backgroundColorHover}
            onMouseLeave={(e) => e.target.style.backgroundColor = backgroundColor}
          >
            Voir tout {totalCount && totalCount > 0 && `(${totalCount})`}
            <ArrowRight size={16} />
          </Link>
        </div>
      )}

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
