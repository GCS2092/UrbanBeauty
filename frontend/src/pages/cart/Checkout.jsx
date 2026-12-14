import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, MapPin, CreditCard, Truck, AlertCircle, Copy, CheckCircle2, ShieldCheck, Lock, Pencil, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { addressesApi } from '../../api/addresses.api';
import { couponsApi } from '../../api/coupons.api';
import { ordersApi } from '../../api/orders.api';
import { paymentsApi } from '../../api/payments.api';
import { settingsApi } from '../../api/settings.api';
import { requestsApi } from '../../api/requests.api';
import useCartStore from '../../store/cartStore';
import useAuthStore from '../../store/authStore';
import useDestinationStore from '../../store/destinationStore';
import { formatPrice } from '../../utils/formatPrice';
import {
  getShippingCost,
  getShippingDisplayText,
} from '../../utils/shipping';
import {
  DESTINATIONS,
  DESTINATION_REGIONS,
  PHONE_CODES,
  getDestination,
  isLocalDestination,
  splitPhone,
  joinPhone,
  detectDialCode,
  formatPhoneNational,
  getDialCodeForDestination,
} from '../../utils/destinations';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import PaymentModal from '../../components/checkout/PaymentModal';
import { toast } from 'sonner';
import { STORE_ID } from '../../utils/constants';
import { getAttribution } from '../../utils/attribution';
import { trackMetaEvent } from '../../utils/metaPixel';

// --- Modes de paiement selon destination ---
function getAvailablePaymentMethods(destination) {
  // Paiement à la livraison uniquement en zone locale (Dakar et environs)
  return isLocalDestination(destination)
    ? ['CASH_ON_DELIVERY', 'MOBILE_MONEY']
    : ['MOBILE_MONEY'];
}

const PAYMENT_METHOD_INFO = {
  CASH_ON_DELIVERY: {
    label: 'Paiement à la livraison',
    description: 'Payez en espèces à la réception de votre colis',
    icon: '💵',
  },
  MOBILE_MONEY: {
    label: 'Mobile Money',
    description: 'Wave, Orange Money, Free Money',
    icon: '📱',
  },
};

// --- Composant numéros Mobile Money ---
function MobileMoneyNumbers({ settings }) {
  const [copied, setCopied] = useState(null);

  const numbers = [
    { key: 'wave_number', label: 'Wave', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    { key: 'orange_money_number', label: 'Orange Money', color: 'bg-orange-50 text-orange-700 border-orange-200' },
    { key: 'free_money_number', label: 'Free Money', color: 'bg-green-50 text-green-700 border-green-200' },
  ].filter((n) => settings?.[n.key]);

  if (!numbers.length) return null;

  const handleCopy = (number, label) => {
    navigator.clipboard.writeText(number);
    setCopied(label);
    toast.success(`Numéro ${label} copié !`);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs font-medium text-stone-600">Envoyez le paiement à :</p>
      {numbers.map(({ key, label, color }) => (
        <div key={key} className={`flex items-center justify-between p-2.5 rounded-xl border ${color}`}>
          <div>
            <p className="text-xs font-medium opacity-70">{label}</p>
            <p className="font-semibold text-sm tracking-wide">{settings[key]}</p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(settings[key], label)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/70 hover:bg-white transition-colors text-xs font-medium"
          >
            {copied === label ? <CheckCircle2 size={12} /> : <Copy size={12} />}
            {copied === label ? 'Copié !' : 'Copier'}
          </button>
        </div>
      ))}
      {settings?.payment_instructions && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5 leading-relaxed">
          {settings.payment_instructions}
        </p>
      )}
    </div>
  );
}

// --- Message affiché à la place des numéros pour les zones hors Dakar ---
function PrepaidPaymentNotice({ settings }) {
  const whatsappNumber = (settings?.whatsapp_number || '').replace(/\D/g, '');

  const handleContact = () => {
    if (!whatsappNumber) {
      toast.error('Numéro WhatsApp non configuré.');
      return;
    }
    const msg = encodeURIComponent(
      "Bonjour, je souhaite procéder au paiement Mobile Money pour valider ma commande."
    );
    window.open(`https://wa.me/${whatsappNumber}?text=${msg}`, '_blank');
  };

  return (
    <div className="mt-3 flex items-start gap-2.5 bg-blue-50 border border-blue-200 rounded-xl p-3">
      <AlertCircle size={15} className="text-blue-500 mt-0.5 shrink-0" />
      <div className="flex-1 space-y-2">
        <p className="text-xs text-blue-700 leading-relaxed">
          <strong>Paiement requis pour confirmer votre commande.</strong>{' '}
          Pour cette destination, le paiement à la livraison n'est pas disponible :
          veuillez procéder au paiement Mobile Money afin de sécuriser et confirmer
          votre commande avant expédition.
        </p>
        <button
          type="button"
          onClick={handleContact}
          className="flex items-center justify-center gap-2 w-full text-xs font-semibold text-white bg-[#25D366] hover:bg-[#1ebe5d] rounded-lg py-2 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          Contacter le service pour payer et valider ma commande

        </button>
      </div>
    </div>
  );
}

// --- WhatsApp message builder ---
const buildWhatsAppMessage = ({ cart, formData, subtotal, shippingCost, discount, total, coupon, orderNumber, destination, settings }) => {
  const lines = [];
  const dest = getDestination(destination);
  const destLabel = dest?.label || destination;
  const fullName = [formData.firstName, formData.lastName].filter(Boolean).join(' ');

  lines.push(`*Nouvelle commande SonShop*`);
  lines.push(`Ref: *${orderNumber}*`);
  lines.push('');
  lines.push('*Articles :*');

  cart.items.forEach((item) => {
    const variantLabel = item.variant ? ` (${item.variant.size} - ${item.variant.color})` : '';
    lines.push(`- ${item.product.name}${variantLabel} x${item.quantity} -- ${formatPrice(item.product.price * item.quantity)}`);
  });

  lines.push('');
  lines.push('*Récapitulatif :*');
  lines.push(`Sous-total : ${formatPrice(subtotal)}`);
  lines.push(`Livraison (${destLabel}) : ${getShippingDisplayText(destination, shippingCost, settings)}`);
  if (dest?.delayLabel) {
    lines.push(`⏱ Délai estimé : ${dest.delayLabel}`);
  }

  if (discount > 0) {
    lines.push(`Réduction${coupon ? ` (${coupon.code})` : ''} : -${formatPrice(discount)}`);
  }

  lines.push(`*Total : ${formatPrice(total)}*`);

  lines.push('');
  lines.push('*Livraison :*');
  lines.push(`Destination : ${destLabel}`);
  lines.push(`Nom : ${fullName}`);
  lines.push(`Tél : ${formData.phone}`);
  lines.push(`Adresse : ${formData.street}, ${formData.city}`);
  lines.push('');
  lines.push(`Paiement : ${formData.paymentMethod === 'MOBILE_MONEY' ? 'Mobile Money' : 'À la livraison'}`);

  if (formData.notes) {
    lines.push('');
    lines.push(`Notes : ${formData.notes}`);
  }

  return encodeURIComponent(lines.join('\n'));
};

// --- Schema ---
const schema = z.object({
  firstName: z.string().min(2, 'Veuillez indiquer votre prénom'),
  lastName: z.string().min(2, 'Veuillez indiquer votre nom'),
  phone: z.string().min(6, 'Veuillez indiquer un numéro de téléphone valide'),
  countryCode: z.string().optional(),
  cityId: z.string().optional(),
  cityName: z.string().optional(),
  city: z.string().optional(),
  destination: z.string().min(1, 'Veuillez choisir une destination'),
  street: z.string().min(3, 'Veuillez indiquer votre adresse'),
  neighborhood: z.string().optional(),
  paymentMethod: z.enum(['CASH_ON_DELIVERY', 'MOBILE_MONEY']),
  notes: z.string().optional(),
  guestEmail: z.string().email('Veuillez indiquer une adresse email valide').optional().or(z.literal('')),
});

// Sépare un nom complet en prénom / nom (premier mot = prénom, reste = nom)
function splitFullName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { firstName: parts[0] || '', lastName: '' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

// --- Composant principal ---
export default function Checkout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { cart, getTotalPrice, clearCart } = useCartStore();

  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [pendingOrderData, setPendingOrderData] = useState(null);
  const [whatsappSent, setWhatsappSent] = useState(false);
  const [deliverToOther, setDeliverToOther] = useState(false);
  const [editingAddress, setEditingAddress] = useState(false);
  const [phoneDial, setPhoneDial] = useState(() => detectDialCode() || '+221');
  const [phoneNational, setPhoneNational] = useState('');

  const [paymentMode, setPaymentMode] = useState('idle');
  const [createdOrder, setCreatedOrder] = useState(null);

  const { data: addresses } = useQuery({
    queryKey: ['addresses'],
    queryFn: () => addressesApi.getAll().then((r) => r.data),
    enabled: !!user,
  });

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsApi.getPublic().then((r) => r.data),
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      paymentMethod: 'CASH_ON_DELIVERY',
      destination: getDestination(useDestinationStore.getState().destination) ? useDestinationStore.getState().destination : 'SENEGAL',
    },
  });

  const paymentMethod = watch('paymentMethod');
  const destination = watch('destination');

  const fillFromAddress = (addr) => {
    const { firstName, lastName } = splitFullName(addr.fullName);
    setValue('firstName', firstName);
    setValue('lastName', lastName);
    const { dial, national } = splitPhone(addr.phone);
    setPhoneDial(dial);
    setPhoneNational(formatPhoneNational(national));
    setValue('phone', joinPhone(dial, national));
    setValue('street', addr.street);
    setValue('city', addr.city);
  };

  const defaultAddress = addresses?.find((a) => a.isDefault) || addresses?.[0];

  const isAddressComplete = !!(
    defaultAddress?.fullName &&
    defaultAddress?.phone &&
    defaultAddress?.street &&
    defaultAddress?.city
  );

  const showForm = !user || deliverToOther || !isAddressComplete || editingAddress;

  useEffect(() => {
    if (!user || deliverToOther) return;

    if (defaultAddress) {
      fillFromAddress(defaultAddress);
    } else {
      if (user.firstName) setValue('firstName', user.firstName);
      if (user.lastName) setValue('lastName', user.lastName);
      if (user.phone) {
        const { dial, national } = splitPhone(user.phone);
        setPhoneDial(dial);
        setPhoneNational(formatPhoneNational(national));
        setValue('phone', joinPhone(dial, national));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, addresses, deliverToOther]);

  // Indicatif par défaut : détection navigateur d'abord, sinon réglage admin
  useEffect(() => {
    if (!detectDialCode() && settings?.default_country_code) {
      setPhoneDial(settings.default_country_code);
    }
  }, [settings?.default_country_code]);

  const handlePhonePartsChange = (dial, national) => {
    const formatted = formatPhoneNational(national);
    setPhoneDial(dial);
    setPhoneNational(formatted);
    setValue('phone', joinPhone(dial, formatted), { shouldValidate: true });
  };

  const handleDestinationChange = (value) => {
    setValue('destination', value);
    useDestinationStore.getState().setDestination(value);
    const availableMethods = getAvailablePaymentMethods(value);
    if (!availableMethods.includes(paymentMethod)) {
      setValue('paymentMethod', 'MOBILE_MONEY');
    }
    // Adapter l'indicatif téléphone à la destination
    const newDial = getDialCodeForDestination(value);
    if (newDial && newDial !== phoneDial) {
      setPhoneDial(newDial);
      setPhoneNational('');
      setValue('phone', joinPhone(newDial, ''), { shouldValidate: true });
    }
  };

  const availablePaymentMethods = getAvailablePaymentMethods(destination);
  const selectedDest = getDestination(destination);
  // Zones hors Dakar : paiement intégral Mobile Money requis avant expédition
  const requiresPrepaid = selectedDest ? !selectedDest.isLocal : false;

  const totalQuantity = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;
  const subtotal = getTotalPrice();

  const shippingCost = getShippingCost(destination, settings, {
    itemCount: totalQuantity,
    subtotal,
  });
  const discount = coupon
    ? coupon.type === 'PERCENTAGE'
      ? Math.round((subtotal * coupon.value) / 100)
      : coupon.value
    : 0;
  const total = subtotal + shippingCost - discount;

  const depositThreshold = Number(settings?.deposit_threshold || 0);
  const depositPercent = Number(settings?.deposit_percent || 30);
  const requiresDeposit =
    isLocalDestination(destination) &&
    paymentMethod === 'CASH_ON_DELIVERY' &&
    depositThreshold > 0 &&
    subtotal >= depositThreshold;
  const depositAmount = requiresDeposit ? Math.ceil((subtotal * depositPercent) / 100) : 0;

  const buildOrderPayload = (formData) => {
    // ✅ Identifiants panier : permettent au backend de convertir les
    // réservations panier (expiresAt) en réservation commande sans double
    // comptage du stock.
    const cartParams = useCartStore.getState().getCartParams(user?.id);
    return {
    storeId: STORE_ID,
    items: cart.items.map((item) => ({
      productId: item.product.id,
      variantId: item.variant?.id || null,
      productName: item.product.name,
      variantLabel: item.variant ? `${item.variant.size} - ${item.variant.color}` : null,
      price: item.product.price,
      quantity: item.quantity,
    })),
    cartItemIds: cart.items.map((item) => item.id),
    anonymousId: cartParams.anonymousId,
    paymentMethod: formData.paymentMethod,
    shippingAddress: {
      fullName: [formData.firstName, formData.lastName].filter(Boolean).join(' '),
      phone: formData.phone,
      street: formData.street,
      city: formData.city,
      country: 'Sénégal',
    },
    shippingCost,
    notes: formData.notes,
    couponId: coupon?.id || null,
    guestEmail: !user ? formData.guestEmail : undefined,
    guestName: !user ? [formData.firstName, formData.lastName].filter(Boolean).join(' ') : undefined,
    guestPhone: formData.phone,
    destination: formData.destination,
    attribution: getAttribution(),
    };
  };

  const handleValidateCoupon = async () => {
    if (!couponCode.trim()) return;
    setValidatingCoupon(true);
    try {
      const { data } = await couponsApi.validate(couponCode, subtotal, STORE_ID);
      setCoupon(data.coupon);
      toast.success(
        `Coupon appliqué : -${data.coupon.type === 'PERCENTAGE' ? data.coupon.value + '%' : formatPrice(data.discount)}`
      );
    } catch (err) {
      toast.error(err.message || 'Coupon invalide');
      setCoupon(null);
    } finally {
      setValidatingCoupon(false);
    }
  };

  const { mutate: placeOrder, isPending } = useMutation({
    mutationFn: (data) => ordersApi.create(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      clearCart(user?.id);
      setShowPaymentModal(false);
      toast.success('Votre commande a été enregistrée avec succès ! Nous vous tiendrons informé de chaque étape.');

      if (user && !user.phone) {
        setTimeout(() => {
          toast.info('💡 Enregistrez votre numéro dans vos paramètres pour commander plus vite !', {
            duration: 6000,
            action: {
              label: 'Mes paramètres',
              onClick: () => navigate('/account/settings'),
            },
          });
        }, 1500);
      }

      navigate(`/orders/${res.data.orderNumber}`);
    },
    onError: (err) => {
      toast.error(err.message || 'Une erreur est survenue lors de l\'enregistrement de votre commande. Veuillez réessayer.');
    },
  });

  const { mutate: placeDraftOrder, isPending: isDraftPending } = useMutation({
    mutationFn: (data) => ordersApi.create({ ...data, status: 'DRAFT' }),
    onSuccess: (res, variables) => {
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      clearCart(user?.id);
      const orderNumber = res.data.orderNumber;
      const whatsappNumber = (settings?.whatsapp_number || '').replace(/\D/g, '');
      const message = buildWhatsAppMessage({
        cart,
        formData: variables._formData,
        subtotal,
        shippingCost,
        discount,
        total,
        coupon,
        orderNumber,
        destination,
        settings,
      });
      window.open(`https://wa.me/${whatsappNumber}?text=${message}`, '_blank');
      setWhatsappSent(true);
      toast.success('Votre commande a été enregistrée ! Envoyez le message WhatsApp pour confirmer.');
    },
    onError: (err) => {
      toast.error(err.message || 'Une erreur est survenue lors de l\'enregistrement de votre commande. Veuillez réessayer.');
    },
  });

  const { mutate: placeOrderWithCinetpay, isPending: isPendingCinetpay } = useMutation({
    mutationFn: async (data) => {
      const { data: order } = await ordersApi.create(data);
      setCreatedOrder(order);
      const { data: payment } = await paymentsApi.initier(order.id);
      return { order, payment };
    },
    onSuccess: ({ payment }) => {
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      clearCart(user?.id);
      window.location.href = payment.paymentUrl;
    },
    onError: (err) => {
      console.error('CinetPay indisponible, bascule manuelle:', err.message);
      toast.info('Paiement automatique indisponible pour le moment. Utilisez le paiement manuel ci-dessous.');
      setPaymentMode('fallback');
      setShowPaymentModal(true);
    },
  });

  const onInvalid = (errs) => {
    const first = Object.values(errs)[0];
    toast.error(first?.message || 'Veuillez verifier les champs du formulaire.');
  };

  const onSubmit = (formData) => {
    if (!cart?.items?.length) return toast.error('Votre panier est vide');
    trackMetaEvent('InitiateCheckout', {
      content_ids: cart.items.map((item) => item.product.id),
      content_type: 'product',
      num_items: totalQuantity,
      value: total,
      currency: 'XOF',
    });
    if (formData.paymentMethod === 'MOBILE_MONEY') {
      setPendingOrderData(buildOrderPayload(formData));
      setPaymentMode('redirecting');
      placeOrderWithCinetpay(buildOrderPayload(formData));
      return;
    }
    placeOrder(buildOrderPayload(formData));
  };

  const onWhatsAppInfo = (formData) => {
    if (!cart?.items?.length) return toast.error('Votre panier est vide');
    const whatsappNumber = (settings?.whatsapp_number || '').replace(/\D/g, '');
    if (!whatsappNumber) { toast.error('Numéro WhatsApp non configuré.'); return; }
    const dest = getDestination(formData.destination);
    const lines = [
      "Bonjour, j'aimerais avoir des informations sur les produits suivants :",
      '',
      ...cart.items.map((item) => {
        const v = item.variant ? ` (${item.variant.size} - ${item.variant.color})` : '';
        return `- ${item.product.name}${v} x${item.quantity}`;
      }),
      '',
      `Destination souhaitée : ${dest?.label || formData.destination}`,
      `Total estimé (articles + livraison) : ${formatPrice(subtotal + getShippingCost(formData.destination, settings, { itemCount: totalQuantity, subtotal }))}`,
    ];
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
  };

  const onWhatsAppOrder = (formData) => {
    if (!cart?.items?.length) return toast.error('Votre panier est vide');
    const whatsappNumber = (settings?.whatsapp_number || '').replace(/\D/g, '');
    if (!whatsappNumber) { toast.error('Numéro WhatsApp non configuré.'); return; }
    const payload = buildOrderPayload(formData);
    placeDraftOrder({ ...payload, _formData: formData });
  };

  const handleConfirmPayment = () => {
    if (createdOrder) {
      setShowPaymentModal(false);
      toast.success('Commande enregistrée, en attente de vérification manuelle.');
      navigate(`/orders/${createdOrder.orderNumber}`);
      return;
    }
    if (pendingOrderData) placeOrder(pendingOrderData);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        onConfirm={handleConfirmPayment}
        total={total}
        settings={settings}
        isPending={isPending}
        orderData={pendingOrderData}
        mode={paymentMode}
      />

      {paymentMode === 'redirecting' && isPendingCinetpay && (
        <div className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center">
          <div className="bg-white rounded-2xl p-8 flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-[3px] border-rose-200 border-t-rose-500 rounded-full animate-spin" />
            <p className="text-sm text-stone-600">Redirection vers le paiement sécurisé...</p>
          </div>
        </div>
      )}

      <Link
        to="/cart"
        className="inline-flex items-center gap-1 text-sm text-stone-400 hover:text-stone-700 mb-6 transition-colors"
      >
        <ChevronLeft size={16} /> Retour au panier
      </Link>

      {/* Barre de progression */}
      <div className="flex items-center gap-2 mb-8">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-rose-500 text-white text-xs font-bold flex items-center justify-center">1</div>
          <span className="text-sm font-medium text-stone-700 hidden sm:block">Panier</span>
        </div>
        <div className="flex-1 h-px bg-rose-200 max-w-[40px]" />
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-rose-500 text-white text-xs font-bold flex items-center justify-center">2</div>
          <span className="text-sm font-medium text-rose-500 hidden sm:block">Livraison & paiement</span>
        </div>
        <div className="flex-1 h-px bg-stone-200 max-w-[40px]" />
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-stone-200 text-stone-400 text-xs font-bold flex items-center justify-center">3</div>
          <span className="text-sm text-stone-400 hidden sm:block">Confirmation</span>
        </div>
      </div>

      <h1 className="text-3xl font-bold text-stone-800 mb-8">Finaliser la commande</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Formulaire */}
        <form id="checkout-form" onSubmit={handleSubmit(onSubmit, onInvalid)} className="lg:col-span-2 space-y-6">


          {user && (
            <div className="bg-white rounded-2xl border border-stone-100 p-5">
              <h2 className="font-semibold text-stone-800 mb-3">Livrer à</h2>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setDeliverToOther(false);
                    setEditingAddress(false);
                  }}
                  className={`p-3.5 rounded-xl border text-sm font-medium transition-colors ${
                    !deliverToOther
                      ? 'border-rose-400 bg-rose-50/50 text-rose-600'
                      : 'border-stone-200 text-stone-500 hover:border-stone-300'
                  }`}
                >
                  Moi-même
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeliverToOther(true);
                    setEditingAddress(true);
                    setValue('firstName', '');
                    setValue('lastName', '');
                    setValue('phone', '');
                    setPhoneDial(detectDialCode() || '+221');
                    setPhoneNational('');
                    setValue('street', '');
                    setValue('city', '');
                  }}
                  className={`p-3.5 rounded-xl border text-sm font-medium transition-colors ${
                    deliverToOther
                      ? 'border-rose-400 bg-rose-50/50 text-rose-600'
                      : 'border-stone-200 text-stone-500 hover:border-stone-300'
                  }`}
                >
                  Pour quelqu'un d'autre
                </button>
              </div>
            </div>
          )}

          {!user && (
            <div className="bg-white rounded-2xl border border-stone-100 p-5 space-y-3">
              <h2 className="font-semibold text-stone-800">Email de confirmation</h2>
              <Input
                label="Email (pour suivre votre commande)"
                placeholder="Entrez votre adresse email"
                error={errors.guestEmail?.message}
                {...register('guestEmail')}
              />
              <p className="text-xs text-stone-400">
                Vous pourrez retrouver vos commandes en vous connectant avec cet email.
              </p>
            </div>
          )}

          {/* Destination */}
          <div className="bg-white rounded-2xl border border-stone-100 p-5 space-y-3">
            <h2 className="font-semibold text-stone-800 flex items-center gap-2">
              <Truck size={17} className="text-rose-400" /> Destination
            </h2>

            <select
              value={destination}
              onChange={(e) => handleDestinationChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-base outline-none focus:ring-2 focus:ring-rose-300 focus:border-rose-400 transition-all bg-white"
            >
              {DESTINATION_REGIONS.map((region) => (
                <optgroup key={region} label={region}>
                  {DESTINATIONS.filter((d) => d.region === region).map((dest) => (
                    <option key={dest.value} value={dest.value}>
                      {dest.flag} {dest.label} — {dest.delayLabel}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {errors.destination && (
              <p className="text-xs text-red-500">{errors.destination.message}</p>
            )}

            {selectedDest && (
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{selectedDest.flag}</span>
                  <div>
                    <p className="text-sm font-semibold text-stone-800">{selectedDest.label}</p>
                    <p className="text-xs text-stone-400">{selectedDest.description}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs pt-1">
                  <span className="text-stone-500">
                    ⏱ Délai estimé : <strong className="text-stone-700">{selectedDest.delayLabel}</strong>
                  </span>
                  <span className="text-stone-500">
                    💰 Livraison :{' '}
                    <strong className="text-stone-700">
                      {getShippingDisplayText(
                        destination,
                        getShippingCost(destination, settings, { itemCount: totalQuantity, subtotal }),
                        settings
                      )}
                    </strong>
                  </span>
                </div>
                {!selectedDest.isLocal && (
                  <p className="text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1.5">
                    Zone hors Dakar : paiement Mobile Money intégral requis avant expédition.
                  </p>
                )}
                {selectedDest.value === 'OTHER' && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-2">
                    <p className="text-xs text-amber-800 font-medium">
                      💡 Pour les pays non listés, nous vous recommandons d'utiliser notre formulaire de demande de commande pour obtenir un devis personnalisé.
                    </p>
                    <Link
                      to="/request/location"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 hover:text-amber-800 underline"
                    >
                      Passer par le formulaire de demande <ArrowRight size={12} />
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Adresse */}
          {!showForm ? (
            <div className="bg-white rounded-2xl border border-stone-100 p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-stone-800 flex items-center gap-2">
                  <MapPin size={17} className="text-rose-400" /> Livraison à
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingAddress(true)}
                  className="flex items-center gap-1 text-sm text-rose-500 hover:text-rose-600 font-medium"
                >
                  <Pencil size={13} /> Modifier
                </button>
              </div>
              <p className="text-sm font-medium text-stone-800">
                {[watch('firstName'), watch('lastName')].filter(Boolean).join(' ')}
              </p>
              <p className="text-sm text-stone-500">{watch('phone')}</p>
              <p className="text-sm text-stone-500">{watch('street')}, {watch('city')}</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-stone-100 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-stone-800 flex items-center gap-2">
                  <MapPin size={17} className="text-rose-400" /> Adresse de livraison
                </h2>
                {user && !deliverToOther && isAddressComplete && (
                  <button
                    type="button"
                    onClick={() => setEditingAddress(false)}
                    className="text-sm text-stone-400 hover:text-stone-600"
                  >
                    Annuler
                  </button>
                )}
              </div>

              {!deliverToOther && addresses?.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {addresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => fillFromAddress(addr)}
                      className="text-left p-3 rounded-xl border border-stone-200 hover:border-rose-300 hover:bg-rose-50/50 transition-colors"
                    >
                      <p className="font-medium text-stone-800 text-sm">{addr.label}</p>
                      <p className="text-xs text-stone-400 mt-0.5">{addr.street}, {addr.city}</p>
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Prénom"
                  placeholder="Entrez votre prénom"
                  error={errors.firstName?.message}
                  {...register('firstName')}
                />
                <Input
                  label="Nom"
                  placeholder="Entrez votre nom"
                  error={errors.lastName?.message}
                  {...register('lastName')}
                />
              </div>

              {/* Téléphone : indicatif pays + numéro national */}
              <div>
                <label className="text-sm font-medium text-stone-700 block mb-1.5">
                  Téléphone <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  <select
                    value={phoneDial}
                    onChange={(e) => handlePhonePartsChange(e.target.value, phoneNational)}
                    className="w-32 shrink-0 px-2.5 py-2.5 rounded-xl border border-stone-200 text-sm outline-none focus:ring-2 focus:ring-rose-300 focus:border-rose-400 transition-all bg-white"
                  >
                    {PHONE_CODES.map((c) => (
                      <option key={`${c.dial}-${c.country}`} value={c.dial}>
                        {c.flag} {c.dial} {c.country}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phoneNational}
                    onChange={(e) => handlePhonePartsChange(phoneDial, e.target.value)}
                    placeholder="Entrez votre numéro"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-200 text-base outline-none focus:ring-2 focus:ring-rose-300 focus:border-rose-400 transition-all"
                  />
                </div>
                {errors.phone?.message && (
                  <p className="text-xs text-red-500 mt-1">{errors.phone.message}</p>
                )}
                {watch('phone') && (
                  <p className="text-xs text-stone-400 mt-1">
                    Numéro complet : {watch('phone')}
                  </p>
                )}
              </div>
              <Input
                label="Adresse"
                placeholder="Entrez votre adresse complète (rue, numéro, bp...)"
                error={errors.street?.message}
                {...register('street')}
              />
              <Input
                label="Quartier / repère"
                placeholder="Entrez votre quartier ou un point de repère"
                error={errors.city?.message}
                {...register('city')}
              />
              <div>
                <label className="text-sm font-medium text-stone-700 block mb-1.5">
                  Notes (optionnel)
                </label>
                <textarea
                  {...register('notes')}
                  rows={2}
                  placeholder="Entrez vos instructions (optionnel)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-base outline-none focus:ring-2 focus:ring-rose-300 focus:border-rose-400 resize-none transition-all"
                />
              </div>
            </div>
          )}

          {/* Mode de paiement */}
          <div className="bg-white rounded-2xl border border-stone-100 p-5 space-y-3">
            <h2 className="font-semibold text-stone-800 flex items-center gap-2">
              <CreditCard size={17} className="text-rose-400" /> Mode de paiement
            </h2>

            {requiresPrepaid && (
              <div className="flex items-start gap-2.5 bg-blue-50 border border-blue-200 rounded-xl p-3">
                <AlertCircle size={15} className="text-blue-500 mt-0.5 shrink-0" />
                <p className="text-xs text-blue-700 leading-relaxed">
                  Pour cette destination, le <strong>paiement intégral est requis avant expédition</strong>.
                  Le paiement à la livraison n'est pas disponible.
                </p>
              </div>
            )}

            <div className="space-y-2">
              {availablePaymentMethods.map((method) => {
                const info = PAYMENT_METHOD_INFO[method];
                const isSelected = paymentMethod === method;
                return (
                  <label
                    key={method}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-rose-400 bg-rose-50/50'
                        : 'border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <input
                      type="radio"
                      value={method}
                      {...register('paymentMethod')}
                      className="accent-rose-500 mt-0.5"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span>{info.icon}</span>
                        <span className="text-sm font-medium text-stone-700">{info.label}</span>
                      </div>
                      <p className="text-xs text-stone-400 mt-0.5">{info.description}</p>

                      {method === 'MOBILE_MONEY' && isSelected && requiresPrepaid && (
                        <PrepaidPaymentNotice settings={settings} />
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            {requiresDeposit && (
              <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl p-3">
                <AlertCircle size={15} className="text-amber-600 mt-0.5 shrink-0" />
                <div className="text-xs text-amber-700 leading-relaxed space-y-1">
                  <p>
                    <strong>Acompte requis pour cette commande.</strong>{' '}
                    Un acompte de {depositPercent}% ({formatPrice(depositAmount)}) vous sera demandé
                    par téléphone ou WhatsApp avant l'expédition.
                  </p>
                  <p>Le solde ({formatPrice(subtotal - depositAmount)}) sera réglé à la livraison.</p>
                </div>
              </div>
            )}
          </div>
        </form>

        {/* Récap commande */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-stone-100 p-5 space-y-4">
            <h2 className="font-semibold text-stone-800">Votre commande</h2>

            <div className="space-y-3 max-h-52 overflow-y-auto">
              {cart?.items?.map((item) => (
                <div key={item.id} className="flex gap-3 items-center">
                  <div className="w-12 h-12 rounded-xl bg-stone-50 overflow-hidden shrink-0">
                    {item.product.images?.[0] ? (
                      <img
                        src={item.product.images.find((i) => i.isMain)?.url || item.product.images[0].url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-300">?</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-stone-800 truncate">{item.product.name}</p>
                    <p className="text-xs text-stone-400">x{item.quantity}</p>
                  </div>
                  <span className="text-xs font-semibold text-stone-800">
                    {formatPrice(item.product.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon */}
            <div className="flex gap-2 pt-2 border-t border-stone-100">
              <input
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Entrez votre code promo"
                className="flex-1 px-3 py-2 rounded-xl border border-stone-200 text-base outline-none focus:ring-2 focus:ring-rose-300 focus:border-rose-400 transition-all"
              />
              <Button variant="outline" size="sm" loading={validatingCoupon} onClick={handleValidateCoupon}>
                Appliquer
              </Button>
            </div>

            {/* Totaux */}
            <div className="space-y-2 text-sm border-t border-stone-100 pt-3">
              <div className="flex justify-between text-stone-600">
                <span>Sous-total</span><span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Livraison {selectedDest && `(${selectedDest.label})`}</span>
                <span className="text-right max-w-[55%]">
                  {getShippingDisplayText(destination, shippingCost, settings)}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Réduction</span><span>-{formatPrice(discount)}</span>
                </div>
              )}
              {selectedDest?.delayLabel && (
                <div className="flex justify-between text-stone-500 text-xs">
                  <span>Délai estimé</span>
                  <span className="font-medium">{selectedDest.delayLabel}</span>
                </div>
              )}
              {requiresDeposit && (
                <div className="flex justify-between text-amber-600 text-xs">
                  <span>Acompte ({depositPercent}%)</span>
                  <span>{formatPrice(depositAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-stone-900 pt-2 border-t border-stone-100 text-base">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            {/* Rassurance */}
            <div className="flex items-center justify-center gap-4 text-xs text-stone-400 py-1 border-t border-stone-100 pt-3">
              <span className="flex items-center gap-1"><Lock size={11} /> Paiement sécurisé</span>
              <span className="flex items-center gap-1"><ShieldCheck size={11} /> Données protégées</span>
              <span className="flex items-center gap-1"><Truck size={11} /> Livraison suivie</span>
            </div>

            {/* Bouton commande */}
            <Button
              type="submit"
              form="checkout-form"
              className="w-full"
              size="lg"
              loading={isPending || isPendingCinetpay}
            >
              {paymentMethod === 'MOBILE_MONEY' ? 'Payer par Mobile Money' : 'Confirmer la commande'}
            </Button>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-stone-100" />
              <span className="text-xs text-stone-400">ou</span>
              <div className="flex-1 h-px bg-stone-100" />
            </div>

            {/* Boutons WhatsApp */}
            {whatsappSent ? (
              <div className="w-full rounded-2xl bg-green-50 border border-green-200 p-4 text-center space-y-2">
                <p className="text-sm font-semibold text-green-700">Message WhatsApp ouvert !</p>
                <p className="text-xs text-green-600">
                  Votre commande est enregistrée en brouillon. Elle sera confirmée dès que vous
                  aurez envoyé le message et que nous l'aurons validée.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={isDraftPending}
                  onClick={() => onWhatsAppOrder(getValues())}
                  className="w-full flex items-center justify-center gap-2.5 bg-[#25D366] hover:bg-[#1ebe5d] disabled:opacity-60 text-white font-semibold text-sm py-3.5 rounded-2xl transition-colors"
                >
                  {isDraftPending ? (
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                    </svg>
                  )}
                  Valider ma commande via WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => onWhatsAppInfo(getValues())}
                  className="w-full flex items-center justify-center gap-2 border border-[#25D366] text-[#128C7E] hover:bg-green-50 font-medium text-sm py-3 rounded-2xl transition-colors"
                >
                  Demander des informations via WhatsApp
                </button>
              </div>
            )}

            <p className="text-xs text-stone-400 text-center">
              La commande sera enregistrée et un message pré-rempli s'ouvrira dans WhatsApp.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
