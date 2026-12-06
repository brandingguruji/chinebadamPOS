'use client';

import { useEffect, useState, FormEvent, useCallback, useRef } from 'react';
import { getToken } from '@/lib/auth';
import {
  getCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  syncCustomers,
} from '@/lib/api';
import { useToast } from '@/components/ToastProvider';
import { useAdminData } from '@/components/AdminDataContext';
import { Pagination } from '@/components/Pagination';
import type { Customer } from '@/types';
import clsx from 'clsx';
import {
  Phone,
  Mail,
  Clock,
  ShoppingBag,
  Plus,
  Edit3,
  Trash2,
  X,
  Search,
  RefreshCw,
  MessageCircle,
  PartyPopper,
  Globe,
  Monitor,
} from 'lucide-react';

const PAGE_SIZE = 10;

function formatDate(dateStr?: string) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getWhatsAppLink(phone?: string) {
  const digits = String(phone ?? '').replace(/[^\d]/g, '');
  if (digits.length < 10) return null;
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}`;
}

export default function CustomersPage() {
  const { customers, customersLoaded, setCustomers, ensureCustomers } = useAdminData();
  const [loading, setLoading] = useState(!customersLoaded);
  const [syncing, setSyncing] = useState(false);
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'All' | 'Bulk' | 'POS' | 'Website'>('All');
  const [page, setPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [totalOrders, setTotalOrders] = useState('0');
  const [totalSpent, setTotalSpent] = useState('0');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const autoSyncedRef = useRef(false);
  const token = getToken() ?? '';
  const toast = useToast();

  const loadCustomers = useCallback(async () => {
    try {
      const data = await ensureCustomers();
      if (data.length === 0 && !autoSyncedRef.current) {
        autoSyncedRef.current = true;
        const synced = await syncCustomers(token).catch(() => null);
        if (synced && synced.customers.length > 0) {
          setCustomers(synced.customers);
          toast.success(`Synced ${synced.customers.length} customers from existing orders`);
          return;
        }
      }
      setCustomers(data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, [token, toast, ensureCustomers, setCustomers]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  async function handleSyncFromOrders() {
    setSyncing(true);
    try {
      const res = await syncCustomers(token);
      setCustomers(res.customers);
      toast.success(`Synced ${res.syncedCount} customers from Bulk & Normal orders`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to sync customers');
    } finally {
      setSyncing(false);
    }
  }

  const filtered = customers.filter((c) => {
    const sources = c.sources || [];
    const matchSource = sourceFilter === 'All' || sources.includes(sourceFilter);
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      (c.name || '').toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q);
    return matchSource && matchSearch;
  });

  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function openAdd() {
    setEditing(null);
    setName('');
    setPhone('');
    setEmail('');
    setTotalOrders('0');
    setTotalSpent('0');
    setError('');
    setShowModal(true);
  }

  function openEdit(c: Customer) {
    setEditing(c);
    setName(c.name || '');
    setPhone(c.phone || '');
    setEmail(c.email || '');
    setTotalOrders(String(c.totalOrders ?? 0));
    setTotalSpent(String(c.totalSpent ?? 0));
    setError('');
    setShowModal(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Customer name must be at least 2 characters.');
      return;
    }
    if (phone.trim().length < 7) {
      setError('Please enter a valid phone number.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        totalOrders: Math.max(0, Number(totalOrders) || 0),
        totalSpent: Math.max(0, Number(totalSpent) || 0),
      };
      if (editing) {
        const updated = await updateCustomer(token, editing.id, payload);
        setCustomers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        toast.success(`Updated customer "${updated.name}"`);
      } else {
        const created = await createCustomer(token, payload);
        setCustomers((prev) => [created, ...prev]);
        toast.success(`Added customer "${created.name}"`);
      }
      setShowModal(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save customer';
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(c: Customer) {
    if (!confirm(`Delete customer "${c.name}"?`)) return;
    try {
      await deleteCustomer(token, c.id);
      setCustomers((prev) => prev.filter((item) => item.id !== c.id));
      toast.success(`Deleted customer "${c.name}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete customer');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Customers</h1>
          <p className="text-sm text-slate-500 mt-1">
            {customers.length} registered customers · auto-saved from Bulk, POS &amp; Website orders
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncFromOrders}
            className="flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition shadow-xs disabled:opacity-50"
          >
            <RefreshCw size={15} className={clsx('text-teal-600', syncing && 'animate-spin')} />
            {syncing ? 'Syncing...' : 'Sync from Orders'}
          </button>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 bg-[#0D9488] hover:bg-[#0F766E] text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition shadow-sm"
          >
            <Plus size={16} />
            Add Customer
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
          <div className="text-2xl font-bold text-slate-800">{customers.length}</div>
          <div className="text-xs text-slate-500 mt-0.5">Total Customers</div>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
          <div className="text-2xl font-bold text-teal-600">
            {customers.reduce((s, c) => s + Number(c.totalOrders || 0), 0)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Total Orders</div>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
          <div className="text-2xl font-bold text-emerald-600">
            ₹{customers.reduce((s, c) => s + Number(c.totalSpent || 0), 0).toFixed(2)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Total Revenue</div>
        </div>
      </div>

      {/* Search & Source Filter */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search name, phone, email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Bulk', 'POS', 'Website'] as const).map((src) => (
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
                  ? 'bg-[#0D9488] text-white border-[#0D9488]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              )}
            >
              {src === 'Bulk' && <PartyPopper size={12} />}
              {src === 'Website' && <Globe size={12} />}
              {src === 'POS' && <Monitor size={12} />}
              {src}
            </button>
          ))}
        </div>
      </div>

      {/* Table + Pagination */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Customer</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Contact</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Orders</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Spent</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Last Visit</th>
                <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400 text-sm">
                    No customers found. Click &quot;Sync from Orders&quot; or &quot;Add Customer&quot;.
                  </td>
                </tr>
              ) : (
                paginated.map((c) => {
                  const waUrl = getWhatsAppLink(c.phone);
                  const sources = c.sources || [];
                  return (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-bold text-sm flex-shrink-0">
                            {(c.name || '?').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-medium text-slate-800">{c.name}</div>
                            {sources.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-0.5">
                                {sources.map((src) => (
                                  <span
                                    key={src}
                                    className={clsx(
                                      'text-[10px] font-bold px-2 py-0.5 rounded-full',
                                      src === 'Bulk' && 'bg-amber-100 text-amber-800',
                                      src === 'Website' && 'bg-indigo-100 text-indigo-700',
                                      src === 'POS' && 'bg-teal-100 text-teal-800',
                                      !['Bulk', 'Website', 'POS'].includes(src) &&
                                        'bg-slate-100 text-slate-600'
                                    )}
                                  >
                                    {src}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-1.5 text-xs text-slate-600">
                            <Phone size={11} className="text-slate-400" />
                            {c.phone || '—'}
                          </div>
                          {c.email && (
                            <div className="flex items-center gap-1.5 text-xs text-slate-400">
                              <Mail size={11} className="text-slate-400" />
                              {c.email}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          <ShoppingBag size={13} className="text-slate-400" />
                          <span className="font-semibold text-slate-700">{c.totalOrders ?? 0}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-semibold text-emerald-600">
                          ₹{Number(c.totalSpent || 0).toFixed(2)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Clock size={12} />
                          {formatDate(c.lastVisit || c.createdAt)}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition"
                              title="Message on WhatsApp"
                            >
                              <MessageCircle size={15} />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-teal-50 transition"
                            title="Edit customer"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(c)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                            title="Delete customer"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={page}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      {/* Add / Edit Customer Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-800">
                {editing ? 'Edit Customer' : 'Add Customer'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {error && (
                <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-xl px-3.5 py-2.5">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email (optional)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rahul@example.com"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Total Orders</label>
                  <input
                    type="number"
                    min={0}
                    value={totalOrders}
                    onChange={(e) => setTotalOrders(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Total Spent (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={totalSpent}
                    onChange={(e) => setTotalSpent(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:bg-teal-300 text-white text-xs font-semibold"
                >
                  {saving ? 'Saving...' : editing ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
