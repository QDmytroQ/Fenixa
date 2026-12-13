import type { Config } from 'tailwindcss'

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eff9ff',
          100: '#dff2ff',
          200: '#b8e6ff',
          300: '#78d2ff',
          400: '#38bdf8',
          500: '#11a8e5',
          600: '#0795d2',
          700: '#0879af',
          800: '#0b628d',
          900: '#0f5274',
          950: '#0a344d',
        },
        learn: 'var(--color-learn)',
        mastered: 'var(--color-mastered)',
        progress: 'var(--color-progress)',
      },
    },
  },
} satisfies Config
