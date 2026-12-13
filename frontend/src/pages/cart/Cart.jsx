import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag, Timer } from 'lucide-react';
import useCartStore from '../../store/cartStore';
import useAuthStore from '../../store/authStore';
import { formatPrice } from '../../utils/formatPrice';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/shared/EmptyState';
import Spinner from '../../components/ui/Spinner';
import { toast } from 'sonner';

function formatRemaining(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

// Stock encore disponible pour CE client : stock - réservations des autres
// (+ sa propre réservation, qui ne doit pas compter contre lui).
function getAvailableForItem(item) {
  const source = item.variant || item.product;
  if (typeof source?.stock !== 'number') return null;
  const reserved = source.reservedStock || 0;
  const own = item.reservedQty || 0;
  return Math.max(0, source.stock - reserved) + own;
}

function ReservationCountdown({ expiresAt, onExpire }) {
  const [remaining, setRemaining] = useState(() => new Date(expiresAt).getTime() - Date.now());
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    const timer = setInterval(() => {
      const left = new Date(expiresAt).getTime() - Date.now();
      setRemaining(left);
      if (left <= 0) {
        clearInterval(timer);
        onExpireRef.current?.();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  if (remaining <= 0) return null;

  const urgent = remaining <= 2 * 60 * 1000;
  const warning = !urgent && remaining <= 5 * 60 * 1000;

  return (
    <div className={`mt-2 rounded-lg px-3 py-2 text-xs font-medium flex items-center gap-2 ${
      urgent
        ? 'bg-red-50 text-red-600 border border-red-200'
        : warning
          ? 'bg-amber-50 text-amber-700 border border-amber-200'
          : 'bg-rose-50 text-rose-600 border border-rose-100'
    }`}>
      <Timer size={13} className={urgent ? 'animate-pulse' : ''} />
      <span>
        {urgent
          ? `Dépêchez-vous, votre panier expire bientôt ! — `
          : 'Vos articles sont réservés pendant '}
        <strong className="tabular-nums">{formatRemaining(remaining)}</strong>
      </span>
    </div>
  );
}

export default function Cart() {
  const { cart, loading, fetchCart, updateItem, removeItem, undoRemove, getTotalPrice } = useCartStore();
  const { user } = useAuthStore();

  useEffect(() => { fetchCart(user?.id); }, [user?.id]);

  const items = cart?.items || [];

  // ✅ Plus besoin d'await ni de try/catch : updateItem est optimiste et débounce en interne
  const handleUpdate = (itemId, quantity) => {
    updateItem(user?.id, itemId, quantity);
  };

  // ✅ Toast avec bouton "Annuler" — aversion à la perte, évite l'abandon après un mauvais clic
  const handleRemove = async (itemId) => {
    try {
      await removeItem(user?.id, itemId);
      toast.success('Article retiré', {
        action: {
          label: 'Annuler',
          onClick: () => undoRemove(user?.id),
        },
      });
    } catch {
      toast.error('Erreur');
    }
  };

  if (loading) return <div className="flex justify-center py-24"><Spinner size="lg" /></div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold text-stone-800 mb-8">Votre panier</h1>

      {items.length === 0 ? (
        <EmptyState
          icon="🛒"
          title="Votre panier est vide"
          description="Ajoutez des articles pour commencer vos achats. Nos produits sont réservés pour vous pendant 15 minutes."
          action={<Link to="/products"><Button>Continuer mes achats</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => {
              const available = getAvailableForItem(item);
              return (
              <div key={item.id} className="bg-white rounded-2xl border border-stone-100 p-4 flex gap-4">
                <div className="w-20 h-20 rounded-xl bg-stone-50 overflow-hidden shrink-0">
                  {item.product.images?.[0] ? (
                    <img
                      src={item.product.images.find((i) => i.isMain)?.url || item.product.images[0].url}
                      alt={item.product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl">🛍️</div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-stone-800 text-sm truncate">{item.product.name}</h3>
                  {item.variant && (
                    <p className="text-xs text-stone-400 mt-0.5">{item.variant.size} — {item.variant.color}</p>
                  )}
                  {/* Prix : text-base au lieu de text-sm, plus visible car c'est l'info clé de décision */}
                  <p className="text-rose-500 font-bold text-base mt-1">{formatPrice(item.product.price)}</p>

                  {available !== null && available <= 5 && (
                    <p className={`mt-1 text-xs font-semibold ${available === 0 ? 'text-red-600' : 'text-amber-600'}`}>
                      {available === 0
                        ? 'Produit épuisé'
                        : `Plus que ${available} exemplaire${available > 1 ? 's' : ''} disponible${available > 1 ? 's' : ''}`}
                    </p>
                  )}

                  {item.expiresAt && (
                    <ReservationCountdown
                      expiresAt={item.expiresAt}
                      onExpire={() => fetchCart(user?.id)}
                    />
                  )}

                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleUpdate(item.id, Math.max(1, item.quantity - 1))}
                        className="w-7 h-7 rounded-lg border border-stone-200 flex items-center justify-center hover:bg-stone-50 transition-colors"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="text-sm font-semibold w-6 text-center">{item.quantity}</span>
                      <button
                        onClick={() => handleUpdate(item.id, item.quantity + 1)}
                        className="w-7 h-7 rounded-lg border border-stone-200 flex items-center justify-center hover:bg-stone-50 transition-colors"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <button
                      onClick={() => handleRemove(item.id)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-stone-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
              );
            })}
          </div>

          {/* Récap */}
          <div className="bg-white rounded-2xl border border-stone-100 p-5 h-fit space-y-4">
            <h2 className="font-semibold text-stone-800">Récapitulatif de votre commande</h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>Sous-total ({items.length} article{items.length > 1 ? 's' : ''})</span>
                <span>{formatPrice(getTotalPrice())}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Frais de livraison</span>
                {/* Gris neutre au lieu de vert — évite de laisser croire à une livraison gratuite */}
                <span className="text-stone-500">Calculés selon votre destination</span>
              </div>
            </div>

            <div className="border-t border-stone-100 pt-3 flex justify-between font-semibold text-stone-900">
              <span>Total estimé</span>
              <span>{formatPrice(getTotalPrice())}</span>
            </div>

            <p className="text-xs text-stone-500 text-center leading-relaxed">
              Les frais de livraison seront calculés une fois votre pays et votre ville choisis à l'étape suivante.
            </p>

            <Link to="/checkout" className="block">
              <Button className="w-full" size="lg">
                Passer la commande <ArrowRight size={16} />
              </Button>
            </Link>
            <Link to="/request/cart" className="block">
              <Button variant="ghost" className="w-full" size="md">
                Commander depuis l'étranger ?
              </Button>
            </Link>
            <Link to="/products" className="block">
              <Button variant="ghost" className="w-full" size="md">
                Continuer mes achats
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}