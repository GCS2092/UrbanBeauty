const FREE_SHIPPING_ITEM_THRESHOLD = 5;

// Destinations locales (Dakar et environs) — paiement à la livraison autorisé.
// Doit rester synchronisé avec frontend/src/utils/destinations.js
const LOCAL_DESTINATIONS = new Set(['SENEGAL', 'PIKINE', 'GUEDIAWAYE', 'RUFISQUE']);

const DESTINATION_LABELS = {
  // Villes & régions du Sénégal
  SENEGAL: 'Dakar',
  PIKINE: 'Pikine',
  GUEDIAWAYE: 'Guédiawaye',
  RUFISQUE: 'Rufisque',
  THIES: 'Thiès',
  MBOUR: 'Mbour',
  SALY: 'Saly',
  KAOLACK: 'Kaolack',
  ZIGUINCHOR: 'Ziguinchor',
  SAINT_LOUIS: 'Saint-Louis',
  TOUBA: 'Touba',
  DIURBEL: 'Diourbel',
  TAMBACOUNDA: 'Tambacounda',
  KOLDA: 'Kolda',
  LOUGA: 'Louga',
  FATICK: 'Fatick',
  KEDEOUGOU: 'Kédougou',
  MATAM: 'Matam',
  SEDHIOU: 'Sédhiou',
  // Legacy — commandes passées avant la refonte des destinations
  CONGO_EXPRESS: 'Congo — Express',
  CONGO_GROUPAGE: 'Congo — Groupage',
};

// Anciennes destinations Congo — tarif figé pour l'historique
const LEGACY_CONGO = new Set(['CONGO_EXPRESS', 'CONGO_GROUPAGE']);

function isLocalDestination(destination) {
  return LOCAL_DESTINATIONS.has(destination);
}

function getShippingCost(destination, settings, { itemCount = 0, subtotal = 0 } = {}) {
  // Tarifs legacy Congo (commandes passées avant la refonte)
  if (LEGACY_CONGO.has(destination)) {
    if (itemCount >= FREE_SHIPPING_ITEM_THRESHOLD && destination !== 'CONGO_EXPRESS') return 0;
    if (destination === 'CONGO_EXPRESS') return 0;
    return Number(settings?.congo_groupage_rate || 8000);
  }

  // Toutes les destinations actuelles sont au Sénégal : tarif local standard
  const fee = Number(settings?.delivery_fee || 2000);
  const threshold = Number(settings?.free_delivery_threshold || 50000);
  if (subtotal >= threshold) return 0;
  return fee;
}

function getShippingDisplayText(destination, shippingCost) {
  if (destination === 'CONGO_EXPRESS') {
    return 'Nous contacter pour en savoir plus';
  }

  if (shippingCost === 0) {
    return 'Gratuite';
  }

  return `${Number(shippingCost).toLocaleString('fr-FR')} FCFA`;
}

function getDestinationLabel(destination) {
  return DESTINATION_LABELS[destination] || destination || '';
}

function computeOrderTotal(subtotal, shippingCost, discount = 0, storeDiscount = 0) {
  return subtotal + shippingCost - discount - storeDiscount;
}

module.exports = {
  FREE_SHIPPING_ITEM_THRESHOLD,
  DESTINATION_LABELS,
  LOCAL_DESTINATIONS,
  isLocalDestination,
  getShippingCost,
  getShippingDisplayText,
  getDestinationLabel,
  computeOrderTotal,
};
