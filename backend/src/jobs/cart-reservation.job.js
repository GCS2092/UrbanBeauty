const prisma = require('../config/database');
const { sendEmail } = require('../config/email');
const { releaseReservation } = require('../modules/products/stock.service');
const {
  buildCartReminderEmail,
  buildCartExpiredEmail,
} = require('../utils/email.utils');
const { sendPushNotification } = require('../services/notification.service');

const CLIENT_URL =
  process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173';

// Rappel envoyé quand il reste ce temps (ou moins) avant l'expiration.
const REMINDER_WINDOW_MS = 10 * 60 * 1000; // rappel au plus tôt
const REMINDER_MIN_MS = 2 * 60 * 1000;     // rappel au plus tard

// Rappel au dernier quart de la réservation, entre 2 et 10 minutes avant la fin.
function isReminderDue(item, now) {
  const duration = item.expiresAt - item.updatedAt;
  const lead = Math.min(REMINDER_WINDOW_MS, Math.max(REMINDER_MIN_MS, duration / 4));
  return item.expiresAt - now <= lead;
}

// Paniers sans propriétaire (invités / anonymes) non touchés depuis 30 jours.
const STALE_CART_AGE_MS = 30 * 24 * 60 * 60 * 1000;

const cartItemInclude = {
  cart: {
    include: {
      user: { select: { email: true, firstName: true, lastName: true } },
    },
  },
  product: {
    select: {
      name: true,
      price: true,
      store: { select: { name: true, code: true } },
      images: { where: { isMain: true }, take: 1 },
    },
  },
  variant: { select: { size: true, color: true } },
};

function toEmailItems(items) {
  return items.map((item) => ({
    productName: item.product?.name || 'Produit',
    variantLabel: item.variant ? `${item.variant.size} — ${item.variant.color}` : null,
    quantity: item.quantity,
    price: item.product?.price || 0,
    imageUrl:
      item.product?.images?.[0]?.url || null,
    expiresAt: item.expiresAt,
  }));
}

function pickStore(items) {
  const store = items.find((i) => i.product?.store)?.product?.store;
  return { storeName: store?.name || 'SonShop', storeCode: store?.code || 'SONSHOP' };
}

async function sendCartEmails(items, builder) {
  const cart = items[0]?.cart;
  const email = cart?.user?.email;
  if (!email) return false; // panier invité : pas d'email connu

  const customerName = cart.user
    ? `${cart.user.firstName || ''} ${cart.user.lastName || ''}`.trim()
    : null;
  const { storeName, storeCode } = pickStore(items);
  const expiresAt = items.reduce(
    (min, i) => (i.expiresAt && (!min || i.expiresAt < min) ? i.expiresAt : min),
    null
  );

  const { subject, html } = builder({
    customerName,
    items: toEmailItems(items),
    expiresAt,
    cartUrl: `${CLIENT_URL}/cart`,
    storeName,
    storeCode,
  });

  try {
    await sendEmail({ to: email, subject, html });
    return true;
  } catch (err) {
    console.error('[cart-reservation] Erreur envoi email:', err.message);
    return false;
  }
}

// ─── Expiration : libère le stock et supprime les articles expirés ──────────
async function expireCartReservations() {
  const now = new Date();
  const expired = await prisma.cartItem.findMany({
    where: { expiresAt: { not: null, lte: now } },
    include: cartItemInclude,
    take: 200,
  });

  if (!expired.length) return { expired: 0 };

  const byCart = new Map();
  for (const item of expired) {
    const list = byCart.get(item.cartId) || [];
    list.push(item);
    byCart.set(item.cartId, list);
  }

  for (const items of byCart.values()) {
    await prisma.$transaction(async (tx) => {
      const toRelease = items
        .filter((i) => i.reservedQty > 0)
        .map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.reservedQty,
        }));
      if (toRelease.length) {
        await releaseReservation(tx, toRelease);
      }
      await tx.cartItem.deleteMany({
        where: { id: { in: items.map((i) => i.id) } },
      });
    });

    await sendCartEmails(items, buildCartExpiredEmail);
  }

  return { expired: expired.length };
}

// ─── Rappel : email ~5 min avant expiration (une seule fois par article) ─────
async function sendCartReservationReminders() {
  const now = new Date();
  const horizon = new Date(now.getTime() + REMINDER_WINDOW_MS);

  const candidates = await prisma.cartItem.findMany({
    where: {
      expiresAt: { gt: now, lte: horizon },
      reminderSentAt: null,
      reservedQty: { gt: 0 },
    },
    include: cartItemInclude,
    take: 200,
  });
  const items = candidates.filter((item) => isReminderDue(item, now));

  if (!items.length) return { reminded: 0 };

  const byCart = new Map();
  for (const item of items) {
    const list = byCart.get(item.cartId) || [];
    list.push(item);
    byCart.set(item.cartId, list);
  }

  let reminded = 0;
  for (const cartItems of byCart.values()) {
    const cart = cartItems[0]?.cart;
    const externalId = cart?.userId || (cart?.anonymousId ? `anon_${cart.anonymousId}` : null);

    const emailSent = await sendCartEmails(cartItems, buildCartReminderEmail);
    const pushSent = externalId
      ? await sendPushNotification({
          userId: externalId,
          title: 'Votre panier expire bientôt',
          message: 'Plus que quelques minutes pour finaliser votre commande.',
          url: '/cart',
        })
      : false;
    if (emailSent || pushSent) {
      await prisma.cartItem.updateMany({
        where: { id: { in: cartItems.map((i) => i.id) } },
        data: { reminderSentAt: new Date() },
      });
      reminded += cartItems.length;
    }
  }

  return { reminded };
}

// ─── Nettoyage : supprime les paniers orphelins de plus de 30 jours ─────────
// Cible les paniers sans userId (invités anonymes ou paniers vides créés par
// findOrCreateCart). Sécurité : on ignore tout panier contenant une réservation
// encore valide, et on libère d'éventuelles réservations résiduelles.
async function cleanupStaleCarts() {
  const cutoff = new Date(Date.now() - STALE_CART_AGE_MS);

  const staleCarts = await prisma.cart.findMany({
    where: {
      userId: null,
      updatedAt: { lt: cutoff },
      items: { none: { expiresAt: { gt: new Date() } } },
    },
    select: { id: true },
    take: 100,
  });

  if (!staleCarts.length) return { cleaned: 0 };

  const cartIds = staleCarts.map((c) => c.id);

  const reservedItems = await prisma.cartItem.findMany({
    where: { cartId: { in: cartIds }, reservedQty: { gt: 0 } },
    select: { productId: true, variantId: true, reservedQty: true },
  });
  if (reservedItems.length) {
    await releaseReservation(prisma, reservedItems);
  }

  await prisma.cartItem.deleteMany({ where: { cartId: { in: cartIds } } });
  await prisma.cart.deleteMany({ where: { id: { in: cartIds } } });

  return { cleaned: cartIds.length };
}

module.exports = {
  expireCartReservations,
  sendCartReservationReminders,
  cleanupStaleCarts,
};
