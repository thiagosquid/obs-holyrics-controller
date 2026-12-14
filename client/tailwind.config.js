/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ohc: {
          canvas: '#0F172A',
          surface: '#1E293B',
          surface2: '#334155',
          border: '#475569',
          text: '#F1F5F9',
          muted: '#94A3B8',
          primary: { DEFAULT: '#075985', fg: '#FFFFFF' },
          slides: { DEFAULT: '#0284C7', strong: '#0369A1' },
          lyrics: { DEFAULT: '#059669', strong: '#047857' },
          bible: { DEFAULT: '#D97706', strong: '#B45309' },
          danger: { DEFAULT: '#DC2626', bg: '#7F1D1D', fg: '#FEE2E2', text: '#F87171' },
          success: { DEFAULT: '#16A34A', bg: '#14532D', fg: '#DCFCE7', text: '#4ADE80' },
          warn: { DEFAULT: '#D97706', bg: '#78350F', fg: '#FEF3C7' },
        },
      },
    },
  },
  plugins: [],
};
