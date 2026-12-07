'use client';

import { useState, useEffect, useCallback } from 'react';
import { getToken } from '@/lib/auth';
import {
  loadStoreSettings,
  fetchStoreSettingsFromDB,
  saveStoreSettingsToDB,
  type StoreSettings,
} from '@/lib/settings';

export function useStoreSettings() {
  const [settings, setSettings] = useState<StoreSettings>(() => loadStoreSettings());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSettings(loadStoreSettings());
    let active = true;
    fetchStoreSettingsFromDB().then((fresh) => {
      if (active) setSettings(fresh);
    });
    return () => {
      active = false;
    };
  }, []);

  const savePartial = useCallback(async (patch: Partial<StoreSettings>): Promise<StoreSettings | null> => {
    const token = getToken();
    if (!token) {
      setError('Session expired. Please sign in again.');
      return null;
    }
    setError('');
    setSaving(true);
    try {
      const latest = loadStoreSettings();
      const merged: StoreSettings = { ...latest, ...patch };
      const res = await saveStoreSettingsToDB(token, merged);
      setSettings(res);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      return res;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save settings';
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  return {
    settings,
    setSettings,
    saving,
    error,
    setError,
    saved,
    savePartial,
  };
}
