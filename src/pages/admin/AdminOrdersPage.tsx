import { useMemo, useState } from 'react';
import { Download, Eye, Search } from 'lucide-react';
import { AdminModal } from '../../components/admin/AdminModal';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAdminData } from '../../context/AdminDataContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatPrice, ORDER_STATUS_META } from '../../lib/formatters';
import { updateOrderStatusDb } from '../../services/adminService';
import type { Order, OrderStatus, PaymentStatus } from '../../types';

const STATUS_LIST: OrderStatus[] = [
  'pending',
  'confirmed',
  'crafting',
  'shipped',
  'delivered',
  'cancelled',
];

export function AdminOrdersPage() {
  const { orders, siteSettings, refreshAdminData } = useAdminData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const selectedOrder: Order | null = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (q) {
        const hay = `${o.order_number} ${o.customer_name} ${o.customer_email} ${o.customer_phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, search, statusFilter]);

  const handleStatusChange = async (
    orderId: string,
    status: OrderStatus,
    paymentStatus?: PaymentStatus,
  ) => {
    try {
      await updateOrderStatusDb(orderId, status, paymentStatus);
      await refreshAdminData();
      showToast('Order status saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update order.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-brand-ink">
          Customer Orders
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Review purchased watches, inspect custom dial photo uploads &amp; finish selections, and update fulfillment status.
        </p>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order Number, customer name, email, or phone..."
            className="w-full rounded-lg border border-neutral-300 pl-9 pr-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter orders by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
          className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
        >
          <option value="all">All Order Statuses</option>
          {STATUS_LIST.map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_META[st].label}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-xs">
        {filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-neutral-600">
            No orders match your search criteria.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-xs uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filtered.map((ord) => {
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

                      <td className="px-4 py-3.5">
                        <p className="font-medium text-brand-ink">{ord.customer_name}</p>
                        <p className="text-xs text-neutral-500">{ord.customer_email}</p>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-neutral-700">
                        {ord.items?.reduce((s, i) => s + i.quantity, 0) || 0} watch(es)
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge className={meta.badgeClass}>{meta.label}</Badge>
                      </td>

                      <td className="px-4 py-3.5 text-right font-semibold text-brand-ink">
                        {formatPrice(Number(ord.total_amount), siteSettings.currency_symbol)}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedOrderId(ord.id)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AdminModal
        isOpen={Boolean(selectedOrder)}
        title={selectedOrder ? `Order ${selectedOrder.order_number}` : ''}
        subtitle={selectedOrder ? `Placed on ${formatDate(selectedOrder.created_at)}` : ''}
        onClose={() => setSelectedOrderId(null)}
      >
        {selectedOrder && (
          <div className="space-y-6 text-sm">
            <div className="rounded-xl border border-neutral-200 bg-brand-cream/40 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Order Fulfillment Status
                </label>
                <select
                  value={selectedOrder.status}
                  onChange={(e) =>
                    void handleStatusChange(
                      selectedOrder.id,
                      e.target.value as OrderStatus,
                    )
                  }
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium"
                >
                  {STATUS_LIST.map((st) => (
                    <option key={st} value={st}>
                      {ORDER_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Payment Status
                </label>
                <select
                  value={selectedOrder.payment_status}
                  onChange={(e) =>
                    void handleStatusChange(
                      selectedOrder.id,
                      selectedOrder.status,
                      e.target.value as PaymentStatus,
                    )
                  }
                  className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium capitalize"
                >
                  {(['unpaid', 'paid', 'failed', 'refunded'] as PaymentStatus[]).map((ps) => (
                    <option key={ps} value={ps}>
                      {ps}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-neutral-200 p-4 space-y-1">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Customer Details
                </h3>
                <p className="font-semibold text-brand-ink">{selectedOrder.customer_name}</p>
                <p className="text-xs text-neutral-600">{selectedOrder.customer_email}</p>
                <p className="text-xs text-neutral-600">{selectedOrder.customer_phone}</p>
              </div>

              <div className="rounded-lg border border-neutral-200 p-4 space-y-1">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Shipping Address
                </h3>
                <p className="text-xs text-neutral-700">
                  {selectedOrder.shipping_address.line1}
                  {selectedOrder.shipping_address.line2
                    ? `, ${selectedOrder.shipping_address.line2}`
                    : ''}
                </p>
                <p className="text-xs text-neutral-700">
                  {selectedOrder.shipping_address.city},{' '}
                  {selectedOrder.shipping_address.state}{' '}
                  {selectedOrder.shipping_address.postalCode}
                </p>
                <p className="text-xs text-neutral-500">
                  {selectedOrder.shipping_address.country}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Purchased Watches &amp; Selected Customizations
              </h3>
              {(selectedOrder.items || []).map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-neutral-200 p-4 flex items-start gap-4"
                >
                  {item.product_image_snapshot && (
                    <img
                      src={item.product_image_snapshot}
                      alt={item.product_name_snapshot}
                      className="h-14 w-14 rounded border border-neutral-200 p-1 object-contain shrink-0"
                    />
                  )}
                  <div className="flex-1">
                    <div className="flex justify-between font-semibold text-brand-ink">
                      <span>
                        {item.product_name_snapshot} &times; {item.quantity}
                      </span>
                      <span>
                        {formatPrice(Number(item.line_total), siteSettings.currency_symbol)}
                      </span>
                    </div>
                    {item.custom_dial_image_url && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand-burgundy/25 bg-brand-cream/35 p-2.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={item.custom_dial_image_url}
                            alt="Customer custom dial print"
                            className="h-12 w-12 rounded-full object-cover border border-brand-burgundy/40 shrink-0"
                          />
                          <div className="text-xs">
                            <p className="font-semibold text-brand-ink">
                              Custom Photo Dial Print
                            </p>
                            {item.custom_dial_config && (
                              <p className="text-[11px] text-neutral-600">
                                Zoom {Math.round(Number(item.custom_dial_config.zoom ?? 1) * 100)}% &bull;
                                X: {item.custom_dial_config.offsetX ?? 0}% &bull; Y:{' '}
                                {item.custom_dial_config.offsetY ?? 0}% &bull; Rot:{' '}
                                {item.custom_dial_config.rotation ?? 0}&deg;
                              </p>
                            )}
                          </div>
                        </div>

                        <a
                          href={item.custom_dial_image_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          download
                          className="inline-flex items-center gap-1.5 rounded-md border border-brand-burgundy/30 bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-burgundy hover:bg-brand-cream/40"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download Print Image
                        </a>
                      </div>
                    )}
                    {item.customizations && item.customizations.length > 0 ? (
                      <ul className="mt-2 space-y-1 text-xs text-neutral-600 bg-neutral-50 rounded p-2.5">
                        {item.customizations.map((c) => (
                          <li key={c.id} className="flex justify-between">
                            <span>
                              <strong>{c.group_name_snapshot}:</strong>{' '}
                              {c.option_name_snapshot}
                            </span>
                            <span>
                              {Number(c.additional_price_snapshot) > 0
                                ? `+${formatPrice(Number(c.additional_price_snapshot), siteSettings.currency_symbol)}`
                                : 'Included'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : !item.custom_dial_image_url ? (
                      <p className="text-xs text-neutral-500 mt-1">Standard configuration</p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            {selectedOrder.notes && (
              <div className="rounded-lg bg-amber-50/70 border border-amber-200 p-3 text-xs text-amber-950">
                <strong>Customer Note:</strong> {selectedOrder.notes}
              </div>
            )}

            <div className="border-t border-neutral-200 pt-3 flex justify-between items-center text-base font-bold">
              <span>Order Total ({selectedOrder.payment_method})</span>
              <span className="text-brand-burgundy">
                {formatPrice(Number(selectedOrder.total_amount), siteSettings.currency_symbol)}
              </span>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
