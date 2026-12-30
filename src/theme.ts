export const colors = {
  background: '#0F172A',
  surface: '#1E293B',
  surfaceRaised: '#273449',
  border: '#334155',
  text: '#F8FAFC',
  textMuted: '#A3B1C6',
  blue: '#3B82F6',
  purple: '#8B5CF6',
  success: '#22C55E',
  danger: '#EF4444',
} as const;

export const accentGradient = [colors.blue, colors.purple] as const;

/** Tab-Icon- und Badge-Farbe, heller als `purple`, damit kleiner Text lesbar bleibt. */
export const accentText = '#A78BFA';
