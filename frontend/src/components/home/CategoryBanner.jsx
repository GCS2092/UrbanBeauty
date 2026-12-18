import { getCategoryTheme, patternUrl } from '../../utils/categoryTheme';

export default function CategoryBanner({ category }) {
  const t = getCategoryTheme(category);

  return (
    <div className="relative mb-6 rounded-2xl overflow-hidden">
      {category.bannerUrl ? (
        <img
          src={category.bannerUrl}
          alt={category.name}
          className="w-full h-40 sm:h-52 object-cover"
        />
      ) : (
        <div
          className="w-full h-40 sm:h-52"
          style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}
        >
          <div
            className="absolute inset-0"
            style={{ backgroundImage: patternUrl(t.pattern) }}
          />
          <span className="absolute right-6 top-1/2 -translate-y-1/2 text-7xl sm:text-8xl opacity-30 select-none">
            {t.emoji}
          </span>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
      <h2 className="absolute bottom-4 left-4 text-white text-2xl sm:text-3xl font-bold">
        {category.name}
      </h2>
    </div>
  );
}