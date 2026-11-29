import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme, type ThemeMode } from '../context/ThemeContext';

export const ThemeToggle: React.FC = () => {
  const { theme, resolvedTheme, setTheme } = useTheme();

  const themes: Array<{
    mode: ThemeMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { mode: 'light', label: 'Light', icon: Sun },
    { mode: 'dark', label: 'Dark', icon: Moon },
    { mode: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      className="inline-flex items-center p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs backdrop-blur-xs transition-colors duration-300"
    >
      {themes.map(({ mode, label, icon: Icon }) => {
        const isSelected = theme === mode;
        return (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => setTheme(mode)}
            aria-label={`${label} mode${mode === 'system' ? ` (currently ${resolvedTheme})` : ''}`}
            title={`${label} mode${mode === 'system' ? ` (currently ${resolvedTheme})` : ''}`}
            className={`group relative flex items-center justify-center w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              isSelected
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs scale-100'
                : 'text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 scale-95 hover:scale-100'
            }`}
          >
            <Icon
              className={`w-4 h-4 transition-transform duration-300 ease-out ${
                isSelected
                  ? mode === 'light'
                    ? 'text-amber-500 scale-110 rotate-0'
                    : mode === 'dark'
                    ? 'text-indigo-400 scale-110 -rotate-12'
                    : 'text-indigo-600 dark:text-indigo-400 scale-110'
                  : 'group-hover:scale-105'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
};
