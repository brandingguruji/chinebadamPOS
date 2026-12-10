'use client';

import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { getToken } from '@/lib/auth';
import {
  getDishes,
  getCategories,
  getTables,
  getStocks,
  getBulkOrders,
  getCustomers,
  getExpenses,
  getOrders,
  getDashboardStats,
  getMonthlyReport,
} from '@/lib/api';
import type {
  Dish,
  Category,
  Table,
  StockItem,
  BulkOrder,
  Customer,
  Expense,
  Order,
  DashboardStats,
  MonthlyReport,
} from '@/types';

const CACHE_KEY = 'cb_admin_shared_cache_v2';
const FRESH_TTL_MS = 45_000; // 45s fresh window before background revalidation

interface CachedSnapshot {
  dishes?: Dish[];
  categories?: Category[];
  tables?: Table[];
  stocks?: StockItem[];
  bulkOrders?: BulkOrder[];
  customers?: Customer[];
  expenses?: Expense[];
}

interface AdminDataContextValue {
  dishes: Dish[];
  dishesLoaded: boolean;
  categories: Category[];
  categoriesLoaded: boolean;
  tables: Table[];
  tablesLoaded: boolean;
  stocks: StockItem[];
  stocksLoaded: boolean;
  bulkOrders: BulkOrder[];
  bulkOrdersLoaded: boolean;
  customers: Customer[];
  customersLoaded: boolean;
  expenses: Expense[];
  expensesLoaded: boolean;
  setDishes: React.Dispatch<React.SetStateAction<Dish[]>>;
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
  setTables: React.Dispatch<React.SetStateAction<Table[]>>;
  setStocks: React.Dispatch<React.SetStateAction<StockItem[]>>;
  setBulkOrders: React.Dispatch<React.SetStateAction<BulkOrder[]>>;
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  setExpenses: React.Dispatch<React.SetStateAction<Expense[]>>;
  ensureDishes: (force?: boolean) => Promise<Dish[]>;
  ensureCategories: (force?: boolean) => Promise<Category[]>;
  ensureTables: (force?: boolean) => Promise<Table[]>;
  ensureStocks: (force?: boolean) => Promise<StockItem[]>;
  ensureBulkOrders: (force?: boolean) => Promise<BulkOrder[]>;
  ensureCustomers: (force?: boolean) => Promise<Customer[]>;
  ensureExpenses: (force?: boolean) => Promise<Expense[]>;
  getCachedOrders: (dateKey: string) => Order[] | undefined;
  fetchOrdersByDate: (dateKey: string, force?: boolean) => Promise<Order[]>;
  setCachedOrders: (dateKey: string, updater: Order[] | ((prev: Order[]) => Order[])) => void;
  getCachedStats: (dateKey: string) => DashboardStats | undefined;
  fetchStats: (dateKey: string, force?: boolean) => Promise<DashboardStats>;
  getCachedReport: (key: string) => MonthlyReport | undefined;
  fetchReport: (
    value: string,
    period: 'daily' | 'monthly' | 'yearly',
    force?: boolean
  ) => Promise<MonthlyReport>;
  hydrateBootstrap: (payload: {
    stocks?: StockItem[];
    dishes?: Dish[];
    categories?: Category[];
    tables?: Table[];
  }) => void;
  clearCache: () => void;
}

const AdminDataContext = createContext<AdminDataContextValue | null>(null);

function readSessionCache(): CachedSnapshot {
  if (typeof window === 'undefined') return {};
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as CachedSnapshot;
  } catch {
    return {};
  }
}

function writeSessionCache(patch: Partial<CachedSnapshot>) {
  if (typeof window === 'undefined') return;
  try {
    const current = readSessionCache();
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ...current, ...patch }));
  } catch {}
}

export function AdminDataProvider({ children }: { children: React.ReactNode }) {
  const [dishes, setDishesState] = useState<Dish[]>([]);
  const [dishesLoaded, setDishesLoaded] = useState(false);

  const [categories, setCategoriesState] = useState<Category[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);

  const [tables, setTablesState] = useState<Table[]>([]);
  const [tablesLoaded, setTablesLoaded] = useState(false);

  const [stocks, setStocksState] = useState<StockItem[]>([]);
  const [stocksLoaded, setStocksLoaded] = useState(false);

  const [bulkOrders, setBulkOrdersState] = useState<BulkOrder[]>([]);
  const [bulkOrdersLoaded, setBulkOrdersLoaded] = useState(false);

  const [customers, setCustomersState] = useState<Customer[]>([]);
  const [customersLoaded, setCustomersLoaded] = useState(false);

  const [expenses, setExpensesState] = useState<Expense[]>([]);
  const [expensesLoaded, setExpensesLoaded] = useState(false);

  const dataRef = useRef<{
    dishes: Dish[];
    categories: Category[];
    tables: Table[];
    stocks: StockItem[];
    bulkOrders: BulkOrder[];
    customers: Customer[];
    expenses: Expense[];
  }>({
    dishes: [],
    categories: [],
    tables: [],
    stocks: [],
    bulkOrders: [],
    customers: [],
    expenses: [],
  });

  useEffect(() => {
    const snap = readSessionCache();
    if (Array.isArray(snap.dishes) && snap.dishes.length > 0) {
      dataRef.current.dishes = snap.dishes;
      setDishesState(snap.dishes);
      setDishesLoaded(true);
    }
    if (Array.isArray(snap.categories) && snap.categories.length > 0) {
      dataRef.current.categories = snap.categories;
      setCategoriesState(snap.categories);
      setCategoriesLoaded(true);
    }
    if (Array.isArray(snap.tables) && snap.tables.length > 0) {
      dataRef.current.tables = snap.tables;
      setTablesState(snap.tables);
      setTablesLoaded(true);
    }
    if (Array.isArray(snap.stocks) && snap.stocks.length > 0) {
      dataRef.current.stocks = snap.stocks;
      setStocksState(snap.stocks);
      setStocksLoaded(true);
    }
    if (Array.isArray(snap.bulkOrders) && snap.bulkOrders.length > 0) {
      dataRef.current.bulkOrders = snap.bulkOrders;
      setBulkOrdersState(snap.bulkOrders);
      setBulkOrdersLoaded(true);
    }
    if (Array.isArray(snap.customers) && snap.customers.length > 0) {
      dataRef.current.customers = snap.customers;
      setCustomersState(snap.customers);
      setCustomersLoaded(true);
    }
    if (Array.isArray(snap.expenses) && snap.expenses.length > 0) {
      dataRef.current.expenses = snap.expenses;
      setExpensesState(snap.expenses);
      setExpensesLoaded(true);
    }
  }, []);

  const lastFetchedRef = useRef<Record<string, number>>({});
  const inFlightRef = useRef<Record<string, Promise<unknown> | undefined>>({});
  const ordersCacheRef = useRef<Record<string, { data: Order[]; ts: number }>>({});
  const statsCacheRef = useRef<Record<string, { data: DashboardStats; ts: number }>>({});
  const reportCacheRef = useRef<Record<string, { data: MonthlyReport; ts: number }>>({});

  const setDishes: React.Dispatch<React.SetStateAction<Dish[]>> = useCallback((updater) => {
    setDishesState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      dataRef.current.dishes = next;
      writeSessionCache({ dishes: next });
      return next;
    });
  }, []);

  const setCategories: React.Dispatch<React.SetStateAction<Category[]>> = useCallback((updater) => {
    setCategoriesState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      dataRef.current.categories = next;
      writeSessionCache({ categories: next });
      return next;
    });
  }, []);

  const setTables: React.Dispatch<React.SetStateAction<Table[]>> = useCallback((updater) => {
    setTablesState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      dataRef.current.tables = next;
      writeSessionCache({ tables: next });
      return next;
    });
  }, []);

  const setStocks: React.Dispatch<React.SetStateAction<StockItem[]>> = useCallback((updater) => {
    setStocksState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      dataRef.current.stocks = next;
      writeSessionCache({ stocks: next });
      return next;
    });
  }, []);

  const setBulkOrders: React.Dispatch<React.SetStateAction<BulkOrder[]>> = useCallback((updater) => {
    setBulkOrdersState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      dataRef.current.bulkOrders = next;
      writeSessionCache({ bulkOrders: next });
      return next;
    });
  }, []);

  const setCustomers: React.Dispatch<React.SetStateAction<Customer[]>> = useCallback((updater) => {
    setCustomersState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      dataRef.current.customers = next;
      writeSessionCache({ customers: next });
      return next;
    });
  }, []);

  const setExpenses: React.Dispatch<React.SetStateAction<Expense[]>> = useCallback((updater) => {
    setExpensesState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      dataRef.current.expenses = next;
      writeSessionCache({ expenses: next });
      return next;
    });
  }, []);

  const ensureDishes = useCallback(async (force = false): Promise<Dish[]> => {
    const token = getToken();
    if (!token) return [];
    const now = Date.now();
    if (!force && lastFetchedRef.current.dishes && now - lastFetchedRef.current.dishes < FRESH_TTL_MS) {
      return dataRef.current.dishes;
    }
    if (inFlightRef.current.dishes) return inFlightRef.current.dishes as Promise<Dish[]>;
    const req = getDishes(token)
      .then((data) => {
        dataRef.current.dishes = data;
        setDishesState(data);
        setDishesLoaded(true);
        lastFetchedRef.current.dishes = Date.now();
        writeSessionCache({ dishes: data });
        return data;
      })
      .finally(() => {
        delete inFlightRef.current.dishes;
      });
    inFlightRef.current.dishes = req;
    return req;
  }, []);

  const ensureCategories = useCallback(async (force = false): Promise<Category[]> => {
    const token = getToken();
    if (!token) return [];
    const now = Date.now();
    if (!force && lastFetchedRef.current.categories && now - lastFetchedRef.current.categories < FRESH_TTL_MS) {
      return dataRef.current.categories;
    }
    if (inFlightRef.current.categories) return inFlightRef.current.categories as Promise<Category[]>;
    const req = getCategories(token)
      .then((data) => {
        dataRef.current.categories = data;
        setCategoriesState(data);
        setCategoriesLoaded(true);
        lastFetchedRef.current.categories = Date.now();
        writeSessionCache({ categories: data });
        return data;
      })
      .finally(() => {
        delete inFlightRef.current.categories;
      });
    inFlightRef.current.categories = req;
    return req;
  }, []);

  const ensureTables = useCallback(async (force = false): Promise<Table[]> => {
    const token = getToken();
    if (!token) return [];
    const now = Date.now();
    if (!force && lastFetchedRef.current.tables && now - lastFetchedRef.current.tables < FRESH_TTL_MS) {
      return dataRef.current.tables;
    }
    if (inFlightRef.current.tables) return inFlightRef.current.tables as Promise<Table[]>;
    const req = getTables(token)
      .then((data) => {
        dataRef.current.tables = data;
        setTablesState(data);
        setTablesLoaded(true);
        lastFetchedRef.current.tables = Date.now();
        writeSessionCache({ tables: data });
        return data;
      })
      .finally(() => {
        delete inFlightRef.current.tables;
      });
    inFlightRef.current.tables = req;
    return req;
  }, []);

  const ensureStocks = useCallback(async (force = false): Promise<StockItem[]> => {
    const token = getToken();
    if (!token) return [];
    const now = Date.now();
    if (!force && lastFetchedRef.current.stocks && now - lastFetchedRef.current.stocks < FRESH_TTL_MS) {
      return dataRef.current.stocks;
    }
    if (inFlightRef.current.stocks) return inFlightRef.current.stocks as Promise<StockItem[]>;
    const req = getStocks(token)
      .then((data) => {
        dataRef.current.stocks = data;
        setStocksState(data);
        setStocksLoaded(true);
        lastFetchedRef.current.stocks = Date.now();
        writeSessionCache({ stocks: data });
        return data;
      })
      .finally(() => {
        delete inFlightRef.current.stocks;
      });
    inFlightRef.current.stocks = req;
    return req;
  }, []);

  const ensureBulkOrders = useCallback(async (force = false): Promise<BulkOrder[]> => {
    const token = getToken();
    if (!token) return [];
    const now = Date.now();
    if (!force && lastFetchedRef.current.bulkOrders && now - lastFetchedRef.current.bulkOrders < FRESH_TTL_MS) {
      return dataRef.current.bulkOrders;
    }
    if (inFlightRef.current.bulkOrders) return inFlightRef.current.bulkOrders as Promise<BulkOrder[]>;
    const req = getBulkOrders(token)
      .then((data) => {
        dataRef.current.bulkOrders = data;
        setBulkOrdersState(data);
        setBulkOrdersLoaded(true);
        lastFetchedRef.current.bulkOrders = Date.now();
        writeSessionCache({ bulkOrders: data });
        return data;
      })
      .finally(() => {
        delete inFlightRef.current.bulkOrders;
      });
    inFlightRef.current.bulkOrders = req;
    return req;
  }, []);

  const ensureCustomers = useCallback(async (force = false): Promise<Customer[]> => {
    const token = getToken();
    if (!token) return [];
    const now = Date.now();
    if (!force && lastFetchedRef.current.customers && now - lastFetchedRef.current.customers < FRESH_TTL_MS) {
      return dataRef.current.customers;
    }
    if (inFlightRef.current.customers) return inFlightRef.current.customers as Promise<Customer[]>;
    const req = getCustomers(token)
      .then((data) => {
        dataRef.current.customers = data;
        setCustomersState(data);
        setCustomersLoaded(true);
        lastFetchedRef.current.customers = Date.now();
        writeSessionCache({ customers: data });
        return data;
      })
      .finally(() => {
        delete inFlightRef.current.customers;
      });
    inFlightRef.current.customers = req;
    return req;
  }, []);

  const ensureExpenses = useCallback(async (force = false): Promise<Expense[]> => {
    const token = getToken();
    if (!token) return [];
    const now = Date.now();
    if (!force && lastFetchedRef.current.expenses && now - lastFetchedRef.current.expenses < FRESH_TTL_MS) {
      return dataRef.current.expenses;
    }
    if (inFlightRef.current.expenses) return inFlightRef.current.expenses as Promise<Expense[]>;
    const req = getExpenses(token)
      .then((data) => {
        dataRef.current.expenses = data;
        setExpensesState(data);
        setExpensesLoaded(true);
        lastFetchedRef.current.expenses = Date.now();
        writeSessionCache({ expenses: data });
        return data;
      })
      .finally(() => {
        delete inFlightRef.current.expenses;
      });
    inFlightRef.current.expenses = req;
    return req;
  }, []);

  const getCachedOrders = useCallback((dateKey: string): Order[] | undefined => {
    return ordersCacheRef.current[dateKey]?.data;
  }, []);

  const setCachedOrders = useCallback(
    (dateKey: string, updater: Order[] | ((prev: Order[]) => Order[])) => {
      const prev = ordersCacheRef.current[dateKey]?.data ?? [];
      const next = typeof updater === 'function' ? updater(prev) : updater;
      ordersCacheRef.current[dateKey] = { data: next, ts: Date.now() };
    },
    []
  );

  const fetchOrdersByDate = useCallback(async (dateKey: string, force = false): Promise<Order[]> => {
    const token = getToken();
    if (!token) return [];
    const cached = ordersCacheRef.current[dateKey];
    const now = Date.now();
    if (!force && cached && now - cached.ts < 15_000) {
      return cached.data;
    }
    const flightKey = `orders_${dateKey}`;
    if (inFlightRef.current[flightKey]) {
      return inFlightRef.current[flightKey] as Promise<Order[]>;
    }
    const req = getOrders(token, undefined, dateKey)
      .then((data) => {
        ordersCacheRef.current[dateKey] = { data, ts: Date.now() };
        return data;
      })
      .finally(() => {
        delete inFlightRef.current[flightKey];
      });
    inFlightRef.current[flightKey] = req;
    return req;
  }, []);

  const getCachedStats = useCallback((dateKey: string): DashboardStats | undefined => {
    return statsCacheRef.current[dateKey]?.data;
  }, []);

  const fetchStats = useCallback(async (dateKey: string, force = false): Promise<DashboardStats> => {
    const token = getToken();
    if (!token) throw new Error('Unauthorized');
    const cached = statsCacheRef.current[dateKey];
    const now = Date.now();
    if (!force && cached && now - cached.ts < 20_000) {
      return cached.data;
    }
    const flightKey = `stats_${dateKey}`;
    if (inFlightRef.current[flightKey]) {
      return inFlightRef.current[flightKey] as Promise<DashboardStats>;
    }
    const req = getDashboardStats(token, dateKey)
      .then((data) => {
        statsCacheRef.current[dateKey] = { data, ts: Date.now() };
        return data;
      })
      .finally(() => {
        delete inFlightRef.current[flightKey];
      });
    inFlightRef.current[flightKey] = req;
    return req;
  }, []);

  const getCachedReport = useCallback((key: string): MonthlyReport | undefined => {
    return reportCacheRef.current[key]?.data;
  }, []);

  const fetchReport = useCallback(
    async (
      value: string,
      period: 'daily' | 'monthly' | 'yearly',
      force = false
    ): Promise<MonthlyReport> => {
      const token = getToken();
      if (!token) throw new Error('Unauthorized');
      const key = `${period}_${value}`;
      const cached = reportCacheRef.current[key];
      const now = Date.now();
      if (!force && cached && now - cached.ts < 25_000) {
        return cached.data;
      }
      const flightKey = `report_${key}`;
      if (inFlightRef.current[flightKey]) {
        return inFlightRef.current[flightKey] as Promise<MonthlyReport>;
      }
      const req = getMonthlyReport(token, value, period)
        .then((data) => {
          reportCacheRef.current[key] = { data, ts: Date.now() };
          return data;
        })
        .finally(() => {
          delete inFlightRef.current[flightKey];
        });
      inFlightRef.current[flightKey] = req;
      return req;
    },
    []
  );

  const hydrateBootstrap = useCallback(
    (payload: {
      stocks?: StockItem[];
      dishes?: Dish[];
      categories?: Category[];
      tables?: Table[];
    }) => {
      const now = Date.now();
      if (Array.isArray(payload.stocks)) {
        dataRef.current.stocks = payload.stocks;
        setStocksState(payload.stocks);
        setStocksLoaded(true);
        lastFetchedRef.current.stocks = now;
        writeSessionCache({ stocks: payload.stocks });
      }
      if (Array.isArray(payload.dishes)) {
        dataRef.current.dishes = payload.dishes;
        setDishesState(payload.dishes);
        setDishesLoaded(true);
        lastFetchedRef.current.dishes = now;
        writeSessionCache({ dishes: payload.dishes });
      }
      if (Array.isArray(payload.categories)) {
        dataRef.current.categories = payload.categories;
        setCategoriesState(payload.categories);
        setCategoriesLoaded(true);
        lastFetchedRef.current.categories = now;
        writeSessionCache({ categories: payload.categories });
      }
      if (Array.isArray(payload.tables)) {
        dataRef.current.tables = payload.tables;
        setTablesState(payload.tables);
        setTablesLoaded(true);
        lastFetchedRef.current.tables = now;
        writeSessionCache({ tables: payload.tables });
      }
    },
    []
  );

  const clearCache = useCallback(() => {
    dataRef.current = {
      dishes: [],
      categories: [],
      tables: [],
      stocks: [],
      bulkOrders: [],
      customers: [],
      expenses: [],
    };
    setDishesState([]);
    setDishesLoaded(false);
    setCategoriesState([]);
    setCategoriesLoaded(false);
    setTablesState([]);
    setTablesLoaded(false);
    setStocksState([]);
    setStocksLoaded(false);
    setBulkOrdersState([]);
    setBulkOrdersLoaded(false);
    setCustomersState([]);
    setCustomersLoaded(false);
    setExpensesState([]);
    setExpensesLoaded(false);
    lastFetchedRef.current = {};
    inFlightRef.current = {};
    ordersCacheRef.current = {};
    statsCacheRef.current = {};
    reportCacheRef.current = {};
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem(CACHE_KEY);
      } catch {}
    }
  }, []);

  return (
    <AdminDataContext.Provider
      value={{
        dishes,
        dishesLoaded,
        categories,
        categoriesLoaded,
        tables,
        tablesLoaded,
        stocks,
        stocksLoaded,
        bulkOrders,
        bulkOrdersLoaded,
        customers,
        customersLoaded,
        expenses,
        expensesLoaded,
        setDishes,
        setCategories,
        setTables,
        setStocks,
        setBulkOrders,
        setCustomers,
        setExpenses,
        ensureDishes,
        ensureCategories,
        ensureTables,
        ensureStocks,
        ensureBulkOrders,
        ensureCustomers,
        ensureExpenses,
        getCachedOrders,
        fetchOrdersByDate,
        setCachedOrders,
        getCachedStats,
        fetchStats,
        getCachedReport,
        fetchReport,
        hydrateBootstrap,
        clearCache,
      }}
    >
      {children}
    </AdminDataContext.Provider>
  );
}

export function useAdminData(): AdminDataContextValue {
  const ctx = useContext(AdminDataContext);
  if (!ctx) {
    throw new Error('useAdminData must be used inside AdminDataProvider');
  }
  return ctx;
}
