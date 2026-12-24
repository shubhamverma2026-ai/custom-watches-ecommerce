import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Watch,
  Layers,
  Image,
  Sliders,
  LayoutTemplate,
  ShoppingCart,
  Settings,
  ArrowLeft,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from '../ui/BrandLogo';
import { LoadingSpinner } from '../ui/LoadingSpinner';

const ADMIN_LINKS = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Products', to: '/admin/products', icon: Watch },
  { label: 'Collections', to: '/admin/collections', icon: Layers },
  { label: 'Hero Banners', to: '/admin/banners', icon: Image },
  { label: 'Customizations', to: '/admin/customizations', icon: Sliders },
  { label: 'Homepage', to: '/admin/homepage', icon: LayoutTemplate },
  { label: 'Orders', to: '/admin/orders', icon: ShoppingCart },
  { label: 'Site & Footer', to: '/admin/settings', icon: Settings },
];

export function AdminLayout() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { isLoading, error } = useAdminData();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-brand-cream/25 flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-neutral-200 flex flex-col shrink-0">
        <div className="h-16 px-5 border-b border-neutral-100 flex items-center justify-between">
          <Link to="/admin" className="flex items-center gap-2.5">
            <BrandLogo />
            <span className="rounded bg-brand-cream px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-burgundy border border-brand-burgundy/15">
              CMS
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label="Toggle admin menu"
            className="lg:hidden rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100"
          >
            {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <nav
          aria-label="Admin sections"
          className={`${
            mobileNavOpen ? 'flex' : 'hidden lg:flex'
          } flex-col gap-1 p-3 flex-1 overflow-y-auto`}
        >
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileNavOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-brand-burgundy text-white shadow-xs'
                      : 'text-neutral-700 hover:bg-brand-cream/60 hover:text-brand-burgundy'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          <div className="mt-4 pt-4 border-t border-neutral-100 space-y-2 lg:mt-auto">
            {user?.email && (
              <p className="px-3 text-[11px] text-neutral-500 truncate">{user.email}</p>
            )}
            <Link
              to="/"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-100 hover:text-brand-burgundy transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              View Live Storefront
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </nav>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {error && (
            <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
              {error}
            </div>
          )}
          {isLoading ? <LoadingSpinner fullScreen label="Syncing CMS data..." /> : <Outlet />}
        </main>
      </div>
    </div>
  );
}
