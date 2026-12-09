/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        obsidian: '#07070b',
        charcoal: '#111118',
        surface: '#161621',
        accent: {
          DEFAULT: '#9333ea',
          glow: '#a855f7',
          soft: '#c084fc',
        },
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(147, 51, 234, 0.45)',
      },
    },
  },
  plugins: [],
};
