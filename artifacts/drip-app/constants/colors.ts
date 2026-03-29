export const Colors = {
  black: '#000000',
  white: '#FFFFFF',
  accent: '#FFFFFF',
  accentSoft: '#E0E0E0',
  silver: '#A8A8A8',
  bronze: '#CD7F32',
  steel: '#4A4A4A',
  darkGray: '#1A1A1A',
  mediumGray: '#2A2A2A',
  lightGray: '#3A3A3A',
  textPrimary: '#FFFFFF',
  textSecondary: '#888888',
  textMuted: '#555555',
  border: '#333333',
  error: '#FF4444',
  success: '#44BB44',
  cardBg: '#111111',
  inputBg: '#0A0A0A',
};

export function getTierColor(score: number): string {
  if (score >= 9) return Colors.white;
  if (score >= 7) return Colors.silver;
  if (score >= 5) return Colors.bronze;
  if (score >= 3) return '#8B0000';
  return '#FF0000';
}

export function getTierLabel(score: number): string {
  if (score >= 9.5) return 'LEGENDARY';
  if (score >= 9) return 'ICONIC';
  if (score >= 8) return 'HEAT';
  if (score >= 7) return 'VALID';
  if (score >= 6) return 'MID';
  if (score >= 5) return 'BASIC';
  if (score >= 4) return 'WACK';
  if (score >= 3) return 'TRASH';
  return 'GARBAGE';
}

export default Colors;
