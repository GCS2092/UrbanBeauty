const TABS = [['', 'Tous'], ['femme', 'Femmes'], ['homme', 'Hommes'], ['mixte', 'Mixte']];

export default function GenderTabs({ value = '', onChange }) {
  return (
    <div className="flex gap-2 mb-4">
      {TABS.map(([v, label]) => {
        const on = String(value || '').toLowerCase() === v;
        return (
          <button
            key={v || 'all'}
            type="button"
            onClick={() => onChange(v)}
            className={`px-5 py-2 rounded-full text-sm font-medium border transition-colors ${on ? 'bg-stone-900 text-white border-stone-900' : 'border-stone-200 text-stone-600 hover:border-stone-400'}`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}