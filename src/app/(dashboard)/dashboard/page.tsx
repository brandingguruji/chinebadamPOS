'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { getToken } from '@/lib/auth';
import { updateStock } from '@/lib/api';
import { useAdminData } from '@/components/AdminDataContext';
import { useToast } from '@/components/ToastProvider';
import { loadStoreSettings, saveStoreSettingsToDB, resolvePublicMenuUrl, type StoreType, type StoreStatus } from '@/lib/settings';
import { ThermalReceiptModal, type ReceiptData } from '@/components/ThermalReceiptModal';
import type { DashboardStats, StockItem, BulkOrder } from '@/types';
import {
  ShoppingBag,
  IndianRupee,
  Flame,
  Table2,
  Calendar,
  AlertTriangle,
  PackageX,
  Plus,
  PartyPopper,
  Printer,
  Users,
  Clock,
  Zap,
  ArrowRight,
  ExternalLink,
  Share2,
  Copy,
  MessageCircle,
  Eye,
  TrendingUp,
  CheckCircle2,
} from 'lucide-react';
import clsx from 'clsx';

function getTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getYesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDate(d?: string) {
  if (!d) return '—';
  const parsed = new Date(d + 'T00:00:00');
  if (Number.isNaN(parsed.getTime())) return d;
  return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={22} className="text-white" />
        </div>
      </div>
      <div className="text-3xl font-bold text-slate-800">{value}</div>
      <div className="text-sm font-medium text-slate-600 mt-1">{title}</div>
      {subtitle && <div className="text-xs text-slate-400 mt-0.5">{subtitle}</div>}
    </div>
  );
}

export default function DashboardPage() {
  const {
    stocks,
    setStocks,
    ensureStocks,
    bulkOrders,
    ensureBulkOrders,
    getCachedStats,
    fetchStats,
  } = useAdminData();
  const [selectedDate, setSelectedDate] = useState<string>(getTodayStr());
  const [stats, setStats] = useState<DashboardStats | null>(() => getCachedStats(getTodayStr()) ?? null);
  const [loading, setLoading] = useState<boolean>(() => !getCachedStats(getTodayStr()));
  const lowStocks = stocks.filter((item) => item.quantity <= item.minThreshold);
  const [restockingId, setRestockingId] = useState<string | null>(null);
  const [storeType, setStoreType] = useState<StoreType>('big');
  const [storeName, setStoreName] = useState('Chinebadam');
  const [publicMenuUrl, setPublicMenuUrl] = useState('https://chinebadam-pos.vercel.app');
  const [storeStatus, setStoreStatus] = useState<StoreStatus>('open');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);
  const alertedRef = useRef(false);

  const toast = useToast();

  useEffect(() => {
    const sync = () => {
      const s = loadStoreSettings();
      setStoreType(s.storeType);
      setStoreName(s.name || 'Chinebadam');
      setPublicMenuUrl(resolvePublicMenuUrl(s.publicUrl));
      setStoreStatus(s.storeStatus || 'open');
    };
    sync();
    window.addEventListener('pos-settings-updated', sync);
    return () => window.removeEventListener('pos-settings-updated', sync);
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    const cached = getCachedStats(selectedDate);
    if (cached) {
      setStats(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    Promise.all([
      fetchStats(selectedDate),
      ensureStocks().catch(() => []),
      ensureBulkOrders().catch(() => []),
    ])
      .then(([s, st]) => {
        setStats(s);
        const low = st.filter((item) => item.quantity <= item.minThreshold);
        if (low.length > 0 && !alertedRef.current) {
          alertedRef.current = true;
          toast.error(
            `Low Stock Alert: ${low.length} item${low.length > 1 ? 's' : ''} need restocking!`
          );
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [selectedDate, toast, getCachedStats, fetchStats, ensureStocks, ensureBulkOrders]);

  async function handleDashboardStatusChange(nextStatus: StoreStatus) {
    const token = getToken();
    if (!token) return;
    setStoreStatus(nextStatus);
    setUpdatingStatus(true);
    try {
      const current = loadStoreSettings();
      await saveStoreSettingsToDB(token, { ...current, storeStatus: nextStatus });
      toast.success(
        nextStatus === 'open'
          ? 'Store is now OPEN on your public menu'
          : 'Live Store Status updated on your public menu'
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update status');
      setStoreStatus(loadStoreSettings().storeStatus || 'open');
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleQuickRestock(item: StockItem) {
    const token = getToken();
    if (!token) return;
    setRestockingId(item.id);
    try {
      const updated = await updateStock(token, item.id, { quantity: item.quantity + 5 });
      setStocks((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      window.dispatchEvent(new Event('pos-stocks-updated'));
      toast.success(`Restocked ${updated.name} (+5 ${updated.unit})`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to restock');
    } finally {
      setRestockingId(null);
    }
  }

  function openBulkBill(o: BulkOrder) {
    setReceiptData({
      orderNumber: o.orderNumber,
      date: new Date().toLocaleDateString('en-IN'),
      orderType: `Bulk (${o.eventType})`,
      customerName: `${o.customerName} (${o.phone})`,
      paymentMethod: o.paymentMethod === 'Scan' ? 'UPI' : o.paymentMethod,
      orderDate: formatDate(o.orderDate),
      deliveryDate: `${formatDate(o.deliveryDate)}${o.deliveryTime ? ` ${o.deliveryTime}` : ''}`,
      peopleCount: o.peopleCount,
      items: [
        {
          name: `${o.menuDetails} (${o.peopleCount} pax)`,
          quantity: 1,
          unitPrice: Number(o.totalPrice || 0),
        },
      ],
      subtotal: Number(o.totalPrice || 0),
      taxRate: 0,
      tax: 0,
      total: Number(o.totalPrice || 0),
      advancePaid: Number(o.advancePaid || 0),
      balanceDue: Number(o.balanceDue || 0),
    });
  }

  const activeBulkOrders = bulkOrders.filter((o) => o.status !== 'Cancelled');
  const upcomingBulkOrders = bulkOrders.filter(
    (o) => o.status === 'Booked' || o.status === 'Preparing'
  );
  const bulkTotalValue = activeBulkOrders.reduce((s, o) => s + Number(o.totalPrice || 0), 0);
  const bulkAdvance = activeBulkOrders.reduce((s, o) => s + Number(o.advancePaid || 0), 0);
  const bulkBalance = activeBulkOrders.reduce((s, o) => s + Number(o.balanceDue || 0), 0);

  // Bulk / Custom orders matching the Dashboard's selectedDate filter
  const dateBulkOrders = activeBulkOrders.filter((o) => {
    if (selectedDate === 'all') return true;
    const oDate = (o.orderDate || '').slice(0, 10);
    const dDate = (o.deliveryDate || '').slice(0, 10);
    return oDate === selectedDate || dDate === selectedDate;
  });
  const dateBulkCount = dateBulkOrders.length;
  const dateBulkRevenue = dateBulkOrders.reduce((s, o) => s + Number(o.totalPrice || 0), 0);
  const posRevenue = Number(stats?.totalRevenue ?? 0);
  const combinedRevenue = posRevenue + dateBulkRevenue;

  const today = getTodayStr();
  const yesterday = getYesterdayStr();
  const dateLabel =
    selectedDate === 'all'
      ? 'All time'
      : selectedDate === today
      ? 'Today'
      : selectedDate === yesterday
      ? 'Yesterday'
      : new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });

  return (
    <div className="p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Showing overview for <span className="font-semibold text-teal-700">{dateLabel}</span>
          </p>
        </div>

        {/* Quick POS CTA + Date Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/pos"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold shadow-sm transition"
          >
            <Zap size={14} />
            Quick POS
            <ArrowRight size={13} />
          </Link>
          <button
            type="button"
            onClick={() => {
              if (typeof navigator !== 'undefined' && navigator.share) {
                navigator
                  .share({
                    title: `${storeName} Digital Menu`,
                    text: `Explore ${storeName} menu & order directly on WhatsApp:`,
                    url: publicMenuUrl,
                  })
                  .catch(() => {});
              } else {
                navigator.clipboard?.writeText(publicMenuUrl);
                toast.success('Public menu link copied!');
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-teal-300 text-teal-700 hover:bg-teal-50 text-xs font-bold shadow-xs transition"
          >
            <Share2 size={13} />
            Share Menu
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(today)}
            className={clsx(
              'px-3 py-2 rounded-xl text-xs font-semibold border transition',
              selectedDate === today
                ? 'bg-[#0D9488] text-white border-[#0D9488]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            )}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(yesterday)}
            className={clsx(
              'px-3 py-2 rounded-xl text-xs font-semibold border transition',
              selectedDate === yesterday
                ? 'bg-[#0D9488] text-white border-[#0D9488]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            )}
          >
            Yesterday
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate('all')}
            className={clsx(
              'px-3 py-2 rounded-xl text-xs font-semibold border transition',
              selectedDate === 'all'
                ? 'bg-[#0D9488] text-white border-[#0D9488]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            )}
          >
            All Time
          </button>
          <div className="relative flex items-center">
            <Calendar size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
            <input
              type="date"
              value={selectedDate === 'all' ? '' : selectedDate}
              onChange={(e) => setSelectedDate(e.target.value || 'all')}
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600" />
        </div>
      ) : (
        <>
          {/* Share External Public Menu Banner */}
          <div className="mb-6 bg-gradient-to-r from-teal-50 via-emerald-50/70 to-white border border-teal-200/80 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold uppercase tracking-wide text-teal-800 flex items-center gap-1.5">
                <Share2 size={13} />
                Share Your Public Digital Menu
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-700 truncate mt-0.5">
                {publicMenuUrl}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={storeStatus}
                disabled={updatingStatus}
                onChange={(e) => handleDashboardStatusChange(e.target.value as StoreStatus)}
                aria-label="Live Store Status"
                className={clsx(
                  'px-3 py-2 rounded-xl text-xs font-bold border focus:outline-none focus:ring-2 transition',
                  storeStatus === 'open'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 focus:ring-emerald-400'
                    : 'bg-rose-50 border-rose-300 text-rose-700 focus:ring-rose-400'
                )}
              >
                <option value="open">● Open (Live)</option>
                <option value="closed_today">● Closed Today</option>
                <option value="temp_closed">● Temporarily Closed</option>
                <option value="staff_issue">● Staff Issue</option>
                <option value="high_demand">● High Demand</option>
                <option value="holiday">● Holiday</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(publicMenuUrl);
                  toast.success('Menu link copied to clipboard!');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
              >
                <Copy size={13} />
                Copy Link
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Check out ${storeName}'s digital menu & order directly on WhatsApp: ${publicMenuUrl}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold shadow-xs transition"
              >
                <MessageCircle size={13} />
                Share on WhatsApp
              </a>
              <a
                href={publicMenuUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold shadow-xs transition"
              >
                <ExternalLink size={13} />
                Open
              </a>
            </div>
          </div>

          {/* Top Low Stock Alert Banner */}
          {lowStocks.length > 0 && (
            <div className="mb-6 bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <div className="text-sm font-bold text-rose-900">
                    Low Stock Alert: {lowStocks.length} item{lowStocks.length > 1 ? 's' : ''} running low!
                  </div>
                  <div className="text-xs text-rose-700">
                    {lowStocks
                      .slice(0, 4)
                      .map((s) => `${s.name} (${s.quantity} ${s.unit})`)
                      .join(', ')}
                    {lowStocks.length > 4 ? ` +${lowStocks.length - 4} more` : ''}
                  </div>
                </div>
              </div>
              <Link
                href="/stocks"
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition"
              >
                View All Stock
              </Link>
            </div>
          )}

          {/* KPI Cards (Split: POS Orders & Bulk / Custom Orders) */}
          <div
            className={clsx(
              'grid grid-cols-1 sm:grid-cols-2 gap-5',
              storeType === 'small' ? 'lg:grid-cols-3' : 'lg:grid-cols-5'
            )}
          >
            <StatCard
              title="POS Orders"
              value={stats?.totalOrders ?? 0}
              subtitle={`₹${posRevenue.toFixed(2)} · ${dateLabel}`}
              icon={ShoppingBag}
              color="bg-teal-600"
            />
            <StatCard
              title="Bulk / Custom Orders"
              value={dateBulkCount}
              subtitle={`₹${dateBulkRevenue.toFixed(2)} · ${dateLabel}`}
              icon={PartyPopper}
              color="bg-amber-500"
            />
            <StatCard
              title="Total Revenue"
              value={`₹${combinedRevenue.toFixed(2)}`}
              subtitle={`POS ₹${posRevenue.toFixed(0)} + Bulk ₹${dateBulkRevenue.toFixed(0)}`}
              icon={IndianRupee}
              color="bg-emerald-500"
            />
            {storeType !== 'small' && (
              <>
                <StatCard
                  title="Active Orders"
                  value={stats?.activeOrders ?? 0}
                  subtitle="In kitchen & waiting"
                  icon={Flame}
                  color="bg-orange-500"
                />
                <StatCard
                  title="Tables"
                  value={`${stats?.occupiedTables ?? 0} / ${stats?.totalTables ?? 0}`}
                  subtitle="Occupied / Total"
                  icon={Table2}
                  color="bg-violet-500"
                />
              </>
            )}
          </div>


          {/* Website Traffic, WhatsApp Queries & Conversion Analytics */}
          <div className="mt-6 bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-100 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <TrendingUp size={17} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-800">
                    Website Visits &amp; Order Analytics ({dateLabel})
                  </h2>
                  <p className="text-xs text-slate-400">
                    Live tracking from your external digital menu stored in MongoDB
                  </p>
                </div>
              </div>
              {Number(stats?.clientVisits || 0) > 0 && (
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Conversion:{' '}
                  {Math.min(
                    100,
                    Math.round((Number(stats?.clientsBought || 0) / Number(stats?.clientVisits || 1)) * 100)
                  )}
                  %
                </span>
              )}
            </div>

            {/* 3 Analytics KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="rounded-2xl p-4 bg-indigo-50/70 border border-indigo-100 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center flex-shrink-0">
                  <Eye size={19} />
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-indigo-900">
                    {stats?.clientVisits ?? 0}
                  </div>
                  <div className="text-xs font-semibold text-indigo-700">Client Visits</div>
                  <div className="text-[11px] text-indigo-500">
                    {stats?.uniqueVisitors ?? 0} unique visitors
                  </div>
                </div>
              </div>

              <div className="rounded-2xl p-4 bg-emerald-50/70 border border-emerald-100 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#25D366] text-white flex items-center justify-center flex-shrink-0">
                  <MessageCircle size={19} />
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-emerald-900">
                    {stats?.whatsappQueries ?? 0}
                  </div>
                  <div className="text-xs font-semibold text-emerald-700">WhatsApp Queries</div>
                  <div className="text-[11px] text-emerald-600">Menu inquiries &amp; WA orders</div>
                </div>
              </div>

              <div className="rounded-2xl p-4 bg-teal-50/70 border border-teal-100 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#0D9488] text-white flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 size={19} />
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-teal-900">
                    {stats?.clientsBought ?? 0}
                  </div>
                  <div className="text-xs font-semibold text-teal-700">Clients Bought</div>
                  <div className="text-[11px] text-teal-600">Completed paid orders</div>
                </div>
              </div>
            </div>

            {/* Last 7 Days Analytics Bar Graph */}
            {stats?.dailyAnalytics && stats.dailyAnalytics.length > 0 && (() => {
              const chartDays = [...stats.dailyAnalytics].reverse();
              const maxVal = Math.max(
                1,
                ...chartDays.map((r) => Math.max(r.visits, r.whatsappQueries, r.ordersBought))
              );
              return (
                <div className="border border-slate-100 rounded-2xl p-4 sm:p-5 bg-slate-50/50 space-y-4">
                  {/* Chart Header + Legend */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-700">
                      Last 7 Days Trend
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" />
                        Visits
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-[#25D366]" />
                        WA Queries
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-[#0D9488]" />
                        Bought
                      </span>
                    </div>
                  </div>

                  {/* Responsive Grouped Bar Chart */}
                  <div className="relative pt-5 pb-1">
                    {/* Subtle Horizontal Grid Lines */}
                    <div className="pointer-events-none absolute inset-x-0 top-5 bottom-8 flex flex-col justify-between">
                      {[0, 1, 2, 3].map((line) => (
                        <div key={line} className="border-t border-dashed border-slate-200/90 w-full" />
                      ))}
                    </div>

                    <div className="relative z-10 grid grid-cols-7 gap-1.5 sm:gap-3 items-end h-44">
                      {chartDays.map((row) => {
                        const visitPct = row.visits > 0 ? Math.max(8, Math.round((row.visits / maxVal) * 100)) : 0;
                        const waPct =
                          row.whatsappQueries > 0
                            ? Math.max(8, Math.round((row.whatsappQueries / maxVal) * 100))
                            : 0;
                        const boughtPct =
                          row.ordersBought > 0
                            ? Math.max(8, Math.round((row.ordersBought / maxVal) * 100))
                            : 0;
                        const dObj = new Date(row.date + 'T00:00:00');
                        const shortLabel = Number.isNaN(dObj.getTime())
                          ? row.date.slice(5)
                          : dObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
                        const isToday = row.date === today;

                        return (
                          <div
                            key={row.date}
                            className="flex flex-col items-center h-full justify-end group"
                            title={`${shortLabel}: ${row.visits} visits (${row.uniqueVisitors} unique), ${row.whatsappQueries} WA queries, ${row.ordersBought} bought`}
                          >
                            {/* Bars */}
                            <div className="w-full flex-1 flex items-end justify-center gap-0.5 sm:gap-1 pb-2">
                              {/* Visits Bar */}
                              <div className="flex flex-col items-center justify-end h-full w-2.5 sm:w-4">
                                {row.visits > 0 && (
                                  <span className="text-[9px] sm:text-[10px] font-bold text-indigo-700 mb-0.5 leading-none">
                                    {row.visits}
                                  </span>
                                )}
                                <div
                                  className="w-full rounded-t-md bg-indigo-500 transition-all duration-300"
                                  style={{ height: visitPct > 0 ? `${visitPct}%` : '3px', opacity: visitPct > 0 ? 1 : 0.18 }}
                                />
                              </div>

                              {/* WA Queries Bar */}
                              <div className="flex flex-col items-center justify-end h-full w-2.5 sm:w-4">
                                {row.whatsappQueries > 0 && (
                                  <span className="text-[9px] sm:text-[10px] font-bold text-emerald-700 mb-0.5 leading-none">
                                    {row.whatsappQueries}
                                  </span>
                                )}
                                <div
                                  className="w-full rounded-t-md bg-[#25D366] transition-all duration-300"
                                  style={{ height: waPct > 0 ? `${waPct}%` : '3px', opacity: waPct > 0 ? 1 : 0.18 }}
                                />
                              </div>

                              {/* Orders Bought Bar */}
                              <div className="flex flex-col items-center justify-end h-full w-2.5 sm:w-4">
                                {row.ordersBought > 0 && (
                                  <span className="text-[9px] sm:text-[10px] font-bold text-teal-700 mb-0.5 leading-none">
                                    {row.ordersBought}
                                  </span>
                                )}
                                <div
                                  className="w-full rounded-t-md bg-[#0D9488] transition-all duration-300"
                                  style={{ height: boughtPct > 0 ? `${boughtPct}%` : '3px', opacity: boughtPct > 0 ? 1 : 0.18 }}
                                />
                              </div>
                            </div>

                            {/* X-Axis Date Label */}
                            <div
                              className={clsx(
                                'text-[9px] sm:text-[11px] font-semibold leading-tight text-center truncate w-full',
                                isToday ? 'text-teal-700 font-extrabold' : 'text-slate-500'
                              )}
                            >
                              {isToday ? 'Today' : shortLabel}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Bulk / Party Orders Summary Section */}
          <div className="mt-6 bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-teal-50 text-[#0D9488] flex items-center justify-center">
                  <PartyPopper size={17} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-800">
                    Bulk / Party Orders Summary
                  </h2>
                  <p className="text-xs text-slate-400">
                    {upcomingBulkOrders.length} upcoming · {activeBulkOrders.length} total active bookings
                  </p>
                </div>
              </div>
              <Link
                href="/bulk-orders"
                className="text-xs font-semibold text-[#0D9488] hover:underline"
              >
                Manage All Bulk Orders →
              </Link>
            </div>

            {/* Bulk KPIs */}
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="rounded-xl bg-teal-50/70 border border-teal-100 px-3.5 py-2.5">
                <div className="text-base sm:text-lg font-extrabold text-teal-800">
                  ₹{bulkTotalValue.toFixed(0)}
                </div>
                <div className="text-[11px] text-teal-700 font-medium">Total Value</div>
              </div>
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 px-3.5 py-2.5">
                <div className="text-base sm:text-lg font-extrabold text-emerald-700">
                  ₹{bulkAdvance.toFixed(0)}
                </div>
                <div className="text-[11px] text-emerald-700 font-medium">Advance Paid</div>
              </div>
              <div className="rounded-xl bg-rose-50/70 border border-rose-100 px-3.5 py-2.5">
                <div className="text-base sm:text-lg font-extrabold text-rose-700">
                  ₹{bulkBalance.toFixed(0)}
                </div>
                <div className="text-[11px] text-rose-700 font-medium">Balance Due</div>
              </div>
            </div>

            {/* Upcoming Bulk Orders List with Direct Print Bill */}
            {upcomingBulkOrders.length === 0 ? (
              <div className="py-5 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                No upcoming party/bulk orders right now.
              </div>
            ) : (
              <div className="space-y-2.5">
                {upcomingBulkOrders.slice(0, 5).map((o) => (
                  <div
                    key={o.id}
                    className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{o.orderNumber}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                          {o.eventType}
                        </span>
                        <span className="text-xs font-semibold text-slate-700 truncate">
                          {o.customerName}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-1 line-clamp-1">{o.menuDetails}</div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <Users size={11} className="text-teal-600" />
                          {o.peopleCount} pax
                        </span>
                        <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                          <Clock size={11} />
                          Delivery: {formatDate(o.deliveryDate)}
                          {o.deliveryTime ? ` · ${o.deliveryTime}` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-sm font-extrabold text-slate-900">
                          ₹{Number(o.totalPrice || 0).toFixed(0)}
                        </div>
                        <div className="text-[10px] text-rose-600 font-semibold">
                          Due: ₹{Number(o.balanceDue || 0).toFixed(0)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openBulkBill(o)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-teal-600 text-teal-700 hover:bg-teal-50 text-xs font-bold transition shadow-xs"
                      >
                        <Printer size={13} />
                        Print Bill
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Dedicated Low Stock Items Panel on Dashboard */}
          {lowStocks.length > 0 && (
            <div className="mt-6 bg-white rounded-2xl p-6 shadow-sm border border-amber-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={18} className="text-amber-600" />
                  <h2 className="text-base font-bold text-slate-800">
                    Items Needing Restock ({lowStocks.length})
                  </h2>
                </div>
                <Link
                  href="/stocks"
                  className="text-xs font-semibold text-[#0D9488] hover:underline"
                >
                  Open Stock Manager →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {lowStocks.map((item) => {
                  const isOut = item.quantity <= 0;
                  return (
                    <div
                      key={item.id}
                      className={clsx(
                        'rounded-xl p-3.5 border flex items-center justify-between gap-3',
                        isOut
                          ? 'bg-rose-50/70 border-rose-200'
                          : 'bg-amber-50/70 border-amber-200'
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {isOut && <PackageX size={13} className="text-rose-600 flex-shrink-0" />}
                          <span className="text-sm font-bold text-slate-800 truncate">
                            {item.name}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          Left: <span className="font-bold text-rose-700">{item.quantity} {item.unit}</span>{' '}
                          <span className="text-slate-400">(Alert ≤ {item.minThreshold})</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={restockingId === item.id}
                        onClick={() => handleQuickRestock(item)}
                        className="flex-shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] disabled:bg-teal-300 text-white text-xs font-semibold transition"
                      >
                        <Plus size={12} />
                        5 {item.unit}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Status */}
          <div className="mt-6 bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">Quick Status ({dateLabel})</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'In Kitchen', color: 'bg-green-100 text-green-700', value: stats?.activeOrders ?? 0 },
                { label: 'Available Tables', color: 'bg-teal-100 text-teal-700', value: (stats?.totalTables ?? 0) - (stats?.occupiedTables ?? 0) },
                { label: 'Orders', color: 'bg-slate-100 text-slate-600', value: stats?.totalOrders ?? 0 },
                { label: 'Revenue', color: 'bg-amber-100 text-amber-700', value: `₹${(stats?.totalRevenue ?? 0).toFixed(2)}` },
              ].map((item) => (
                <div key={item.label} className={`rounded-xl px-4 py-3 ${item.color}`}>
                  <div className="text-xl font-bold">{item.value}</div>
                  <div className="text-xs font-medium mt-0.5">{item.label}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Thermal Bill Print Modal for Bulk Orders */}
      <ThermalReceiptModal receipt={receiptData} onClose={() => setReceiptData(null)} />
    </div>
  );
}
