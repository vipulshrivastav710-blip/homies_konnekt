/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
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
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'Cabinet Grotesk', 'system-ui', 'sans-serif'],
        script: ['Playfair Display', 'Georgia', 'serif'],
      },
      boxShadow: {
        'glow-mint': '0 0 25px -5px rgba(52, 211, 153, 0.3)',
        'glow-chocolate': '0 0 35px -5px rgba(217, 107, 50, 0.25)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
      },
      backdropBlur: {
        xs: '2px',
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 4s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        }
      }
    },
  },
  plugins: [],
}
