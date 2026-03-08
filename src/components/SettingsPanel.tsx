import { X, Lock } from 'lucide-react';
import { clsx } from 'clsx';
import { useAppStore } from '../store';

interface SettingsPanelProps {
  onClose: () => void;
}

export default function SettingsPanel({ onClose }: SettingsPanelProps) {
  const {
    theme,
    setTheme,
    autoLockMinutes,
    setAutoLockMinutes,
    clipboardClearSeconds,
    setClipboardClearSeconds,
    lock,
    setLocked,
  } = useAppStore();

  const handleLock = () => {
    lock();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-card border border-border rounded-lg shadow-xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="text-xl font-semibold text-card-foreground">Settings</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-secondary rounded-lg transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Settings */}
        <div className="p-6 space-y-6">
          {/* Theme */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-card-foreground">Appearance</h3>
            <div className="flex gap-2">
              <button
                onClick={() => setTheme('dark')}
                className={clsx(
                  'flex-1 px-4 py-2 rounded-lg border transition-all',
                  theme === 'dark'
                    ? 'bg-primary border-primary text-primary-foreground'
                    : 'bg-background border-border hover:border-primary/50'
                )}
              >
                Dark
              </button>
              <button
                onClick={() => setTheme('light')}
                className={clsx(
                  'flex-1 px-4 py-2 rounded-lg border transition-all',
                  theme === 'light'
                    ? 'bg-primary border-primary text-primary-foreground'
                    : 'bg-background border-border hover:border-primary/50'
                )}
              >
                Light
              </button>
            </div>
          </div>

          {/* Auto Lock */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-card-foreground">Security</h3>
            <div>
              <label htmlFor="auto-lock" className="text-sm text-muted-foreground">
                Auto-lock after (minutes)
              </label>
              <input
                id="auto-lock"
                type="number"
                min="1"
                max="120"
                value={autoLockMinutes}
                onChange={(e) => setAutoLockMinutes(Number(e.target.value))}
                className="w-full mt-2 px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
            </div>
            <div>
              <label htmlFor="clipboard-clear" className="text-sm text-muted-foreground">
                Clear clipboard after (seconds)
              </label>
              <input
                id="clipboard-clear"
                type="number"
                min="5"
                max="300"
                value={clipboardClearSeconds}
                onChange={(e) => setClipboardClearSeconds(Number(e.target.value))}
                className="w-full mt-2 px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
            </div>
          </div>

          {/* Lock Now */}
          <div className="pt-4 border-t border-border">
            <button
              onClick={handleLock}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-destructive text-destructive-foreground rounded-lg hover:opacity-90 transition-opacity"
            >
              <Lock className="w-5 h-5" />
              <span>Lock Vault Now</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
