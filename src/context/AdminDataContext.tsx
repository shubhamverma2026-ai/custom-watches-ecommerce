import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_SITE_SETTINGS } from '../lib/defaults';
import {
  fetchAllAdminData,
  type AdminDashboardStats,
} from '../services/adminService';
import type {
  Category,
  Collection,
  CustomizationGroup,
  HeroBanner,
  HomepageSection,
  Order,
  Product,
  SiteSettings,
} from '../types';
import { useAuth } from './AuthContext';
import { useSiteSettings } from './SiteSettingsContext';

interface AdminDataContextValue {
  isLoading: boolean;
  error: string | null;
  refreshAdminData: () => Promise<void>;
  categories: Category[];
  products: Product[];
  collections: Collection[];
  banners: HeroBanner[];
  customizationGroups: CustomizationGroup[];
  homepageSections: HomepageSection[];
  orders: Order[];
  siteSettings: SiteSettings;
  stats: AdminDashboardStats | null;
}

const AdminDataContext = createContext<AdminDataContextValue | undefined>(undefined);

export function AdminDataProvider({ children }: { children: ReactNode }) {
  const { user, isAdmin } = useAuth();
  const { refreshSettings } = useSiteSettings();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [banners, setBanners] = useState<HeroBanner[]>([]);
  const [customizationGroups, setCustomizationGroups] = useState<CustomizationGroup[]>([]);
  const [homepageSections, setHomepageSections] = useState<HomepageSection[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);

  const refreshAdminData = useCallback(async () => {
    if (!user || !isAdmin) return;
    try {
      setIsLoading(true);
      setError(null);
      const data = await fetchAllAdminData();
      setCategories(data.categories);
      setProducts(data.products);
      setCollections(data.collections);
      setBanners(data.banners);
      setCustomizationGroups(data.customizationGroups);
      setHomepageSections(data.homepageSections);
      setOrders(data.orders);
      if (data.siteSettings) {
        setSiteSettings({ ...DEFAULT_SITE_SETTINGS, ...data.siteSettings });
      }
      setStats(data.stats);
      await refreshSettings();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load admin CMS data.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [user, isAdmin, refreshSettings]);

  useEffect(() => {
    if (user && isAdmin) {
      void refreshAdminData();
    } else {
      setCategories([]);
      setProducts([]);
      setCollections([]);
      setBanners([]);
      setCustomizationGroups([]);
      setHomepageSections([]);
      setOrders([]);
      setStats(null);
    }
  }, [user, isAdmin, refreshAdminData]);

  return (
    <AdminDataContext.Provider
      value={{
        isLoading,
        error,
        refreshAdminData,
        categories,
        products,
        collections,
        banners,
        customizationGroups,
        homepageSections,
        orders,
        siteSettings,
        stats,
      }}
    >
      {children}
    </AdminDataContext.Provider>
  );
}

export function useAdminData(): AdminDataContextValue {
  const ctx = useContext(AdminDataContext);
  if (!ctx) {
    throw new Error('useAdminData must be used within an AdminDataProvider');
  }
  return ctx;
}
