import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Category, SearchFilters, SortOption, SortDirection } from './types';

interface AppState {
  // UI State
  sidebarOpen: boolean;
  theme: 'dark' | 'light';
  isLocked: boolean;
  autoLockMinutes: number;
  clipboardClearSeconds: number;

  // Navigation State
  currentCategory: Category | 'all';
  searchFilters: SearchFilters;
  sortBy: SortOption;
  sortDirection: SortDirection;

  // Actions
  setSidebarOpen: (open: boolean) => void;
  setTheme: (theme: 'dark' | 'light') => void;
  setLocked: (locked: boolean) => void;
  setAutoLockMinutes: (minutes: number) => void;
  setClipboardClearSeconds: (seconds: number) => void;
  setCurrentCategory: (category: Category | 'all') => void;
  setSearchFilters: (filters: SearchFilters) => void;
  setSortBy: (sortBy: SortOption) => void;
  setSortDirection: (direction: SortDirection) => void;
  lock: () => void;
  unlock: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial State
      sidebarOpen: true,
      theme: 'dark',
      isLocked: true,
      autoLockMinutes: 15,
      clipboardClearSeconds: 30,

      currentCategory: 'all',
      searchFilters: {},
      sortBy: 'sort_order',
      sortDirection: 'asc',

      // Actions
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      setTheme: (theme) => set({ theme }),
      setLocked: (locked) => set({ isLocked: locked }),
      setAutoLockMinutes: (minutes) => set({ autoLockMinutes: minutes }),
      setClipboardClearSeconds: (seconds) => set({ clipboardClearSeconds: seconds }),
      setCurrentCategory: (category) => set({ currentCategory: category }),
      setSearchFilters: (filters) => set({ searchFilters: filters }),
      setSortBy: (sortBy) => set({ sortBy }),
      setSortDirection: (direction) => set({ sortDirection: direction }),

      lock: () => set({ isLocked: true }),
      unlock: () => set({ isLocked: false }),
    }),
    {
      name: 'app-storage',
      partialize: (state) => ({
        theme: state.theme,
        autoLockMinutes: state.autoLockMinutes,
        clipboardClearSeconds: state.clipboardClearSeconds,
      }),
    }
  )
);
