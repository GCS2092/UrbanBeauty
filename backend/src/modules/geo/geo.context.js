'use strict';

const { AsyncLocalStorage } = require('async_hooks');

const storage = new AsyncLocalStorage();

let geoip = null;
try {
  geoip = require('geoip-country');
} catch (_err) {
  geoip = null;
}

function normalizeCode(value) {
  const code = String(value || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;
  if (code === 'XX' || code === 'T1') return null;
  return code;
}

function cleanIp(ip) {
  return String(ip || '').replace(/^::ffff:/, '');
}

// Ordre : pays force (hors production) -> en-tete de l'hebergeur (GEO_COUNTRY_HEADER) -> adresse IP
function detectCountry(req) {
  if (process.env.NODE_ENV !== 'production') {
    const forced = normalizeCode(process.env.GEO_FORCE_COUNTRY);
    if (forced) return { code: forced, source: 'forced' };
  }

  const headerName = String(process.env.GEO_COUNTRY_HEADER || '').trim().toLowerCase();
  if (headerName) {
    const fromHeader = normalizeCode(req.headers && req.headers[headerName]);
    if (fromHeader) return { code: fromHeader, source: 'header:' + headerName };
  }

  if (geoip) {
    try {
      const found = geoip.lookup(cleanIp(req.ip));
      const fromIp = normalizeCode(found && found.country);
      if (fromIp) return { code: fromIp, source: 'ip' };
    } catch (_err) {
      // ignore : pays inconnu
    }
  }

  return { code: null, source: null };
}

// Le pays detecte ECRASE toute valeur envoyee par le client (req.query.geoCountry)
function geoMiddleware(req, res, next) {
  const detected = detectCountry(req);
  req.geoCountry = detected.code;
  req.geoSource = detected.source;

  if (req.query && typeof req.query === 'object') {
    if (detected.code) req.query.geoCountry = detected.code;
    else delete req.query.geoCountry;
  }

  storage.run({ country: detected.code }, next);
}

function getRequestCountry() {
  const store = storage.getStore();
  return store ? store.country : null;
}

module.exports = { geoMiddleware, detectCountry, getRequestCountry, normalizeCode };