import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle, Clock, XCircle, Circle, Search } from 'lucide-react';
import { requestsApi } from '../../api/requests.api';
import Spinner from '../../components/ui/Spinner';

const STEPS = [
  { key: 'sent', label: 'Demande reçue', desc: 'Votre demande a bien été enregistrée.' },
  { key: 'in_discussion', label: 'En discussion', desc: 'Notre équipe échange avec vous sur le prix, la livraison et le paiement.' },
  { key: 'confirmed', label: 'Confirmée', desc: 'Votre commande est confirmée.' },
];

export default function RequestTracking() {
  const params = useParams();
  const number = params.number || params.orderNumber;
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    const load = () =>
      requestsApi.getRequestByNumber(number)
        .then((r) => { if (active) { setRequest(r.data); setNotFound(false); } })
        .catch(() => { if (active) setNotFound(true); })
        .finally(() => { if (active) setLoading(false); });
    load();
    const timer = setInterval(load, 60000);
    return () => { active = false; clearInterval(timer); };
  }, [number]);

  if (loading) return <div className="flex justify-center py-24"><Spinner size="lg" /></div>;

  if (notFound || !request) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <Search size={32} className="mx-auto text-stone-300 mb-3" />
        <h1 className="text-xl font-bold text-stone-800 mb-2">Demande introuvable</h1>
        <p className="text-stone-500 text-sm mb-6">Vérifiez le numéro : {number}</p>
        <Link to="/suivi" className="text-rose-500 font-medium text-sm">Retour au suivi</Link>
      </div>
    );
  }

  const failed = request.status === 'cancelled' || request.status === 'expired';
  const currentIndex = Math.max(0, STEPS.findIndex((s) => s.key === request.status));

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-stone-900 mb-1">Suivi de votre demande</h1>
      <p className="text-stone-500 text-sm mb-6">
        N° <strong className="text-stone-800">{request.number}</strong> · envoyée le{' '}
        {new Date(request.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}
      </p>

      {failed ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex gap-3 mb-6">
          <XCircle className="text-red-500 shrink-0" />
          <div>
            <p className="font-semibold text-red-700">
              {request.status === 'expired' ? 'Demande expirée' : 'Demande annulée'}
            </p>
            <p className="text-sm text-red-600 mt-1">
              Vous pouvez renouveler votre demande ou nous contacter directement.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 mb-6 space-y-5">
          {STEPS.map((step, i) => {
            const done = i < currentIndex || (i === currentIndex && request.status === 'confirmed');
            const current = i === currentIndex && !done;
            return (
              <div key={step.key} className="flex gap-3">
                {done ? <CheckCircle className="text-green-500 shrink-0" />
                  : current ? <Clock className="text-rose-500 shrink-0" />
                  : <Circle className="text-stone-300 shrink-0" />}
                <div>
                  <p className={'font-medium ' + (done || current ? 'text-stone-800' : 'text-stone-400')}>{step.label}</p>
                  {(done || current) && <p className="text-sm text-stone-500">{step.desc}</p>}
                </div>
              </div>
            );
          })}
          {request.status !== 'confirmed' && (
            <p className="text-xs text-stone-400 pt-2 border-t border-stone-100">
              Stock réservé jusqu'au{' '}
              {new Date(request.expiresAt).toLocaleString('fr-FR', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-2 text-sm text-stone-600">
        <p><strong>Pays :</strong> {request.countryName}</p>
        {request.cityName && <p><strong>Ville :</strong> {request.cityName}</p>}
        <div className="pt-2 border-t border-stone-100 space-y-1">
          {request.items.map((it, i) => (
            <div key={i} className="flex justify-between gap-3">
              <span>{it.productName}{it.variantLabel ? ' (' + it.variantLabel + ')' : ''} x{it.quantity}</span>
              <span>{(it.price * it.quantity).toLocaleString('fr-FR')} FCFA</span>
            </div>
          ))}
        </div>
        <p className="pt-2 border-t border-stone-100 font-semibold text-stone-800">
          Sous-total indicatif : {request.subtotal.toLocaleString('fr-FR')} FCFA
        </p>
      </div>
    </div>
  );
}