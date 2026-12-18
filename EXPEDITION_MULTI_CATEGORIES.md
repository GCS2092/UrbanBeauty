# Proposition d'Architecture : Multi-Catégories pour UrbanBeauty

## 📋 Contexte Actuel

### Ce qui existe déjà ✅
- **Modèle Category** : `id`, `name`, `slug`, `imageUrl`, `isActive`
- **Liaison produits-catégories** : fonctionnelle
- **Page boutique** (`/products`) avec filtres généraux (prix, taille, couleur, stock)
- **Système de tri** : prix, nom, nouveautés
- **Dark Mode** : implémenté
- **Pagination améliorée** : avec compteur de résultats

### Vos besoins 🎯
- Vendre différents types de produits : **Santals, Parfums, Vêtements, Accessoires**
- Chaque catégorie visible et bien répertoriée
- Filtres spécifiques par catégorie (ex: parfums = prix + note, sandales = taille)
- Navigation claire pour les clients

---

## 🎐 Proposition : Page d'Accueil avec Sections par Catégorie

### Structure proposée (style Zalando/ASOS/H&M)

```
🏠 Page d'accueil (/)
│
├── 🎨 Section "Santals"
│   ├── Bannière/image de la section
│   ├── Voir tous les produits [bouton]
│   └── Grille de 6-8 produits (sandalles uniquement)
│
├── 🌸 Section "Parfums"
│   ├── Bannière/image de la section
│   ├── Voir tous les produits [bouton]
│   └── Grille de 6-8 produits (parfums uniquement)
│
├── 👗 Section "Vêtements"
│   ├── Bannière/image de section
│   ├── Voir tous les produits [bouton]
│   └── Grille de 6-8 produits (vêtements uniquement)
│
└── 💍 Section "Accessoires"
    ├── Bannière/image de section
    ├── Voir tous les produits [bouton]
    └── Grille de 6-8 produits (accessoires uniquement)
```

### Navigation Envisagée

**Option 1 : Menu avec sous-catégories (recommandée)**
```
🏠 Accueil
👗 Vêtements
├── T-shirts
├── Robes
└── Pantalons
👠 Sandales
├️ Parfums
💍 Accessoires
```

**Option 2 : Menu simple + sections sur l'accueil**
```
🏠 Accueil
🛍️ Boutique (tous les produits)
```

---

## 🔧 Filtres Spécifiques par Catégorie

### Filtres actuels (généraux)
- ✅ Prix (min/max)
- ✅ Taille
- ✅ Couleur
- ✅ Stock disponible
- ✅ Tri (prix, nom, nouveautés)

### Filtres à ajouter par catégorie

| Catégorie | Filtres Spécifiques |
|-----------|-------------------|
| **Santals** | Taille (36, 37, 38, 39, 40, 41, 42), Couleur, Matériau |
| **Parfums** | Prix, Note clients (si avis implémenté), Type (Eau de toilette, Parfum), Marque |
| **Vêtements** | Taille, Couleur, Style (décontracté, ajusté, large), Type (haut, bas, robe) |
| **Accessoires** | Type (sac, bijoux, ceinture), Couleur, Matériau |

---

## 📂 Ce qui sera créé vs ce qui existe

### 🆕 Nouveau à créer
1. **Page d'accueil** (`/`) avec sections par catégorie
2. **Composant CategorySection** : bannière + grille produits + bouton "Voir tout"
3. **Configuration des filtres par catégorie** (dans la DB ou en JSON)
4. **Bannières/images pour chaque section** (optionnel, peut être ajouté plus tard)

### ✅ Ce qui existe déjà (sera réutilisé)
- **Système de catégories** : déjà fonctionnel
- **Composant ProductCard** : déjà avec badge "Nouveau"
- **Composant ProductGrid** : déjà fonctionnel
- **Filtres existants** : prix, taille, couleur, stock
- **Pagination** : déjà améliorée
- **Tri** : déjà fonctionnel
- **Dark Mode** : déjà implémenté

---

## 🎨 Design Visuel Proposé

### Page d'accueil
```
┌─────────────────────────────────────────────────┐
│  🏠 UrbanBeauty - SonShop                         │
│  [🏠 Accueil] [🛍️ Boutique] [👤 Compte] [🛒 Panier] │
├─────────────────────────────────────────────────┤
│                                                 │
│  🎨 SANTALS                                    │
│  ┌───────────────────────────────────────────┐ │
│  │ [Voir tous]                              │ │
│  │ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ │ │
│  │ │ IMG │ │ IMG │ │ IMG │ │ IMG │ │ IMG │ │ │
│  │ └─────┘ └─────┘ └─────┘ └─────┘ └─────┘ │ │
│  └───────────────────────────────────────────┘ │
│                                                 │
│  🌸 PARFUMS                                    │
│  ┌───────────────────────────────────────────┐ │
│  │ [Voir tous]                              │ │
│  │ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ │ │
│  │ │ IMG │ │ IMG │ │ IMG │ │ IMG │ │ IMG │ │ │
│  └───────────────────────────────────────────┘ │
│                                                 │
│  👗 VÊTEMENTS                                  │
│  ┌───────────────────────────────────────────┐ │
│  │ [Voir tous]                              │ │
│  │ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ │ │
│  │ │ IMG │ │ IMG │ │ IMG │ │ IMG │ │ IMG │ │ │
│  └───────────────────────────────────────────┘ │
│                                                 │
│  💍 ACCESSOIRES                                │
│  ┌───────────────────────────────────────────┐ │
│  │ [Voir tous]                              │ │
│  │ ┌─────┐ ┌─────� ┌─────┐ ┌─────� ┌─────� │ │
│  │ │ IMG │ │ IMG │ │ IMG │ │ IMG │ │ IMG │ │ │
│  └───────────────────────────────────────────┘ │
└─────────────────────────────────────────────────┘
```

---

## 📝 Étapes de Développement Prévues

### Phase 1 : Création de la page d'accueil
1. Créer `frontend/src/pages/home/Home.jsx`
2. Ajouter la route `/` dans `App.jsx`
3. Créer le composant `CategorySection` (réutilisable)
4. Intégrer les appels API pour chaque catégorie

### Phase 2 : Configuration des catégories
1. Ajouter un champ `order` dans le modèle Category (pour l'ordre d'affichage)
2. Mettre à jour le seed avec les catégories : Santals, Parfums, Vêtements, Accessoires
3. Ajouter des sous-catégories si nécessaire (optionnel)

### Phase 3 : Filtres personnalisés (optionnel)
1. Créer une table `CategoryFilter` pour configurer les filtres par catégorie
2. Mettre à jour le composant `FilterPanel` pour charger les filtres selon la catégorie
3. Tester et valider

### Phase 4 : Bannières/images (optionnel)
1. Ajouter le champ `bannerUrl` dans Category
2. Uploader des images via l'admin
3. Afficher les bannières dans les sections

---

## ✅ Avantages de cette Approche

1. **Simple à maintenir** : Une seule page d'accueil à gérer
2. **UX moderne** : Style Zalando/ASOS/H&M (standard e-commerce)
3. **Progressif** : Peut commencer simple, puis ajouter des filtres/bannières plus tard
4. **Ne casse pas l'existant** : Page `/products` reste fonctionnelle
5. **Scalable** : Facile d'ajouter de nouvelles catégories

---

## ❓ Questions à Valider Avant de Commencer

1. **Navigation** : Préférez-vous des sous-catégories dans le menu ou une page d'accueil avec sections ?

2. **Filtres par catégorie** : Les filtres sont-ils vraiment différents par catégorie ? Si oui, lesquels ?

3. **Nombre de produits par section** : Combien de produits afficher par section (6, 8, 12) ?

4. **Bannières** : Avez-vous déjà des images/bannières pour chaque catégorie ou je dois utiliser des placeholders ?

---

## 📌 Résumé

Je vous propose de créer une **page d'accueil avec sections par catégorie** (style Zalando/ASOS) avec :
- Sections pour Santals, Parfums, Vêtements, Accessoires
- Chaque section a sa propre grille de produits + bouton "Voir tout"
- Filtres personnalisables par catégorie (optionnel, peut être ajouté plus tard)
- Bannières/images par section (optionnel, peut être ajouté plus tard)

**Ce qui existe déjà sera réutilisé** : catégories, produits, filtres, pagination, tri, dark mode.

---

## 🚀 Prêt à Commencer ?

Si cette proposition vous convient, dites-moi :
1. ✅ Navigation souhaitée (menu simple ou avec sous-catégories)
2. ✅ Nombre de produits par section
3. ✅ Si je dois créer aussi les filtres personnalisés maintenant ou les ajouter plus tard

Je pourrai alors commencer le développement immédiatement !
