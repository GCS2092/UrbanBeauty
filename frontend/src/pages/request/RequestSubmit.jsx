import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Send, CheckCircle } from 'lucide-react';
import { requestsApi } from '../../api/requests.api';
import useCartStore from '../../store/cartStore';
import useAuthStore from '../../store/authStore';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { toast } from 'sonner';

export default function RequestSubmit() {
  const navigate = useNavigate();
  const location = useLocation();
  const { cart, fetchCart } = useCartStore();
  const { user } = useAuthStore();

  const [formData, setFormData] = useState({
    customerName: user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : '',
    phone: user?.phone || '',
    email: user?.email || '',
    message: '',
    consent: false,
    website: '', // honeypot
  });
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    fetchCart(user?.id);
  }, [user?.id]);

  useEffect(() => {
    if (!location.state?.countryCode) {
      navigate('/request/location');
    }
  }, [location.state, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.consent) {
      toast.error('Votre consentement est requis.');
      return;
    }
    setIsPending(true);
    try {
      const params = useCartStore.getState().getCartParams(user?.id);
      const payload = {
        ...formData,
        ...location.state,
        userId: user?.id || null,
        sessionId: params.anonymousId || null,
      };
      const response = await requestsApi.submitRequest(payload);
      navigate('/request/confirmation', { state: { number: response.data.number, expiresAt: response.data.expiresAt } });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de l\'envoi');
    } finally {
      setIsPending(false);
    }
  };

  if (!location.state?.countryCode) return null;

  return (
    <div className="min-h-screen bg-stone-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <Link to="/request/location" className="inline-flex items-center gap-2 text-sm text-stone-500 hover:text-stone-700 mb-4">
            <ArrowLeft size={14} /> Retour
          </Link>
          <h1 className="text-2xl font-bold text-stone-900">Vos coordonnées</h1>
          <p className="text-stone-500 text-sm mt-1">
            Laissez vos informations pour que notre équipe puisse vous recontacter.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
          <input type="text" name="website" value={formData.website} onChange={(e) => setFormData({ ...formData, website: e.target.value })} className="hidden" autoComplete="off" />

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Nom complet</label>
            <input
              type="text"
              value={formData.customerName}
              onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
              placeholder="Entrez votre nom"
              required
              className="w-full px-4 py-3 rounded-xl border border-stone-200 text-base outline-none focus:ring-2 focus:ring-rose-300 transition-shadow"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Téléphone / WhatsApp</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="Entrez votre numéro"
              required
              className="w-full px-4 py-3 rounded-xl border border-stone-200 text-base outline-none focus:ring-2 focus:ring-rose-300 transition-shadow"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">E-mail (optionnel)</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="Entrez votre adresse e-mail"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 text-base outline-none focus:ring-2 focus:ring-rose-300 transition-shadow"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Message (optionnel)</label>
            <textarea
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Précisions supplémentaires..."
              rows={3}
              className="w-full px-4 py-3 rounded-xl border border-stone-200 text-base outline-none focus:ring-2 focus:ring-rose-300 resize-none transition-shadow"
            />
          </div>

          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="consent"
              checked={formData.consent}
              onChange={(e) => setFormData({ ...formData, consent: e.target.checked })}
              required
              className="mt-1 w-5 h-5 rounded border-stone-300 text-rose-500 focus:ring-rose-500"
            />
            <label htmlFor="consent" className="text-sm text-stone-600">
              J'accepte que mes données soient utilisées pour traiter cette demande de commande.
            </label>
          </div>

          <div className="bg-rose-50 border border-rose-100 rounded-xl p-4">
            <p className="text-sm text-rose-700 font-medium flex items-center gap-2">
              <Send size={14} />
              Aucun paiement n'est demandé maintenant
            </p>
            <p className="text-xs text-rose-600 mt-1">
              Notre équipe vous recontactera pour confirmer le prix, la livraison et le paiement.
            </p>
          </div>

          <Button type="submit" disabled={isPending} className="w-full" size="lg">
            {isPending ? <Spinner size="sm" /> : <>Envoyer ma demande <ArrowRight size={16} /></>}
          </Button>
        </form>
      </div>
    </div>
  );
}
