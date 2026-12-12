import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Globe, MapPin, Plus, Trash2, Edit2, RefreshCw } from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { toast } from 'sonner';

export default function AdminCountries() {
  const queryClient = useQueryClient();
  const [editingCountry, setEditingCountry] = useState(null);
  const [editingCity, setEditingCity] = useState(null);
  const [newCountry, setNewCountry] = useState({ code: '', name: '', status: 'on_request' });
  const [newCity, setNewCity] = useState({ countryId: '', name: '' });

  const { data: catalog = [], isLoading, refetch } = useQuery({
    queryKey: ['admin-catalog'],
    queryFn: () => adminApi.getCatalog().then((r) => r.data),
  });

  const { mutate: createCountry } = useMutation({
    mutationFn: (data) => adminApi.createCountry(data),
    onSuccess: () => {
      toast.success('Pays ajouté');
      setNewCountry({ code: '', name: '', status: 'on_request' });
      queryClient.invalidateQueries({ queryKey: ['admin-catalog'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Erreur'),
  });

  const { mutate: updateCountry } = useMutation({
    mutationFn: ({ id, data }) => adminApi.updateCountry(id, data),
    onSuccess: () => {
      toast.success('Pays mis à jour');
      setEditingCountry(null);
      queryClient.invalidateQueries({ queryKey: ['admin-catalog'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Erreur'),
  });

  const { mutate: createCity } = useMutation({
    mutationFn: ({ countryId, name }) => adminApi.createCity(countryId, name),
    onSuccess: () => {
      toast.success('Ville ajoutée');
      setNewCity({ countryId: '', name: '' });
      queryClient.invalidateQueries({ queryKey: ['admin-catalog'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Erreur'),
  });

  const { mutate: updateCity } = useMutation({
    mutationFn: ({ id, data }) => adminApi.updateCity(id, data),
    onSuccess: () => {
      toast.success('Ville mise à jour');
      setEditingCity(null);
      queryClient.invalidateQueries({ queryKey: ['admin-catalog'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Erreur'),
  });

  const { mutate: deleteCity } = useMutation({
    mutationFn: (id) => adminApi.deleteCity(id),
    onSuccess: () => {
      toast.success('Ville supprimée');
      queryClient.invalidateQueries({ queryKey: ['admin-catalog'] });
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Erreur'),
  });

  if (isLoading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-stone-50 p-4 sm:p-6 lg:p-8">
      <div className="mb-6 pl-12 lg:pl-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Globe size={16} className="text-rose-500" />
            <span className="text-xs font-semibold uppercase tracking-widest text-stone-400">Catalog</span>
          </div>
          <h1 className="text-2xl font-bold text-stone-900">Pays et villes</h1>
          <p className="text-sm text-stone-500 mt-1">
            Configurez les destinations pour les demandes de commande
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
            placeholder="Code ISO (ex: SN)"
            maxLength={2}
            className="px-3 py-2 rounded-lg border border-stone-200 text-sm w-24"
          />
          <input
            type="text"
            value={newCountry.name}
            onChange={(e) => setNewCountry({ ...newCountry, name: e.target.value })}
            placeholder="Nom du pays"
            className="px-3 py-2 rounded-lg border border-stone-200 text-sm flex-1 min-w-48"
          />
          <select
            value={newCountry.status}
            onChange={(e) => setNewCountry({ ...newCountry, status: e.target.value })}
            className="px-3 py-2 rounded-lg border border-stone-200 text-sm"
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

      <div className="space-y-4">
        {catalog.map((country) => (
          <div key={country.id} className="bg-white rounded-2xl border border-stone-200 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex-1">
                {editingCountry?.id === country.id ? (
                  <div className="flex flex-wrap gap-2 items-center">
                    <input
                      type="text"
                      value={editingCountry.name}
                      onChange={(e) => setEditingCountry({ ...editingCountry, name: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-stone-200 text-sm"
                    />
                    <select
                      value={editingCountry.status}
                      onChange={(e) => setEditingCountry({ ...editingCountry, status: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-stone-200 text-sm"
                    >
                      <option value="on_request">Sur demande</option>
                      <option value="direct">Service direct</option>
                    </select>
                    <button
                      onClick={() => updateCountry({ id: country.id, data: editingCountry })}
                      className="px-3 py-2 rounded-lg bg-green-500 text-white text-sm"
                    >
                      Sauver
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
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-stone-800">{country.name}</span>
                      <span className="text-xs text-stone-400">{country.code}</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${country.status === 'direct' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                        {country.status === 'direct' ? 'Direct' : 'Sur demande'}
                      </span>
                    </div>
                    <button
                      onClick={() => setEditingCountry({ id: country.id, name: country.name, status: country.status })}
                      className="mt-2 sm:mt-0 text-stone-400 hover:text-stone-600"
                    >
                      <Edit2 size={14} />
                    </button>
                  </>
                )}
              </div>
            </div>

            {country.status === 'direct' && (
              <div className="mt-4 pt-4 border-t border-stone-100">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <h3 className="text-sm font-medium text-stone-700 flex items-center gap-2">
                    <MapPin size={14} className="text-rose-500" />
                    Villes
                  </h3>
                  <div className="flex gap-2">
                    <select
                      value={newCity.countryId}
                      onChange={(e) => setNewCity({ ...newCity, countryId: e.target.value, name: newCity.name })}
                      className="px-3 py-2 rounded-lg border border-stone-200 text-sm"
                    >
                      <option value="">Sélectionner ce pays</option>
                      <option value={country.id}>{country.name}</option>
                    </select>
                    <input
                      type="text"
                      value={newCity.name}
                      onChange={(e) => setNewCity({ ...newCity, name: e.target.value })}
                      placeholder="Nom de la ville"
                      className="px-3 py-2 rounded-lg border border-stone-200 text-sm flex-1 min-w-32"
                    />
                    <button
                      onClick={() => createCity({ countryId: newCity.countryId, name: newCity.name })}
                      disabled={!newCity.countryId || !newCity.name}
                      className="px-3 py-2 rounded-lg bg-rose-500 text-white text-sm disabled:opacity-50"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {country.cities.map((city) => (
                    <div key={city.id} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-stone-50 border border-stone-200 text-sm">
                      {editingCity?.id === city.id ? (
                        <>
                          <input
                            type="text"
                            value={editingCity.name}
                            onChange={(e) => setEditingCity({ ...editingCity, name: e.target.value })}
                            className="px-2 py-1 rounded border border-stone-200 text-xs w-24"
                          />
                          <button
                            onClick={() => updateCity({ id: city.id, data: editingCity })}
                            className="text-green-600 text-xs"
                          >
                            ✓
                          </button>
                          <button
                            onClick={() => setEditingCity(null)}
                            className="text-stone-400 text-xs"
                          >
                            ✕
                          </button>
                        </>
                      ) : (
                        <>
                          <span>{city.name}</span>
                          <button
                            onClick={() => setEditingCity({ id: city.id, name: city.name })}
                            className="text-stone-400 hover:text-stone-600"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            onClick={() => deleteCity(city.id)}
                            className="text-red-400 hover:text-red-600"
                          >
                            <Trash2 size={12} />
                          </button>
                        </>
                      )}
                    </div>
                  ))}
                  {country.cities.length === 0 && (
                    <span className="text-xs text-stone-400 italic">Aucune ville configurée</span>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
