import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        chocolate: {
          50: '#FDF8F5',
          100: '#F7EDE6',
          200: '#EBD7CA',
          300: '#DAB8A4',
          400: '#B87E5D',
          500: '#8A4120',
          600: '#673017',
          700: '#4E2310',
          800: '#3D1B0B',
          900: '#2B1408',
          950: '#190A04',
        },
        mint: {
          50: '#F0FDF8',
          100: '#DCFCEE',
          200: '#BBF7DD',
          300: '#86EFC5',
          400: '#48DAA7',
          500: '#22C58B',
          600: '#16A371',
          700: '#15805B',
          800: '#16654A',
          900: '#14533D',
          950: '#062F22',
        },
        cream: {
          50: '#FFFEFC',
          100: '#FDFBF7',
          200: '#FBF5ED',
          300: '#F5EBE0',
          400: '#EBD8C4',
          500: '#DEBF9F',
          600: '#C79A73',
          700: '#9E7450',
          800: '#755437',
          900: '#523B27',
          950: '#2E2014',
        },
      },
    },
  },
  plugins: [],
}

export default config
