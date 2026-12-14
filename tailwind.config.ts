import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}', './hooks/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#F5F0E6',
        parchment: '#E8D9B8',
        mountain: { DEFAULT: '#829A91', dark: '#5F7A70' },
        jade: '#B8CCC2',
        wood: { DEFAULT: '#78634B', dark: '#5A4936' },
        gold: { DEFAULT: '#C6A66B', dark: '#A98C52' },
        cinnabar: '#B5523B',
      },
      fontFamily: {
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        paper: '0 10px 28px -14px rgba(120, 99, 75, 0.28)',
      },
    },
  },
  plugins: [],
};

export default config;
