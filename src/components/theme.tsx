import { createContext, useContext } from 'react'

export const ThemeContext = createContext<{ dark: boolean }>({ dark: false })
export const useDark = () => useContext(ThemeContext).dark

export interface Palette {
  bg: string; node: string; nodeStroke: string; text: string; edge: string; pill: string
  startFill: string; startStroke: string; newFill: string; newStroke: string
  hiFill: string; hiStroke: string; activeFill: string; activeStroke: string
}

/** Okabe–Ito based, colour-blind safe; shape/dash/width carry the same information. */
export const palettes: Record<'light' | 'dark', Palette> = {
  light: {
    bg: '#ffffff', node: '#ffffff', nodeStroke: '#334155', text: '#0f172a', edge: '#64748b', pill: '#f8fafc',
    startFill: '#dbeafe', startStroke: '#0072B2', newFill: '#fff1cc', newStroke: '#B87500',
    hiFill: '#ffe3d1', hiStroke: '#D55E00', activeFill: '#c8f0df', activeStroke: '#008060',
  },
  dark: {
    bg: '#0f172a', node: '#1e293b', nodeStroke: '#94a3b8', text: '#f1f5f9', edge: '#94a3b8', pill: '#0f172a',
    startFill: '#0c2d4a', startStroke: '#56B4E9', newFill: '#3b2d08', newStroke: '#F0B429',
    hiFill: '#4a2410', hiStroke: '#F28E5C', activeFill: '#0b3b2e', activeStroke: '#3DDBA8',
  },
}
