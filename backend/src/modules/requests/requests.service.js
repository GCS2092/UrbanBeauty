const prisma = require('../../config/database');
const { reserveStockItems, releaseReservation } = require('../products/stock.service');
const { assertProductsAvailableInCountry } = require('../geo/geo.service');
const cartService = require('../cart/cart.service');
const { isValidPhone, normalizePhone } = require('../../utils/phone.utils');
const { sendEmail } = require('../../config/email');
const { notifyAdmins } = require('../../services/notification.service');
const {
  buildOrderRequestTeamEmail,
  buildOrderRequestClientEmail,
} = require('../../utils/email.utils');

const CLIENT_URL =
  process.env.FRONTEND_URL || process.env.CLIENT_URL || 'https://www.sonshop.beauty';

// Statuts terminaux : le stock réservé est libéré une seule fois.
const TERMINAL_STATUSES = new Set(['confirmed', 'cancelled', 'expired']);

const TRANSITIONS = {
  sent:          ['in_discussion', 'confirmed', 'cancelled'],
  in_discussion: ['sent', 'confirmed', 'cancelled'],
  confirmed:     [],
  cancelled:     [],
  expired:       [],
};

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// ─── Panier source (même panier que le checkout : userId ou anonymousId) ──────
async function findRequestCart({ userId, sessionId }) {
  // Fusionne le panier invité dans le compte si les deux identifiants sont fournis.
  if (userId && sessionId) {
    await cartService.mergeGuestCart(userId, sessionId).catch(() => null);
  }

  const cart = await prisma.cart.findFirst({
    where: {
      OR: [
        ...(userId ? [{ userId }] : []),
        ...(sessionId ? [{ anonymousId: sessionId }] : []),
      ],
    },
    orderBy: { updatedAt: 'desc' },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              price: true,
              stock: true,
              reservedStock: true,
              images: { where: { isMain: true }, take: 1 },
            },
          },
          variant: {
            select: { id: true, size: true, color: true, stock: true, reservedStock: true },
          },
        },
      },
    },
  });
  return cart;
}

// ─── Numérotation DEM-AAAA-NNNN ──────────────────────────────────────────────
async function nextRequestNumber(tx) {
  const year = new Date().getFullYear();
  const prefix = `DEM-${year}-`;
  const count = await tx.orderRequest.count({
    where: { number: { startsWith: prefix } },
  });
  return `${prefix}${String(count + 1).padStart(4, '0')}`;
}

async function getReservationHours() {
  const row = await prisma.setting.findUnique({
    where: { key: 'order_request_reservation_hours' },
  });
  const hours = parseInt(row?.value, 10);
  return Number.isFinite(hours) && hours > 0 ? hours : 48;
}

// ─── Soumission d'une demande ────────────────────────────────────────────────
async function submitOrderRequest(data) {
  // Honeypot anti-spam : champ invisible que seuls les bots remplissent.
  if (data.website) {
    throw httpError('Requête invalide.', 400);
  }

  const customerName = String(data.customerName || '').trim();
  const phone = normalizePhone(data.phone);
  const email = data.email ? String(data.email).trim().toLowerCase() : null;
  const message = data.message ? String(data.message).trim().slice(0, 2000) : null;

  if (customerName.length < 2) throw httpError('Nom requis.');
  if (!isValidPhone(phone)) throw httpError('Numéro de téléphone invalide.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw httpError('Adresse e-mail invalide.');
  }
  if (data.consent !== true) {
    throw httpError('Votre consentement est requis pour envoyer la demande.');
  }

  // Pays : sélection dans la liste, ou "OTHER" pour les pays non listés
  let country = null;
  if (data.countryCode === 'OTHER') {
    country = { code: 'OTHER', name: 'Autres', status: 'on_request' };
  } else {
    country = await prisma.country.findFirst({
      where: { code: String(data.countryCode || '').toUpperCase(), isActive: true },
    });
    if (!country) throw httpError('Pays invalide ou non desservi.');
  }

  // Ville : sélection dans la liste, ou texte libre pour les pays "sur demande" ou "OTHER"
  let cityName = null;
  if (data.countryCode === 'OTHER') {
    // Pour "Autres", on utilise uniquement le texte libre
    const freeText = String(data.cityName || '').trim().slice(0, 120);
    if (freeText.length < 2) throw httpError('Ville requise.');
    cityName = freeText;
  } else if (data.cityId) {
    const city = await prisma.city.findFirst({
      where: { id: data.cityId, countryId: country.id, isActive: true },
    });
    if (!city) throw httpError('Ville invalide pour ce pays.');
    cityName = city.name;
  } else {
    const freeText = String(data.cityName || '').trim().slice(0, 120);
    const hasCities = await prisma.city.count({
      where: { countryId: country.id, isActive: true },
    });
    // Champ libre obligatoire si le pays n'a pas de villes listées
    // (ex. "on_request") ; sinon la ville sélectionnée est exigée.
    if (country.status !== 'direct' || hasCities === 0) {
      if (freeText.length < 2) throw httpError('Ville requise.');
      cityName = freeText;
    } else {
      throw httpError('Veuillez sélectionner une ville.');
    }
  }

  // Panier source
  const cart = await findRequestCart({
    userId: data.userId || null,
    sessionId: data.sessionId || null,
  });
  if (!cart || !cart.items?.length) {
    throw httpError('Votre panier est vide.', 400);
  }

  // Refuse les produits masques ou indisponibles dans le pays detecte
  const productIds = cart.items.map((i) => i.productId);
  if (await prisma.product.count({ where: { id: { in: productIds }, isActive: false } })) {
    throw httpError('Un produit de votre panier n’est plus disponible.');
  }
  await assertProductsAvailableInCountry(productIds);

  // Snapshot : prix/noms depuis la base, jamais depuis le client.
  const trustedItems = cart.items.map((item) => {
    const source = item.variant || item.product;
    const price = item.product?.price;
    if (!item.product || !Number.isFinite(price) || price <= 0) {
      throw httpError(`Produit indisponible : ${item.product?.name || 'inconnu'}.`);
    }
    if (!source || typeof source.stock !== 'number') {
      throw httpError(`Stock indisponible pour : ${item.product.name}.`);
    }
    const available = Math.max(0, source.stock - (source.reservedStock || 0)) + (item.reservedQty || 0);
    if (item.quantity > available) {
      throw httpError(`Stock insuffisant pour : ${item.product.name}.`);
    }
    return {
      productId: item.productId,
      variantId: item.variantId || null,
      productName: item.product.name,
      variantLabel: item.variant ? `${item.variant.size} — ${item.variant.color}` : null,
      price,
      quantity: item.quantity,
      imageUrl: item.product.images?.[0]?.url || null,
    };
  });

  const subtotal = trustedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const reservationHours = await getReservationHours();
  const expiresAt = new Date(Date.now() + reservationHours * 60 * 60 * 1000);

  // Transaction : libère les réservations panier → réserve pour la demande
  // → fige le snapshot → vide le panier.
  const orderRequest = await prisma.$transaction(async (tx) => {
    const cartReserved = cart.items
      .filter((i) => i.reservedQty > 0)
      .map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        quantity: i.reservedQty,
      }));
    if (cartReserved.length) await releaseReservation(tx, cartReserved);

    await reserveStockItems(
      tx,
      trustedItems.map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        quantity: i.quantity,
      }))
    );

    // Retry unique en cas de collision sur le numéro (DEMANDE-AAAA-NNNN)
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await tx.orderRequest.create({
          data: {
            number: await nextRequestNumber(tx),
            userId: data.userId || null,
            sessionId: data.sessionId || null,
            customerName,
            phone,
            email,
            message,
            consentAt: new Date(),
            countryCode: country.code,
            countryName: country.name,
            cityName,
            subtotal,
            expiresAt,
            items: { create: trustedItems },
          },
          include: { items: true },
        });
      } catch (err) {
        if (err.code !== 'P2002' || attempt === 1) throw err;
      }
    }
  });

  await clearCartItems(cart.id);

  // Notifications équipe + client (non bloquant : l'envoi ne doit pas échouer la demande)
  notifyTeam(orderRequest, trustedItems).catch(() => null);
  if (email) {
    notifyClient(orderRequest).catch(() => null);
  }

  return orderRequest;
}

async function clearCartItems(cartId) {
  await prisma.cartItem.deleteMany({ where: { cartId } });
}

async function notifyTeam(orderRequest, items) {
  await notifyAdmins({
    type: 'NEW_ORDER',
    title: `Nouvelle demande ${orderRequest.number}`,
    message: `${orderRequest.customerName} — ${orderRequest.countryName}${orderRequest.cityName ? `, ${orderRequest.cityName}` : ''} — ${items.length} article(s), ${orderRequest.subtotal.toLocaleString('fr-FR')} FCFA indicatifs.`,
    link: '/admin/requests',
  });

  if (process.env.ADMIN_EMAIL) {
    const { subject, html } = buildOrderRequestTeamEmail({
      request: orderRequest,
      items,
      adminUrl: `${CLIENT_URL}/admin/requests`,
    });
    await sendEmail({ to: process.env.ADMIN_EMAIL, subject, html });
  }
}

async function notifyClient(orderRequest) {
  const { subject, html } = buildOrderRequestClientEmail({
    request: orderRequest,
    trackingUrl: `${CLIENT_URL}/suivi/${orderRequest.number}`,
  });
  await sendEmail({ to: orderRequest.email, subject, html });
}

// ─── Consultation publique (page de confirmation / suivi) ────────────────────
async function getRequestByNumber(number) {
  const request = await prisma.orderRequest.findUnique({
    where: { number: String(number || '').trim().toUpperCase() },
    include: { items: true },
  });
  if (!request) throw httpError('Demande introuvable.', 404);
  return request;
}

// ─── Back-office ─────────────────────────────────────────────────────────────

async function listAdminRequests({ status, countryCode } = {}) {
  return prisma.orderRequest.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(countryCode ? { countryCode: countryCode.toUpperCase() } : {}),
    },
    include: {
      user: { select: { firstName: true, lastName: true, email: true } },
      items: { select: { id: true, productName: true, variantLabel: true, quantity: true, price: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 300,
  });
}

async function getAdminRequest(id) {
  const request = await prisma.orderRequest.findUnique({
    where: { id },
    include: {
      user: { select: { firstName: true, lastName: true, email: true, phone: true } },
      items: true,
    },
  });
  if (!request) throw httpError('Demande introuvable.', 404);
  return request;
}

// Libère le stock réservé par la demande (une seule fois).
async function releaseRequestStock(request, tx = prisma) {
  if (request.stockReleasedAt) return;
  const toRelease = request.items
    .filter((i) => i.productId)
    .map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity }));
  if (toRelease.length) {
    await releaseReservation(tx, toRelease);
  }
  await tx.orderRequest.update({
    where: { id: request.id },
    data: { stockReleasedAt: new Date() },
  });
}

async function updateRequestStatus(id, newStatus) {
  const updated = await updateRequestStatusCore(id, newStatus);
  notifyClientStatus(updated).catch((err) =>
    console.error('[order-request] e-mail statut:', err.message)
  );
  return updated;
}

async function updateRequestStatusCore(id, newStatus) {
  const request = await prisma.orderRequest.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!request) throw httpError('Demande introuvable.', 404);

  const allowed = TRANSITIONS[request.status] || [];
  if (!allowed.includes(newStatus)) {
    throw httpError(
      `Transition impossible : ${request.status} → ${newStatus}.`,
      400
    );
  }

  return prisma.$transaction(async (tx) => {
    if (TERMINAL_STATUSES.has(newStatus)) {
      await releaseRequestStock(request, tx);
    }
    return tx.orderRequest.update({
      where: { id },
      data: { status: newStatus },
      include: { items: true, user: { select: { firstName: true, lastName: true, email: true } } },
    });
  });
}

// ─── Cron : expiration des demandes non traitées ─────────────────────────────
async function expireOrderRequests() {
  const now = new Date();
  const expired = await prisma.orderRequest.findMany({
    where: {
      status: { in: ['sent', 'in_discussion'] },
      expiresAt: { lte: now },
    },
    include: { items: true },
    take: 100,
  });

  let count = 0;
  for (const request of expired) {
    try {
      await prisma.$transaction(async (tx) => {
        await releaseRequestStock(request, tx);
        await tx.orderRequest.update({
          where: { id: request.id },
          data: { status: 'expired' },
        });
      });
      count++;
    } catch (err) {
      console.error(`[order-request] Échec expiration ${request.number}:`, err.message);
    }
  }
  return { expired: count };
}

// ─── E-mail client à chaque changement de statut ─────────────────────────────
const STATUS_EMAIL = {
  in_discussion: {
    subject: 'Votre demande {n} est en cours de traitement',
    text: 'Notre équipe a commencé à traiter votre demande et va vous contacter pour confirmer le prix, la livraison et le paiement.',
  },
  confirmed: {
    subject: 'Votre demande {n} est confirmée',
    text: 'Bonne nouvelle : votre demande est confirmée. Notre équipe vous contactera pour finaliser le paiement et la livraison.',
  },
  cancelled: {
    subject: 'Votre demande {n} a été annulée',
    text: "Votre demande a été annulée. Vous pouvez nous contacter ou renouveler votre demande sur notre site.",
  },
  expired: {
    subject: 'Votre demande {n} a expiré',
    text: "Le délai de réservation est dépassé et le stock a été libéré. Vous pouvez renouveler votre demande sur notre site.",
  },
};

function escHtml(v) {
  return String(v || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

async function notifyClientStatus(request) {
  const cfg = STATUS_EMAIL[request.status];
  const to = request.email || request.user?.email;
  if (!cfg || !to) return;
  const url = `${CLIENT_URL}/suivi/${request.number}`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#292524;">
    <h2 style="margin:0 0 12px;">Bonjour ${escHtml(request.customerName)},</h2>
    <p style="line-height:1.6;">${cfg.text}</p>
    <p style="color:#78716c;">Demande <strong>${escHtml(request.number)}</strong></p>
    <p><a href="${url}" style="display:inline-block;padding:12px 24px;background:#f43f5e;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">Suivre ma demande</a></p>
  </div>`;
  await sendEmail({ to, subject: cfg.subject.replace('{n}', request.number), html });
}

module.exports = {
  submitOrderRequest,
  getRequestByNumber,
  listAdminRequests,
  getAdminRequest,
  updateRequestStatus,
  expireOrderRequests,
};
