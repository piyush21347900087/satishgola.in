/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
      },
      colors: {
        midnight: '#020512',
        navy: '#050B2E',
        cobalt: {
          DEFAULT: '#1137F8',
          bright: '#1B3BF5',
          soft: '#4B6BF8',
          ice: '#DCE6FF',
        },
        slateink: '#5C647A',
      },
      boxShadow: {
        glow: '0 20px 50px -15px rgba(17, 55, 248, 0.28)',
        editorial: '0 18px 45px -16px rgba(5, 11, 46, 0.14)',
      },
    },
  },
  plugins: [],
};
