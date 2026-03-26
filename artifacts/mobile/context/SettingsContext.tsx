import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface Person {
  id: string;
  name: string;
  type: "person" | "business";
  initialSavings: number;
  color: string;
}

export interface Categories {
  expense: string[];
  income: string[];
  saving: string[];
}

export interface AppSettings {
  essentialsPct: number;
  lifestylePct: number;
  investmentPct: number;
  goalAmount: number;
  currency: string;
  persons: Person[];
  monthlyIncome: number;
  appName: string;
  location: string;
  notificationsEnabled: boolean;
  categories: Categories;
}

const DEFAULT_CATEGORIES: Categories = {
  expense: ["Rent", "Electricity", "Groceries", "Fruit/Diet", "Household", "Petrol", "EMI", "Travel", "Café", "Fun", "Shopping", "Other"],
  income: ["Salary", "Studio Income", "Passive Income", "Other"],
  saving: ["SIP", "Gold", "Emergency Fund", "Other"],
};

const DEFAULT_SETTINGS: AppSettings = {
  essentialsPct: 55,
  lifestylePct: 25,
  investmentPct: 10,
  goalAmount: 3000000,
  currency: "₹",
  monthlyIncome: 37600,
  appName: "Couple Wealth Builder",
  location: "Siolim, Goa",
  notificationsEnabled: true,
  categories: DEFAULT_CATEGORIES,
  persons: [
    { id: "khushi", name: "Khushi", type: "person", initialSavings: 38000, color: "#E91E8C" },
    { id: "mukund", name: "Mukund", type: "person", initialSavings: 5000, color: "#2196F3" },
  ],
};

const STORAGE_KEY = "@wealth_builder_settings";

interface SettingsContextType {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  addPerson: (person: Omit<Person, "id">) => Promise<void>;
  updatePerson: (id: string, patch: Partial<Person>) => Promise<void>;
  removePerson: (id: string) => Promise<void>;
  addCategory: (type: keyof Categories, name: string) => Promise<void>;
  removeCategory: (type: keyof Categories, name: string) => Promise<void>;
  resetSettings: () => Promise<void>;
  isLoaded: boolean;
}

const SettingsContext = createContext<SettingsContextType | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const saved = JSON.parse(raw);
          setSettings({
            ...DEFAULT_SETTINGS,
            ...saved,
            categories: {
              ...DEFAULT_CATEGORIES,
              ...(saved.categories || {}),
            },
          });
        } catch {}
      }
      setIsLoaded(true);
    });
  }, []);

  const persist = useCallback(async (next: AppSettings) => {
    setSettings(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    const next = { ...settings, ...patch };
    await persist(next);
  }, [settings, persist]);

  const addPerson = useCallback(async (person: Omit<Person, "id">) => {
    const id = `person_${Date.now()}`;
    await persist({ ...settings, persons: [...settings.persons, { ...person, id }] });
  }, [settings, persist]);

  const updatePerson = useCallback(async (id: string, patch: Partial<Person>) => {
    await persist({
      ...settings,
      persons: settings.persons.map((p) => p.id === id ? { ...p, ...patch } : p),
    });
  }, [settings, persist]);

  const removePerson = useCallback(async (id: string) => {
    await persist({ ...settings, persons: settings.persons.filter((p) => p.id !== id) });
  }, [settings, persist]);

  const addCategory = useCallback(async (type: keyof Categories, name: string) => {
    const trimmed = name.trim();
    if (!trimmed || settings.categories[type].includes(trimmed)) return;
    await persist({
      ...settings,
      categories: {
        ...settings.categories,
        [type]: [...settings.categories[type], trimmed],
      },
    });
  }, [settings, persist]);

  const removeCategory = useCallback(async (type: keyof Categories, name: string) => {
    await persist({
      ...settings,
      categories: {
        ...settings.categories,
        [type]: settings.categories[type].filter((c) => c !== name),
      },
    });
  }, [settings, persist]);

  const resetSettings = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  return (
    <SettingsContext.Provider value={{
      settings,
      updateSettings,
      addPerson,
      updatePerson,
      removePerson,
      addCategory,
      removeCategory,
      resetSettings,
      isLoaded,
    }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
