// ============================================================
// Destinations de livraison — villes & régions du Sénégal
// Chaque destination affiche un délai estimé au client.
// ⚠️ Le backend (src/utils/shipping.utils.js) contient la
// même liste pour les libellés et la logique de paiement —
// penser à synchroniser les deux fichiers.
// ============================================================

export const DESTINATIONS = [
  // ── Dakar et environs — livraison locale, paiement à la livraison OK ──
  {
    value: 'SENEGAL',
    label: 'Dakar',
    region: 'Dakar et environs',
    description: 'Livraison locale dans la capitale',
    delayLabel: '24 à 48 h',
    flag: '🇸🇳',
    isLocal: true,
  },
  {
    value: 'PIKINE',
    label: 'Pikine',
    region: 'Dakar et environs',
    description: 'Livraison locale dans la couronne dakaroise',
    delayLabel: '24 à 48 h',
    flag: '🇸🇳',
    isLocal: true,
  },
  {
    value: 'GUEDIAWAYE',
    label: 'Guédiawaye',
    region: 'Dakar et environs',
    description: 'Livraison locale dans la couronne dakaroise',
    delayLabel: '24 à 48 h',
    flag: '🇸🇳',
    isLocal: true,
  },
  {
    value: 'RUFISQUE',
    label: 'Rufisque',
    region: 'Dakar et environs',
    description: 'Livraison locale dans la couronne dakaroise',
    delayLabel: '24 à 72 h',
    flag: '🇸🇳',
    isLocal: true,
  },

  // ── Grande couronne — Mobile Money uniquement ──
  {
    value: 'THIES',
    label: 'Thiès',
    region: 'Grande couronne',
    description: 'Deuxième ville du pays',
    delayLabel: '2 à 4 jours',
    flag: '🇸🇳',
    isLocal: false,
  },
  {
    value: 'MBOUR',
    label: 'Mbour',
    region: 'Grande couronne',
    description: 'Ville côtière à 80 km de Dakar',
    delayLabel: '2 à 4 jours',
    flag: '🇸🇳',
    isLocal: false,
  },
  {
    value: 'SALY',
    label: 'Saly',
    region: 'Grande couronne',
    description: 'Station balnéaire',
    delayLabel: '2 à 4 jours',
    flag: '🇸🇳',
    isLocal: false,
  },
  {
    value: 'KAOLACK',
    label: 'Kaolack',
    region: 'Grande couronne',
    description: 'Capitale du Saloum',
    delayLabel: '3 à 5 jours',
    flag: '🇸🇳',
    isLocal: false,
  },

  // ── Régions — Mobile Money uniquement ──
  {
    value: 'ZIGUINCHOR',
    label: 'Ziguinchor',
    region: 'Régions',
    description: 'Capitale de la Casamance',
    delayLabel: '4 à 7 jours',
    flag: '🇸🇳',
    isLocal: false,
  },
  {
    value: 'SAINT_LOUIS',
    label: 'Saint-Louis',
    region: 'Régions',
    description: 'Capitale nord, classée au patrimoine UNESCO',
    delayLabel: '3 à 5 jours',
    flag: '🇸🇳',
    isLocal: false,
  },
  {
    value: 'TOUBA',
    label: 'Touba',
    region: 'Régions',
    description: 'Ville religieuse du centre',
    delayLabel: '3 à 5 jours',
    flag: '🇸🇳',
    isLocal: false,
  },
  {
    value: 'DIURBEL',
    label: 'Diourbel',
    region: 'Régions',
    description: 'Capitale du Diourbel',
    delayLabel: '3 à 5 jours',
    flag: '🇸🇳',
    isLocal: false,
  },
  {
    value: 'TAMBACOUNDA',
    label: 'Tambacounda',
    region: 'Régions',
    description: 'Capitale du fleuve Sénégal',
    delayLabel: '4 à 7 jours',
    flag: '🇸🇳',
    isLocal: false,
  },
  {
    value: 'KOLDA',
    label: 'Kolda',
    region: 'Régions',
    description: 'Capitale de la Haute Casamance',
    delayLabel: '5 à 8 jours',
    flag: '🇸🇳',
    isLocal: false,
  },
  {
    value: 'LOUGA',
    label: 'Louga',
    region: 'Régions',
    description: 'Capitale du Louga',
    delayLabel: '3 à 5 jours',
    flag: '🇸🇳',
    isLocal: false,
  },
  {
    value: 'FATICK',
    label: 'Fatick',
    region: 'Régions',
    description: 'Capitale du Sine-Saloum',
    delayLabel: '4 à 6 jours',
    flag: '🇸🇳',
    isLocal: false,
  },
  {
    value: 'KEDEOUGOU',
    label: 'Kédougou',
    region: 'Régions',
    description: 'Capitale de l\'Est, proche des parcs nationaux',
    delayLabel: '5 à 8 jours',
    flag: '🇸🇳',
    isLocal: false,
  },
  {
    value: 'MATAM',
    label: 'Matam',
    region: 'Régions',
    description: 'Capitale du Fouta Toro',
    delayLabel: '4 à 7 jours',
    flag: '🇸🇳',
    isLocal: false,
  },
  {
    value: 'SEDHIOU',
    label: 'Sédhiou',
    region: 'Régions',
    description: 'Capitale de la Basse Casamance',
    delayLabel: '5 à 8 jours',
    flag: '🇸🇳',
    isLocal: false,
  },

  // ── Zone 1 : Voisins directs du Sénégal ──
  {
    value: 'MAURITANIE',
    label: 'Mauritanie',
    region: 'Zone 1 - Voisins directs',
    description: 'Expédition facile via transporteurs régionaux',
    delayLabel: '3 à 5 jours',
    flag: '🇲🇷',
    isLocal: false,
  },
  {
    value: 'MALI',
    label: 'Mali',
    region: 'Zone 1 - Voisins directs',
    description: 'Expédition facile via transporteurs régionaux',
    delayLabel: '4 à 6 jours',
    flag: '🇲🇱',
    isLocal: false,
  },
  {
    value: 'GUINEE',
    label: 'Guinée',
    region: 'Zone 1 - Voisins directs',
    description: 'Expédition facile via transporteurs régionaux',
    delayLabel: '3 à 5 jours',
    flag: '🇬🇳',
    isLocal: false,
  },
  {
    value: 'GUINEE_BISSAU',
    label: 'Guinée-Bissau',
    region: 'Zone 1 - Voisins directs',
    description: 'Expédition facile via transporteurs régionaux',
    delayLabel: '4 à 6 jours',
    flag: '🇬🇼',
    isLocal: false,
  },
  {
    value: 'GAMBIE',
    label: 'Gambie',
    region: 'Zone 1 - Voisins directs',
    description: 'Expédition facile via transporteurs régionaux',
    delayLabel: '2 à 4 jours',
    flag: '🇬🇲',
    isLocal: false,
  },

  // ── Zone 2 : Afrique de l'Ouest ──
  {
    value: 'COTE_DIVOIRE',
    label: "Côte d'Ivoire",
    region: 'Zone 2 - Afrique de l\'Ouest',
    description: 'Expédition facile via DHL, Aramex ou transporteurs régionaux',
    delayLabel: '5 à 7 jours',
    flag: '🇨🇮',
    isLocal: false,
  },
  {
    value: 'BURKINA_FASO',
    label: 'Burkina Faso',
    region: 'Zone 2 - Afrique de l\'Ouest',
    description: 'Expédition facile via transporteurs régionaux',
    delayLabel: '5 à 7 jours',
    flag: '🇧🇫',
    isLocal: false,
  },
  {
    value: 'BENIN',
    label: 'Bénin',
    region: 'Zone 2 - Afrique de l\'Ouest',
    description: 'Expédition facile via transporteurs régionaux',
    delayLabel: '5 à 7 jours',
    flag: '🇧🇯',
    isLocal: false,
  },
  {
    value: 'TOGO',
    label: 'Togo',
    region: 'Zone 2 - Afrique de l\'Ouest',
    description: 'Expédition facile via transporteurs régionaux',
    delayLabel: '5 à 7 jours',
    flag: '🇹🇬',
    isLocal: false,
  },
  {
    value: 'NIGER',
    label: 'Niger',
    region: 'Zone 2 - Afrique de l\'Ouest',
    description: 'Expédition facile via transporteurs régionaux',
    delayLabel: '6 à 8 jours',
    flag: '🇳🇪',
    isLocal: false,
  },

  // ── Zone 3 : Autres pays accessibles ──
  {
    value: 'CAP_VERT',
    label: 'Cap-Vert',
    region: 'Zone 3 - Autres pays accessibles',
    description: 'Expédition via transporteurs internationaux',
    delayLabel: '7 à 10 jours',
    flag: '🇨🇻',
    isLocal: false,
  },
  {
    value: 'GHANA',
    label: 'Ghana',
    region: 'Zone 3 - Autres pays accessibles',
    description: 'Expédition facile via transporteurs régionaux',
    delayLabel: '5 à 7 jours',
    flag: '🇬🇭',
    isLocal: false,
  },
  {
    value: 'MAROC',
    label: 'Maroc',
    region: 'Zone 3 - Autres pays accessibles',
    description: 'Expédition via DHL ou transporteurs internationaux',
    delayLabel: '7 à 10 jours',
    flag: '🇲🇦',
    isLocal: false,
  },

  // ── Autres pays non listés ──
  {
    value: 'OTHER',
    label: 'Autres pays',
    region: 'Autres',
    description: 'Pour les pays non listés, une demande de commande sera créée',
    delayLabel: 'Sur devis',
    flag: '🌍',
    isLocal: false,
  },
];

// Libellés — inclut les anciennes destinations Congo pour l'historique des commandes
export const DESTINATION_LABELS = {
  SENEGAL: 'Dakar',
  ...Object.fromEntries(DESTINATIONS.map((d) => [d.value, d.label])),
  // Legacy — commandes passées avant la refonte
  CONGO_EXPRESS: 'Congo — Express',
  CONGO_GROUPAGE: 'Congo — Groupage',
};

export function getDestination(value) {
  return DESTINATIONS.find((d) => d.value === value) || null;
}

export function getDestinationLabel(value) {
  return DESTINATION_LABELS[value] || value || '';
}

// Destinations où le paiement à la livraison est autorisé
const LOCAL_DESTINATION_VALUES = new Set(
  DESTINATIONS.filter((d) => d.isLocal).map((d) => d.value)
);

export function isLocalDestination(value) {
  return LOCAL_DESTINATION_VALUES.has(value);
}

// Groupes pour l'affichage du select (ordre d'affichage)
export const DESTINATION_REGIONS = [...new Set(DESTINATIONS.map((d) => d.region))];

// ============================================================
// Indicatifs téléphoniques internationaux (avec drapeaux)
// ============================================================
export const PHONE_CODES = [
  { dial: '+221', country: 'Sénégal',        flag: '🇸🇳' },
  { dial: '+225', country: "Côte d'Ivoire",  flag: '🇨🇮' },
  { dial: '+223', country: 'Mali',           flag: '🇲🇱' },
  { dial: '+224', country: 'Guinée',         flag: '🇬🇳' },
  { dial: '+245', country: 'Guinée-Bissau', flag: '🇬🇼' },
  { dial: '+229', country: 'Bénin',          flag: '🇧🇯' },
  { dial: '+228', country: 'Togo',           flag: '🇹🇬' },
  { dial: '+226', country: 'Burkina Faso',   flag: '🇧🇫' },
  { dial: '+227', country: 'Niger',          flag: '🇳🇪' },
  { dial: '+238', country: 'Cap-Vert',      flag: '🇨🇻' },
  { dial: '+233', country: 'Ghana',         flag: '🇬🇭' },
  { dial: '+212', country: 'Maroc',         flag: '🇲🇦' },
  { dial: '+237', country: 'Cameroun',       flag: '🇨🇲' },
  { dial: '+241', country: 'Gabon',          flag: '🇬🇦' },
  { dial: '+242', country: 'Congo',          flag: '🇨🇬' },
  { dial: '+33',  country: 'France',         flag: '🇫🇷' },
  { dial: '+32',  country: 'Belgique',       flag: '🇧🇪' },
  { dial: '+41',  country: 'Suisse',         flag: '🇨🇭' },
  { dial: '+44',  country: 'Royaume-Uni',    flag: '🇬🇧' },
  { dial: '+1',   country: 'États-Unis / Canada', flag: '🇺🇸' },
];

/**
 * Décompose un numéro complet en { dial, national }.
 * Essaie de matcher le plus long indicatif connu, sinon retourne +221.
 */
export function splitPhone(phone) {
  const raw = String(phone || '').trim();
  if (!raw) return { dial: '+221', national: '' };

  const sorted = [...PHONE_CODES].sort((a, b) => b.dial.length - a.dial.length);
  for (const { dial } of sorted) {
    if (raw.startsWith(dial)) {
      return { dial, national: raw.slice(dial.length).replace(/\D/g, '') };
    }
  }
  // Numéro local sans indicatif → on suppose le Sénégal
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('221') && digits.length > 9) {
    return { dial: '+221', national: digits.slice(3) };
  }
  return { dial: '+221', national: digits };
}

/** Compose indicatif + numéro national en un seul numéro international. */
export function joinPhone(dial, national) {
  const digits = String(national || '').replace(/\D/g, '');
  return digits ? `${dial}${digits}` : '';
}

/**
 * Détecte l'indicatif probable du visiteur via navigator.language
 * (ex: "fr-SN" → +221, "fr-CI" → +225). Retourne null si inconnu.
 */
export function detectDialCode() {
  if (typeof navigator === 'undefined' || !navigator.language) return null;
  const region = navigator.language.split('-')[1]?.toUpperCase();
  if (!region) return null;
  // Correspondance région ISO → indicatif (table explicite, plus fiable)
  const REGION_TO_DIAL = {
    SN: '+221', CI: '+225', ML: '+223', GN: '+224', GW: '+245', BJ: '+229',
    TG: '+228', BF: '+226', NE: '+227', CV: '+238', GH: '+233', MA: '+212',
    CM: '+237', GA: '+241', CG: '+242', FR: '+33', BE: '+32', CH: '+41',
    GB: '+44', US: '+1', CA: '+1',
  };
  return REGION_TO_DIAL[region] || null;
}

/**
 * Formate un numéro national pour l'affichage : groupes de 2 chiffres
 * séparés par des espaces (ex: "771234567" → "77 12 34 56 7").
 * Les chiffres seuls sont conservés pour le stockage.
 */
export function formatPhoneNational(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 15);
  return digits.replace(/(\d{2})(?=\d)/g, '$1 ');
}

/**
 * Retourne l'indicatif téléphonique par défaut pour une destination donnée.
 * Utile pour adapter le champ téléphone quand l'utilisateur change de destination.
 */
export function getDialCodeForDestination(destinationValue) {
  const DESTINATION_TO_DIAL = {
    SENEGAL: '+221',
    PIKINE: '+221',
    GUEDIAWAYE: '+221',
    RUFISQUE: '+221',
    THIES: '+221',
    MBOUR: '+221',
    SALY: '+221',
    KAOLACK: '+221',
    ZIGUINCHOR: '+221',
    SAINT_LOUIS: '+221',
    TOUBA: '+221',
    DIOURBEL: '+221',
    TAMBACOUNDA: '+221',
    KOLDA: '+221',
    LOUGA: '+221',
    FATICK: '+221',
    KEDOUGOU: '+221',
    MATAM: '+221',
    SEDHIOU: '+221',
    MALI: '+223',
    GUINEE: '+224',
    GUINEE_BISSAU: '+245',
    GAMBIE: '+220',
    COTE_D_IVOIRE: '+225',
    BURKINA_FASO: '+226',
    BENIN: '+229',
    TOGO: '+228',
    NIGER: '+227',
    CAMEROUN: '+237',
    GABON: '+241',
    CONGO: '+242',
    GHANA: '+233',
    CAP_VERT: '+238',
    MAROC: '+212',
    OTHER: '+221', // Par défaut Sénégal pour "Autres"
  };
  return DESTINATION_TO_DIAL[destinationValue] || '+221';
}
