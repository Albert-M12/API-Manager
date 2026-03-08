import { useAppStore } from '../store';
import { CATEGORIES } from '../types';
import { clsx } from 'clsx';

interface SidebarProps {
  onClose: () => void;
  onAddNew: () => void;
}

export default function Sidebar({ onClose, onAddNew }: SidebarProps) {
  const { currentCategory, setCurrentCategory } = useAppStore();

  return (
    <aside className="w-64 bg-secondary/30 border-r border-border flex flex-col">
      {/* Close Button (Mobile) */}
      <div className="flex items-center justify-end p-4 md:hidden">
        <button
          onClick={onClose}
          className="p-2 hover:bg-secondary rounded-lg"
          aria-label="Close sidebar"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        <button
          onClick={() => setCurrentCategory('all')}
          className={clsx(
            'w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors',
            currentCategory === 'all'
              ? 'bg-primary text-primary-foreground'
              : 'hover:bg-secondary'
          )}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          <span className="font-medium">All Keys</span>
        </button>

        <div className="pt-4 pb-2">
          <p className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Categories
          </p>
        </div>

        {Object.entries(CATEGORIES).map(([key, { name, icon }]) => (
          <button
            key={key}
            onClick={() => setCurrentCategory(key as any)}
            className={clsx(
              'w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors',
              currentCategory === key
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-secondary'
            )}
          >
            <span className="text-lg">{icon}</span>
            <span className="font-medium">{name}</span>
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-border">
        <button
          onClick={onAddNew}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span>New Key</span>
        </button>
      </div>
    </aside>
  );
}
