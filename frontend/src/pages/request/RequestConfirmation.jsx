import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle, Clock, ArrowRight, Home } from 'lucide-react';
import { requestsApi } from '../../api/requests.api';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';

export default function RequestConfirmation() {
  const location = useLocation();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!location.state?.number) {
      navigate('/request/cart');
      return;
    }
    requestsApi.getRequestByNumber(location.state.number)
      .then((r) => setRequest(r.data))
      .catch(() => navigate('/request/cart'))
      .finally(() => setLoading(false));
  }, [location.state, navigate]);

  if (loading) return <div className="flex justify-center py-24"><Spinner size="lg" /></div>;
  if (!request) return null;

  return (
    <div className="min-h-screen bg-stone-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-stone-900 mb-2">Demande envoyée !</h1>
          <p className="text-stone-500 mb-6">
            Votre demande de commande <strong className="text-stone-800">{request.number}</strong> a bien été reçue.
          </p>

          <div className="bg-stone-50 rounded-xl p-4 mb-6 text-left">
            <div className="flex items-center gap-2 text-sm text-stone-600 mb-2">
              <Clock size={14} className="text-rose-500" />
              Stock réservé jusqu'au{' '}
              {new Date(request.expiresAt).toLocaleString('fr-FR', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' })}
            </div>
            <p className="text-xs text-stone-400">
              Passé ce délai, la demande sera automatiquement annulée.
            </p>
          </div>

          <div className="space-y-2 text-sm text-stone-600 mb-6">
            <p><strong>Pays :</strong> {request.countryName}</p>
            {request.cityName && <p><strong>Ville :</strong> {request.cityName}</p>}
            <p><strong>Sous-total indicatif :</strong> {request.subtotal.toLocaleString('fr-FR')} FCFA</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link to="/products" className="flex-1">
              <Button variant="ghost" className="w-full" size="lg">
                <Home size={16} className="mr-2" /> Retour à l'accueil
              </Button>
            </Link>
            <Link to="/request/cart" className="flex-1">
              <Button className="w-full" size="lg">
                Nouvelle demande <ArrowRight size={16} />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
