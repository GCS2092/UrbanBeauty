import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Globe, MapPin, AlertCircle } from 'lucide-react';
import { requestsApi } from '../../api/requests.api';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { toast } from 'sonner';

export default function RequestLocation() {
  const navigate = useNavigate();
  const [countries, setCountries] = useState([]);
  const [cities, setCities] = useState([]);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null);
  const [customCity, setCustomCity] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    requestsApi.getActiveCountries()
      .then((r) => setCountries(r.data))
      .catch(() => toast.error('Erreur chargement pays'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedCountry?.status === 'direct') {
      requestsApi.getActiveCities(selectedCountry.code)
        .then((r) => setCities(r.data))
        .catch(() => toast.error('Erreur chargement villes'));
    } else {
      setCities([]);
      setSelectedCity(null);
    }
  }, [selectedCountry]);

  const handleCountryChange = (code) => {
    if (code === 'OTHER') {
      setSelectedCountry({ code: 'OTHER', name: 'Autres', status: 'on_request' });
    } else {
      const country = countries.find((c) => c.code === code);
      setSelectedCountry(country);
    }
    setSelectedCity(null);
    setCustomCity('');
  };

  const handleSubmit = () => {
    if (!selectedCountry) {
      toast.error('Veuillez sélectionner un pays.');
      return;
    }
    if (selectedCountry.status === 'direct' && cities.length > 0 && !selectedCity) {
      toast.error('Veuillez sélectionner une ville.');
      return;
    }
    if (selectedCountry.status !== 'direct' && !customCity.trim()) {
      toast.error('Veuillez entrer votre ville.');
      return;
    }
    navigate('/request/submit', {
      state: {
        countryCode: selectedCountry.code === 'OTHER' ? 'OTHER' : selectedCountry.code,
        countryName: selectedCountry.name,
        countryStatus: selectedCountry.status,
        cityId: selectedCity?.id || null,
        cityName: selectedCity?.name || customCity.trim(),
      },
    });
  };

  if (loading) return <div className="flex justify-center py-24"><Spinner size="lg" /></div>;

  return (
    <div className="min-h-screen bg-stone-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <Link to="/request/cart" className="inline-flex items-center gap-2 text-sm text-stone-500 hover:text-stone-700 mb-4">
            <ArrowLeft size={14} /> Retour au panier
          </Link>
          <h1 className="text-2xl font-bold text-stone-900">Localisation</h1>
          <p className="text-stone-500 text-sm mt-1">
            Sélectionnez votre pays et votre ville pour votre demande de commande.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-6">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2 flex items-center gap-2">
              <Globe size={16} className="text-rose-500" />
              Pays
            </label>
            <select
              value={selectedCountry?.code || ''}
              onChange={(e) => handleCountryChange(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-stone-200 text-base outline-none focus:ring-2 focus:ring-rose-300 transition-shadow"
            >
              <option value="">Sélectionnez un pays</option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} {c.status === 'on_request' ? '(sur demande)' : '(service direct)'}
                </option>
              ))}
              <option value="OTHER">Autres (pays non listés)</option>
            </select>
          </div>

          {selectedCountry?.status === 'on_request' && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3">
              <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800">
                Ce pays est desservi sur demande spéciale. Notre équipe vous recontactera pour confirmer
                les options de livraison et les délais.
              </p>
            </div>
          )}

          {selectedCountry?.status === 'direct' && cities.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2 flex items-center gap-2">
                <MapPin size={16} className="text-rose-500" />
                Ville
              </label>
              <select
                value={selectedCity?.id || ''}
                onChange={(e) => setSelectedCity(cities.find((c) => c.id === e.target.value) || null)}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 text-base outline-none focus:ring-2 focus:ring-rose-300 transition-shadow"
              >
                <option value="">Sélectionnez une ville</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          {selectedCountry?.status !== 'direct' && (
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2 flex items-center gap-2">
                <MapPin size={16} className="text-rose-500" />
                Ville
              </label>
              <input
                type="text"
                value={customCity}
                onChange={(e) => setCustomCity(e.target.value)}
                placeholder="Entrez votre ville"
                className="w-full px-4 py-3 rounded-xl border border-stone-200 text-base outline-none focus:ring-2 focus:ring-rose-300 transition-shadow"
              />
            </div>
          )}
        </div>

        <div className="flex gap-3 mt-6">
          <Link to="/request/cart" className="flex-1">
            <Button variant="ghost" className="w-full" size="lg">
              Retour
            </Button>
          </Link>
          <Button onClick={handleSubmit} className="flex-1" size="lg">
            Continuer <ArrowRight size={16} />
          </Button>
        </div>
      </div>
    </div>
  );
}
