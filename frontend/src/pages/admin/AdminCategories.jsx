import { useState, useEffect } from 'react';
import useAuthStore from '../../store/authStore';
import { ChevronUp, ChevronDown, Plus, Pencil, Trash2, Eye, EyeOff, CornerDownRight } from 'lucide-react';
import CategoryBanner from '../../components/home/CategoryBanner';
import { getCategoryTheme } from '../../utils/categoryTheme';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const EMPTY_FORM = {
  name: '', slug: '', imageUrl: '', bannerUrl: '', themeColor: '',
  description: '', parentId: '', displayOrder: 0, isActive: true,
};

function slugify(str) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const inputCls = 'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-gray-400 transition';

export default function AdminCategories() {
  const { token } = useAuthStore();
  const [tree, setTree] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null); // null | 'create' | 'edit' | 'delete'
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const api = async (path, options = {}) => {
    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    });
    if (res.status === 204) return null;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || data.errors?.[0]?.msg || 'Une erreur est survenue');
    return data;
  };

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setTree(await api('/api/categories/admin/tree'));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const total = tree.reduce((n, m) => n + 1 + (m.children?.length || 0), 0);
  const ownCount = (c) => c._count?.products || 0;
  const groupCount = (m) => ownCount(m) + (m.children || []).reduce((n, c) => n + ownCount(c), 0);

  // ── Modals ──
  const openCreate = (parentId = '') => {
    setForm({ ...EMPTY_FORM, parentId });
    setSelected(null);
    setModal('create');
  };
  const openEdit = (cat) => {
    setForm({
      name: cat.name, slug: cat.slug,
      imageUrl: cat.imageUrl || '', bannerUrl: cat.bannerUrl || '',
      themeColor: cat.themeColor || '', description: cat.description || '',
      parentId: cat.parentId || '', displayOrder: cat.displayOrder || 0,
      isActive: cat.isActive ?? true,
    });
    setSelected(cat);
    setModal('edit');
  };
  const openDelete = (cat) => { setSelected(cat); setModal('delete'); };
  const closeModal = () => { setModal(null); setSelected(null); };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
      // le slug ne suit le nom qu'a la creation (sinon les liens existants casseraient)
      ...(name === 'name' && modal === 'create' ? { slug: slugify(value) } : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...form, displayOrder: Number(form.displayOrder) || 0 };
      if (modal === 'create') {
        await api('/api/categories', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Catégorie créée');
      } else {
        await api(`/api/categories/${selected.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Catégorie modifiée');
      }
      await load();
      closeModal();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await api(`/api/categories/${selected.id}`, { method: 'DELETE' });
      await load();
      closeModal();
      showToast('Catégorie supprimée');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Actions directes ──
  const toggleActive = async (cat) => {
    try {
      await api(`/api/categories/${cat.id}`, { method: 'PUT', body: JSON.stringify({ isActive: !cat.isActive }) });
      await load();
      showToast(cat.isActive ? 'Catégorie désactivée' : 'Catégorie activée');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Echange de position puis renumerotation 1..n des freres (evite les "0 partout")
  const move = async (siblings, index, dir) => {
    const j = index + dir;
    if (j < 0 || j >= siblings.length) return;
    const next = [...siblings];
    [next[index], next[j]] = [next[j], next[index]];
    try {
      await Promise.all(
        next
          .map((c, i) => ({ c, order: i + 1 }))
          .filter(({ c, order }) => (c.displayOrder || 0) !== order)
          .map(({ c, order }) =>
            api(`/api/categories/${c.id}`, { method: 'PUT', body: JSON.stringify({ displayOrder: order }) })
          )
      );
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // ── Filtre de recherche ──
  const q = search.trim().toLowerCase();
  const match = (c) => !q || c.name.toLowerCase().includes(q) || c.slug.includes(q);
  const visible = tree
    .map((m) => {
      const kids = m.children || [];
      const kidsShown = match(m) ? kids : kids.filter(match);
      return match(m) || kidsShown.length ? { ...m, kidsShown } : null;
    })
    .filter(Boolean);

  const renderRow = (cat, siblings, index, isChild) => {
    const color = getCategoryTheme(cat).color;
    const count = isChild ? ownCount(cat) : groupCount(cat);
    return (
      <tr key={cat.id} className={`hover:bg-gray-50 transition-colors ${cat.isActive ? '' : 'opacity-60'}`}>
        <td className="px-4 py-3">
          <div className={`flex items-center gap-2 ${isChild ? 'pl-8' : ''}`}>
            {isChild && <CornerDownRight size={14} className="text-gray-300 shrink-0" />}
            <span className="w-3 h-3 rounded-full shrink-0" style={{ background: color }} />
            <span className={`text-gray-900 ${isChild ? '' : 'font-semibold'}`}>{cat.name}</span>
            {!isChild && (cat.children?.length || 0) > 0 && (
              <span className="text-xs text-gray-400">{cat.children.length} sous-cat.</span>
            )}
          </div>
        </td>
        <td className="px-4 py-3"><span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-mono">{cat.slug}</span></td>
        <td className="px-4 py-3 text-gray-600">{count}</td>
        <td className="px-4 py-3">
          <button
            onClick={() => toggleActive(cat)}
            title={cat.isActive ? 'Cliquer pour désactiver' : 'Cliquer pour activer'}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${cat.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}
          >
            {cat.isActive ? <Eye size={12} /> : <EyeOff size={12} />}
            {cat.isActive ? 'Active' : 'Inactive'}
          </button>
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center justify-end gap-1">
            <button onClick={() => move(siblings, index, -1)} disabled={index === 0} title="Monter" className="p-1.5 rounded border border-gray-200 text-gray-500 hover:bg-gray-100 disabled:opacity-30"><ChevronUp size={14} /></button>
            <button onClick={() => move(siblings, index, 1)} disabled={index === siblings.length - 1} title="Descendre" className="p-1.5 rounded border border-gray-200 text-gray-500 hover:bg-gray-100 disabled:opacity-30"><ChevronDown size={14} /></button>
            {!isChild && (
              <button onClick={() => openCreate(cat.id)} title="Ajouter une sous-catégorie" className="p-1.5 rounded border border-gray-200 text-gray-500 hover:bg-gray-100"><Plus size={14} /></button>
            )}
            <button onClick={() => openEdit(cat)} title="Modifier" className="p-1.5 rounded border border-gray-200 text-gray-500 hover:bg-gray-100"><Pencil size={14} /></button>
            <button onClick={() => openDelete(cat)} title="Supprimer" className="p-1.5 rounded border border-red-200 text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
          </div>
        </td>
      </tr>
    );
  };

  const parentOptions = tree.filter((m) => m.id !== selected?.id);
  const selectedHasKids = modal === 'edit' && (selected?.children?.length || 0) > 0;
  const delProducts = selected ? ownCount(selected) : 0;
  const delKids = selected?.children?.length || 0;
  const delBlocked = delProducts > 0 || delKids > 0;

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
      {toast && (
        <div className={`fixed top-5 right-5 z-50 px-5 py-3 rounded-lg shadow-lg text-white text-sm font-medium ${toast.type === 'error' ? 'bg-red-500' : 'bg-emerald-500'}`}>
          {toast.message}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Catégories</h1>
          <p className="text-sm text-gray-500 mt-1">{tree.length} principale{tree.length !== 1 ? 's' : ''} · {total - tree.length} sous-catégorie{total - tree.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-3">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher..." className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-44 focus:outline-none focus:ring-2 focus:ring-black/20" />
          <button onClick={() => openCreate('')} className="flex items-center gap-2 bg-black text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors">
            <Plus size={16} /> Nouvelle catégorie
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-6 text-sm">
          {error} — <button onClick={load} className="underline font-medium">Réessayer</button>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto shadow-sm">
        {loading ? (
          <div className="py-20 text-center text-gray-400">Chargement...</div>
        ) : visible.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <div className="text-4xl mb-3">🗂️</div>
            <p className="font-medium">{q ? 'Aucun résultat' : 'Aucune catégorie'}</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                <th className="px-4 py-3">Nom</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Produits</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visible.map((m) => {
                const mainIdx = tree.findIndex((x) => x.id === m.id);
                const kids = m.children || [];
                return [
                  renderRow(m, tree, mainIdx, false),
                  ...m.kidsShown.map((c) => renderRow(c, kids, kids.findIndex((x) => x.id === c.id), true)),
                ];
              })}
            </tbody>
          </table>
        )}
      </div>

      {(modal === 'create' || modal === 'edit') && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white z-10">
              <h2 className="text-lg font-semibold text-gray-900">
                {modal === 'create' ? (form.parentId ? 'Nouvelle sous-catégorie' : 'Nouvelle catégorie') : 'Modifier la catégorie'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom <span className="text-red-500">*</span></label>
                <input type="text" name="name" value={form.name} onChange={handleFormChange} required placeholder="Ex: Tenues" className={inputCls} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Slug <span className="text-red-500">*</span></label>
                <input type="text" name="slug" value={form.slug} onChange={handleFormChange} required placeholder="Ex: tenues" className={`${inputCls} font-mono`} />
                <p className="text-xs text-gray-400 mt-1">
                  {modal === 'create' ? 'Généré depuis le nom.' : 'Ne change pas avec le nom : modifier le slug casse les anciens liens.'}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie parent</label>
                <select name="parentId" value={form.parentId} onChange={handleFormChange} disabled={selectedHasKids} className={inputCls}>
                  <option value="">Aucune (catégorie principale)</option>
                  {parentOptions.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
                <p className="text-xs text-gray-400 mt-1">
                  {selectedHasKids ? 'Cette catégorie a des sous-catégories : elle ne peut pas devenir une sous-catégorie.' : 'Choisissez un parent pour en faire une sous-catégorie (2 niveaux maximum).'}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea name="description" value={form.description} onChange={handleFormChange} rows={2} placeholder="Affichée sur la bannière" className={inputCls} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ordre d'affichage</label>
                  <input type="number" name="displayOrder" value={form.displayOrder} onChange={handleFormChange} min="0" className={inputCls} />
                  <p className="text-xs text-gray-400 mt-1">Ou utilisez les flèches de la liste</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Couleur thème</label>
                  <div className="flex gap-2">
                    <input type="color" value={/^#[0-9a-f]{6}$/i.test(form.themeColor) ? form.themeColor : '#e11d48'} onChange={(e) => setForm((p) => ({ ...p, themeColor: e.target.value }))} className="w-12 h-10 rounded border border-gray-200 cursor-pointer" />
                    <input type="text" name="themeColor" value={form.themeColor} onChange={handleFormChange} placeholder="#e11d48" className={`${inputCls} font-mono`} />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL de l'icône (petite)</label>
                <input type="url" name="imageUrl" value={form.imageUrl} onChange={handleFormChange} placeholder="https://..." className={inputCls} />
                {form.imageUrl && <img src={form.imageUrl} alt="" className="mt-2 h-12 w-12 rounded-lg object-cover border border-gray-200" onError={(e) => { e.target.style.display = 'none'; }} />}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL de la bannière (optionnelle)</label>
                <input type="url" name="bannerUrl" value={form.bannerUrl} onChange={handleFormChange} placeholder="https://..." className={inputCls} />
                {form.bannerUrl ? (
                  <img src={form.bannerUrl} alt="" className="mt-2 h-24 w-full rounded-lg object-cover border border-gray-200" onError={(e) => { e.target.style.display = 'none'; }} />
                ) : (
                  <div className="mt-2">
                    <CategoryBanner preview category={{ name: form.name || 'Aperçu', slug: form.slug, themeColor: form.themeColor, description: form.description }} />
                  </div>
                )}
                <p className="text-xs text-gray-400 mt-1">Vide = bannière générée automatiquement (aperçu ci-dessus). Image conseillée : 1200x300px.</p>
              </div>
              <div className="flex items-center justify-between py-2">
                <label className="text-sm font-medium text-gray-700">Catégorie active</label>
                <button type="button" onClick={() => setForm((p) => ({ ...p, isActive: !p.isActive }))} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.isActive ? 'bg-emerald-500' : 'bg-gray-200'}`}>
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${form.isActive ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeModal} className="flex-1 border border-gray-200 text-gray-700 rounded-lg py-2 text-sm font-medium hover:bg-gray-50">Annuler</button>
                <button type="submit" disabled={submitting} className="flex-1 bg-black text-white rounded-lg py-2 text-sm font-medium hover:bg-gray-800 disabled:opacity-60">
                  {submitting ? 'En cours...' : modal === 'create' ? 'Créer' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal === 'delete' && selected && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 text-center">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><span className="text-2xl">🗑️</span></div>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Supprimer « {selected.name} » ?</h2>
            {delBlocked ? (
              <p className="text-sm text-amber-700 bg-amber-50 rounded-lg p-3 mb-6 text-left">
                Suppression impossible :
                {delKids > 0 && <><br />• {delKids} sous-catégorie(s) à déplacer ou supprimer d'abord</>}
                {delProducts > 0 && <><br />• {delProducts} produit(s) à déplacer. Vous pouvez aussi désactiver la catégorie.</>}
              </p>
            ) : (
              <p className="text-sm text-gray-500 mb-6">Cette action est irréversible.</p>
            )}
            <div className="flex gap-3">
              <button onClick={closeModal} className="flex-1 border border-gray-200 text-gray-700 rounded-lg py-2 text-sm font-medium hover:bg-gray-50">Annuler</button>
              {!delBlocked && (
                <button onClick={handleDelete} disabled={submitting} className="flex-1 bg-red-500 text-white rounded-lg py-2 text-sm font-medium hover:bg-red-600 disabled:opacity-60">
                  {submitting ? 'Suppression...' : 'Supprimer'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}