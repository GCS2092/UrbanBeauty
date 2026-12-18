import { Outlet } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';
import StoreSwitcher from './StoreSwitcher';

export default function AdminLayout() {
  return (
    <div className="flex min-h-screen bg-stone-950">
      <AdminSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        {/* Barre de contexte boutique - fixe en haut */}
        <div className="sticky top-0 z-20 border-b border-stone-100 dark:border-stone-800 px-4 sm:px-6 py-2.5 flex justify-end bg-white/90 dark:bg-stone-900/90 backdrop-blur-sm">
          <StoreSwitcher />
        </div>
        <main className="flex-1 overflow-auto bg-stone-50 lg:rounded-tl-2xl lg:rounded-bl-2xl dark:bg-stone-950">
          <Outlet />
        </main>
      </div>
    </div>
  );
}