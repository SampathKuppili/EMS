import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = 'ems_theme_mode';

const getSystemTheme = (): ResolvedTheme => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
};

const resolveThemeMode = (mode: ThemeMode): ResolvedTheme => {
  if (mode === 'system') {
    return getSystemTheme();
  }
  return mode;
};

const applyDOMTheme = (active: ResolvedTheme) => {
  const root = document.documentElement;
  if (active === 'dark') {
    root.classList.add('dark');
    root.setAttribute('data-theme', 'dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.setAttribute('data-theme', 'light');
    root.style.colorScheme = 'light';
  }
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        return saved;
      }
    }
    return 'system';
  });

  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark') return 'dark';
      if (saved === 'light') return 'light';
      return getSystemTheme();
    }
    return 'light';
  });

  const isMountedRef = useRef(false);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Apply theme with smooth transformation animation
  const updateTheme = (newTheme: ThemeMode, nextResolved: ResolvedTheme, animate = true) => {
    const root = document.documentElement;
    const willChangeResolved = nextResolved !== resolvedTheme;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Save to storage
    localStorage.setItem(THEME_STORAGE_KEY, newTheme);

    // If resolved appearance doesn't change, or reduced motion, or initial mount: update without full animation
    if (!willChangeResolved || prefersReducedMotion || !animate) {
      setThemeState(newTheme);
      setResolvedTheme(nextResolved);
      applyDOMTheme(nextResolved);
      return;
    }

    // Modern View Transitions API for hardware-accelerated cross-fade (Chrome 111+, Edge 111+, Safari 18+)
    if (typeof document !== 'undefined' && 'startViewTransition' in document) {
      (document as any).startViewTransition(() => {
        flushSync(() => {
          setThemeState(newTheme);
          setResolvedTheme(nextResolved);
          applyDOMTheme(nextResolved);
        });
      });
    } else {
      // CSS fallback transition for browsers without View Transitions
      root.classList.add('theme-transitioning');
      setThemeState(newTheme);
      setResolvedTheme(nextResolved);
      applyDOMTheme(nextResolved);

      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
      transitionTimerRef.current = setTimeout(() => {
        root.classList.remove('theme-transitioning');
      }, 400);
    }
  };

  const setTheme = (newTheme: ThemeMode) => {
    if (newTheme === theme) return;
    const nextResolved = resolveThemeMode(newTheme);
    updateTheme(newTheme, nextResolved, true);
  };

  useEffect(() => {
    // Initial mount: ensure DOM matches resolved theme without animation
    if (!isMountedRef.current) {
      applyDOMTheme(resolvedTheme);
      isMountedRef.current = true;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') {
        const nextResolved: ResolvedTheme = mediaQuery.matches ? 'dark' : 'light';
        updateTheme('system', nextResolved, true);
      }
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY) {
        const storedTheme = (e.newValue as ThemeMode) || 'system';
        if (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system') {
          const nextResolved = resolveThemeMode(storedTheme);
          updateTheme(storedTheme, nextResolved, true);
        }
      }
    };

    mediaQuery.addEventListener('change', handleSystemChange);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      mediaQuery.removeEventListener('change', handleSystemChange);
      window.removeEventListener('storage', handleStorageChange);
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, [theme, resolvedTheme]);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
