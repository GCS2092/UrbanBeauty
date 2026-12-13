require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const dbUrl = process.env.DATABASE_URL || '';
if (dbUrl && !dbUrl.includes('connection_limit')) {
  process.env.DATABASE_URL = dbUrl + (dbUrl.includes('?') ? '&' : '?') + 'connection_limit=1';
}
const prisma = new PrismaClient();

// Seed de reference : pays, villes, reglage par defaut.
// Il ne fait QUE des ajouts : une ligne existante n'est jamais modifiee ni supprimee.
const COUNTRIES = [
  ['SN', 'S\u00e9n\u00e9gal', 'direct'],
  ['ML', 'Mali', 'direct'],
  ['BF', 'Burkina Faso', 'direct'],
  ['GN', 'Guin\u00e9e', 'direct'],
  ['CI', "C\u00f4te d'Ivoire", 'direct'],
  ['MR', 'Mauritanie', 'direct'],
  ['GM', 'Gambie', 'direct'],
  ['GH', 'Ghana', 'direct'],
  ['TG', 'Togo', 'direct'],
  ['BJ', 'B\u00e9nin', 'direct'],
  ['NE', 'Niger', 'direct'],
  ['GW', 'Guin\u00e9e-Bissau', 'direct'],
  ['CM', 'Cameroun', 'direct'],
  ['GA', 'Gabon', 'direct'],
  ['CG', 'Congo-Brazzaville', 'direct'],
  ['CV', 'Cap-Vert', 'direct'],
  ['MA', 'Maroc', 'direct'],
  ['CD', 'RD Congo', 'on_request'],
  ['TD', 'Tchad', 'on_request'],
  ['GQ', 'Guin\u00e9e \u00e9quatoriale', 'on_request'],
];

const CITIES = {
  SN: ['Dakar', 'Pikine', 'Gu\u00e9diawaye', 'Rufisque', 'Thi\u00e8s', 'Mbour', 'Saly', 'Kaolack', 'Ziguinchor', 'Saint-Louis', 'Touba', 'Diourbel', 'Tambacounda', 'Kolda', 'Louga', 'Fatick', 'K\u00e9dougou', 'Matam', 'S\u00e9dhiou'],
  ML: ['Bamako'], BF: ['Ouagadougou'], GN: ['Conakry'], CI: ['Abidjan'], MR: ['Nouakchott'],
  GM: ['Banjul'], GH: ['Accra'], TG: ['Lom\u00e9'], BJ: ['Cotonou'], CM: ['Douala', 'Yaound\u00e9'],
  GA: ['Libreville'], CG: ['Pointe-Noire', 'Brazzaville'], NE: ['Niamey'], GW: ['Bissau'],
  CV: ['Praia', 'Mindelo'], MA: ['Casablanca', 'Rabat', 'Marrakech'],
};

async function main() {
  let nCountries = 0;
  let nCities = 0;
  for (const [code, name, status] of COUNTRIES) {
    const country = await prisma.country.upsert({
      where: { code },
      update: {},
      create: { id: 'seed-country-' + code.toLowerCase(), code, name, status, isActive: true },
    });
    nCountries++;
    for (const city of CITIES[code] || []) {
      await prisma.city.upsert({
        where: { countryId_name: { countryId: country.id, name: city } },
        update: {},
        create: { countryId: country.id, name: city, isActive: true },
      });
      nCities++;
    }
  }
  const key = 'cart_reservation_default_minutes';
  const existing = await prisma.setting.findUnique({ where: { key } });
  if (!existing) await prisma.setting.create({ data: { key, value: '60' } });
  console.log('Seed de reference: ' + nCountries + ' pays, ' + nCities + ' villes verifies. Reglage reservation: ' + (existing ? 'deja present, inchange' : 'cree (60)'));
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());