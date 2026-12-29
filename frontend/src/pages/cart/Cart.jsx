import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Trash2, Plus, Minus, ArrowRight, Timer, MapPin, Lock, Truck } from 'lucide-react';
import useCartStore from '../../store/cartStore';
import useAuthStore from '../../store/authStore';
import useDestinationStore from '../../store/destinationStore';
import { settingsApi } from '../../api/settings.api';
import { getShippingCost, getShippingDisplayText } from '../../utils/shipping';
import { getDestination } from '../../utils/destinations';
import { formatPrice } from '../../utils/formatPrice';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/shared/EmptyState';
import Spinner from '../../components/ui/Spinner';
import { toast } from 'sonner';
import PushOptIn from '../../components/cart/PushOptIn';

// Les destinations hors Senegal n'ont pas encore de tarif propre : elles passent par
// une demande de commande. Drapeau du Senegal = destinations du Senegal.
const SENEGAL_FLAG = '\uD83C\uDDF8\uD83C\uDDF3';
const isForeignDestination = (dest) => !!dest && dest.flag !== SENEGAL_FLAG;

function formatRemaining(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

// Stock encore disponible pour CE client : stock - reservations des autres
// (+ sa propre reservation, qui ne doit pas compter contre lui).
function getAvailableForItem(item) {
  const source = item.variant || item.product;
  if (typeof source?.stock !== 'number') return null;
  const reserved = source.reservedStock || 0;
  const own = item.reservedQty || 0;
  return Math.max(0, source.stock - reserved) + own;
}

// Echeance la plus proche parmi les articles reserves.
function getEarliestExpiry(items) {
  const times = items
    .map((item) => (item.expiresAt ? new Date(item.expiresAt).getTime() : null))
    .filter((t) => t !== null && !Number.isNaN(t));
  return times.length ? Math.min(...times) : null;
}

function ReservationBanner({ expiresAt, onExpire }) {
  const [remaining, setRemaining] = useState(() => expiresAt - Date.now());
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const left = expiresAt - Date.now();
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
    <div
      className={`mb-6 rounded-xl border px-4 py-3 text-sm font-medium flex items-center gap-2.5 ${
        urgent
          ? 'bg-red-50 text-red-600 border-red-200'
          : warning
            ? 'bg-amber-50 text-amber-700 border-amber-200'
            : 'bg-rose-50 text-rose-600 border-rose-100'
      }`}
    >
      <Timer size={16} className={urgent ? 'animate-pulse' : ''} />
      <span>
        {urgent ? 'Dépêchez-vous, votre panier expire bientôt ! ' : 'Vos articles sont réservés pendant '}
        <strong className="tabular-nums">{formatRemaining(remaining)}</strong>
      </span>
    </div>
  );
}

const MOBILE_MONEY_KEYS = [
  ['wave_number', 'Wave'],
  ['orange_money_number', 'Orange Money'],
  ['free_money_number', 'Free Money'],
];

export default function Cart() {
  const { cart, loading, fetchCart, updateItem, removeItem, undoRemove, getTotalPrice } = useCartStore();
  const { user } = useAuthStore();
  const destinationValue = useDestinationStore((state) => state.destination);

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsApi.getPublic().then((r) => r.data),
  });

  useEffect(() => { fetchCart(user?.id); }, [user?.id]);

  const items = cart?.items || [];
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = getTotalPrice();
  const dest = destinationValue ? getDestination(destinationValue) : null;
  const foreign = isForeignDestination(dest);
  const shippingCost =
    dest && !foreign
      ? getShippingCost(destinationValue, settings, { itemCount: totalQuantity, subtotal })
      : null;
  const total = subtotal + (shippingCost || 0);
  const earliestExpiry = getEarliestExpiry(items);

  let shippingText = 'Calculée selon votre destination';
  if (dest && foreign) shippingText = 'À confirmer par notre équipe';
  else if (dest) shippingText = getShippingDisplayText(destinationValue, shippingCost, settings);

  const paymentLabels = foreign
    ? []
    : [
        ...MOBILE_MONEY_KEYS.filter(([key]) => settings?.[key]).map(([, label]) => label),
        ...(dest?.isLocal ? ['Paiement à la livraison'] : []),
      ];

  const handleUpdate = (itemId, quantity) => {
    updateItem(user?.id, itemId, quantity);
  };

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

  const handleExpire = () => {
    toast.info("Votre panier a expiré et vos articles ont été libérés. Vous pouvez les ajouter de nouveau s'ils sont encore disponibles.");
    fetchCart(user?.id);
  };

  if (loading) return <div className="flex justify-center py-24"><Spinner size="lg" /></div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {items.length > 0 && earliestExpiry && (
        <ReservationBanner key={earliestExpiry} expiresAt={earliestExpiry} onExpire={handleExpire} />
      )}

      {items.length > 0 && earliestExpiry && <PushOptIn />}

      <h1 className="text-3xl font-bold text-stone-800 mb-8">
        Mon panier
        {items.length > 0 && (
          <span className="ml-2 text-base font-normal text-stone-400">
            ({totalQuantity} article{totalQuantity > 1 ? 's' : ''})
          </span>
        )}
      </h1>

      {items.length === 0 ? (
        <EmptyState
          icon="🛒"
          title="Votre panier est vide"
          description="Ajoutez des articles pour commencer vos achats."
          action={<Link to="/products"><Button>Continuer mes achats</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Articles */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => {
              const available = getAvailableForItem(item);
              const unitPrice = item.product.price;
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
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-medium text-stone-800 text-sm truncate">{item.product.name}</h3>
                      <button
                        onClick={() => handleRemove(item.id)}
                        aria-label="Supprimer l'article"
                        className="p-1.5 -mt-1 -mr-1 rounded-lg hover:bg-red-50 text-stone-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    {item.variant && (
                      <p className="text-xs text-stone-400 mt-0.5">{item.variant.size} — {item.variant.color}</p>
                    )}
                    {item.quantity > 1 && (
                      <p className="text-xs text-stone-400 mt-0.5">{formatPrice(unitPrice)} l'unité</p>
                    )}

                    {available !== null && available <= 5 && (
                      <p className={`mt-1 text-xs font-semibold ${available === 0 ? 'text-red-600' : 'text-amber-600'}`}>
                        {available === 0
                          ? 'Produit épuisé'
                          : `Plus que ${available} exemplaire${available > 1 ? 's' : ''} disponible${available > 1 ? 's' : ''}`}
                      </p>
                    )}

                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleUpdate(item.id, Math.max(1, item.quantity - 1))}
                          aria-label="Diminuer la quantité"
                          className="w-7 h-7 rounded-lg border border-stone-200 flex items-center justify-center hover:bg-stone-50 transition-colors"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="text-sm font-semibold w-6 text-center">{item.quantity}</span>
                        <button
                          onClick={() => handleUpdate(item.id, item.quantity + 1)}
                          aria-label="Augmenter la quantité"
                          className="w-7 h-7 rounded-lg border border-stone-200 flex items-center justify-center hover:bg-stone-50 transition-colors"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <span className="text-rose-500 font-bold text-base">{formatPrice(unitPrice * item.quantity)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recapitulatif */}
          <div className="bg-white rounded-2xl border border-stone-100 p-5 h-fit space-y-4 lg:sticky lg:top-24">
            <h2 className="font-semibold text-stone-800">Récapitulatif de votre commande</h2>

            <div className="flex items-start gap-3 rounded-xl bg-stone-50 border border-stone-100 p-3">
              <MapPin size={18} className="text-stone-400 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                {dest ? (
                  <>
                    <p className="text-sm font-semibold text-stone-800">
                      Livraison à {dest.label}{foreign ? '' : ', Sénégal'}
                    </p>
                    {dest.delayLabel && (
                      <p className="text-xs text-stone-500">Délai estimé : {dest.delayLabel}</p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-sm font-semibold text-stone-800">Où livrer votre commande ?</p>
                    <p className="text-xs text-stone-500">Choisissez votre destination pour voir les frais et le délai.</p>
                  </>
                )}
              </div>
              <Link to="/checkout" className="text-sm font-medium text-rose-500 hover:text-rose-600 shrink-0">
                {dest ? 'Modifier' : 'Choisir'}
              </Link>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>Sous-total ({totalQuantity} article{totalQuantity > 1 ? 's' : ''})</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-600 gap-3">
                <span>Livraison</span>
                <span className="text-right text-stone-500">{shippingText}</span>
              </div>
            </div>

            <div className="border-t border-stone-100 pt-3 flex justify-between items-baseline font-semibold text-stone-900">
              <span>{dest && !foreign ? 'Total' : 'Total estimé'}</span>
              <span className="text-lg">{formatPrice(total)}</span>
            </div>

            {!dest && (
              <p className="text-xs text-stone-500 text-center leading-relaxed">
                Les frais de livraison seront calculés une fois votre destination choisie.
              </p>
            )}

            {foreign && (
              <p className="text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 leading-relaxed">
                Pour cette destination, envoyez une demande de commande : notre équipe vous confirmera les frais et le délai avant tout paiement.
              </p>
            )}

            {paymentLabels.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {paymentLabels.map((label) => (
                  <span key={label} className="text-[11px] bg-stone-100 text-stone-600 rounded-md px-2 py-1">
                    {label}
                  </span>
                ))}
              </div>
            )}

            <Link to={foreign ? '/request/cart' : '/checkout'} className="block">
              <Button className="w-full" size="lg">
                {foreign ? 'Envoyer une demande de commande' : 'Passer la commande'} <ArrowRight size={16} />
              </Button>
            </Link>

            <p className="flex items-center justify-center gap-3 text-xs text-stone-400">
              <span className="flex items-center gap-1"><Lock size={11} /> Paiement sécurisé</span>
              <span className="flex items-center gap-1"><Truck size={11} /> Livraison suivie</span>
            </p>

            {!foreign && (
              <Link to="/request/cart" className="block">
                <Button variant="ghost" className="w-full" size="md">
                  Commander depuis l'étranger ?
                </Button>
              </Link>
            )}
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