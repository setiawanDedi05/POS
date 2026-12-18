import type { PropsWithChildren } from 'react';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { DEFAULT_PRIMARY } from '../domain/appTheme';
import { createStyles } from './styles';
import { createColors } from './theme';

type ThemeValue = {
  colors: ReturnType<typeof createColors>;
  ui: ReturnType<typeof createStyles>;
  setPrimary: (primary: string) => void;
};
const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
  const [primary, setColor] = useState(DEFAULT_PRIMARY);
  const setPrimary = useCallback((value: string) => setColor(createColors(value).primary), []);
  const value = useMemo(() => {
    const colors = createColors(primary);
    return { colors, ui: createStyles(colors), setPrimary };
  }, [primary, setPrimary]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) {
    throw new Error('Komponen harus berada di dalam ThemeProvider.');
  }
  return theme;
}
