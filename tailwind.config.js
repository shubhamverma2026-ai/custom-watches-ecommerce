/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          burgundy: '#7A1C1C',
          'burgundy-dark': '#5D1414',
          'burgundy-light': '#962B2B',
          cream: '#F7F3EA',
          blush: '#FDE8EB',
          'blush-soft': '#FFF6F7',
          charcoal: '#1A1A1A',
          ink: '#111111',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        frame: '0 10px 25px -5px rgba(0, 0, 0, 0.16), 0 4px 10px -4px rgba(0, 0, 0, 0.1)',
        editorial: '0 4px 20px rgba(17, 17, 17, 0.06)',
      },
    },
  },
  plugins: [],
};
