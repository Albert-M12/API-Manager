import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Lock, Eye, EyeOff } from 'lucide-react';
import { clsx } from 'clsx';

interface UnlockScreenProps {
  onUnlock: () => void;
}

export default function UnlockScreen({ onUnlock }: UnlockScreenProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSetup, setIsSetup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    checkVaultSetup();
  }, []);

  const checkVaultSetup = async () => {
    try {
      const setup = await invoke<boolean>('is_vault_setup');
      setIsSetup(!setup);
    } catch (e) {
      console.error('Failed to check vault setup:', e);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isSetup) {
        // Setup master password
        await invoke('setup_master_password', { password });
      } else {
        // Unlock vault
        const success = await invoke<boolean>('unlock_vault', { password });
        if (!success) {
          setError('Invalid password');
          return;
        }
      }
      onUnlock();
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center h-screen bg-background">
      <div className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">
            {isSetup ? 'Setup Master Password' : 'Unlock Vault'}
          </h1>
          <p className="text-muted-foreground mt-2">
            {isSetup
              ? 'Create a strong password to protect your API keys'
              : 'Enter your master password to access your API keys'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium text-foreground">
              Master Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password..."
                className={clsx(
                  'w-full px-4 py-3 pr-12 bg-background border border-border',
                  'rounded-lg text-foreground placeholder:text-muted-foreground',
                  'focus:outline-none focus:ring-2 focus:ring-primary/50',
                  'transition-all'
                )}
                required
                minLength={8}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}
            {isSetup && password.length > 0 && password.length < 8 && (
              <p className="text-sm text-muted-foreground">
                Password must be at least 8 characters
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || password.length < 8}
            className={clsx(
              'w-full py-3 px-4 bg-primary text-primary-foreground',
              'rounded-lg font-medium hover:opacity-90',
              'focus:outline-none focus:ring-2 focus:ring-primary/50',
              'transition-all disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          >
            {loading ? 'Processing...' : isSetup ? 'Setup Vault' : 'Unlock'}
          </button>
        </form>
      </div>
    </div>
  );
}
