// Ajoute Montres et Sacs à main sans écraser ce que l'admin a déjà modifié (update: {})
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const EXTRA = [
  { name: 'Montres', slug: 'montres', displayOrder: 5, themeColor: '#0f766e', description: 'Montres élégantes pour homme et femme' },
  { name: 'Sacs à main', slug: 'sacs-a-main', displayOrder: 6, themeColor: '#b45309', description: 'Sacs à main et maroquinerie' },
];

(async () => {
  for (const c of EXTRA) {
    const r = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: { ...c, isActive: true },
    });
    console.log('OK', r.slug, r.id);
  }
  const all = await prisma.category.findMany({
    select: { name: true, slug: true, parentId: true, themeColor: true, bannerUrl: true, displayOrder: true, isActive: true },
    orderBy: { displayOrder: 'asc' },
  });
  console.table(all);
})()
  .catch((e) => { console.error('ERREUR:', e.message); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());