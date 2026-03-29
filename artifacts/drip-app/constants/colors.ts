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
  return Colors.steel;
}

export function getTierLabel(score: number): string {
  if (score >= 9) return 'ICONIC';
  if (score >= 7) return 'FIRE';
  if (score >= 5) return 'DECENT';
  return 'NEEDS WORK';
}

export default Colors;
