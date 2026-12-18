import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getCategoryTheme, patternUrl } from '../../utils/categoryTheme';

// Image si bannerUrl, sinon bannière générée (dégradé + motif + emoji) selon la catégorie
export default function CategoryBanner({ category, totalCount, preview = false }) {
  const t = getCategoryTheme(category);
  const height = preview ? 'h-28' : 'h-40 sm:h-52';

  return (
    <div className={`relative rounded-2xl overflow-hidden ${preview ? '' : 'mb-6'}`}>
      {category.bannerUrl ? (
        <img
          src={category.bannerUrl}
          alt={category.name}
          className={`w-full ${height} object-cover`}
        />
      ) : (
        <div
          className={`w-full ${height}`}
          style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}
        >
          <div className="absolute inset-0" style={{ backgroundImage: patternUrl(t.pattern) }} />
          <span
            aria-hidden="true"
            className="absolute right-6 top-1/2 -translate-y-1/2 text-7xl sm:text-8xl opacity-30 select-none"
          >
            {t.emoji}
          </span>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-white text-2xl sm:text-4xl font-bold truncate">{category.name}</h2>
          {category.description && (
            <p className="text-white/90 text-sm sm:text-base mt-1 line-clamp-2">{category.description}</p>
          )}
        </div>
        {!preview && (
          <Link
            to={`/products?category=${category.slug}`}
            className="shrink-0 flex items-center gap-1 text-sm font-medium px-4 py-2 rounded-xl bg-white/90 text-stone-900 hover:bg-white transition-colors"
          >
            Voir tout{totalCount > 0 && ` (${totalCount})`}
            <ArrowRight size={16} />
          </Link>
        )}
      </div>
    </div>
  );
}