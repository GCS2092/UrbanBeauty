import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getCategoryTheme, patternUrl } from '../../utils/categoryTheme';

// Image si bannerUrl, sinon bannière générée (dégradé + motif + emoji) selon la catégorie
export default function CategoryBanner({ category, totalCount, preview = false }) {
  const t = getCategoryTheme(category);
  const height = preview ? 'h-28' : 'h-44 sm:h-56';

  return (
    <div className={`relative rounded-2xl overflow-hidden group ${preview ? '' : 'mb-6'}`}>
      {category.bannerUrl ? (
        <img
          src={category.bannerUrl}
          alt={category.name}
          className={`w-full ${height} object-cover group-hover:scale-105 transition-transform duration-700`}
        />
      ) : (
        <div
          className={`w-full ${height} group-hover:scale-105 transition-transform duration-700`}
          style={{ background: `linear-gradient(145deg, ${t.from}, ${t.to})` }}
        >
          <div className="absolute inset-0 opacity-25" style={{ backgroundImage: patternUrl(t.pattern) }} />
          <span
            aria-hidden="true"
            className="absolute right-6 top-1/2 -translate-y-1/2 text-7xl sm:text-9xl opacity-30 group-hover:scale-110 group-hover:rotate-12 transition-all duration-500 select-none drop-shadow-lg"
          >
            {t.emoji}
          </span>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-7 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-white text-2xl sm:text-4xl lg:text-5xl font-bold truncate group-hover:translate-x-1 transition-transform duration-300">{category.name}</h2>
          {category.description && (
            <p className="text-white/90 text-sm sm:text-base mt-2 line-clamp-2 max-w-md">{category.description}</p>
          )}
        </div>
        {!preview && (
          <Link
            to={`/products?category=${category.slug}`}
            className="shrink-0 group flex items-center gap-2 text-sm font-medium px-5 py-2.5 rounded-xl bg-white/95 backdrop-blur-sm text-stone-900 hover:bg-white hover:shadow-lg hover:shadow-white/20 hover:-translate-y-0.5 transition-all duration-300"
          >
            Voir tout{totalCount > 0 && ` (${totalCount})`}
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        )}
      </div>
    </div>
  );
}