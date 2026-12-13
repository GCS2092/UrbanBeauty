import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Truck, Plus, Edit2, Trash2, RefreshCw, Save, DollarSign, Clock, Globe } from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { toast } from 'sonner';

const inputCls =
  'px-3 py-2 rounded-lg border border-stone-200 text-sm outline-none focus:ring-2 focus:ring-rose-300 bg-white';

const formatFee = (fee) =>
  fee === null || fee === undefined ? 'Défaut' : `${Number(fee).toLocaleString('fr-FR')} F CFA`;

export default function AdminShipping() {
  const queryClient = useQueryClient();
  const [editingCity, setEditingCity] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCity, setNewCity] = useState({ countryId: '', name: '', deliveryFee: '', etaLabel: '', description: '' });

  const { data: catalog = [], isLoading, refetch } = useQuery({
    queryKey: ['admin-catalog'],
    queryFn: () => adminApi.getCatalog().then((r) => r.data),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin-catalog'] });
  const onError = (err) => toast.error(err.response?.data?.message || err.message || 'Erreur');

  const { mutate: createCity } = useMutation({
    mutationFn: ({ countryId, name, deliveryFee, etaLabel, description }) =>
      adminApi.createCity(countryId, name, deliveryFee, etaLabel, description),
    onSuccess: () => {
      toast.success('Ville ajoutée');
      setNewCity({ countryId: '', name: '', deliveryFee: '', etaLabel: '', description: '' });
      setShowAddForm(false);
      refresh();
    },
    onError,
  });

  const { mutate: updateCity } = useMutation({
    mutationFn: ({ id, data }) => adminApi.updateCity(id, data),
    onSuccess: () => {
      toast.success('Frais de livraison mis à jour');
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

  const handleAddCity = (e) => {
    e.preventDefault();
    const { countryId, name, deliveryFee, etaLabel, description } = newCity;
    if (!countryId || !name.trim()) {
      return toast.error('Veuillez sélectionner un pays et entrer un nom de ville');
    }
    createCity({
      countryId,
      name: name.trim(),
      deliveryFee: deliveryFee ? Math.round(Number(deliveryFee)) : null,
      etaLabel: etaLabel.trim() || null,
      description: description.trim() || null,
    });
  };

  const confirmDeleteCity = (city) => {
    if (window.confirm(`Supprimer la ville ${city.name} ? Cette action est irréversible.`)) {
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

  // Filtrer pour n'afficher que les pays avec villes actives
  const countriesWithCities = catalog.filter((c) => c.cities.length > 0);

  return (
    <div className="min-h-screen bg-stone-50 p-4 sm:p-6 lg:p-8">
      <div className="mb-6 pl-12 lg:pl-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Truck size={16} className="text-rose-500" />
            <span className="text-xs font-semibold uppercase tracking-widest text-stone-400">Livraison</span>
          </div>
          <h1 className="text-2xl font-bold text-stone-900">Frais de livraison</h1>
          <p className="text-sm text-stone-500 mt-1">
            Gérez les frais de livraison par ville et les délais estimés.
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

      {/* Formulaire d'ajout */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-stone-900 flex items-center gap-2">
            <Plus size={16} className="text-rose-500" />
            Ajouter une ville avec frais de livraison
          </h2>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="text-sm text-rose-500 hover:text-rose-600 font-medium"
          >
            {showAddForm ? 'Masquer' : 'Afficher'}
          </button>
        </div>

        {showAddForm && (
          <form onSubmit={handleAddCity} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Pays</label>
                <select
                  value={newCity.countryId}
                  onChange={(e) => setNewCity({ ...newCity, countryId: e.target.value })}
                  className={inputCls}
                  required
                >
                  <option value="">Sélectionner un pays</option>
                  {catalog.map((country) => (
                    <option key={country.id} value={country.id}>
                      {country.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Nom de la ville</label>
                <input
                  type="text"
                  value={newCity.name}
                  onChange={(e) => setNewCity({ ...newCity, name: e.target.value })}
                  placeholder="Ex: Dakar"
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Frais de livraison (F CFA)</label>
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={newCity.deliveryFee}
                  onChange={(e) => setNewCity({ ...newCity, deliveryFee: e.target.value })}
                  placeholder="Ex: 1500"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Délai estimé</label>
                <input
                  type="text"
                  value={newCity.etaLabel}
                  onChange={(e) => setNewCity({ ...newCity, etaLabel: e.target.value })}
                  placeholder="Ex: 24 à 48 h"
                  maxLength={191}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Description</label>
              <input
                type="text"
                value={newCity.description}
                onChange={(e) => setNewCity({ ...newCity, description: e.target.value })}
                placeholder="Ex: Livraison locale dans la capitale"
                maxLength={191}
                className={`${inputCls} w-full`}
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-500 text-white text-sm font-medium hover:bg-rose-600 transition-colors"
            >
              Ajouter la ville
            </button>
          </form>
        )}
      </div>

      {/* Liste des villes avec frais */}
      <div className="space-y-4">
        {countriesWithCities.length === 0 && (
          <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center">
            <Globe size={48} className="text-stone-300 mx-auto mb-3" />
            <p className="text-stone-500">Aucune ville configurée avec des frais de livraison</p>
          </div>
        )}

        {countriesWithCities.map((country) => (
          <div key={country.id} className="bg-white rounded-2xl border border-stone-200 p-4">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-stone-100">
              <span className="font-semibold text-stone-800">{country.name}</span>
              <span className="text-xs text-stone-400">{country.code}</span>
              <span className="text-xs text-stone-500 ml-auto">{country.cities.length} ville(s)</span>
            </div>

            <div className="divide-y divide-stone-100">
              {country.cities.map((city) =>
                editingCity?.id === city.id ? (
                  <div key={city.id} className="p-4 space-y-3 bg-rose-50/50">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-stone-600 mb-1">Nom</label>
                        <input
                          type="text"
                          value={editingCity.name}
                          onChange={(e) => setEditingCity({ ...editingCity, name: e.target.value })}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-stone-600 mb-1">Frais (F CFA)</label>
                        <input
                          type="number"
                          min="0"
                          inputMode="numeric"
                          value={editingCity.deliveryFee}
                          onChange={(e) => setEditingCity({ ...editingCity, deliveryFee: e.target.value })}
                          placeholder="Laisser vide pour défaut"
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-stone-600 mb-1">Délai</label>
                        <input
                          type="text"
                          value={editingCity.etaLabel}
                          onChange={(e) => setEditingCity({ ...editingCity, etaLabel: e.target.value })}
                          placeholder="Ex: 24 à 48 h"
                          maxLength={191}
                          className={inputCls}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-600 mb-1">Description</label>
                      <input
                        type="text"
                        value={editingCity.description}
                        onChange={(e) => setEditingCity({ ...editingCity, description: e.target.value })}
                        placeholder="Description de la zone de livraison"
                        maxLength={191}
                        className={`${inputCls} w-full`}
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={saveCity}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-green-500 text-white text-sm font-medium hover:bg-green-600 transition-colors"
                      >
                        <Save size={14} /> Enregistrer
                      </button>
                      <button
                        onClick={() => setEditingCity(null)}
                        className="px-4 py-2 rounded-lg border border-stone-200 text-sm font-medium hover:bg-stone-50 transition-colors"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    key={city.id}
                    className={`flex items-center justify-between gap-4 px-4 py-3 ${city.isActive ? '' : 'opacity-60'}`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-semibold text-stone-800">{city.name}</p>
                        {!city.isActive && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-stone-100 text-stone-500">
                            Masquée
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                        <span className="flex items-center gap-1">
                          <DollarSign size={12} />
                          {formatFee(city.deliveryFee)}
                        </span>
                        {city.etaLabel && (
                          <span className="flex items-center gap-1">
                            <Clock size={12} />
                            {city.etaLabel}
                          </span>
                        )}
                        {city.description && (
                          <span className="text-stone-400">{city.description}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => startEditCity(city)}
                        title="Modifier les frais"
                        className="p-2 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => confirmDeleteCity(city)}
                        title="Supprimer"
                        className="p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
