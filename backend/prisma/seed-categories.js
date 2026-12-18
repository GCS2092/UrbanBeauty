require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const dbUrl = process.env.DATABASE_URL || '';
if (dbUrl && !dbUrl.includes('connection_limit')) {
  process.env.DATABASE_URL = dbUrl + (dbUrl.includes('?') ? '&' : '?') + 'connection_limit=1';
}
const prisma = new PrismaClient();

// Catégories hiérarchiques pour UrbanBeauty
const CATEGORIES = [
  // Univers principaux
  { name: 'Vêtements', slug: 'vetements', displayOrder: 1, themeColor: '#e11d48', description: 'Nos collections de vêtements pour tous les styles' },
  { name: 'Chaussures', slug: 'chaussures', displayOrder: 2, themeColor: '#d97706', description: 'Sandales, baskets et chaussures pour toutes les occasions' },
  { name: 'Accessoires', slug: 'accessoires', displayOrder: 3, themeColor: '#7c3aed', description: 'Sacs, bijoux et accessoires pour compléter votre look' },
  { name: 'Parfums & Soins', slug: 'parfums-soins', displayOrder: 4, themeColor: '#ec4899', description: 'Parfums, huiles et soins pour votre bien-être' },

  // Sous-catégories Vêtements
  { name: 'Robes', slug: 'robes', parentSlug: 'vetements', displayOrder: 1 },
  { name: 'Tuniques', slug: 'tuniques', parentSlug: 'vetements', displayOrder: 2 },
  { name: 'Pantalons', slug: 'pantalons', parentSlug: 'vetements', displayOrder: 3 },
  { name: 'Tops', slug: 'tops', parentSlug: 'vetements', displayOrder: 4 },

  // Sous-catégories Chaussures
  { name: 'Santals', slug: 'santals', parentSlug: 'chaussures', displayOrder: 1 },
  { name: 'Baskets', slug: 'baskets', parentSlug: 'chaussures', displayOrder: 2 },
  { name: 'Talons', slug: 'talons', parentSlug: 'chaussures', displayOrder: 3 },

  // Sous-catégories Accessoires
  { name: 'Sacs', slug: 'sacs', parentSlug: 'accessoires', displayOrder: 1 },
  { name: 'Bijoux', slug: 'bijoux', parentSlug: 'accessoires', displayOrder: 2 },
  { name: 'Ceintures', slug: 'ceintures', parentSlug: 'accessoires', displayOrder: 3 },

  // Sous-catégories Parfums & Soins
  { name: 'Parfums', slug: 'parfums', parentSlug: 'parfums-soins', displayOrder: 1 },
  { name: 'Huiles', slug: 'huiles', parentSlug: 'parfums-soins', displayOrder: 2 },
  { name: 'Soins corps', slug: 'soins-corps', parentSlug: 'parfums-soins', displayOrder: 3 },
];

async function main() {
  let nCategories = 0;

  // D'abord créer les catégories principales (sans parent)
  for (const cat of CATEGORIES.filter(c => !c.parentSlug)) {
    const existing = await prisma.category.findUnique({ where: { slug: cat.slug } });
    if (!existing) {
      await prisma.category.create({
        data: {
          name: cat.name,
          slug: cat.slug,
          displayOrder: cat.displayOrder,
          themeColor: cat.themeColor,
          description: cat.description,
          isActive: true,
        },
      });
      nCategories++;
    } else {
      // Mettre à jour si la catégorie existe déjà
      await prisma.category.update({
        where: { slug: cat.slug },
        data: {
          displayOrder: cat.displayOrder,
          themeColor: cat.themeColor,
          description: cat.description,
        },
      });
      nCategories++;
    }
  }

  // Ensuite créer les sous-catégories (avec parent)
  for (const cat of CATEGORIES.filter(c => c.parentSlug)) {
    const existing = await prisma.category.findUnique({ where: { slug: cat.slug } });
    const parent = await prisma.category.findUnique({ where: { slug: cat.parentSlug } });

    if (!parent) {
      console.warn(`Parent ${cat.parentSlug} not found for ${cat.slug}, skipping...`);
      continue;
    }

    if (!existing) {
      await prisma.category.create({
        data: {
          name: cat.name,
          slug: cat.slug,
          parentId: parent.id,
          displayOrder: cat.displayOrder,
          isActive: true,
        },
      });
      nCategories++;
    } else {
      // Mettre à jour si la sous-catégorie existe déjà
      await prisma.category.update({
        where: { slug: cat.slug },
        data: {
          parentId: parent.id,
          displayOrder: cat.displayOrder,
        },
      });
      nCategories++;
    }
  }

  console.log('Seed categories: ' + nCategories + ' categories verifiees/crees.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
