'use client';

import { useEffect, useState, FormEvent, ChangeEvent } from 'react';
import { getToken } from '@/lib/auth';
import { useToast } from '@/components/ToastProvider';
import { useAdminData } from '@/components/AdminDataContext';
import { Pagination } from '@/components/Pagination';
import {
  getDishes,
  createDish,
  updateDish,
  deleteDish,
  importDishes,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '@/lib/api';
import type { Dish, Category } from '@/types';
import { normalizeImageUrl } from '@/lib/images';
import clsx from 'clsx';
import { Plus, Search, Edit3, Trash2, X, CheckCircle2, Tags, Check, Download, Upload, FileSpreadsheet } from 'lucide-react';


function escapeCsvCell(value: unknown): string {
  const s = String(value ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function parseCsvText(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export default function ManageDishesPage() {
  const {
    dishes,
    dishesLoaded,
    setDishes,
    categories: categoriesList,
    setCategories: setCategoriesList,
    ensureDishes,
    ensureCategories,
  } = useAdminData();
  const [loading, setLoading] = useState(!dishesLoaded);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  // Dish modal state
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Dish | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [available, setAvailable] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Categories modal state
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatImage, setNewCatImage] = useState('');
  const [catError, setCatError] = useState('');
  const [catSaving, setCatSaving] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');
  const [editingCatImage, setEditingCatImage] = useState('');

  // Export / Import CSV modal state
  const [showImportModal, setShowImportModal] = useState(false);
  const [importRows, setImportRows] = useState<
    Array<{ id?: string; name: string; category: string; price: number; description?: string; image?: string; available?: boolean }>
  >([]);
  const [importFileName, setImportFileName] = useState('');
  const [importError, setImportError] = useState('');
  const [importing, setImporting] = useState(false);


  const token = getToken() ?? '';

  const toast = useToast();

  useEffect(() => {
    Promise.all([ensureDishes(), ensureCategories()])
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [ensureDishes, ensureCategories]);

  // Combine MongoDB categories + any category strings already on dishes
  const allCategoryNames = Array.from(
    new Set([
      ...categoriesList.map((c) => c.name).filter(Boolean),
      ...dishes.map((d) => d.category).filter(Boolean),
    ])
  );

  const filterTabs = ['All', ...allCategoryNames];

  const filtered = dishes.filter((d) => {
    const matchCat = categoryFilter === 'All' || d.category === categoryFilter;
    const matchSearch = (d.name || '').toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const paginatedDishes = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // ─── Dish CRUD ─────────────────────────────────────────────────────────────

  function openAdd() {
    setEditing(null);
    setName('');
    setCategory(allCategoryNames[0] || '');
    setPrice('');
    setDescription('');
    setImage('');
    setAvailable(true);
    setError('');
    setShowModal(true);
  }

  function openEdit(dish: Dish) {
    setEditing(dish);
    setName(dish.name || '');
    setCategory(dish.category || allCategoryNames[0] || '');
    setPrice(String(dish.price ?? ''));
    setDescription(dish.description || '');
    setImage(dish.image || '');
    setAvailable(dish.available ?? true);
    setError('');
    setShowModal(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Dish name must be at least 2 characters.');
      return;
    }
    if (!category.trim()) {
      setError('Please select or enter a category.');
      return;
    }
    const priceNum = Number(price);
    if (Number.isNaN(priceNum) || priceNum <= 0) {
      setError('Price must be greater than ₹0.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        category: category.trim(),
        price: priceNum,
        description: description.trim(),
        image: image.trim(),
        available,
      };
      if (editing) {
        const updated = await updateDish(token, editing.id, payload);
        setDishes((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
        toast.success(`Updated "${updated.name}"`);
      } else {
        const created = await createDish(token, payload);
        setDishes((prev) => [created, ...prev]);
        toast.success(`Added "${created.name}"`);
      }
      setShowModal(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save dish';
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleAvailable(dish: Dish) {
    try {
      const updated = await updateDish(token, dish.id, { available: !dish.available });
      setDishes((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      toast.success(`${updated.name} is now ${updated.available ? 'Available' : 'Unavailable'}`);
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : 'Action failed');
    }
  }

  async function handleDelete(dish: Dish) {
    if (!confirm(`Delete "${dish.name}" from menu?`)) return;
    try {
      await deleteDish(token, dish.id);
      setDishes((prev) => prev.filter((d) => d.id !== dish.id));
      toast.success(`Deleted "${dish.name}"`);
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : 'Action failed');
    }
  }

  // ─── Category CRUD ─────────────────────────────────────────────────────────

  async function handleAddCategory(e: FormEvent) {
    e.preventDefault();
    setCatError('');
    const trimmed = newCatName.trim();
    if (trimmed.length < 2) {
      setCatError('Category name must be at least 2 characters.');
      return;
    }
    setCatSaving(true);
    try {
      const created = await createCategory(token, trimmed, newCatImage.trim());
      setCategoriesList((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setNewCatName('');
      setNewCatImage('');
      toast.success(`Category "${created.name}" added`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to add category';
      setCatError(msg);
      toast.error(msg);
    } finally {
      setCatSaving(false);
    }
  }

  async function handleSaveCategoryRename(cat: Category) {
    setCatError('');
    const trimmed = editingCatName.trim();
    if (trimmed.length < 2) {
      setCatError('Category name must be at least 2 characters.');
      return;
    }
    try {
      const updated = await updateCategory(token, cat.id, trimmed, editingCatImage.trim());
      setCategoriesList((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c)).sort((a, b) => a.name.localeCompare(b.name))
      );
      // Sync local dishes state to reflect renamed category
      setDishes((prev) =>
        prev.map((d) => (d.category === cat.name ? { ...d, category: updated.name } : d))
      );
      if (categoryFilter === cat.name) setCategoryFilter(updated.name);
      setEditingCatId(null);
      toast.success(`Category renamed to "${updated.name}"`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to rename category';
      setCatError(msg);
      toast.error(msg);
    }
  }

  async function handleDeleteCategory(cat: Category) {
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await deleteCategory(token, cat.id);
      setCategoriesList((prev) => prev.filter((c) => c.id !== cat.id));
      if (categoryFilter === cat.name) setCategoryFilter('All');
      toast.success(`Deleted category "${cat.name}"`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete category';
      setCatError(msg);
      toast.error(msg);
    }
  }


  // ─── Export & Import CSV ───────────────────────────────────────────────────

  function handleExportCsv() {
    const headers = ['id', 'name', 'category', 'price', 'description', 'image', 'available'];
    const lines = [
      headers.join(','),
      ...dishes.map((d) =>
        [
          d.id,
          d.name,
          d.category,
          d.price,
          d.description || '',
          d.image || '',
          d.available !== false ? 'true' : 'false',
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chinebadam-menu-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${dishes.length} menu items to CSV`);
  }

  function handleImportFileChange(e: ChangeEvent<HTMLInputElement>) {
    setImportError('');
    setImportRows([]);
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        const rows = parseCsvText(text);
        if (rows.length < 2) {
          setImportError('CSV file must include a header row and at least one menu item.');
          return;
        }

        const headers = rows[0].map((h) => h.trim().toLowerCase());
        const idxId = headers.indexOf('id');
        const idxName = headers.findIndex((h) => h === 'name' || h === 'dish' || h === 'dish name' || h === 'item');
        const idxCat = headers.findIndex((h) => h === 'category' || h === 'cat');
        const idxPrice = headers.findIndex((h) => h === 'price' || h === 'rate');
        const idxDesc = headers.findIndex((h) => h === 'description' || h === 'desc');
        const idxImg = headers.findIndex((h) => h === 'image' || h === 'image url' || h === 'imageurl');
        const idxAvail = headers.findIndex((h) => h === 'available' || h === 'status');

        if (idxName === -1 || idxCat === -1 || idxPrice === -1) {
          setImportError('CSV must have columns: name, category, and price. Tip: Export your current menu first to get the exact template.');
          return;
        }

        const parsed: typeof importRows = [];
        for (let i = 1; i < rows.length; i++) {
          const r = rows[i];
          const itemName = (r[idxName] ?? '').trim();
          const itemCat = (r[idxCat] ?? '').trim();
          const itemPrice = Number((r[idxPrice] ?? '').replace(/[^0-9.]/g, ''));
          if (!itemName || !itemCat || Number.isNaN(itemPrice) || itemPrice <= 0) continue;

          const availRaw = idxAvail !== -1 ? (r[idxAvail] ?? 'true').trim().toLowerCase() : 'true';
          const isAvail = !(availRaw === 'false' || availRaw === '0' || availRaw === 'no' || availRaw === 'unavailable');

          parsed.push({
            id: idxId !== -1 ? (r[idxId] ?? '').trim() : '',
            name: itemName,
            category: itemCat,
            price: itemPrice,
            description: idxDesc !== -1 ? (r[idxDesc] ?? '').trim() : '',
            image: idxImg !== -1 ? (r[idxImg] ?? '').trim() : '',
            available: isAvail,
          });
        }

        if (parsed.length === 0) {
          setImportError('No valid rows found. Make sure each row has a name, category, and price > 0.');
          return;
        }

        setImportRows(parsed);
      } catch {
        setImportError('Could not read CSV file. Please check the file format.');
      }
    };
    reader.readAsText(file);
  }

  async function handleConfirmImport() {
    if (importRows.length === 0) return;
    setImporting(true);
    setImportError('');
    try {
      const res = await importDishes(token, importRows);
      const [freshDishes, freshCats] = await Promise.all([getDishes(token), getCategories(token)]);
      setDishes(freshDishes);
      setCategoriesList(freshCats);
      setShowImportModal(false);
      setImportRows([]);
      setImportFileName('');
      toast.success(
        `Menu imported: ${res.updatedCount} updated, ${res.createdCount} added${
          res.categoriesCreated > 0 ? `, ${res.categoriesCreated} new categories` : ''
        }`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to import menu';
      setImportError(msg);
      toast.error(msg);
    } finally {
      setImporting(false);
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
    <div className="p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Manage Dishes</h1>
          <p className="text-sm text-slate-500 mt-1">
            {dishes.length} dishes across {allCategoryNames.length} categories
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors shadow-xs"
          >
            <Download size={15} className="text-teal-600" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setImportError('');
              setImportRows([]);
              setImportFileName('');
              setShowImportModal(true);
            }}
            className="flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors shadow-xs"
          >
            <Upload size={15} className="text-indigo-600" />
            Import CSV
          </button>
          <button
            onClick={() => {
              setCatError('');
              setEditingCatId(null);
              setShowCatModal(true);
            }}
            className="flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-xs"
          >
            <Tags size={16} className="text-[#0D9488]" />
            Manage Categories
          </button>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 bg-[#0D9488] hover:bg-[#0F766E] text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm"
          >
            <Plus size={16} />
            Add Dish
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search dishes..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {filterTabs.map((cat) => (
            <button
              key={cat}
              onClick={() => { setCategoryFilter(cat); setPage(1); }}
              className={clsx(
                'px-3.5 py-2 rounded-xl text-xs font-semibold transition-all',
                categoryFilter === cat
                  ? 'bg-[#0D9488] text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {paginatedDishes.map((dish) => (
          <div
            key={dish.id}
            className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 hover:shadow-md transition-all flex flex-col"
          >
            <div className="flex justify-end gap-1.5 mb-2">
              <button
                onClick={() => openEdit(dish)}
                className="text-slate-400 hover:text-teal-600 transition"
                title="Edit dish"
              >
                <Edit3 size={14} />
              </button>
              <button
                onClick={() => handleDelete(dish)}
                className="text-slate-400 hover:text-rose-600 transition"
                title="Delete dish"
              >
                <Trash2 size={14} />
              </button>
            </div>

            <div className="flex justify-center mb-3">
              <div className="w-20 h-20 rounded-full overflow-hidden bg-teal-50 border-2 border-slate-100 flex items-center justify-center">
                {dish.image ? (
                  <img src={normalizeImageUrl(dish.image, 300)} alt={dish.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-teal-600 text-2xl font-bold">{(dish.name || '?').charAt(0)}</span>
                )}
              </div>
            </div>

            <div className="text-xs text-slate-400 mb-0.5">{dish.category}</div>
            <div className="text-sm font-bold text-slate-800 leading-tight mb-1 line-clamp-2">
              {dish.name}
            </div>
            <div className="text-sm font-bold text-teal-600 mb-3">₹{Number(dish.price || 0).toFixed(2)}</div>

            <button
              onClick={() => handleToggleAvailable(dish)}
              className={clsx(
                'mt-auto text-xs px-2 py-1.5 rounded-full font-semibold text-center transition',
                dish.available
                  ? 'bg-green-100 text-green-700 hover:bg-green-200'
                  : 'bg-rose-100 text-rose-600 hover:bg-rose-200'
              )}
            >
              {dish.available ? 'Available' : 'Unavailable'}
            </button>
          </div>
        ))}
      </div>

      <div className="mt-5 rounded-2xl overflow-hidden border border-slate-100 shadow-sm">
        <Pagination
          currentPage={page}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      {/* Add / Edit Dish Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-800">
                {editing ? 'Edit Dish' : 'Add New Dish'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-xl px-3.5 py-2.5">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Dish Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Chicken Steamed Momos"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="" disabled>Select category</option>
                    {allCategoryNames.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Price (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="e.g. 120"
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description (optional)"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Image URL or Google Drive Link (optional)</label>
                <input
                  type="url"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="https://drive.google.com/file/d/... or image URL"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={available}
                  onChange={(e) => setAvailable(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500"
                />
                Available on menu
              </label>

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
                  {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Categories Modal */}
      {showCatModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Tags size={18} className="text-[#0D9488]" />
                <h2 className="text-lg font-bold text-slate-800">Manage Categories</h2>
              </div>
              <button onClick={() => setShowCatModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            {catError && (
              <div className="mb-3 bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-xl px-3.5 py-2.5">
                {catError}
              </div>
            )}

            {/* Add Category Form */}
            <form onSubmit={handleAddCategory} className="space-y-2 mb-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="New category name (e.g. Momos)"
                  className="flex-1 px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <button
                  type="submit"
                  disabled={catSaving}
                  className="px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:bg-teal-300 text-white text-xs font-semibold flex items-center gap-1"
                >
                  <Plus size={14} />
                  Add
                </button>
              </div>
              <input
                type="url"
                value={newCatImage}
                onChange={(e) => setNewCatImage(e.target.value)}
                placeholder="Image URL (optional)"
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </form>

            {/* Existing Categories List */}
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl">
              {categoriesList.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No categories in MongoDB yet. Add your first category above.
                </div>
              ) : (
                categoriesList.map((cat) => {
                  const isEditing = editingCatId === cat.id;
                  return (
                    <div key={cat.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      {isEditing ? (
                        <div className="flex-1 space-y-1.5">
                          <input
                            type="text"
                            value={editingCatName}
                            onChange={(e) => setEditingCatName(e.target.value)}
                            className="w-full px-2.5 py-1 text-xs border border-teal-400 rounded-lg focus:outline-none"
                            autoFocus
                          />
                          <input
                            type="url"
                            value={editingCatImage}
                            onChange={(e) => setEditingCatImage(e.target.value)}
                            placeholder="Image URL (optional)"
                            className="w-full px-2.5 py-1 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 min-w-0">
                          {cat.image && (
                            <img src={normalizeImageUrl(cat.image, 120)} alt={cat.name} className="w-7 h-7 rounded-lg object-cover border border-slate-200 flex-shrink-0" />
                          )}
                          <span className="text-sm font-medium text-slate-700 truncate">{cat.name}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSaveCategoryRename(cat)}
                              className="p-1.5 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100"
                              title="Save"
                            >
                              <Check size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCatId(null)}
                              className="p-1.5 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200"
                              title="Cancel"
                            >
                              <X size={14} />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCatId(cat.id);
                                setEditingCatName(cat.name);
                                setEditingCatImage(cat.image || '');
                                setCatError('');
                              }}
                              className="p-1.5 text-slate-400 hover:text-teal-600 transition"
                              title="Rename category"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCategory(cat)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                              title="Delete category"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Import Menu CSV Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet size={18} className="text-[#0D9488]" />
                <h2 className="text-lg font-bold text-slate-800">Import Menu (CSV)</h2>
              </div>
              <button onClick={() => setShowImportModal(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            <div className="bg-teal-50/70 border border-teal-100 rounded-xl p-3.5 text-xs text-teal-900 space-y-1.5">
              <div className="font-bold">How bulk update &amp; add works:</div>
              <ul className="list-disc pl-4 space-y-0.5 text-teal-800">
                <li>Click <strong>Export CSV</strong> first to edit existing items in Excel / Google Sheets.</li>
                <li>Existing items (matched by <code>id</code> or <code>name</code>) will be <strong>updated</strong>; new rows will be <strong>added</strong>.</li>
                <li>Any new <strong>category</strong> in your CSV will be created automatically.</li>
              </ul>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1 mt-1 text-[#0D9488] font-bold hover:underline"
              >
                <Download size={12} />
                Download current menu as CSV template
              </button>
            </div>

            {importError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs rounded-xl px-3.5 py-2.5">
                {importError}
              </div>
            )}

            <label className="block border-2 border-dashed border-slate-200 hover:border-teal-400 rounded-2xl p-5 text-center cursor-pointer transition bg-slate-50/50">
              <Upload size={22} className="mx-auto text-slate-400 mb-1.5" />
              <div className="text-xs font-bold text-slate-700">
                {importFileName || 'Click to choose a .csv file'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Columns: id, name, category, price, description, image, available
              </div>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleImportFileChange}
                className="hidden"
              />
            </label>

            {importRows.length > 0 && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-xs text-emerald-800 flex items-center justify-between">
                <span>
                  Ready to import <strong>{importRows.length}</strong> items across{' '}
                  <strong>{new Set(importRows.map((r) => r.category.toLowerCase())).size}</strong> categories.
                </span>
                <CheckCircle2 size={15} className="text-emerald-600 flex-shrink-0" />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={importRows.length === 0 || importing}
                onClick={handleConfirmImport}
                className="px-5 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:bg-teal-300 text-white text-xs font-semibold transition"
              >
                {importing ? 'Importing...' : `Import ${importRows.length || ''} Items`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}