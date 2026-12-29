import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Timer } from 'lucide-react';
import useCartStore from '../../store/cartStore';



export default function CartExpiryBanner() {
  const { cart } = useCartStore();
  const { pathname } = useLocation();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const times = (cart?.items || [])
    .filter((item) => item.expiresAt)
    .map((item) => {
      const end = new Date(item.expiresAt).getTime();
      const duration = item.updatedAt ? end - new Date(item.updatedAt).getTime() : 0;
      // Dernier quart de la réservation, entre 2 et 10 minutes
      const lead = Math.min(10 * 60 * 1000, Math.max(2 * 60 * 1000, duration / 4));
      const left = end - now;
      return left > 0 && left <= lead ? left : 0;
    })
    .filter(Boolean);
  const remaining = times.length ? Math.min(...times) : 0;

  if (!remaining) return null;
  if (pathname.startsWith('/cart') || pathname.includes('checkout')) return null;

  const total = Math.floor(remaining / 1000);
  const time = `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;

  return (
    <div className="flex items-center justify-center gap-2 bg-rose-600 text-white text-xs px-3 py-2">
      <Timer size={14} className="shrink-0" />
      <span>Plus que <strong className="tabular-nums">{time}</strong> pour finaliser votre panier</span>
      <Link to="/cart" className="shrink-0 bg-white text-rose-600 font-semibold rounded-full px-3 py-1">
        Voir
      </Link>
    </div>
  );
}