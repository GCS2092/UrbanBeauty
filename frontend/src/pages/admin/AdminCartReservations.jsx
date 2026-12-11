import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Timer, RefreshCw, Unlock, PlusCircle, User, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '../../api/admin.api';
import { formatPrice } from '../../utils/formatPrice';

function formatRemaining(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function Countdown({ expiresAt }) {
  const [remaining, setRemaining] = useState(() => new Date(expiresAt).getTime() - Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setRemaining(new Date(expiresAt).getTime() - Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  if (remaining <= 0) return <span className="text-xs text-stone-400">Expire…</span>;

  const urgent = remaining <= 2 * 60 * 1000;
  const warning = !urgent && remaining <= 5 * 60 * 1000;

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
        urgent ? 'text-red-600' : warning ? 'text-amber-600' : 'text-rose-600'
      }`}
    >
      <Clock size={12} />
      {formatRemaining(remaining)}
    </span>
  );
}

export default function AdminCartReservations() {
  const queryClient = useQueryClient();

  const { data: items = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ['admin-cart-reservations'],
    queryFn: () => adminApi.getCartReservations().then((r) => r.data),
    refetchInterval: 30000, // les countdowns expirent — refresh toutes les 30 s
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['admin-cart-reservations'] });

  const { mutate: release, isPending: releasing } = useMutation({
    mutationFn: (itemId) => adminApi.releaseCartReservation(itemId),
    onSuccess: () => {
      toast.success('Réservation libérée — le stock est de nouveau disponible');
      invalidate();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Erreur'),
  });

  const { mutate: extend, isPending: extending } = useMutation({
    mutationFn: (itemId) => adminApi.extendCartReservation(itemId, 15),
    onSuccess: () => {
      toast.success('Réservation prolongée de 15 minutes');
      invalidate();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Erreur'),
  });

  const busy = releasing || extending;

  return (
    <div className="min-h-screen bg-stone-50 p-4 sm:p-6 lg:p-8">
      <div className="mb-6 pl-12 lg:pl-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Timer size={16} className="text-rose-500" />
            <span className="text-xs font-semibold uppercase tracking-widest text-stone-400">Panier</span>
          </div>
          <h1 className="text-2xl font-bold text-stone-900">Réservations panier</h1>
          <p className="text-sm text-stone-500 mt-1">
            Articles dont le stock est bloqué pour un client (countdown en cours)
          </p>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-200 bg-white text-sm font-medium text-stone-600 hover:bg-stone-50 transition-colors"
        >
          <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
          Actualiser
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
          <Timer size={32} className="mx-auto text-stone-300 mb-3" />
          <p className="text-stone-500 font-medium">Aucune réservation active</p>
          <p className="text-sm text-stone-400 mt-1">
            Les articles réservés par les clients apparaîtront ici avec leur temps restant.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const customer = item.cart?.user;
            const customerLabel = customer
              ? `${customer.firstName || ''} ${customer.lastName || ''}`.trim() || customer.email
              : 'Invité';
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                {/* Produit */}
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-14 h-14 rounded-xl bg-stone-50 overflow-hidden shrink-0">
                    {item.product?.images?.[0]?.url ? (
                      <img
                        src={item.product.images[0].url}
                        alt={item.product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xl">🛍️</div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-stone-800 text-sm truncate">{item.product?.name}</p>
                    <p className="text-xs text-stone-400 mt-0.5">
                      {item.variant ? `${item.variant.size} — ${item.variant.color}` : 'Sans variante'}
                      {' · '}x{item.quantity}
                      {' · '}
                      <span className="text-rose-500 font-semibold">{formatPrice(item.product?.price || 0)}</span>
                    </p>
                    <p className="text-xs text-stone-400 mt-0.5">
                      {item.product?.store?.name}
                      {item.cart?.anonymousId ? ' · panier invité' : ''}
                    </p>
                  </div>
                </div>

                {/* Client */}
                <div className="flex items-center gap-2 text-sm text-stone-600 sm:w-56">
                  <User size={14} className="text-stone-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-stone-700 truncate">{customerLabel}</p>
                    <p className="text-xs text-stone-400 truncate">
                      {customer?.email || customer?.phone || ''}
                    </p>
                  </div>
                </div>

                {/* Countdown */}
                <div className="sm:w-28">
                  <Countdown expiresAt={item.expiresAt} />
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    expire le {new Date(item.expiresAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => extend(item.id)}
                    disabled={busy}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-700 text-xs font-semibold hover:bg-amber-100 transition-colors disabled:opacity-50"
                  >
                    <PlusCircle size={14} />
                    +15 min
                  </button>
                  <button
                    onClick={() => release(item.id)}
                    disabled={busy}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 bg-white text-stone-600 text-xs font-semibold hover:bg-stone-50 transition-colors disabled:opacity-50"
                  >
                    <Unlock size={14} />
                    Libérer
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
