import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type Palette = {
  mode: 'light' | 'dark';
  bg: string;
  card: string;
  cardBorder: string;
  text: string;
  textSub: string;
  accent: string;
  bar: string;
  barTrack: string;
  onAccent: string;
  checkBorder: string;
  tabBg: string;
  gradient: [string, string, string];
  glass: string;
  glassBorder: string;
  soft: string;
  display: string; // culoarea titlului și a cifrelor mari
  check: string; // fundalul bifei
  onCheck: string; // culoarea semnului ✓
  tabActive: string; // fundalul tabului activ
  glow: string; // lumina din spatele mascotei
};

/** Fonturile din model: subțire și îngust pentru cifre, sans pentru text. */
export const fonts = {
  display: 'Oswald_300Light',
  body: 'Montserrat_500Medium',
  bold: 'Montserrat_700Bold',
};

const light: Palette = {
  mode: 'light',
  bg: '#D6EEF3',
  card: 'rgba(255,255,255,0.58)',
  cardBorder: 'rgba(255,255,255,0.92)',
  text: '#103B43',
  textSub: '#3F6F75',
  accent: '#218492',
  bar: '#218492',
  barTrack: '#AACDD5',
  onAccent: '#FFFFFF',
  checkBorder: '#6C9CA1',
  tabBg: 'rgba(255,255,255,0.7)',
  gradient: ['#D9F0F5', '#BDE2EA', '#F6D2E1'],
  glass: 'rgba(255,255,255,0.55)',
  glassBorder: 'rgba(255,255,255,0.9)',
  soft: '#F6D3DD',
  display: '#1B6B78',
  check: '#88D8DE',
  onCheck: '#0F4A55',
  tabActive: 'rgba(160,210,230,0.55)',
  glow: 'rgba(255,255,255,0.85)',
};

const dark: Palette = {
  mode: 'dark',
  bg: '#0A2427',
  card: 'rgba(255,255,255,0.07)',
  cardBorder: 'rgba(255,255,255,0.14)',
  text: '#EAF4F2',
  textSub: '#A9C9CB',
  accent: '#F4A6C0',
  bar: '#F4A6C0',
  barTrack: 'rgba(255,255,255,0.14)',
  onAccent: '#3A1F2B',
  checkBorder: '#8FB0B3',
  tabBg: 'rgba(20,52,58,0.85)',
  gradient: ['#0F4044', '#0A2427', '#7A3552'],
  glass: 'rgba(255,255,255,0.07)',
  glassBorder: 'rgba(255,255,255,0.14)',
  soft: '#3A2F45',
  display: '#F4A6C0',
  check: '#F4A6C0',
  onCheck: '#3A1F2B',
  tabActive: 'rgba(244,166,192,0.28)',
  glow: 'rgba(130,225,225,0.32)',
};

type Ctx = { colors: Palette; toggle: () => void };
const ThemeCtx = createContext<Ctx>({ colors: light, toggle: () => {} });

/** Pornește pe Light (ca în model); butonul ☀️/🌙 o schimbă. */
export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  const value = useMemo<Ctx>(
    () => ({
      colors: mode === 'light' ? light : dark,
      toggle: () => setMode((m) => (m === 'light' ? 'dark' : 'light')),
    }),
    [mode],
  );
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export const useAppTheme = () => useContext(ThemeCtx);
