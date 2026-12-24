import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  IndianRupee,
  Layers,
  Package,
  ShoppingCart,
  Watch,
} from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAdminData } from '../../context/AdminDataContext';
import { formatDate, formatPrice, ORDER_STATUS_META } from '../../lib/formatters';

export function AdminDashboardPage() {
  const { products, collections, banners, orders, siteSettings, stats } = useAdminData();

  const totalProducts = stats?.total_products ?? products.length;
  const activeProducts =
    stats?.active_products ?? products.filter((p) => p.is_active).length;
  const outOfStockProducts = products.filter((p) => p.stock_quantity === 0);
  const lowStockProducts = products.filter(
    (p) => p.stock_quantity > 0 && p.stock_quantity <= 10,
  );
  const totalOrders = stats?.total_orders ?? orders.length;
  const totalRevenue =
    stats?.total_revenue ??
    orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.total_amount), 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-brand-ink">
            Store Overview
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Manage watches, homepage banners, collections, customizations, and customer orders without writing code.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/admin/products">
            <Button variant="primary" size="sm">
              + Manage Watches
            </Button>
          </Link>
          <Link to="/admin/banners">
            <Button variant="secondary" size="sm">
              Edit Hero Banners
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard
          label="Total Watches"
          value={totalProducts}
          subtext={`${collections.length} homepage collections`}
          icon={Watch}
          tone="burgundy"
        />
        <StatCard
          label="Published & Active"
          value={activeProducts}
          subtext={`${totalProducts - activeProducts} hidden drafts`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Out of Stock"
          value={stats?.out_of_stock_products ?? outOfStockProducts.length}
          subtext={`${lowStockProducts.length} low stock (≤10)`}
          icon={AlertTriangle}
          tone={outOfStockProducts.length > 0 ? 'amber' : 'neutral'}
        />
        <StatCard
          label="Total Orders"
          value={totalOrders}
          subtext={`${banners.filter((b) => b.is_active).length} active hero banners`}
          icon={ShoppingCart}
          tone="neutral"
        />
        <StatCard
          label="Order Revenue"
          value={formatPrice(Number(totalRevenue), siteSettings.currency_symbol)}
          subtext="Excludes cancelled orders"
          icon={IndianRupee}
          tone="burgundy"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-xs">
          <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
            <h2 className="font-editorial text-lg font-semibold text-brand-ink flex items-center gap-2">
              <Package className="h-4 w-4 text-brand-burgundy" />
              Recent Orders
            </h2>
            <Link
              to="/admin/orders"
              className="text-xs font-semibold text-brand-burgundy hover:underline inline-flex items-center gap-1"
            >
              View All Orders
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {orders.length === 0 ? (
            <p className="p-6 text-sm text-neutral-500 text-center">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-50 text-xs uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {orders.slice(0, 6).map((ord) => {
                    const meta = ORDER_STATUS_META[ord.status];
                    return (
                      <tr key={ord.id} className="hover:bg-neutral-50/70">
                        <td className="px-5 py-3.5">
                          <span className="font-mono text-xs font-bold text-brand-ink block">
                            {ord.order_number}
                          </span>
                          <span className="text-[11px] text-neutral-500">
                            {formatDate(ord.created_at)}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="font-medium text-brand-ink block">
                            {ord.customer_name}
                          </span>
                          <span className="text-xs text-neutral-500">{ord.customer_email}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge className={meta.badgeClass}>{meta.label}</Badge>
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold text-brand-ink">
                          {formatPrice(Number(ord.total_amount), siteSettings.currency_symbol)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-xs space-y-3">
            <h2 className="font-editorial text-lg font-semibold text-brand-ink flex items-center gap-2">
              <Layers className="h-4 w-4 text-brand-burgundy" />
              Quick Store Controls
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { label: 'Hero Banners', to: '/admin/banners', desc: 'Slides & offers' },
                { label: 'Collections', to: '/admin/collections', desc: 'Homepage bands' },
                { label: 'Customizations', to: '/admin/customizations', desc: 'Dials & finishes' },
                { label: 'Site & Footer', to: '/admin/settings', desc: 'Logo & contacts' },
              ].map((tile) => (
                <Link
                  key={tile.to}
                  to={tile.to}
                  className="rounded-lg border border-neutral-200 p-3 hover:border-brand-burgundy hover:bg-brand-cream/40 transition-colors"
                >
                  <p className="text-sm font-semibold text-brand-ink">{tile.label}</p>
                  <p className="text-xs text-neutral-500">{tile.desc}</p>
                </Link>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-xs">
            <h2 className="font-editorial text-lg font-semibold text-brand-ink">
              Inventory Watch
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Watches that are out of stock or running low (10 or fewer units).
            </p>

            {outOfStockProducts.length === 0 && lowStockProducts.length === 0 ? (
              <p className="mt-4 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
                All watches currently have healthy inventory levels.
              </p>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {[...outOfStockProducts, ...lowStockProducts].map((prod) => (
                  <li
                    key={prod.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-neutral-100 bg-neutral-50 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-brand-ink truncate">{prod.name}</span>
                    <Badge
                      className={
                        prod.stock_quantity === 0
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }
                    >
                      {prod.stock_quantity === 0
                        ? 'Out of Stock'
                        : `${prod.stock_quantity} left`}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
