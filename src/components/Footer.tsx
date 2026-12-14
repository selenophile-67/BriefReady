import { ClipboardCheck, Moon, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';

interface FooterProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function Footer({ theme, onToggleTheme }: FooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-white py-10 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-slate-100">
            <ClipboardCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span>BriefReady</span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Turn vague requests into clear project plans. Clarify before you commit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-400">
          <Link to="/" className="hover:text-slate-950 dark:hover:text-white transition-colors">
            Home
          </Link>
          <Link to="/create" className="hover:text-slate-950 dark:hover:text-white transition-colors">
            Create Brief
          </Link>
          <Link to="/briefs" className="hover:text-slate-950 dark:hover:text-white transition-colors">
            My Briefs
          </Link>
          <Link to="/about" className="hover:text-slate-950 dark:hover:text-white transition-colors">
            About
          </Link>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 cursor-pointer dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
