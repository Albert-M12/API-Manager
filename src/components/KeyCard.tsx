import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Clipboard, Eye, EyeOff, Edit, Trash2, Link } from 'lucide-react';
import { clsx } from 'clsx';
import { CATEGORIES } from '../types';
import { ApiKey, EncryptedData } from '../types';

interface KeyCardProps {
  keyData: ApiKey;
  onUpdate: () => void;
}

export default function KeyCard({ keyData, onUpdate }: KeyCardProps) {
  const [showKey, setShowKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleCopyKey = async () => {
    try {
      const decrypted = await invoke<string>('copy_key', { id: keyData.id });
      await navigator.clipboard.writeText(decrypted);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      console.error('Failed to copy key:', error);
    }
  };

  const handleCopyUrl = async () => {
    if (keyData.base_url) {
      await navigator.clipboard.writeText(keyData.base_url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1500);
    }
  };

  const handleToggleKey = () => {
    setShowKey(true);
    setTimeout(() => setShowKey(false), 10000); // Auto-hide after 10 seconds
  };

  const maskApiKey = (key: string) => {
    if (key.length <= 8) return '*'.repeat(key.length);
    const prefix = key.slice(0, 4);
    const suffix = key.slice(-4);
    return `${prefix}${'*'.repeat(Math.min(8, key.length - 8))}${suffix}`;
  };

  const categoryInfo = CATEGORIES[keyData.category as keyof typeof CATEGORIES];

  return (
    <div className="group bg-card border border-border rounded-lg p-4 hover:border-primary/50 transition-all hover:shadow-lg">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{categoryInfo?.icon || '🔑'}</span>
          <div>
            <h3 className="font-semibold text-card-foreground">{keyData.name}</h3>
            <p className="text-sm text-muted-foreground">{keyData.provider}</p>
          </div>
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={handleCopyKey}
            className="p-2 hover:bg-secondary rounded transition-colors"
            aria-label="Copy key"
            title="Copy API Key"
          >
            {copied ? (
              <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <Clipboard className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* API Key Display */}
      <div className="bg-muted/30 rounded-lg p-3 mb-3">
        <div className="flex items-center justify-between gap-2">
          <code className="flex-1 font-mono text-sm truncate">
            {showKey ? (
              <span className="text-foreground">sk-****...****</span>
            ) : (
              <span className="text-muted-foreground">{maskApiKey(keyData.api_key_enc)}</span>
            )}
          </code>
          <button
            onClick={handleToggleKey}
            className="p-1 hover:bg-secondary rounded transition-colors"
            aria-label={showKey ? 'Hide key' : 'Show key'}
          >
            {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Base URL */}
      {keyData.base_url && (
        <div className="flex items-center gap-2 mb-3 text-sm text-muted-foreground">
          <Link className="w-4 h-4 shrink-0" />
          <code className="flex-1 truncate">{keyData.base_url}</code>
          <button
            onClick={handleCopyUrl}
            className="p-1 hover:bg-secondary rounded transition-colors shrink-0"
            aria-label="Copy URL"
          >
            {copiedUrl ? (
              <svg className="w-3 h-3 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <Clipboard className="w-3 h-3" />
            )}
          </button>
        </div>
      )}

      {/* Tags */}
      {keyData.tags && keyData.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {keyData.tags.map((tag, index) => (
            <span
              key={index}
              className="px-2 py-0.5 text-xs bg-secondary text-secondary-foreground rounded-full"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer */}
      {keyData.usage_target && (
        <div className="text-xs text-muted-foreground">
          <span className="font-medium">Usage:</span> {keyData.usage_target}
        </div>
      )}
    </div>
  );
}
