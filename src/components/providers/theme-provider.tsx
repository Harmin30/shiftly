"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

interface ThemeContextValue {
  theme: string;
  resolvedTheme: string;
  setTheme: (theme: string) => void;
  forcedTheme: string | undefined;
  themes: string[];
  systemTheme: string | undefined;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  resolvedTheme: "light",
  setTheme: () => {},
  forcedTheme: "light",
  themes: ["light", "dark"],
  systemTheme: undefined,
});

// Drop-in replacement for next-themes useTheme — no script injection
export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

export interface ThemeProviderProps {
  children: ReactNode;
  forcedTheme?: string;
  defaultTheme?: string;
  attribute?: string;
  enableSystem?: boolean;
  enableColorScheme?: boolean;
  disableTransitionOnChange?: boolean;
  storageKey?: string;
  themes?: string[];
}

// Shiftly is forced to light mode — no script tag, no hydration mismatch.
export function ThemeProvider({ children, forcedTheme = "light" }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<string>(forcedTheme);

  const setTheme = useCallback((value: string) => {
    if (!forcedTheme) {
      setThemeState(value);
    }
  }, [forcedTheme]);

  return (
    <ThemeContext.Provider
      value={{
        theme: forcedTheme ?? theme,
        resolvedTheme: forcedTheme ?? theme,
        setTheme,
        forcedTheme,
        themes: ["light", "dark"],
        systemTheme: undefined,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
