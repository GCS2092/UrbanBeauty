import { getCategoryTheme, patternUrl } from '../../../utils/categoryTheme';

// Grille de tuiles : une par categorie principale, clic = defilement vers sa section
export default function CategoryUniverses({ categories = [] }) {
  if (categories.length < 2) return null;

  const go = (slug) => (e) => {
    e.preventDefault();
    document.getElementById(`cat-${slug}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="mb-12">
      <h2 className="text-2xl font-bold text-stone-800 mb-1">Nos univers</h2>
      <p className="text-sm text-stone-500 mb-5">Choisissez votre style</p>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {categories.map((cat) => {
          const t = getCategoryTheme(cat);
          const subs = (cat.children || []).slice(0, 3).map((c) => c.name).join(' · ');
          return (
            <a
              key={cat.id}
              href={`#cat-${cat.slug}`}
              onClick={go(cat.slug)}
              className="group relative overflow-hidden rounded-2xl h-32 sm:h-40 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all"
              style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}
            >
              <div className="absolute inset-0" style={{ backgroundImage: patternUrl(t.pattern) }} />
              <span aria-hidden="true" className="absolute -right-1 -top-1 text-6xl sm:text-7xl opacity-40 group-hover:scale-110 group-hover:opacity-60 transition-all select-none">
                {t.emoji}
              </span>
              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/50 to-transparent">
                <p className="text-white font-bold text-base sm:text-lg leading-tight truncate">{cat.name}</p>
                {subs && <p className="text-white/80 text-[11px] truncate">{subs}</p>}
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}