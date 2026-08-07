import type { Config } from 'tailwindcss'

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#e9f8ff', 100: '#c9edff', 500: '#11a8e5', 600: '#0795d2', 700: '#0879af' },
        surface: { light: '#f5f8ff', dark: '#101724' },
        ink: { light: '#27323c', dark: '#f1f6fb' },
        learn: '#18a8df',
        mastered: '#31b34a',
        progress: '#e8911c',
      },
    },
  },
} satisfies Config
