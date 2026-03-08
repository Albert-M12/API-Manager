import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { X, RefreshCw } from 'lucide-react';
import { clsx } from 'clsx';
import { CATEGORY_OPTIONS, DEFAULT_PROVIDERS, ApiKeyFormData, Category } from '../types';

interface KeyFormProps {
  onClose: () => void;
  editId?: string;
}

export default function KeyForm({ onClose, editId }: KeyFormProps) {
  const [formData, setFormData] = useState<ApiKeyFormData>({
    name: '',
    provider: 'OpenAI',
    category: 'llm_api',
    api_key: '',
    base_url: '',
    models: [],
    tags: [],
    notes: '',
    usage_target: '',
  });
  const [loading, setLoading] = useState(false);
  const [modelInput, setModelInput] = useState('');
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    if (editId) {
      loadKeyData();
    }
  }, [editId]);

  const loadKeyData = async () => {
    try {
      const keyData = await invoke<any>('get_key_by_id', { id: editId });
      // Parse encrypted key and decrypt (for display)
      setFormData({
        name: keyData.name,
        provider: keyData.provider,
        category: keyData.category,
        api_key: '', // Don't auto-fill for security
        base_url: keyData.base_url || '',
        models: keyData.models ? JSON.parse(keyData.models) : [],
        tags: keyData.tags ? JSON.parse(keyData.tags) : [],
        notes: keyData.notes || '',
        usage_target: keyData.usage_target || '',
      });
    } catch (error) {
      console.error('Failed to load key data:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editId) {
        await invoke('update_key', {
          update: {
            id: editId,
            ...formData,
          },
        });
      } else {
        await invoke('create_key', { input: formData });
      }
      onClose();
    } catch (error) {
      console.error('Failed to save key:', error);
      alert('Failed to save key: ' + String(error));
    } finally {
      setLoading(false);
    }
  };

  const generateRandomKey = async () => {
    const encrypted = await invoke<any>('encrypt_text', { text: 'temp-random-key' });
    setFormData({ ...formData, api_key: 'sk-' + Math.random().toString(36).substring(2, 15) });
  };

  const addModel = () => {
    if (modelInput.trim()) {
      setFormData({
        ...formData,
        models: [...(formData.models || []), modelInput.trim()],
      });
      setModelInput('');
    }
  };

  const removeModel = (index: number) => {
    setFormData({
      ...formData,
      models: formData.models?.filter((_, i) => i !== index),
    });
  };

  const addTag = () => {
    if (tagInput.trim()) {
      setFormData({
        ...formData,
        tags: [...(formData.tags || []), tagInput.trim()],
      });
      setTagInput('');
    }
  };

  const removeTag = (index: number) => {
    setFormData({
      ...formData,
      tags: formData.tags?.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-card border border-border rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="text-xl font-semibold text-card-foreground">
            {editId ? 'Edit API Key' : 'Add New API Key'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-secondary rounded-lg transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Name */}
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium text-card-foreground">
              Name *
            </label>
            <input
              id="name"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., OpenAI Production"
              className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              required
            />
          </div>

          {/* Provider */}
          <div className="space-y-2">
            <label htmlFor="provider" className="text-sm font-medium text-card-foreground">
              Provider *
            </label>
            <div className="relative">
              <input
                id="provider"
                type="text"
                value={formData.provider}
                onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
                list="providers"
                placeholder="e.g., OpenAI, Anthropic"
                className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                required
              />
              <datalist id="providers">
                {DEFAULT_PROVIDERS.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Category */}
          <div className="space-y-2">
            <label htmlFor="category" className="text-sm font-medium text-card-foreground">
              Category *
            </label>
            <select
              id="category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value as Category })}
              className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              required
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.icon} {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* API Key */}
          <div className="space-y-2">
            <label htmlFor="api_key" className="text-sm font-medium text-card-foreground">
              API Key *
            </label>
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <input
                  id="api_key"
                  type="text"
                  value={formData.api_key}
                  onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
                  placeholder="Enter or generate API key..."
                  className="w-full px-4 py-2 pr-24 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={generateRandomKey}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-secondary rounded transition-colors"
                  title="Generate random key (testing only)"
                >
                  <RefreshCw className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
            </div>
          </div>

          {/* Base URL */}
          <div className="space-y-2">
            <label htmlFor="base_url" className="text-sm font-medium text-card-foreground">
              Base URL
            </label>
            <input
              id="base_url"
              type="url"
              value={formData.base_url}
              onChange={(e) => setFormData({ ...formData, base_url: e.target.value })}
              placeholder="https://api.example.com/v1"
              className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
          </div>

          {/* Models */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-card-foreground">Models</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={modelInput}
                onChange={(e) => setModelInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addModel())}
                placeholder="e.g., gpt-4"
                className="flex-1 px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
              <button
                type="button"
                onClick={addModel}
                className="px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:opacity-90 transition-opacity"
              >
                Add
              </button>
            </div>
            {formData.models && formData.models.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.models.map((model, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-secondary text-secondary-foreground rounded-full flex items-center gap-2"
                  >
                    {model}
                    <button
                      type="button"
                      onClick={() => removeModel(index)}
                      className="hover:text-destructive transition-colors"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-card-foreground">Tags</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                placeholder="e.g., production"
                className="flex-1 px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
              <button
                type="button"
                onClick={addTag}
                className="px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:opacity-90 transition-opacity"
              >
                Add
              </button>
            </div>
            {formData.tags && formData.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-secondary text-secondary-foreground rounded-full flex items-center gap-2"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => removeTag(index)}
                      className="hover:text-destructive transition-colors"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Usage Target */}
          <div className="space-y-2">
            <label htmlFor="usage_target" className="text-sm font-medium text-card-foreground">
              Usage Target
            </label>
            <input
              id="usage_target"
              type="text"
              value={formData.usage_target}
              onChange={(e) => setFormData({ ...formData, usage_target: e.target.value })}
              placeholder="e.g., For Claude Code"
              className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <label htmlFor="notes" className="text-sm font-medium text-card-foreground">
              Notes
            </label>
            <textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Additional notes..."
              rows={3}
              className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-foreground hover:bg-secondary rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Saving...' : editId ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
