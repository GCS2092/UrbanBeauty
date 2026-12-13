const prisma = require('../../config/database');

// ─── Lecture publique ────────────────────────────────────────────────────────

async function listActiveCountries() {
  return prisma.country.findMany({
    where: { isActive: true },
    select: { code: true, name: true, status: true },
    orderBy: { name: 'asc' },
  });
}

async function listActiveCities(countryCode) {
  const country = await prisma.country.findFirst({
    where: { code: String(countryCode || '').toUpperCase(), isActive: true },
    select: { id: true },
  });
  if (!country) return [];
  return prisma.city.findMany({
    where: { countryId: country.id, isActive: true },
    select: { id: true, name: true, description: true, deliveryFee: true, etaLabel: true },
    orderBy: { name: 'asc' },
  });
}

// ─── Administration ──────────────────────────────────────────────────────────

async function listCountriesAdmin() {
  return prisma.country.findMany({
    include: { cities: { orderBy: { name: 'asc' } } },
    orderBy: { name: 'asc' },
  });
}

async function createCountry({ code, name, status }) {
  const normalizedCode = String(code || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalizedCode)) {
    const error = new Error('Code pays invalide (2 lettres ISO, ex: SN).');
    error.status = 400;
    throw error;
  }
  if (!name?.trim()) {
    const error = new Error('Nom du pays requis.');
    error.status = 400;
    throw error;
  }
  const safeStatus = status === 'direct' ? 'direct' : 'on_request';
  try {
    return await prisma.country.create({
      data: { code: normalizedCode, name: name.trim(), status: safeStatus },
      include: { cities: true },
    });
  } catch (err) {
    if (err.code === 'P2002') {
      const error = new Error('Ce code pays existe déjà.');
      error.status = 409;
      throw error;
    }
    throw err;
  }
}

async function updateCountry(id, data) {
  const country = await prisma.country.findUnique({ where: { id } });
  if (!country) {
    const error = new Error('Pays introuvable.');
    error.status = 404;
    throw error;
  }
  return prisma.country.update({
    where: { id },
    data: {
      ...(data.name !== undefined && { name: String(data.name).trim() }),
      ...(data.status !== undefined && {
        status: data.status === 'direct' ? 'direct' : 'on_request',
      }),
      ...(data.isActive !== undefined && { isActive: Boolean(data.isActive) }),
    },
    include: { cities: { orderBy: { name: 'asc' } } },
  });
}

async function createCity(countryId, name, deliveryFee, etaLabel, description) {
  const country = await prisma.country.findUnique({ where: { id: countryId } });
  if (!country) {
    const error = new Error('Pays introuvable.');
    error.status = 404;
    throw error;
  }
  if (!name?.trim()) {
    const error = new Error('Nom de la ville requis.');
    error.status = 400;
    throw error;
  }
  try {
    return await prisma.city.create({
      data: {
        countryId,
        name: name.trim(),
        deliveryFee: cleanFee(deliveryFee),
        etaLabel: cleanText(etaLabel),
        description: cleanText(description),
      },
    });
  } catch (err) {
    if (err.code === 'P2002') {
      const error = new Error('Cette ville existe déjà pour ce pays.');
      error.status = 409;
      throw error;
    }
    throw err;
  }
}

function cleanText(value) {
  if (value === null || value === undefined) return null;
  const text = String(value).trim().slice(0, 191);
  return text || null;
}

function cleanFee(value) {
  if (value === null || value === undefined || value === '') return null;
  const fee = Math.round(Number(value));
  return Number.isFinite(fee) && fee >= 0 ? fee : null;
}

async function updateCity(id, data) {
  const city = await prisma.city.findUnique({ where: { id } });
  if (!city) {
    const error = new Error('Ville introuvable.');
    error.status = 404;
    throw error;
  }
  return prisma.city.update({
    where: { id },
    data: {
      ...(data.description !== undefined && { description: cleanText(data.description) }),
      ...(data.deliveryFee !== undefined && { deliveryFee: cleanFee(data.deliveryFee) }),
      ...(data.etaLabel !== undefined && { etaLabel: cleanText(data.etaLabel) }),
      ...(data.name !== undefined && { name: String(data.name).trim() }),
      ...(data.isActive !== undefined && { isActive: Boolean(data.isActive) }),
    },
  });
}

async function deleteCity(id) {
  const city = await prisma.city.findUnique({ where: { id } });
  if (!city) {
    const error = new Error('Ville introuvable.');
    error.status = 404;
    throw error;
  }
  await prisma.city.delete({ where: { id } });
  return { ok: true };
}

module.exports = {
  listActiveCountries,
  listActiveCities,
  listCountriesAdmin,
  createCountry,
  updateCountry,
  createCity,
  updateCity,
  deleteCity,
};
