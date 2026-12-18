// Categories principales ; les sous-categories s'ouvrent sous la categorie active
export default function CategoryFilterTree({ categories = [], active = '', onSelect }) {
  const cls = (on, indent) =>
    `w-full text-left py-2 rounded-lg text-sm transition-colors ${indent ? 'pl-7 pr-3' : 'px-3'} ${on ? 'bg-rose-50 text-rose-600 font-medium' : 'text-stone-600 hover:bg-stone-50'}`;

  return (
    <>
      {categories.map((cat) => {
        const kids = cat.children || [];
        const open = active === cat.slug || kids.some((k) => k.slug === active);
        return (
          <div key={cat.id}>
            <button onClick={() => onSelect(cat.slug)} className={cls(active === cat.slug, false)}>
              {cat.name}
            </button>
            {open && kids.map((k) => (
              <button key={k.id} onClick={() => onSelect(k.slug)} className={cls(active === k.slug, true)}>
                {k.name}
              </button>
            ))}
          </div>
        );
      })}
    </>
  );
}