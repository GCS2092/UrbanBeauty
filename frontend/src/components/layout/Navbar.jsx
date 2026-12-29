import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingBag, Heart, Bell, User, Menu, X, Tag, Search, Timer, Moon, Sun, ChevronDown } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import useAuthStore from '../../store/authStore';
import useCartStore from '../../store/cartStore';
import useUiStore from '../../store/uiStore';
import useThemeStore from '../../store/themeStore';
import { useAuth } from '../../context/AuthContext';
import { couponsApi } from '../../api/coupons.api';
import { categoriesApi } from '../../api/categories.api';
import { STORE_ID } from '../../utils/constants';
import CartExpiryBanner from './CartExpiryBanner';

const TRACK_TITLE = "Le numéro de commande se trouve dans l'email ou le message WhatsApp de confirmation reçu après votre achat.";

function formatRemaining(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(m)}:${pad(s)}`;
}

function CartCountdown({ cart }) {
  const [remaining, setRemaining] = useState(0);

  // Trouve l'expiration la plus proche
  const getEarliestExpiry = () => {
    if (!cart?.items?.length) return null;
    const now = Date.now();
    const expirations = cart.items
      .map(item => item.expiresAt ? new Date(item.expiresAt).getTime() - now : null)
      .filter(Boolean);
    return expirations.length > 0 ? Math.min(...expirations) : null;
  };

  useEffect(() => {
    const earliest = getEarliestExpiry();
    if (!earliest || earliest <= 0) {
      setRemaining(0);
      return;
    }
    setRemaining(earliest);

    const timer = setInterval(() => {
      const left = getEarliestExpiry();
      if (!left || left <= 0) {
        setRemaining(0);
        clearInterval(timer);
      } else {
        setRemaining(left);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [cart]);

  if (remaining <= 0) return null;

  const urgent = remaining <= 2 * 60 * 1000;

  return (
    <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-medium ${
      urgent
        ? 'bg-red-50 text-red-600 border border-red-200'
        : 'bg-rose-50 text-rose-600 border border-rose-100'
    }`}>
      <Timer size={10} className={urgent ? 'animate-pulse' : ''} />
      <span className="tabular-nums">{formatRemaining(remaining)}</span>
    </div>
  );
}

export default function Navbar() {
  const { isAuthenticated, user, token } = useAuthStore();
  const { getTotalItems, cart } = useCartStore();
  const { mobileMenuOpen, openMobileMenu, closeMobileMenu } = useUiStore();
  const { theme, toggleTheme } = useThemeStore();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [promoCoupons, setPromoCoupons] = useState([]);
  const [currentPromoIndex, setCurrentPromoIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  // Appliquer le thème au document
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Suivi de commande — champ inline dans le header
  const [trackNumber, setTrackNumber] = useState('');
  const [categories, setCategories] = useState([]);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [expandedMenu, setExpandedMenu] = useState(null);

  // Charger les catégories dynamiquement avec sous-catégories
  useEffect(() => {
    categoriesApi.getAll({ storeId: STORE_ID, includeChildren: 'true' })
      .then(res => {
        const activeCategories = (res.data || [])
          .filter(c => c.isActive && !c.parentId) // Catégories principales seulement
          .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
        setCategories(activeCategories);
      })
      .catch(() => {});
  }, []);

  const navLinks = [
    { to: '/', label: 'Accueil' },
    { to: '/products?gender=femme', label: 'Femmes' },
    { to: '/products?gender=homme', label: 'Hommes' },
    ...categories.map(cat => ({
      to: `/products?category=${cat.slug}`,
      label: cat.name,
      children: cat.children || [],
      themeColor: cat.themeColor
    }))
  ];

  useEffect(() => {
    couponsApi.getPublic(STORE_ID)
      .then(res => setPromoCoupons(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (promoCoupons.length <= 1) return;
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setCurrentPromoIndex(i => (i + 1) % promoCoupons.length);
        setVisible(true);
      }, 400);
    }, 4000);
    return () => clearInterval(interval);
  }, [promoCoupons]);

  const currentPromo = promoCoupons[currentPromoIndex];

  const formatPromo = (coupon) => {
    const reduction = coupon.type === 'PERCENTAGE'
      ? `-${coupon.value}%`
      : `-${coupon.value} FCFA`;
    const min = coupon.minOrderAmount
      ? ` dès ${coupon.minOrderAmount} FCFA`
      : '';
    return `🎁 ${coupon.code} • ${reduction}${min}`;
  };

  const formatExpiry = (date) => {
    if (!date) return null;
    return new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  };

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    const clean = trackNumber.trim();
    if (!clean) return;
    closeMobileMenu();
    navigate(`/suivi/${clean}`);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">

          {/* Logo */}
<Link to="/" className="flex items-center shrink-0">
  <img
    src="/SonshoLogo.PNG"
    alt="SonShop"
    className="h-10 w-10 rounded-xl object-cover"
  />
</Link>

          {/* Suivi — mobile : remplit l'espace vide entre le nom et le hamburger */}
          <form onSubmit={handleTrackSubmit} className="flex-1 min-w-0 md:hidden">
            <div
              className="flex items-center gap-1 bg-stone-50 border border-stone-200 rounded-full pl-2.5 pr-1 py-1 focus-within:border-stone-400 transition-colors"
              title={TRACK_TITLE}
            >
              <input
                type="text"
                autoComplete="off"
                value={trackNumber}
                onChange={(e) => setTrackNumber(e.target.value)}
                placeholder="Suivre ma commande"
                aria-label="Numéro de commande"
                className="flex-1 min-w-0 bg-transparent text-[11px] text-stone-700 placeholder:text-stone-400 outline-none"
              />
              <button
                type="submit"
                aria-label="Rechercher ma commande"
                className="shrink-0 w-[18px] h-[18px] flex items-center justify-center rounded-full text-stone-500 hover:bg-stone-200 hover:text-stone-700 transition-colors"
              >
                <Search size={11} />
              </button>
            </div>
          </form>

          {/* Suivi — desktop : champ compact à côté du logo, taille normale (plus de bandeau promo à cote pour lui faire de la place) */}
          <form onSubmit={handleTrackSubmit} className="hidden md:flex items-center shrink-0 flex-1 justify-center">
            <div
              className="flex items-center gap-1 bg-stone-50 border border-stone-200 rounded-full pl-2.5 pr-1 py-1 focus-within:border-stone-400 transition-colors w-40 lg:w-56"
              title={TRACK_TITLE}
            >
              <input
                type="text"
                autoComplete="off"
                value={trackNumber}
                onChange={(e) => setTrackNumber(e.target.value)}
                placeholder="Suivre ma commande"
                aria-label="Numéro de commande"
                className="flex-1 min-w-0 bg-transparent text-[11px] text-stone-700 placeholder:text-stone-400 outline-none"
              />
              <button
                type="submit"
                aria-label="Rechercher ma commande"
                className="shrink-0 w-[18px] h-[18px] flex items-center justify-center rounded-full text-stone-500 hover:bg-stone-200 hover:text-stone-700 transition-colors"
              >
                <Search size={11} />
              </button>
            </div>
          </form>

          {/* Navigation desktop */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const hasChildren = link.children && link.children.length > 0;
              return (
                <div
                  key={link.to}
                  className="relative"
                  onMouseEnter={() => setOpenDropdown(link.to)}
                  onMouseLeave={() => setOpenDropdown(null)}
                >
                  <NavLink
                    to={link.to}
                    end={link.to === '/'}
                    className={({ isActive }) =>
                      `text-sm font-medium px-3 py-2 rounded-lg transition-colors flex items-center gap-1 ${
                        isActive ? 'text-stone-900 bg-stone-100' : 'text-stone-600 hover:bg-stone-50'
                      }`
                    }
                  >
                    {link.label}
                    {hasChildren && <ChevronDown size={14} />}
                  </NavLink>

                  {/* Dropdown pour sous-catégories */}
                  {hasChildren && openDropdown === link.to && (
                    <>
                      <div className="fixed inset-0 z-40" />
                      <div
                        className="absolute top-full left-0 mt-1 bg-white rounded-xl shadow-xl border py-2 z-50 min-w-48"
                        style={{ borderColor: `${link.themeColor}30` }}
                      >
                        <div
                          className="px-4 py-2 text-xs font-semibold uppercase tracking-wider mb-1"
                          style={{ color: link.themeColor }}
                        >
                          {link.label}
                        </div>
                        {link.children.map((child) => (
                          <NavLink
                            key={child.id}
                            to={`/products?category=${child.slug}`}
                            className="block px-4 py-2 text-sm text-stone-600 hover:bg-stone-50 hover:text-stone-900 transition-colors"
                            onClick={() => setOpenDropdown(null)}
                          >
                            {child.name}
                          </NavLink>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
            <NavLink
              to="/products"
              className={({ isActive }) =>
                `text-sm font-medium px-3 py-2 rounded-lg transition-colors ${
                  isActive ? 'text-stone-900 bg-stone-100' : 'text-stone-600 hover:bg-stone-50'
                }`
              }
            >
              Tout voir
            </NavLink>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1 shrink-0">

            {/* Toggle thème */}
            <button
              onClick={toggleTheme}
              className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors hidden md:block"
              aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
              title={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            {/* Panier — desktop uniquement */}
            <Link
              to="/cart"
              className="relative p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors hidden md:flex items-center gap-2"
            >
              <ShoppingBag size={20} />
              {getTotalItems() > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-stone-900 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                  {getTotalItems()}
                </span>
              )}
              <CartCountdown cart={cart} />
            </Link>

            {isAuthenticated ? (
              <>
                {/* Wishlist — desktop */}
                <Link
                  to="/account/wishlist"
                  className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors hidden md:block"
                >
                  <Heart size={20} />
                </Link>

                {/* Notifications — desktop */}
                <Link
                  to="/account/notifications"
                  className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors hidden md:block"
                >
                  <Bell size={20} />
                </Link>

                {/* Profil dropdown — desktop */}
                <div className="relative hidden md:block">
                  <button
                    onClick={() => setProfileOpen(!profileOpen)}
                    className="flex items-center gap-2 p-1.5 rounded-full hover:bg-stone-100 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-stone-900 flex items-center justify-center text-white font-semibold text-sm">
                      {user?.firstName?.[0]?.toUpperCase()}
                    </div>
                  </button>

                  {profileOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
                      <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-stone-100 py-2 z-50">
                        <div className="px-4 py-2 border-b border-stone-100">
                          <p className="font-semibold text-stone-800 text-sm">
                            {user?.firstName} {user?.lastName}
                          </p>
                          <p className="text-xs text-stone-400">{user?.email}</p>
                        </div>
                        <Link to="/account/profile" onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-sm text-stone-600 hover:bg-stone-50 transition-colors">
                          <User size={15} /> Mon profil
                        </Link>
                        <Link to="/orders" onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-sm text-stone-600 hover:bg-stone-50 transition-colors">
                          <ShoppingBag size={15} /> Mes commandes
                        </Link>
                        {user?.role === 'ADMIN' && (
                          <Link to="/admin" onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-sm text-stone-900 font-medium hover:bg-stone-50 transition-colors">
                            Dashboard Admin
                          </Link>
                        )}
                        <button
                          onClick={() => { setProfileOpen(false); logout(); }}
                          className="w-full flex items-center gap-2 px-4 py-2 text-sm text-stone-600 hover:bg-stone-50 transition-colors"
                        >
                          Déconnexion
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <Link
                to="/login"
                className="hidden md:flex items-center gap-1.5 bg-stone-900 hover:bg-stone-800 text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
              >
                <User size={15} /> Connexion
              </Link>
            )}

            {/* Hamburger mobile */}
            <button
              className="md:hidden p-2 text-stone-600 hover:bg-stone-100 rounded-lg transition-colors"
              onClick={mobileMenuOpen ? closeMobileMenu : openMobileMenu}
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Bannière promo — 2e ligne unifiee, visible sur mobile ET desktop, sous le header principal */}
        {currentPromo && (
          <div className="pb-2 -mt-1 flex justify-center md:justify-center">
            <div
              style={{
                opacity: visible ? 1 : 0,
                transition: 'opacity 0.4s ease',
                background: 'linear-gradient(90deg, #fff1f2, #ffe4e6)',
                border: '1px solid #fda4af',
                borderRadius: '999px',
                padding: '4px 10px',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                width: 'fit-content',
                maxWidth: '100%',
                animation: 'promoPulse 2.5s ease-in-out infinite',
              }}
            >
              <Tag size={11} color="#e11d48" style={{ flexShrink: 0 }} />
              <span style={{
                fontSize: '11px',
                fontWeight: 700,
                color: '#be123c',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                minWidth: 0,
              }}>
                {formatPromo(currentPromo)}
              </span>
              {currentPromo.expiresAt && (
                <span style={{ fontSize: '10px', color: '#e11d48', opacity: 0.7, flexShrink: 0 }}>
                  · {formatExpiry(currentPromo.expiresAt)}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Menu mobile déroulant */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-stone-100 py-4 flex flex-col gap-1">
            {/* Toggle thème mobile */}
            <button
              onClick={() => { toggleTheme(); }}
              className="flex items-center gap-2 text-sm font-medium px-3 py-2.5 rounded-xl text-stone-600 hover:bg-stone-50 transition-colors"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              {theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
            </button>

            {navLinks.map((link) => {
              const hasChildren = link.children && link.children.length > 0;
              return (
                <div key={link.to}>
                  <NavLink
                    to={link.to}
                    end={link.to === '/'}
                    onClick={closeMobileMenu}
                    className={({ isActive }) =>
                      `text-sm font-medium px-3 py-2.5 rounded-xl transition-colors flex items-center justify-between ${
                        isActive ? 'text-stone-900 bg-stone-100' : 'text-stone-600 hover:bg-stone-50'
                      }`
                    }
                  >
                    {link.label}
                    {hasChildren && <ChevronDown size={14} />}
                  </NavLink>
                  {/* Sous-catégories sur mobile */}
                  {hasChildren && (
                    <div className="ml-4 mt-1 space-y-1">
                      {(expandedMenu === link.to ? link.children : link.children.slice(0, 3)).map((child) => (
                        <NavLink
                          key={child.id}
                          to={`/products?category=${child.slug}`}
                          onClick={closeMobileMenu}
                          className={({ isActive }) =>
                            `block text-sm px-3 py-2 rounded-lg transition-colors ${
                              isActive ? 'text-stone-900 bg-stone-100' : 'text-stone-600 hover:bg-stone-50'
                            }`
                          }
                        >
                          {child.name}
                        </NavLink>
                      ))}
                      {link.children.length > 3 && (
                        <button
                          type="button"
                          onClick={() => setExpandedMenu(expandedMenu === link.to ? null : link.to)}
                          className="block w-full text-left text-sm font-medium px-3 py-2 rounded-lg text-rose-600 hover:bg-stone-50"
                        >
                          {expandedMenu === link.to ? 'Voir moins' : 'Voir plus'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            <NavLink
              to="/products"
              onClick={closeMobileMenu}
              className={({ isActive }) =>
                `text-sm font-medium px-3 py-2.5 rounded-xl transition-colors ${
                  isActive ? 'text-stone-900 bg-stone-100' : 'text-stone-600 hover:bg-stone-50'
                }`
              }
            >
              Tout voir
            </NavLink>

            {/* Panier — mobile (dans le menu) */}
            <Link
              to="/cart"
              onClick={closeMobileMenu}
              className="flex items-center gap-2 text-sm font-medium px-3 py-2.5 rounded-xl text-stone-600 hover:bg-stone-50 transition-colors"
            >
              <ShoppingBag size={16} />
              Panier
              {getTotalItems() > 0 && (
                <span className="ml-auto bg-stone-900 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {getTotalItems()}
                </span>
              )}
            </Link>

            {isAuthenticated && (
              <>
                <NavLink
                  to="/account/wishlist"
                  onClick={closeMobileMenu}
                  className={({ isActive }) =>
                    `text-sm font-medium px-3 py-2.5 rounded-xl transition-colors ${
                      isActive ? 'text-stone-900 bg-stone-100' : 'text-stone-600 hover:bg-stone-50'
                    }`
                  }
                >
                  ❤ Wishlist
                </NavLink>
                <NavLink
                  to="/account/notifications"
                  onClick={closeMobileMenu}
                  className={({ isActive }) =>
                    `text-sm font-medium px-3 py-2.5 rounded-xl transition-colors ${
                      isActive ? 'text-stone-900 bg-stone-100' : 'text-stone-600 hover:bg-stone-50'
                    }`
                  }
                >
                  🔔 Notifications
                </NavLink>
                <NavLink
                  to="/account/profile"
                  onClick={closeMobileMenu}
                  className={({ isActive }) =>
                    `text-sm font-medium px-3 py-2.5 rounded-xl transition-colors ${
                      isActive ? 'text-stone-900 bg-stone-100' : 'text-stone-600 hover:bg-stone-50'
                    }`
                  }
                >
                  Mon profil
                </NavLink>
                <button
                  onClick={() => { closeMobileMenu(); logout(); }}
                  className="text-left text-sm font-medium px-3 py-2.5 rounded-xl text-stone-600 hover:bg-stone-50 transition-colors"
                >
                  Déconnexion
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <CartExpiryBanner />

      <style>{`
        @keyframes promoPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(225, 29, 72, 0.2); }
          50% { box-shadow: 0 0 0 5px rgba(225, 29, 72, 0); }
        }
      `}</style>
    </header>
  );
}