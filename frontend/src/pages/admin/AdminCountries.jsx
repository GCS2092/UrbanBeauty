import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Globe, MapPin, Plus, Trash2, Edit2, RefreshCw, Eye, EyeOff, Check, X } from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { toast } from 'sonner';

const inputCls =
  'px-3 py-2 rounded-lg border border-stone-200 text-sm outline-none focus:ring-2 focus:ring-rose-300 bg-white';

const formatFee = (fee) =>
  fee === null || fee === undefined ? 'Tarif par défaut' : `${Number(fee).toLocaleString('fr-FR')} F CFA`;

export default function AdminCountries() {
  const queryClient = useQueryClient();
  const [editingCountry, setEditingCountry] = useState(null);
  const [editingCity, setEditingCity] = useState(null);
  const [newCountry, setNewCountry] = useState({ code: '', name: '', status: 'on_request' });
  const [newCityNames, setNewCityNames] = useState({});

  const { data: catalog = [], isLoading, refetch } = useQuery({
    queryKey: ['admin-catalog'],
    queryFn: () => adminApi.getCatalog().then((r) => r.data),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin-catalog'] });
  const onError = (err) => toast.error(err.response?.data?.message || err.message || 'Erreur');

  const { mutate: createCountry } = useMutation({
    mutationFn: (data) => adminApi.createCountry(data),
    onSuccess: () => {
      toast.success('Pays ajouté');
      setNewCountry({ code: '', name: '', status: 'on_request' });
      refresh();
    },
    onError,
  });

  const { mutate: updateCountry } = useMutation({
    mutationFn: ({ id, data }) => adminApi.updateCountry(id, data),
    onSuccess: () => {
      toast.success('Pays mis à jour');
      setEditingCountry(null);
      refresh();
    },
    onError,
  });

  const { mutate: createCity } = useMutation({
    mutationFn: ({ countryId, name }) => adminApi.createCity(countryId, name),
    onSuccess: (_res, vars) => {
      toast.success('Ville ajoutée');
      setNewCityNames((prev) => ({ ...prev, [vars.countryId]: '' }));
      refresh();
    },
    onError,
  });

  const { mutate: updateCity } = useMutation({
    mutationFn: ({ id, data }) => adminApi.updateCity(id, data),
    onSuccess: () => {
      toast.success('Ville mise à jour');
      setEditingCity(null);
      refresh();
    },
    onError,
  });

  const { mutate: deleteCity } = useMutation({
    mutationFn: (id) => adminApi.deleteCity(id),
    onSuccess: () => {
      toast.success('Ville supprimée');
      refresh();
    },
    onError,
  });

  const startEditCity = (city) =>
    setEditingCity({
      id: city.id,
      name: city.name,
      etaLabel: city.etaLabel || '',
      deliveryFee: city.deliveryFee ?? '',
      description: city.description || '',
    });

  const saveCity = () => {
    const name = editingCity.name.trim();
    const fee = String(editingCity.deliveryFee).trim();
    if (!name) return toast.error('Nom de la ville requis');
    if (fee !== '' && (!Number.isFinite(Number(fee)) || Number(fee) < 0)) {
      return toast.error('Frais de livraison invalides');
    }
    updateCity({
      id: editingCity.id,
      data: {
        name,
        etaLabel: editingCity.etaLabel.trim() || null,
        description: editingCity.description.trim() || null,
        deliveryFee: fee === '' ? null : Math.round(Number(fee)),
      },
    });
  };

  const confirmDeleteCity = (city) => {
    if (window.confirm(`Supprimer la ville ${city.name} ? Pour la masquer sans la perdre, désactivez-la plutôt.`)) {
      deleteCity(city.id);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 p-4 sm:p-6 lg:p-8">
      <div className="mb-6 pl-12 lg:pl-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Globe size={16} className="text-rose-500" />
            <span className="text-xs font-semibold uppercase tracking-widest text-stone-400">Catalogue</span>
          </div>
          <h1 className="text-2xl font-bold text-stone-900">Pays et villes</h1>
          <p className="text-sm text-stone-500 mt-1">
            Destinations, délais et frais de livraison. Laissez un champ vide pour utiliser la valeur par défaut.
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-200 bg-white text-sm font-medium text-stone-600 hover:bg-stone-50 transition-colors"
        >
          <RefreshCw size={14} />
          Actualiser
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 p-4 mb-6">
        <h2 className="font-semibold text-stone-900 mb-3 flex items-center gap-2">
          <Plus size={16} className="text-rose-500" />
          Ajouter un pays
        </h2>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={newCountry.code}
            onChange={(e) => setNewCountry({ ...newCountry, code: e.target.value.toUpperCase() })}
            placeholder="Code ISO (ex : SN)"
            maxLength={2}
            className={`${inputCls} w-32`}
          />
          <input
            type="text"
            value={newCountry.name}
            onChange={(e) => setNewCountry({ ...newCountry, name: e.target.value })}
            placeholder="Nom du pays"
            className={`${inputCls} flex-1 min-w-48`}
          />
          <select
            value={newCountry.status}
            onChange={(e) => setNewCountry({ ...newCountry, status: e.target.value })}
            className={inputCls}
          >
            <option value="on_request">Sur demande</option>
            <option value="direct">Service direct</option>
          </select>
          <button
            onClick={() => createCountry(newCountry)}
            className="px-4 py-2 rounded-xl bg-rose-500 text-white text-sm font-medium hover:bg-rose-600 transition-colors"
          >
            Ajouter
          </button>
        </div>
      </div>

      {/* Info sur les seeds */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
            <Globe size={16} className="text-amber-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-amber-800 mb-1">Données initiales (Seeds)</h3>
            <p className="text-sm text-amber-700 mb-2">
              Les pays et villes affichés ci-dessous proviennent des données initiales (seeds) et des modifications manuelles.
              Vous pouvez modifier n'importe quelle donnée directement ici.
            </p>
            <p className="text-xs text-amber-600">
              💡 Pour gérer les frais de livraison par ville, utilisez la page <strong>Frais de livraison</strong> dans le menu.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {catalog.map((country) => {
          const isEditingCountry = editingCountry?.id === country.id;
          const cityName = newCityNames[country.id] || '';
          return (
            <div
              key={country.id}
              className={`bg-white rounded-2xl border border-stone-200 p-4 ${country.isActive ? '' : 'opacity-60'}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                {isEditingCountry ? (
                  <div className="flex flex-wrap gap-2 items-center">
                    <input
                      type="text"
                      value={editingCountry.name}
                      onChange={(e) => setEditingCountry({ ...editingCountry, name: e.target.value })}
                      className={inputCls}
                    />
                    <select
                      value={editingCountry.status}
                      onChange={(e) => setEditingCountry({ ...editingCountry, status: e.target.value })}
                      className={inputCls}
                    >
                      <option value="on_request">Sur demande</option>
                      <option value="direct">Service direct</option>
                    </select>
                    <button
                      onClick={() =>
                        updateCountry({
                          id: country.id,
                          data: { name: editingCountry.name.trim(), status: editingCountry.status },
                        })
                      }
                      className="px-3 py-2 rounded-lg bg-green-500 text-white text-sm"
                    >
                      Enregistrer
                    </button>
                    <button
                      onClick={() => setEditingCountry(null)}
                      className="px-3 py-2 rounded-lg border border-stone-200 text-sm"
                    >
                      Annuler
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-stone-800">{country.name}</span>
                      <span className="text-xs text-stone-400">{country.code}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          country.status === 'direct' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {country.status === 'direct' ? 'Direct' : 'Sur demande'}
                      </span>
                      {!country.isActive && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-stone-100 text-stone-500">
                          Masqué
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() =>
                          setEditingCountry({ id: country.id, name: country.name, status: country.status })
                        }
                        title="Modifier"
                        aria-label="Modifier le pays"
                        className="p-2 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-50"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => updateCountry({ id: country.id, data: { isActive: !country.isActive } })}
                        title={country.isActive ? 'Masquer ce pays' : 'Réactiver ce pays'}
                        aria-label={country.isActive ? 'Masquer ce pays' : 'Réactiver ce pays'}
                        className="p-2 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-50"
                      >
                        {country.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>
                    </div>
                  </>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-stone-100">
                <h3 className="text-sm font-medium text-stone-700 flex items-center gap-2 mb-3">
                  <MapPin size={14} className="text-rose-500" />
                  Villes ({country.cities.length})
                </h3>

                {country.cities.length > 0 && (
                  <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl">
                    {country.cities.map((city) =>
                      editingCity?.id === city.id ? (
                        <div key={city.id} className="p-3 space-y-2 bg-stone-50">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={editingCity.name}
                              onChange={(e) => setEditingCity({ ...editingCity, name: e.target.value })}
                              placeholder="Nom de la ville"
                              className={inputCls}
                            />
                            <input
                              type="text"
                              value={editingCity.etaLabel}
                              onChange={(e) => setEditingCity({ ...editingCity, etaLabel: e.target.value })}
                              placeholder="Délai (ex : 24 à 48 h)"
                              maxLength={191}
                              className={inputCls}
                            />
                            <input
                              type="number"
                              min="0"
                              inputMode="numeric"
                              value={editingCity.deliveryFee}
                              onChange={(e) => setEditingCity({ ...editingCity, deliveryFee: e.target.value })}
                              placeholder="Frais en F CFA"
                              className={inputCls}
                            />
                          </div>
                          <input
                            type="text"
                            value={editingCity.description}
                            onChange={(e) => setEditingCity({ ...editingCity, description: e.target.value })}
                            placeholder="Description (ex : Livraison locale dans la capitale)"
                            maxLength={191}
                            className={`${inputCls} w-full`}
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={saveCity}
                              className="flex items-center gap-1 px-3 py-2 rounded-lg bg-green-500 text-white text-sm"
                            >
                              <Check size={14} /> Enregistrer
                            </button>
                            <button
                              onClick={() => setEditingCity(null)}
                              className="flex items-center gap-1 px-3 py-2 rounded-lg border border-stone-200 text-sm bg-white"
                            >
                              <X size={14} /> Annuler
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          key={city.id}
                          className={`flex items-center justify-between gap-3 px-3 py-2.5 ${city.isActive ? '' : 'opacity-60'}`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-stone-800">
                              {city.name}
                              {!city.isActive && (
                                <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-medium bg-stone-100 text-stone-500">
                                  Masquée
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-stone-500">
                              {city.etaLabel || 'Délai non renseigné'} · {formatFee(city.deliveryFee)}
                            </p>
                            {city.description && (
                              <p className="text-xs text-stone-400 truncate">{city.description}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => startEditCity(city)}
                              title="Modifier"
                              aria-label={`Modifier ${city.name}`}
                              className="p-2 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-50"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => updateCity({ id: city.id, data: { isActive: !city.isActive } })}
                              title={city.isActive ? 'Masquer cette ville' : 'Réactiver cette ville'}
                              aria-label={city.isActive ? `Masquer ${city.name}` : `Réactiver ${city.name}`}
                              className="p-2 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-50"
                            >
                              {city.isActive ? <Eye size={14} /> : <EyeOff size={14} />}
                            </button>
                            <button
                              onClick={() => confirmDeleteCity(city)}
                              title="Supprimer"
                              aria-label={`Supprimer ${city.name}`}
                              className="p-2 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}

                {country.cities.length === 0 && (
                  <p className="text-xs text-stone-400 italic mb-2">Aucune ville configurée</p>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const name = cityName.trim();
                    if (!name) return;
                    createCity({ countryId: country.id, name });
                  }}
                  className="flex gap-2 mt-3"
                >
                  <input
                    type="text"
                    value={cityName}
                    onChange={(e) => setNewCityNames((prev) => ({ ...prev, [country.id]: e.target.value }))}
                    placeholder={`Ajouter une ville en ${country.name}`}
                    className={`${inputCls} flex-1`}
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-lg bg-rose-500 text-white text-sm hover:bg-rose-600 transition-colors"
                    aria-label="Ajouter la ville"
                  >
                    <Plus size={14} />
                  </button>
                </form>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}