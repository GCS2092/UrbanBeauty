import { useEffect, useState } from 'react';
import OneSignal from 'react-onesignal';
import { Bell } from 'lucide-react';
import { toast } from 'sonner';
import useAuthStore from '../../store/authStore';
import { ANONYMOUS_CART_KEY } from '../../utils/constants';

export default function PushOptIn() {
  const { user } = useAuthStore();
  const [enabled, setEnabled] = useState(false);

  const link = async () => {
    const anonymousId = localStorage.getItem(ANONYMOUS_CART_KEY);
    const id = user?.id || (anonymousId ? `anon_${anonymousId}` : null);
    if (!id) return false;
    await OneSignal.login(String(id));
    return true;
  };

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        if (OneSignal.Notifications.permission && (await link())) setEnabled(true);
      } catch { /* OneSignal indisponible */ }
    }, 2000);
    return () => clearTimeout(timer);
  }, [user?.id]);

  const enable = async () => {
    try {
      if (!OneSignal.Notifications.isPushSupported()) {
        toast.info("Sur iPhone, ajoutez d'abord SonShop à l'écran d'accueil.");
        return;
      }
      await OneSignal.Notifications.requestPermission();
      if (!OneSignal.Notifications.permission) {
        toast.info('Notifications non autorisées.');
        return;
      }
      await OneSignal.User.PushSubscription.optIn();
      if (await link()) setEnabled(true);
    } catch {
      toast.error("Impossible d'activer les notifications.");
    }
  };

  if (enabled) {
    return <p className="mb-6 text-sm text-emerald-600">Nous vous préviendrons avant la fin de la réservation.</p>;
  }

  return (
    <button
      type="button"
      onClick={enable}
      className="mb-6 flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
    >
      <Bell size={16} /> Me prévenir avant la fin
    </button>
  );
}