import { Link } from 'react-router-dom';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, FreeMode } from 'swiper/modules';
import { Tag, ArrowRight } from 'lucide-react';
import { optimizeImage } from '../../../utils/optimizeImage';

import 'swiper/css';
import 'swiper/css/free-mode';

export default function CategoryMarquee({ categories = [] }) {
  if (!categories.length) return null;

  // On duplique la liste pour boucler sans a-coup visible
  const loopItems = [...categories, ...categories];

  return (
    <section className="bg-gradient-to-r from-rose-50 via-amber-50 to-rose-50 border-y border-stone-100 py-6 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-3">
        <h3 className="text-sm font-semibold text-stone-600 uppercase tracking-wider">Explorer par catégorie</h3>
      </div>
      <Swiper
        modules={[Autoplay, FreeMode]}
        slidesPerView="auto"
        spaceBetween={12}
        loop
        freeMode={{ enabled: true, momentum: false }}
        speed={5000}
        autoplay={{
          delay: 0,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        }}
      >
        {loopItems.map((cat, i) => (
          <SwiperSlide key={`${cat.id}-${i}`} className="!w-auto">
            <Link
              to={`/products?category=${cat.slug}`}
              className="group flex items-center gap-3 bg-white/90 backdrop-blur-sm border border-stone-200 rounded-full pl-3 pr-5 py-2.5 hover:border-rose-300 hover:shadow-md hover:shadow-rose-100/50 hover:-translate-y-0.5 transition-all duration-300 whitespace-nowrap"
            >
              <span className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-stone-100 to-stone-200 shrink-0 flex items-center justify-center text-stone-400 group-hover:scale-110 transition-transform">
                {cat.imageUrl ? (
                  <img
                    src={optimizeImage(cat.imageUrl, { width: 80, quality: 70 })}
                    alt=""
                    width="80"
                    height="80"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Tag size={16} />
                )}
              </span>
              <span className="text-sm font-semibold text-stone-700 group-hover:text-rose-600 transition-colors">
                {cat.name}
              </span>
              <ArrowRight size={14} className="text-stone-400 group-hover:text-rose-500 group-hover:translate-x-1 transition-all opacity-0 group-hover:opacity-100" />
            </Link>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}