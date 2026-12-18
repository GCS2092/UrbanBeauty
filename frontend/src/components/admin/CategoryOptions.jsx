// Options de <select> groupees par categorie parent. Seules les feuilles sont selectionnables.
export default function CategoryOptions({ categories = [] }) {
  const list = categories.filter((c) => c.isActive !== false && c.isLeaf !== false || !c.parentId);
  const mains = list.filter((c) => !c.parentId);
  const kidsOf = (m) => {
    const nested = Array.isArray(m.children) ? m.children.filter((k) => k.isActive !== false) : [];
    return nested.length ? nested : categories.filter((c) => c.parentId === m.id && c.isActive !== false);
  };

  return (
    <>
      {mains.map((m) => {
        const kids = kidsOf(m);
        if (!kids.length) return <option key={m.id} value={m.id}>{m.name}</option>;
        return (
          <optgroup key={m.id} label={m.name}>
            {kids.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
          </optgroup>
        );
      })}
    </>
  );
}