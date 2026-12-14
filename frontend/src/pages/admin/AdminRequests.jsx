import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Globe, Clock, CheckCircle, XCircle, MessageSquare, RefreshCw } from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { toast } from 'sonner';

const STATUS_LABELS = {
  sent: 'Envoyé',
  in_discussion: 'En discussion',
  confirmed: 'Confirmé',
  cancelled: 'Annulé',
  expired: 'Expiré',
};

const STATUS_COLORS = {
  sent: 'bg-blue-100 text-blue-700',
  in_discussion: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-green-100 text-green-700',
  cancelled: 'bg-stone-100 text-stone-600',
  expired: 'bg-red-100 text-red-700',
};

function ContactButtons({ req }) {
  const digits = String(req.phone || '').replace(/\D/g, '');
  const email = req.email || req.user?.email;
  const trackUrl = `https://www.sonshop.beauty/suivi/${req.number}`;
  const text =
    `Bonjour ${req.customerName}, c'est SonShop. Nous revenons vers vous au sujet de votre demande ${req.number} ` +
    `(${req.items?.length || 0} article(s), ${req.subtotal.toLocaleString('fr-FR')} FCFA indicatifs). Suivi : ${trackUrl}`;
  const btn = 'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors';
  return (
    <>
      {digits && (
        <a
          href={`https://wa.me/${digits}?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noreferrer"
          className={`${btn} bg-[#25D366] hover:bg-[#1ebe5d] text-white`}
        >
          <MessageSquare size={14} /> WhatsApp
        </a>
      )}
      {email && (
        <a
          href={`mailto:${email}?subject=${encodeURIComponent('Votre demande ' + req.number)}&body=${encodeURIComponent(text)}`}
          className={`${btn} border border-stone-200 text-stone-700 hover:bg-stone-50`}
        >
          E-mail
        </a>
      )}
    </>
  );
}

export default function AdminRequests() {
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCountry, setFilterCountry] = useState('');

  const { data: requests = [], isLoading, refetch } = useQuery({
    queryKey: ['admin-requests', filterStatus, filterCountry],
    queryFn: () =>
      adminApi.getRequests({
        ...(filterStatus && { status: filterStatus }),
        ...(filterCountry && { country: filterCountry }),
      }).then((r) => r.data),
  });

  const { mutate: updateStatus } = useMutation({
    mutationFn: ({ id, status }) => adminApi.updateRequestStatus(id, status),
    onSuccess: () => {
      toast.success('Statut mis à jour');
      queryClient.invalidateQueries({ queryKey: ['admin-requests'] });
    },
    onError: (err) => toast.error(err.message || 'Erreur'),
  });

  const handleStatusChange = (id, newStatus) => {
    updateStatus({ id, status: newStatus });
  };

  return (
    <div className="min-h-screen bg-stone-50 p-4 sm:p-6 lg:p-8">
      <div className="mb-6 pl-12 lg:pl-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Globe size={16} className="text-rose-500" />
            <span className="text-xs font-semibold uppercase tracking-widest text-stone-400">Demandes</span>
          </div>
          <h1 className="text-2xl font-bold text-stone-900">Demandes de commande</h1>
          <p className="text-sm text-stone-500 mt-1">
            Paniers "sur demande" — confirmation prix/livraison manuelle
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

      <div className="bg-white rounded-2xl border border-stone-200 p-4 mb-4 flex flex-wrap gap-3">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 rounded-lg border border-stone-200 text-sm"
        >
          <option value="">Tous les statuts</option>
          {Object.entries(STATUS_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <input
          type="text"
          value={filterCountry}
          onChange={(e) => setFilterCountry(e.target.value.toUpperCase())}
          placeholder="Filtrer par pays (ex: SN, CG)"
          className="px-3 py-2 rounded-lg border border-stone-200 text-sm w-32"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
          <Globe size={32} className="mx-auto text-stone-300 mb-3" />
          <p className="text-stone-500 font-medium">Aucune demande</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <div key={req.id} className="bg-white rounded-2xl border border-stone-200 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-stone-800">{req.number}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[req.status]}`}>
                      {STATUS_LABELS[req.status]}
                    </span>
                  </div>
                  <p className="text-sm text-stone-600">
                    {req.customerName} — {req.countryName}{req.cityName ? `, ${req.cityName}` : ''}
                  </p>
                  <p className="text-xs text-stone-400 mt-0.5">
                    {req.user?.email || req.email || 'Pas d\'e-mail'} · {req.phone}
                  </p>
                  <p className="text-xs text-stone-400 mt-0.5">
                    {req.items?.length || 0} article(s) · {req.subtotal.toLocaleString('fr-FR')} FCFA indicatifs
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <ContactButtons req={req} />
                  <select
                    value={req.status}
                    onChange={(e) => handleStatusChange(req.id, e.target.value)}
                    className="px-3 py-2 rounded-lg border border-stone-200 text-sm"
                  >
                    {Object.entries(STATUS_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
              </div>
              {req.message && (
                <p className="text-sm text-stone-500 italic mt-3 bg-stone-50 p-2 rounded-lg">
                  « {req.message} »
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
