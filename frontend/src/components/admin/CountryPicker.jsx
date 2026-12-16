export default function CountryPicker({ countries, value, onChange }) {
  const toggle = (code) =>
    onChange(value.includes(code) ? value.filter((c) => c !== code) : [...value, code]);

  return (
    <div className="flex flex-wrap gap-1.5">
      {countries.map((c) => (
        <button
          key={c.code}
          type="button"
          aria-pressed={value.includes(c.code)}
          onClick={() => toggle(c.code)}
          className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
            value.includes(c.code)
              ? 'bg-rose-500 text-white border-rose-500'
              : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
          }`}
        >
          {c.name}
        </button>
      ))}
    </div>
  );
}