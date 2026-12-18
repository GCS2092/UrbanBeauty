// Range les produits existants (public + corrections de categorie).
// Apercu par defaut. Ajouter --apply pour ecrire. Ne modifie que les produits encore "MIXTE".
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
const APPLY = process.argv.includes('--apply');

const GENDER_BY_CATEGORY = {
  HOMME: ['tunique', 'ensemble-homme'],
  FEMME: ['robes', 'robes-wax', 'robe-kaftan', 'motif-tie-dye', 'stripe-chic', 'tie-dye', 'boubou', 'kafka'],
};
const MOVES = [
  { name: 'Robe Kaftan', from: 'kafka', to: 'robe-kaftan' },
  { name: 'Dior Sauvage', from: 'tie-dye', to: 'parfums' },
];

(async () => {
  console.log(APPLY ? '== APPLICATION ==' : '== APERCU (rien modifie, ajoute --apply) ==');
  const [cats, prods] = await Promise.all([
    p.category.findMany({ select: { id: true, slug: true } }),
    p.product.findMany({ select: { id: true, name: true, gender: true, category: { select: { slug: true } } } }),
  ]);
  const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
  const genderOf = {};
  for (const [g, slugs] of Object.entries(GENDER_BY_CATEGORY)) for (const s of slugs) genderOf[s] = g;

  const plan = [];
  for (const pr of prods) {
    const from = pr.category && pr.category.slug;
    const move = MOVES.find((m) => m.name === pr.name && m.from === from);
    const to = move ? move.to : from;
    if (move && !catId[to]) { console.log('! categorie introuvable, ignore :', to); continue; }
    const gender = pr.gender === 'MIXTE' ? (genderOf[to] || 'MIXTE') : pr.gender;
    if (to !== from || gender !== pr.gender) {
      plan.push({ id: pr.id, produit: pr.name, categorie: from + (to !== from ? ' -> ' + to : ''), pour: pr.gender + ' -> ' + gender, categoryId: catId[to], gender });
    }
  }
  console.table(plan.map(({ produit, categorie, pour }) => ({ produit, categorie, pour })));
  console.log(plan.length + ' produit(s) a modifier sur ' + prods.length);

  if (APPLY) {
    for (const x of plan) await p.product.update({ where: { id: x.id }, data: { categoryId: x.categoryId, gender: x.gender } });
    const left = await p.product.count({ where: { category: { slug: 'kafka' } } });
    if (left === 0) { await p.category.updateMany({ where: { slug: 'kafka' }, data: { isActive: false } }); console.log('Kafka est vide : desactivee'); }
    console.table(await p.product.groupBy({ by: ['gender'], _count: true }));
  }
})().catch((e) => console.error('ERREUR:', e.message)).finally(() => p.$disconnect());