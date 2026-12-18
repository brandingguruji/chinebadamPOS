'use client';

import { useEffect, useState, useCallback, FormEvent } from 'react';
import Link from 'next/link';
import { getToken } from '@/lib/auth';
import { updateOrder, deleteOrder } from '@/lib/api';
import { useAdminData } from '@/components/AdminDataContext';
import { useToast } from '@/components/ToastProvider';
import { Pagination } from '@/components/Pagination';
import { ThermalReceiptModal, type ReceiptData } from '@/components/ThermalReceiptModal';
import { loadStoreSettings } from '@/lib/settings';
import type { Order, OrderStatus } from '@/types';
import clsx from 'clsx';
import WhatsAppBillButton from '@/components/WhatsAppBillButton';
import {
  Search,
  Calendar,
  Printer,
  Trash2,
  Globe,
  ShoppingBag,
  Zap,
  Monitor,
  Clock,
  Edit3,
  X,
  MessageSquare,
} from 'lucide-react';

const PAGE_SIZE = 10;

const ORDER_STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'Served', label: 'Served' },
  { value: 'Hold', label: 'Hold' },
  { value: 'InKitchen', label: 'In Kitchen' },
  { value: 'WaitList', label: 'Wait List' },
  { value: 'Ready', label: 'Ready' },
];

type DatePreset = 'today' | 'week' | 'month' | 'year' | 'custom' | 'all';

type BridgeOrderFields = Order & {
  source?: string;
  channel?: string;
  externalOrderId?: string | null;
  itemsSummary?: string;
  text?: string;
  title?: string;
  partnerPrice?: number | null;
};

function formatYMD(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getTodayStr() {
  return formatYMD(new Date());
}

function getDateKeyForPreset(preset: DatePreset, customFrom: string, customTo: string): string {
  const now = new Date();
  const today = formatYMD(now);
  if (preset === 'today') return today;
  if (preset === 'week') {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    return `range:${formatYMD(start)}:${today}`;
  }
  if (preset === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return `range:${formatYMD(start)}:${formatYMD(end)}`;
  }
  if (preset === 'year') {
    return `range:${now.getFullYear()}-01-01:${now.getFullYear()}-12-31`;
  }
  if (preset === 'custom') {
    const f = customFrom || today;
    const t = customTo || f;
    return f <= t ? `range:${f}:${t}` : `range:${t}:${f}`;
  }
  return 'all';
}

function toDateInputValue(iso?: string) {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return getTodayStr();
  return formatYMD(d);
}

export default function OrdersListPage() {
  const { getCachedOrders, fetchOrdersByDate, setCachedOrders } = useAdminData();
  const [datePreset, setDatePreset] = useState<DatePreset>('today');
  const [customFrom, setCustomFrom] = useState<string>(getTodayStr());
  const [customTo, setCustomTo] = useState<string>(getTodayStr());
  const selectedDate = getDateKeyForPreset(datePreset, customFrom, customTo);
  const [orders, setOrders] = useState<Order[]>(() => getCachedOrders(getTodayStr()) ?? []);
  const [loading, setLoading] = useState<boolean>(() => !getCachedOrders(getTodayStr()));
  const [sourceFilter, setSourceFilter] = useState<'All' | 'Website' | 'POS' | 'Hold'>('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);

  // Edit Order Modal (Price, Date, Customer, Status & Reason)
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editStatus, setEditStatus] = useState<OrderStatus>('Served');
  const [editPaymentStatus, setEditPaymentStatus] = useState<'Paid' | 'Unpaid'>('Paid');
  const [editPaymentMethod, setEditPaymentMethod] = useState<'Cash' | 'Scan' | 'Card'>('Cash');
  const [editDateTime, setEditDateTime] = useState('');
  const [editTotal, setEditTotal] = useState('');
  const [editCustomerName, setEditCustomerName] = useState('');
  const [editOrderType, setEditOrderType] = useState<'Take Away' | 'Dine In'>('Take Away');
  const [editReason, setEditReason] = useState('');
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const token = getToken() ?? '';
  const toast = useToast();

  const loadOrders = useCallback(async (force = false) => {
    const cached = getCachedOrders(selectedDate);
    if (cached && !force) {
      setOrders(cached);
      setLoading(false);
    } else if (!cached) {
      setLoading(true);
    }
    try {
      const data = await fetchOrdersByDate(selectedDate, force);
      setOrders(data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, toast, getCachedOrders, fetchOrdersByDate]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const isWebsiteOrder = (o: Order) => Boolean(o.sourceQueryNumber);

  const getOrderAmount = (o: BridgeOrderFields) =>
    Number(o.total ?? o.partnerPrice ?? 0);

  const getItemsText = (o: BridgeOrderFields) => {
    const mapped = (o.items || [])
      .map((it) => `${it.quantity}x ${it.dishName}`)
      .filter(Boolean)
      .join(', ');
    return mapped || o.itemsSummary || o.text || o.title || '—';
  };

  const filtered = orders.filter((o) => {
    const bridge = o as BridgeOrderFields;
    const matchSource =
      sourceFilter === 'All' ||
      (sourceFilter === 'Website' && isWebsiteOrder(o)) ||
      (sourceFilter === 'POS' && !isWebsiteOrder(o)) ||
      (sourceFilter === 'Hold' && o.status === 'Hold');

    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (o.orderNumber || '').toLowerCase().includes(q) ||
      (bridge.externalOrderId || '').toLowerCase().includes(q) ||
      (bridge.channel || '').toLowerCase().includes(q) ||
      (o.customerName || '').toLowerCase().includes(q) ||
      (o.sourceQueryNumber || '').toLowerCase().includes(q) ||
      getItemsText(bridge).toLowerCase().includes(q);

    return matchSource && matchSearch;
  });

  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const totalRevenue = orders
    .filter((o) => o.paymentStatus !== 'Unpaid')
    .reduce((s, o) => s + getOrderAmount(o as BridgeOrderFields), 0);
  const websiteCount = orders.filter(isWebsiteOrder).length;
  const posCount = orders.length - websiteCount;
  const heldCount = orders.filter((o) => o.status === 'Hold').length;

  async function handleQuickStatusChange(o: Order, nextStatus: OrderStatus) {
    try {
      const updated = await updateOrder(token, o.id, { status: nextStatus });
      setOrders((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setCachedOrders(selectedDate, (prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      toast.success(`Order ${o.orderNumber} status changed to ${nextStatus}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update status');
    }
  }

  function openEditModal(o: Order) {
    const bridge = o as BridgeOrderFields;
    setEditingOrder(o);
    setEditStatus(o.status || 'Served');
    setEditPaymentStatus(o.paymentStatus === 'Unpaid' ? 'Unpaid' : 'Paid');
    setEditPaymentMethod(
      o.paymentMethod === 'Scan' || o.paymentMethod === 'Card' ? o.paymentMethod : 'Cash'
    );
    setEditDateTime(toDateInputValue(o.createdAt));
    setEditTotal(String(getOrderAmount(bridge)));
    setEditCustomerName(o.customerName || '');
    setEditOrderType(o.orderType === 'Dine In' ? 'Dine In' : 'Take Away');
    setEditReason('');
    setEditError('');
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingOrder) return;
    setEditError('');

    const parsedTotal = Number(editTotal);
    if (Number.isNaN(parsedTotal) || parsedTotal < 0) {
      setEditError('Please enter a valid price (₹0 or more).');
      return;
    }

    const trimmedReason = editReason.trim();
    if (trimmedReason.length < 3) {
      setEditError('Please enter a short reason for this edit (e.g. Customer paid ₹20 less).');
      return;
    }

    setSavingEdit(true);
    try {
      const payload: Parameters<typeof updateOrder>[2] = {
        status: editStatus,
        paymentStatus: editPaymentStatus,
        paymentMethod: editPaymentMethod,
        total: parseFloat(parsedTotal.toFixed(2)),
        customerName: editCustomerName.trim() || 'Walk-in',
        orderType: editOrderType,
        editReason: trimmedReason,
      };
      if (editDateTime) {
        payload.createdAt = editDateTime;
      }
      await updateOrder(token, editingOrder.id, payload);
      setEditingOrder(null);
      toast.success(`Updated order ${editingOrder.orderNumber}`);
      await loadOrders(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update order';
      setEditError(msg);
      toast.error(msg);
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(o: Order) {
    if (!confirm(`Delete order ${o.orderNumber}?`)) return;
    try {
      await deleteOrder(token, o.id);
      setOrders((prev) => prev.filter((item) => item.id !== o.id));
      setCachedOrders(selectedDate, (prev) => prev.filter((item) => item.id !== o.id));
      toast.success(`Deleted order ${o.orderNumber}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete order');
    }
  }

  function openBill(o: Order) {
    const bridge = o as BridgeOrderFields;
    const settings = loadStoreSettings();
    const amount = getOrderAmount(bridge);
    const items =
      o.items && o.items.length > 0
        ? o.items.map((i) => ({
          name: i.dishName,
          quantity: i.quantity,
          unitPrice: Number(i.unitPrice || 0),
        }))
        : [
          {
            name: bridge.itemsSummary || bridge.text || bridge.title || 'Imported Order',
            quantity: 1,
            unitPrice: amount,
          },
        ];

    setReceiptData({
      orderNumber: o.orderNumber || bridge.externalOrderId || 'BRIDGE',
      date: new Date(o.createdAt).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      orderType: o.orderType || (o.tableNumber ? 'Dine In' : 'Take Away'),
      tableNumber: o.tableNumber || undefined,
      customerName: o.customerName || bridge.channel || 'Walk-in',
      paymentMethod: o.paymentMethod === 'Scan' ? 'UPI' : o.paymentMethod || 'Cash',
      items,
      subtotal: Number(o.subtotal || amount),
      taxRate: settings.gstEnabled ? settings.taxRate : 0,
      tax: settings.gstEnabled ? Number(o.tax || 0) : 0,
      total: settings.gstEnabled ? Number(o.total || amount) : Number(o.subtotal || amount),
    });
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-teal-50 text-[#0D9488] flex items-center justify-center">
            <ShoppingBag size={20} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800">Orders</h1>
            <p className="text-xs sm:text-sm text-slate-500">
              All counter POS &amp; website orders with status, date editing &amp; bill printing
            </p>
          </div>
        </div>
        <Link
          href="/pos"
          className="inline-flex items-center gap-2 bg-[#0D9488] hover:bg-[#0F766E] text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition shadow-sm"
        >
          <Zap size={16} />
          New POS Order
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
          <div className="text-2xl font-bold text-slate-800">{orders.length}</div>
          <div className="text-xs text-slate-500 mt-0.5">Total Orders</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
          <div className="text-2xl font-bold text-teal-600">₹{totalRevenue.toFixed(0)}</div>
          <div className="text-xs text-slate-500 mt-0.5">Paid Revenue</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
          <div className="text-2xl font-bold text-indigo-600">{websiteCount}</div>
          <div className="text-xs text-slate-500 mt-0.5">Website Orders</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
          <div className="text-2xl font-bold text-emerald-600">{posCount}</div>
          <div className="text-xs text-slate-500 mt-0.5">Counter POS Orders</div>
        </div>
      </div>

      {/* Date & Source Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search order #, customer, item..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Website', 'POS', 'Hold'] as const).map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => {
                  setSourceFilter(src);
                  setPage(1);
                }}
                className={clsx(
                  'px-3 py-1.5 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-1',
                  sourceFilter === src
                    ? src === 'Website'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : src === 'Hold'
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-[#0D9488] text-white border-[#0D9488]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                )}
              >
                {src === 'Website' && <Globe size={12} />}
                {src === 'Hold' ? `Held (${heldCount})` : src}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {([
            { id: 'today', label: 'Today' },
            { id: 'week', label: 'Week' },
            { id: 'month', label: 'Month' },
            { id: 'year', label: 'Year' },
            { id: 'all', label: 'All' },
            { id: 'custom', label: 'Custom' },
          ] as { id: DatePreset; label: string }[]).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setDatePreset(p.id);
                setPage(1);
              }}
              className={clsx(
                'px-3 py-1.5 rounded-xl text-xs font-semibold border transition inline-flex items-center gap-1',
                datePreset === p.id
                  ? 'bg-[#0D9488] text-white border-[#0D9488]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              )}
            >
              {p.id === 'custom' && <Calendar size={12} />}
              {p.label}
            </button>
          ))}

          {datePreset === 'custom' && (
            <div className="flex flex-wrap items-center gap-1.5 bg-white border border-teal-200 rounded-xl px-2.5 py-1 shadow-xs">
              <input
                type="date"
                aria-label="From date"
                value={customFrom}
                onChange={(e) => {
                  const val = e.target.value || getTodayStr();
                  setCustomFrom(val);
                  if (customTo && val > customTo) setCustomTo(val);
                  setPage(1);
                }}
                className="text-xs text-slate-700 focus:outline-none"
              />
              <span className="text-[11px] font-semibold text-slate-400">to</span>
              <input
                type="date"
                aria-label="To date"
                value={customTo}
                min={customFrom}
                onChange={(e) => {
                  setCustomTo(e.target.value || customFrom);
                  setPage(1);
                }}
                className="text-xs text-slate-700 focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* Orders List (Distinct Separated Cards) */}
      <div className="space-y-3.5">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600" />
          </div>
        ) : paginated.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center text-sm text-slate-400">
            No orders found for the selected filter.
          </div>
        ) : (
          <div className="space-y-3.5">
            {paginated.map((o) => {
              const bridge = o as BridgeOrderFields;
              const fromWeb = isWebsiteOrder(o);
              const amount = getOrderAmount(bridge);
              const badgeLabel = bridge.channel || (fromWeb ? `Website ${o.sourceQueryNumber}` : 'POS');

              return (
                <div
                  key={o.id}
                  className="bg-white rounded-2xl border border-slate-200/90 hover:border-teal-300 shadow-sm p-4 sm:p-5 transition space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900">
                          {o.orderNumber || bridge.externalOrderId || 'BRIDGE'}
                        </span>
                        {fromWeb ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 border border-indigo-200">
                            <Globe size={11} />
                            {badgeLabel}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            <Monitor size={11} />
                            {badgeLabel}
                          </span>
                        )}
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700">
                          {o.orderType || (o.tableNumber ? `Table #${o.tableNumber}` : 'Take Away')}
                        </span>
                        <span
                          className={clsx(
                            'text-[11px] font-bold px-2.5 py-0.5 rounded-full',
                            o.paymentStatus === 'Unpaid'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-100 text-emerald-700'
                          )}
                        >
                          {o.paymentStatus === 'Unpaid'
                            ? 'Unpaid'
                            : `Paid · ${o.paymentMethod === 'Scan' ? 'UPI' : o.paymentMethod || 'Cash'}`}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="font-semibold text-slate-700">{o.customerName || 'Walk-in'}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} />
                          {new Date(o.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="text-right flex flex-col items-end gap-1">
                      <div className="text-base font-extrabold text-slate-900">
                        ₹{amount.toFixed(2)}
                      </div>
                      <select
                        value={o.status}
                        onChange={(e) => handleQuickStatusChange(o, e.target.value as OrderStatus)}
                        aria-label={`Change status for ${o.orderNumber}`}
                        className={clsx(
                          'text-[11px] font-bold px-2.5 py-1 rounded-lg border cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-500',
                          o.status === 'Hold' && 'bg-amber-50 border-amber-300 text-amber-800',
                          o.status === 'Served' && 'bg-emerald-50 border-emerald-200 text-emerald-700',
                          o.status === 'InKitchen' && 'bg-teal-50 border-teal-200 text-teal-800',
                          o.status === 'WaitList' && 'bg-orange-50 border-orange-200 text-orange-700',
                          o.status === 'Ready' && 'bg-violet-50 border-violet-200 text-violet-700'
                        )}
                      >
                        {ORDER_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Items Summary */}
                  <div className="bg-slate-50 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 font-medium">
                    {getItemsText(bridge)}
                  </div>

                  {/* Edit Reason Note (if order was edited) */}
                  {o.editReason && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] bg-amber-50/80 border border-amber-200/80 text-amber-900 rounded-xl px-3 py-1.5">
                      <MessageSquare size={12} className="text-amber-600 flex-shrink-0" />
                      <span className="font-bold">Edit Note:</span>
                      <span>{o.editReason}</span>
                      {o.originalTotal !== undefined &&
                        Math.abs(Number(o.originalTotal) - amount) > 0.01 && (
                          <span className="ml-auto text-[10px] font-bold text-amber-700">
                            Original: ₹{Number(o.originalTotal).toFixed(0)} → ₹{amount.toFixed(0)}
                          </span>
                        )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <WhatsAppBillButton order={o} />
                    <button
                      type="button"
                      onClick={() => openEditModal(o)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-semibold transition"
                    >
                      <Edit3 size={13} />
                      Edit Order
                    </button>
                    <button
                      type="button"
                      onClick={() => openBill(o)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-200 text-teal-700 hover:bg-teal-50 text-xs font-semibold transition"
                    >
                      <Printer size={13} />
                      Bill
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(o)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition"
                      title="Delete order"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {filtered.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
            <Pagination
              currentPage={page}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      {/* Edit Order Modal (Price, Date, Customer, Status & Reason) */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-800">
                  Edit Order {editingOrder.orderNumber}
                </h2>
                <p className="text-xs text-slate-400">
                  Update price, date, customer, status or payment
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="overflow-y-auto p-5 space-y-3.5">
              {editError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-xl px-3.5 py-2.5">
                  {editError}
                </div>
              )}

              {/* Total Price + Live Diff */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">Total Amount (₹)</label>
                  <span className="text-[11px] text-slate-400">
                    Current: ₹{getOrderAmount(editingOrder as BridgeOrderFields).toFixed(2)}
                    {!Number.isNaN(Number(editTotal)) &&
                      Math.abs(Number(editTotal) - getOrderAmount(editingOrder as BridgeOrderFields)) > 0.01 && (
                        <span
                          className={clsx(
                            'ml-1.5 font-bold',
                            Number(editTotal) < getOrderAmount(editingOrder as BridgeOrderFields)
                              ? 'text-rose-600'
                              : 'text-emerald-600'
                          )}
                        >
                          ({Number(editTotal) < getOrderAmount(editingOrder as BridgeOrderFields) ? '' : '+'}
                          ₹{(Number(editTotal) - getOrderAmount(editingOrder as BridgeOrderFields)).toFixed(0)})
                        </span>
                      )}
                  </span>
                </div>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={editTotal}
                  onChange={(e) => setEditTotal(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-bold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Customer Name & Order Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    value={editCustomerName}
                    onChange={(e) => setEditCustomerName(e.target.value)}
                    placeholder="Walk-in"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Order Type
                  </label>
                  <select
                    value={editOrderType}
                    onChange={(e) => setEditOrderType(e.target.value as 'Take Away' | 'Dine In')}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="Take Away">Take Away</option>
                    <option value="Dine In">Dine In</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Order Date
                </label>
                <input
                  type="date"
                  required
                  value={editDateTime}
                  onChange={(e) => setEditDateTime(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Order Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {ORDER_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Status
                  </label>
                  <select
                    value={editPaymentStatus}
                    onChange={(e) => setEditPaymentStatus(e.target.value as 'Paid' | 'Unpaid')}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Unpaid">Unpaid</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={editPaymentMethod}
                    onChange={(e) => setEditPaymentMethod(e.target.value as 'Cash' | 'Scan' | 'Card')}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Scan">UPI</option>
                    <option value="Card">Card</option>
                  </select>
                </div>
              </div>

              {/* Required Reason for Edit */}
              <div className="pt-1">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Edit <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editReason}
                  onChange={(e) => {
                    setEditReason(e.target.value);
                    setEditError('');
                  }}
                  placeholder="e.g. Customer paid ₹20 less on delivery"
                  className="w-full px-3.5 py-2 text-sm border border-amber-300 bg-amber-50/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[
                    'Customer paid less on delivery',
                    'Discount given',
                    'Wrong entry correction',
                    'Date / status updated',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setEditReason(preset);
                        setEditError('');
                      }}
                      className="text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-900 transition"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:bg-teal-300 text-white text-xs font-semibold"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ThermalReceiptModal receipt={receiptData} onClose={() => setReceiptData(null)} />
    </div>
  );
}