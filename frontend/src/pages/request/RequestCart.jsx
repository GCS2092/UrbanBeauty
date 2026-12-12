import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, ArrowRight, Trash2, Plus, Minus } from 'lucide-react';
import useCartStore from '../../store/cartStore';
import useAuthStore from '../../store/authStore';
import { formatPrice } from '../../utils/formatPrice';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { toast } from 'sonner';

export default function RequestCart() {
  const { cart, loading, fetchCart, updateItem, removeItem, getTotalPrice } = useCartStore();
  const { user } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => { fetchCart(user?.id); }, [user?.id]);

  const items = cart?.items || [];

  const handleUpdate = (itemId, quantity) => {
    updateItem(user?.id, itemId, quantity);
  };

  const handleRemove = async (itemId) => {
    try {
      await removeItem(user?.id, itemId);
      toast.success('Article retiré');
    } catch {
      toast.error('Erreur');
    }
  };

  if (loading) return <div className="flex justify-center py-24"><Spinner size="lg" /></div>;

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-stone-50 p-4 sm:p-6 lg:p-8">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-stone-200 p-8 text-center">
          <ShoppingBag size={48} className="mx-auto text-stone-300 mb-4" />
          <h1 className="text-2xl font-bold text-stone-900 mb-2">Votre panier est vide</h1>
          <p className="text-stone-500 mb-6">Ajoutez des produits pour créer une demande de commande.</p>
          <Link to="/products">
            <Button>Voir les produits</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-stone-900">Votre panier</h1>
          <p className="text-stone-500 text-sm mt-1">
            Sélectionnez vos articles pour envoyer une demande de commande.
          </p>
        </div>

        <div className="space-y-3 mb-6">
          {items.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl border border-stone-200 p-4 flex gap-4">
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
                <p className="text-rose-500 font-bold text-base mt-1">{formatPrice(item.product.price)}</p>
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
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 mb-6">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-stone-600">Sous-total indicatif</span>
            <span className="font-semibold text-stone-900">{formatPrice(getTotalPrice())}</span>
          </div>
          <p className="text-xs text-stone-400 italic">
            Livraison et assurance à confirmer par notre équipe.
          </p>
        </div>

        <div className="flex gap-3">
          <Link to="/products" className="flex-1">
            <Button variant="ghost" className="w-full" size="lg">
              Continuer mes achats
            </Button>
          </Link>
          <Link to="/request/location" className="flex-1">
            <Button className="w-full" size="lg">
              Continuer <ArrowRight size={16} />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
