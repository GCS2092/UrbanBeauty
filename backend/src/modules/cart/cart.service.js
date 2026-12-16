const prisma = require('../../config/database');
const { assertProductsAvailableInCountry } = require('../geo/geo.service');
const { reserveStockItems, releaseReservation } = require('../products/stock.service');

// Plafonds anti-erreur de saisie (ex. "100" tapé au lieu de "1")
const MAX_ITEM_QUANTITY = 20;
const MAX_CART_TOTAL_QUANTITY = 100;

function reservationExpiry(minutes) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

// Réglage global : appliqué aux produits sans reservationMinutes propre.
// Vide ou invalide : 60 minutes par defaut. Mettre 0 pour desactiver la reservation.
async function getDefaultReservationMinutes() {
  const row = await prisma.setting.findUnique({
    where: { key: 'cart_reservation_default_minutes' },
  });
  const minutes = parseInt(row?.value, 10);
  if (minutes === 0) return null;
  return Number.isFinite(minutes) && minutes > 0 ? minutes : 60;
}

async function getReservationMinutes(productId, variantId) {
  let productMinutes = null;
  if (variantId) {
    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      select: { product: { select: { reservationMinutes: true } } },
    });
    productMinutes = variant?.product?.reservationMinutes ?? null;
  } else {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { reservationMinutes: true },
    });
    productMinutes = product?.reservationMinutes ?? null;
  }
  // La valeur propre au produit prime ; sinon repli sur le réglage global.
  return productMinutes ?? (await getDefaultReservationMinutes());
}

// ✅ Ajuste reservedStock pour qu'il reflète exactement item.reservedQty.
// delta > 0 → réserve, delta < 0 → libère. Les quantités réservées sont
// toujours ≤ quantité demandée, déjà validée par getAvailableStock.
async function syncReservation(item, targetReservedQty) {
  const delta = targetReservedQty - (item.reservedQty || 0);
  if (delta === 0) return;
  const stockItem = {
    productId: item.productId,
    variantId: item.variantId || null,
    quantity: Math.abs(delta),
  };
  if (delta > 0) {
    await reserveStockItems(prisma, [stockItem]);
  } else {
    await releaseReservation(prisma, [stockItem]);
  }
}

async function mergeGuestCart(userId, anonymousId) {
  const guestCart = await prisma.cart.findUnique({ where: { anonymousId }, include: { items: true } });
  if (!guestCart) {
    return null;
  }

  let userCart = await prisma.cart.findFirst({ where: { userId } });
  if (!userCart) {
    userCart = await prisma.cart.create({ data: { userId } });
  }

  // ✅ Les quantités réservées du panier invité sont déjà comptées dans
  // reservedStock : on transfère reservedQty/expiresAt sans re-réserver,
  // puis on supprime les items invités sans libérer le stock.
  await Promise.all(
    guestCart.items.map(async (item) => {
      const existingItem = await prisma.cartItem.findFirst({
        where: {
          cartId: userCart.id,
          productId: item.productId,
          variantId: item.variantId,
        },
      });

      if (existingItem) {
        const mergedReservedQty = (existingItem.reservedQty || 0) + (item.reservedQty || 0);
        const expiresCandidates = [existingItem.expiresAt, item.expiresAt].filter(Boolean);
        const expiresAt = expiresCandidates.length
          ? new Date(Math.max(...expiresCandidates.map((d) => new Date(d).getTime())))
          : null;
        return prisma.cartItem.update({
          where: { id: existingItem.id },
          data: {
            quantity: existingItem.quantity + item.quantity,
            reservedQty: mergedReservedQty,
            expiresAt,
          },
        });
      }
      return prisma.cartItem.create({
        data: {
          cartId: userCart.id,
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          reservedQty: item.reservedQty || 0,
          expiresAt: item.expiresAt || null,
          reminderSentAt: item.reminderSentAt || null,
        },
      });
    })
  );

  await prisma.cartItem.deleteMany({ where: { cartId: guestCart.id } });
  await prisma.cart.delete({ where: { id: guestCart.id } });
  return userCart;
}

async function findOrCreateCart({ userId, anonymousId }) {
  if (userId && anonymousId) {
    const mergedCart = await mergeGuestCart(userId, anonymousId);
    if (mergedCart) return mergedCart;
  }

  if (userId) {
    const userExists = await prisma.user.findUnique({ where: { id: userId } });
    if (!userExists) {
      if (anonymousId) {
        let cart = await prisma.cart.findUnique({ where: { anonymousId } });
        if (!cart) cart = await prisma.cart.create({ data: { anonymousId } });
        return cart;
      }
      return prisma.cart.create({ data: {} });
    }

    let cart = await prisma.cart.findFirst({ where: { userId } });
    if (!cart) cart = await prisma.cart.create({ data: { userId } });
    return cart;
  }

  if (anonymousId) {
    let cart = await prisma.cart.findUnique({ where: { anonymousId } });
    if (!cart) cart = await prisma.cart.create({ data: { anonymousId } });
    return cart;
  }

  return prisma.cart.create({ data: {} });
}

async function getCart(query) {
  const cart = await findOrCreateCart(query);
  const result = await prisma.cart.findUnique({
    where: { id: cart.id },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              price: true,
              comparePrice: true,
              stock: true,
              reservedStock: true,
              reservationMinutes: true,
              images: { where: { isMain: true }, take: 1 },
            },
          },
          variant: true,
        },
      },
    },
  });

  // Masque les articles expirés : le cron les supprime et libère le stock,
  // mais on les cache immédiatement côté affichage.
  const now = Date.now();
  return {
    ...result,
    items: (result?.items || []).filter(
      (item) => !item.expiresAt || new Date(item.expiresAt).getTime() > now
    ),
  };
}

async function getAvailableStock(productId, variantId) {
  if (variantId) {
    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      select: { stock: true, reservedStock: true },
    });
    if (!variant) {
      const error = new Error('Variante introuvable.');
      error.status = 404;
      throw error;
    }
    return variant.stock - variant.reservedStock;
  }

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { stock: true, reservedStock: true },
  });
  if (!product) {
    const error = new Error('Produit introuvable.');
    error.status = 404;
    throw error;
  }
  return product.stock - product.reservedStock;
}

// ✅ Rejette les quantités non entières, négatives, nulles ou déraisonnables.
// Piège classique évité ici : `data.quantity || 1` laissait passer -5 (car -5 est "truthy" en JS).
function assertValidQuantity(quantity) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_ITEM_QUANTITY) {
    const error = new Error(
      `Quantité invalide (1 à ${MAX_ITEM_QUANTITY} par article).`
    );
    error.status = 400;
    throw error;
  }
}

// ✅ Vérifie que l'article appartient bien au panier de l'appelant (owner = {userId, anonymousId})
// avant de le modifier ou de le supprimer — corrige la faille IDOR.
async function getOwnedCartItem(itemId, owner) {
  const cart = await findOrCreateCart(owner || {});
  const item = await prisma.cartItem.findFirst({
    where: { id: itemId, cartId: cart.id },
  });
  if (!item) {
    const error = new Error("Cet article n'existe pas dans votre panier.");
    error.status = 404;
    throw error;
  }
  return item;
}

async function addItem(data) {
  const quantity = data.quantity === undefined ? 1 : data.quantity;
  assertValidQuantity(quantity);

  await assertProductsAvailableInCountry([data.productId]);

  const cart = await findOrCreateCart(data);
  const existingItem = await prisma.cartItem.findFirst({
    where: {
      cartId: cart.id,
      productId: data.productId,
      variantId: data.variantId,
    },
  });

  const requestedQuantity = (existingItem?.quantity || 0) + quantity;
  // La réservation déjà détenue par ce client ne doit pas compter
  // contre lui-même dans le calcul du stock disponible.
  const ownReserved = existingItem?.reservedQty || 0;
  const available = (await getAvailableStock(data.productId, data.variantId)) + ownReserved;
  if (requestedQuantity > available) {
    const error = new Error(`Stock insuffisant. ${available} disponible(s).`);
    error.status = 400;
    throw error;
  }

  // Plafond total du panier (tous articles confondus)
  const siblings = await prisma.cartItem.findMany({
    where: { cartId: cart.id, id: { not: existingItem?.id || '' } },
    select: { quantity: true },
  });
  const cartTotal = siblings.reduce((sum, i) => sum + i.quantity, 0) + requestedQuantity;
  if (cartTotal > MAX_CART_TOTAL_QUANTITY) {
    const error = new Error(
      `Panier trop volumineux (maximum ${MAX_CART_TOTAL_QUANTITY} articles au total).`
    );
    error.status = 400;
    throw error;
  }

  const reservationMinutes = await getReservationMinutes(data.productId, data.variantId);
  const expiresAt = reservationMinutes ? reservationExpiry(reservationMinutes) : null;

  if (existingItem) {
    const targetReservedQty = reservationMinutes ? requestedQuantity : 0;
    await syncReservation(existingItem, targetReservedQty);
    return prisma.cartItem.update({
      where: { id: existingItem.id },
      data: {
        quantity: requestedQuantity,
        reservedQty: targetReservedQty,
        expiresAt,
        reminderSentAt: null,
      },
    });
  }

  const newItem = { productId: data.productId, variantId: data.variantId || null, reservedQty: 0 };
  const targetReservedQty = reservationMinutes ? quantity : 0;
  await syncReservation(newItem, targetReservedQty);

  return prisma.cartItem.create({
    data: {
      cartId: cart.id,
      productId: data.productId,
      variantId: data.variantId,
      quantity,
      reservedQty: targetReservedQty,
      expiresAt,
    },
  });
}

async function updateItem(itemId, data, owner) {
  assertValidQuantity(data.quantity);

  const item = await getOwnedCartItem(itemId, owner);

  const ownReserved = item.reservedQty || 0;
  const available = (await getAvailableStock(item.productId, item.variantId)) + ownReserved;
  if (data.quantity > available) {
    const error = new Error(`Stock insuffisant. ${available} disponible(s).`);
    error.status = 400;
    throw error;
  }

  // Plafond total du panier
  const siblings = await prisma.cartItem.findMany({
    where: { cartId: item.cartId, id: { not: item.id } },
    select: { quantity: true },
  });
  const cartTotal = siblings.reduce((sum, i) => sum + i.quantity, 0) + data.quantity;
  if (cartTotal > MAX_CART_TOTAL_QUANTITY) {
    const error = new Error(
      `Panier trop volumineux (maximum ${MAX_CART_TOTAL_QUANTITY} articles au total).`
    );
    error.status = 400;
    throw error;
  }

  const reservationMinutes = await getReservationMinutes(item.productId, item.variantId);
  const targetReservedQty = reservationMinutes ? data.quantity : 0;
  await syncReservation(item, targetReservedQty);

  return prisma.cartItem.update({
    where: { id: itemId },
    data: {
      quantity: data.quantity,
      reservedQty: targetReservedQty,
      expiresAt: reservationMinutes ? reservationExpiry(reservationMinutes) : null,
      reminderSentAt: null,
    },
  });
}

async function removeItem(itemId, owner) {
  const item = await getOwnedCartItem(itemId, owner);
  if (item.reservedQty > 0) {
    await releaseReservation(prisma, [
      { productId: item.productId, variantId: item.variantId, quantity: item.reservedQty },
    ]);
  }
  return prisma.cartItem.delete({ where: { id: itemId } });
}

async function clearCart(query) {
  const cart = await findOrCreateCart(query);
  const reservedItems = await prisma.cartItem.findMany({
    where: { cartId: cart.id, reservedQty: { gt: 0 } },
    select: { productId: true, variantId: true, reservedQty: true },
  });
  if (reservedItems.length > 0) {
    await releaseReservation(
      prisma,
      reservedItems.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.reservedQty }))
    );
  }
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
}

// ─── Administration : réservations panier actives ────────────────────────────

async function listActiveReservations(storeIds) {
  return prisma.cartItem.findMany({
    where: {
      expiresAt: { gt: new Date() },
      ...(storeIds?.length ? { product: { storeId: { in: storeIds } } } : {}),
    },
    include: {
      cart: {
        include: {
          user: {
            select: { id: true, firstName: true, lastName: true, email: true, phone: true },
          },
        },
      },
      product: {
        select: {
          id: true,
          name: true,
          price: true,
          storeId: true,
          store: { select: { name: true } },
          images: { where: { isMain: true }, take: 1 },
        },
      },
      variant: { select: { id: true, size: true, color: true } },
    },
    orderBy: { expiresAt: 'asc' },
    take: 300,
  });
}

// Libère le stock réservé mais conserve l'article dans le panier client
// (il redevient "panier classique", sans countdown ni blocage).
async function adminReleaseReservation(itemId) {
  const item = await prisma.cartItem.findUnique({ where: { id: itemId } });
  if (!item) {
    const error = new Error('Article de panier introuvable.');
    error.status = 404;
    throw error;
  }
  if (item.reservedQty > 0) {
    await releaseReservation(prisma, [
      { productId: item.productId, variantId: item.variantId, quantity: item.reservedQty },
    ]);
  }
  return prisma.cartItem.update({
    where: { id: itemId },
    data: { reservedQty: 0, expiresAt: null, reminderSentAt: null },
  });
}

// Prolonge la réservation de `minutes` (défaut : réglage produit/global).
// Si le stock avait déjà été libéré entre-temps, on le re-réserve.
async function adminExtendReservation(itemId, minutes) {
  const item = await prisma.cartItem.findUnique({ where: { id: itemId } });
  if (!item) {
    const error = new Error('Article de panier introuvable.');
    error.status = 404;
    throw error;
  }
  if (!item.expiresAt) {
    const error = new Error("Cet article n'a pas de réservation active.");
    error.status = 400;
    throw error;
  }

  const duration =
    Number.isInteger(minutes) && minutes > 0
      ? minutes
      : (await getReservationMinutes(item.productId, item.variantId)) || 15;

  // Stock déjà libéré (cron passé entre-temps) → re-réservation complète.
  if (item.reservedQty === 0 && item.quantity > 0) {
    await syncReservation({ ...item, reservedQty: 0 }, item.quantity);
  }

  return prisma.cartItem.update({
    where: { id: itemId },
    data: {
      expiresAt: new Date(Date.now() + duration * 60 * 1000),
      reminderSentAt: null, // un nouvel email rappel sera envoyé
    },
  });
}

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
  getAvailableStock,
  mergeGuestCart,
  listActiveReservations,
  adminReleaseReservation,
  adminExtendReservation,
};
