const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
const APPLY = process.argv.includes('--apply');
const CHILDREN = ['motif-tie-dye','boubou','robe-kaftan','tie-dye','stripe-chic','boubou-imperial','imprime-brode','robes-wax','ensemble-homme','robes','tunique'];

(async () => {
  console.log(APPLY ? '== APPLICATION ==' : '== APERCU (rien modifie, ajoute --apply) ==');

  console.log('- creer Tenues et Accessoires si absents');
  console.log('- Parfums : ordre 2 + couleur #a855f7 (seulement si pas de couleur)');
  console.log('- rattacher a Tenues :', CHILDREN.join(', '));

  if (APPLY) {
    const tenues = await p.category.upsert({
      where: { slug: 'tenues' }, update: {},
      create: { name: 'Tenues', slug: 'tenues', displayOrder: 1, themeColor: '#e11d48', description: 'Robes, boubous et ensembles', isActive: true },
    });
    await p.category.upsert({
      where: { slug: 'accessoires' }, update: {},
      create: { name: 'Accessoires', slug: 'accessoires', displayOrder: 3, themeColor: '#d97706', description: 'Bijoux et accessoires', isActive: true },
    });
    await p.category.updateMany({ where: { slug: 'parfums', themeColor: null }, data: { displayOrder: 2, themeColor: '#a855f7' } });
    const r = await p.category.updateMany({ where: { slug: { in: CHILDREN }, parentId: null }, data: { parentId: tenues.id } });
    console.log('- sous-categories rattachees a Tenues :', r.count);
  }

  console.table(await p.category.findMany({
    select: { name: true, slug: true, parentId: true, themeColor: true, displayOrder: true },
    orderBy: { displayOrder: 'asc' },
  }));
})()
  .catch((e) => console.error('ERREUR:', e.message))
  .finally(() => p.$disconnect());