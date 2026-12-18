// Cree Chaussures + Sandales + Baskets sans toucher a l'existant (update: {})
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  const parent = await p.category.upsert({
    where: { slug: 'chaussures' }, update: {},
    create: { name: 'Chaussures', slug: 'chaussures', displayOrder: 4, themeColor: '#2563eb', description: 'Sandales, baskets et chaussures pour toutes les occasions', isActive: true },
  });
  for (const [i, c] of [['Sandales', 'sandales'], ['Baskets', 'baskets']].entries()) {
    await p.category.upsert({
      where: { slug: c[1] }, update: {},
      create: { name: c[0], slug: c[1], parentId: parent.id, displayOrder: i + 1, isActive: true },
    });
  }
  console.table(await p.category.findMany({
    select: { name: true, slug: true, parentId: true, themeColor: true, displayOrder: true },
    orderBy: { displayOrder: 'asc' },
  }));
})().catch((e) => console.error('ERREUR:', e.message)).finally(() => p.$disconnect());