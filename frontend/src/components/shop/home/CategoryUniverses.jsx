import { getCategoryTheme, patternUrl } from '../../../utils/categoryTheme';

// Grille de tuiles : une par categorie principale, clic = defilement vers sa section
export default function CategoryUniverses({ categories = [] }) {
  if (categories.length < 2) return null;

  const go = (slug) => (e) => {
    e.preventDefault();
    document.getElementById(`cat-${slug}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="mb-16">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-stone-800">Nos univers</h2>
          <p className="text-sm text-stone-500 mt-1">Choisissez votre style</p>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {categories.map((cat) => {
          const t = getCategoryTheme(cat);
          const subs = (cat.children || []).slice(0, 3).map((c) => c.name).join(' · ');
          return (
            <a
              key={cat.id}
              href={`#cat-${cat.slug}`}
              onClick={go(cat.slug)}
              className="group relative overflow-hidden rounded-3xl h-36 sm:h-44 shadow-md hover:shadow-2xl hover:-translate-y-1 transition-all duration-500"
              style={{ background: `linear-gradient(145deg, ${t.from}, ${t.to})` }}
            >
              {/* Overlay de pattern */}
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: patternUrl(t.pattern) }} />

              {/* Glow effect au hover */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

              {/* Emoji décoratif */}
              <span
                aria-hidden="true"
                className="absolute -right-2 -top-2 text-7xl sm:text-8xl opacity-30 group-hover:scale-125 group-hover:opacity-50 group-hover:-rotate-12 transition-all duration-500 select-none drop-shadow-lg"
              >
                {t.emoji}
              </span>

              {/* Contenu */}
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/70 via-black/40 to-transparent">
                <p className="text-white font-bold text-base sm:text-lg leading-tight truncate mb-1 group-hover:translate-x-1 transition-transform">
                  {cat.name}
                </p>
                {subs && (
                  <p className="text-white/90 text-xs truncate opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-100">
                    {subs}
                  </p>
                )}
              </div>

              {/* Bordure brillante au hover */}
              <div className="absolute inset-0 rounded-3xl ring-2 ring-white/0 group-hover:ring-white/30 transition-all duration-500" />
            </a>
          );
        })}
      </div>
    </div>
  );
}