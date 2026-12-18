import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Sparkles, Truck, ShieldCheck } from 'lucide-react';
import { productsApi } from '../../api/products.api';
import { categoriesApi } from '../../api/categories.api';
import { STORE_ID } from '../../utils/constants';
import Button from '../../components/ui/Button';
import CategoryMarquee from '../../components/shop/home/CategoryMarquee';
import ProductCarousel from '../../components/shop/home/ProductCarousel';
import TrendingStrip from '../../components/shop/home/TrendingStrip';
import CategoryShowcase from '../../components/shop/home/CategoryShowcase';
import heroImg from '../../assets/hero.png';
import { OrganizationSchema } from '../../components/seo/OrganizationSchema';

const perks = [
  { icon: Truck, label: 'Livraison & export', desc: 'Senegal et international' },
  { icon: ShieldCheck, label: 'Produits authentiques', desc: '100% verifies' },
  { icon: Sparkles, label: 'Nouveautes chaque semaine', desc: 'Toujours tendance' },
];

export default function Home() {
  const { data: productsData, isLoading: loadingProducts } = useQuery({
    queryKey: ['products', 'featured', { storeId: STORE_ID }],
    queryFn: () =>
      productsApi.getAll({ limit: 8, featured: true, storeId: STORE_ID }).then((r) => r.data),
  });

  const { data: categories } = useQuery({
    queryKey: ['categories', { storeId: STORE_ID }],
    queryFn: () => categoriesApi.getAll({ storeId: STORE_ID }).then((r) => r.data),
  });

  const products = productsData?.data || productsData || [];

  return (
    <div>
      <OrganizationSchema />

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-rose-50 via-stone-50 to-amber-50 overflow-hidden">
        {/* Bannière codes promos défilants */}
        <div className="bg-gradient-to-r from-rose-500 to-amber-500 text-white py-2.5 overflow-hidden">
          <div className="vitrine-track flex gap-8 items-center whitespace-nowrap">
            {['BIENVENUE10', 'LIVRAISONGRAT', 'NOUVEAUTE20', 'SONSHOP15', 'ETE2025', 'VIP25'].map((code, i) => (
              <div key={i} className="flex items-center gap-2 text-sm font-medium">
                <span className="bg-white/20 px-2 py-0.5 rounded text-xs font-bold tracking-wider">{code}</span>
                <span>- Économisez sur votre commande</span>
              </div>
            ))}
            {/* Duplication pour effet de boucle infinie */}
            {['BIENVENUE10', 'LIVRAISONGRAT', 'NOUVEAUTE20', 'SONSHOP15', 'ETE2025', 'VIP25'].map((code, i) => (
              <div key={`dup-${i}`} className="flex items-center gap-2 text-sm font-medium">
                <span className="bg-white/20 px-2 py-0.5 rounded text-xs font-bold tracking-wider">{code}</span>
                <span>- Économisez sur votre commande</span>
              </div>
            ))}
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-28 relative">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-16 items-center">

            <div className="space-y-6">
              <span className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-sm text-rose-600 text-xs font-semibold px-4 py-2 rounded-full shadow-sm border border-rose-100 hover:bg-white hover:shadow-md transition-all">
                <Sparkles size={14} className="animate-pulse" /> SonShop - Nouvelle collection disponible
              </span>
              <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-stone-900 leading-[1.1] tracking-tight">
                Le style <br />
                <span className="text-rose-500">qui vous ressemble</span>
              </h1>
              <p className="text-stone-600 text-base sm:text-lg max-w-xl leading-relaxed">
                Découvrez notre sélection de vêtements et accessoires authentiques,
                livrés partout au Sénégal et exportés à l'international.
              </p>
              <div className="flex flex-wrap gap-3 sm:gap-4 pt-2">
                <Link to="/products">
                  <Button size="lg" className="shadow-lg shadow-rose-200/50 hover:shadow-xl hover:shadow-rose-300/50 hover:-translate-y-0.5 transition-all">
                    Découvrir la boutique <ArrowRight size={18} />
                  </Button>
                </Link>
                <Link to="/products?featured=true">
                  <Button size="lg" variant="outline" className="hover:bg-white hover:shadow-md transition-all">
                    Meilleures ventes
                  </Button>
                </Link>
              </div>

              {/* Vitrine produits tendance qui defile - visible des l'ouverture */}
              <div className="pt-4">
                <TrendingStrip products={products.slice(0, 8)} />
              </div>
            </div>

            <div className="hidden md:block relative">
              <div className="relative">
                {/* Image principale avec cadre décoratif */}
                <div className="absolute -inset-4 bg-gradient-to-br from-rose-200/50 to-amber-200/50 rounded-[2rem] blur-xl opacity-60" />
                <div className="relative aspect-square rounded-[2rem] overflow-hidden shadow-2xl shadow-rose-300/30 ring-1 ring-white/50">
                  <img
                    src={heroImg}
                    alt="SonShop collection"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-700 ease-out"
                  />
                </div>

                {/* Badge flottant amélioré */}
                <div className="absolute -bottom-6 -left-6 bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl px-5 py-4 flex items-center gap-4 hover:scale-105 transition-transform cursor-default">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-100 to-rose-200 flex items-center justify-center text-rose-500 shadow-inner">
                    <ShieldCheck size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-stone-800">100% Authentique</p>
                    <p className="text-xs text-stone-500">Produits vérifiés</p>
                  </div>
                </div>

                {/* Badge secondaire */}
                <div className="absolute -top-4 -right-4 bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl px-4 py-3 flex items-center gap-3 hover:scale-105 transition-transform cursor-default">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-100 to-amber-200 flex items-center justify-center text-amber-500 shadow-inner">
                    <Sparkles size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-stone-800">Nouveautés</p>
                    <p className="text-[10px] text-stone-500">Chaque semaine</p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      <section className="border-y border-stone-100 bg-white/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-8">
            {perks.map(({ icon: Icon, label, desc }, i) => (
              <div
                key={label}
                className="group flex items-center gap-4 flex-1 min-w-0 p-3 rounded-xl hover:bg-stone-50 transition-all duration-300 cursor-default"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-50 to-rose-100 flex items-center justify-center text-rose-500 shrink-0 group-hover:scale-110 group-hover:shadow-lg group-hover:shadow-rose-200/50 transition-all duration-300">
                  <Icon size={20} />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-stone-800 text-sm truncate group-hover:text-rose-600 transition-colors">{label}</p>
                  <p className="text-xs text-stone-400 truncate group-hover:text-stone-500 transition-colors">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CategoryMarquee categories={categories || []} />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-stone-800">Produits vedettes</h2>
            <p className="text-sm text-stone-500 mt-1">Nos meilleures sélections pour vous</p>
          </div>
          <Link
            to="/products"
            className="group flex items-center gap-2 text-sm font-medium text-rose-500 hover:text-rose-600 transition-colors"
          >
            Voir tout
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {loadingProducts ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden border border-stone-100 shadow-sm">
                <div className="aspect-square bg-stone-100 animate-pulse" />
                <div className="p-4 space-y-3">
                  <div className="h-3 bg-stone-100 rounded-full animate-pulse w-2/3" />
                  <div className="h-4 bg-stone-100 rounded-full animate-pulse w-3/4" />
                  <div className="h-4 bg-stone-100 rounded-full animate-pulse w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <ProductCarousel products={products} />
        )}
      </section>

      <CategoryShowcase categories={categories || []} />
    </div>
  );
}