import { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { useAppStore } from '../store';
import { ApiKey } from '../types';
import KeyCard from './KeyCard';

interface KeyListProps {
  searchQuery: string;
}

export default function KeyList({ searchQuery }: KeyListProps) {
  const { currentCategory } = useAppStore();
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadKeys();
  }, [currentCategory]);

  const loadKeys = async () => {
    try {
      setLoading(true);
      const allKeys = await invoke<ApiKey[]>('get_keys');

      // Filter by category
      let filtered = allKeys;
      if (currentCategory !== 'all') {
        filtered = allKeys.filter((k) => k.category === currentCategory);
      }

      // Filter by search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        filtered = filtered.filter(
          (k) =>
            k.name.toLowerCase().includes(query) ||
            k.provider.toLowerCase().includes(query) ||
            k.usage_target?.toLowerCase().includes(query) ||
            k.tags?.some((t) => t.toLowerCase().includes(query))
        );
      }

      // Only show active keys
      filtered = filtered.filter((k) => k.is_active);

      setKeys(filtered);
    } catch (error) {
      console.error('Failed to load keys:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadKeys();
  }, [searchQuery, currentCategory]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (keys.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
        <svg className="w-16 h-16 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
        </svg>
        <p className="text-lg font-medium">No keys found</p>
        <p className="text-sm mt-1">
          {searchQuery
            ? 'Try adjusting your search'
            : 'Add your first API key to get started'}
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
      {keys.map((key) => (
        <KeyCard key={key.id} keyData={key} onUpdate={loadKeys} />
      ))}
    </div>
  );
}
