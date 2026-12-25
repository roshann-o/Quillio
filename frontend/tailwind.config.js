/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F7F5F0',
        surface: '#FFFFFF',
        ink: '#191919',
        muted: '#777777',
        accent: {
          DEFAULT: '#7665D8',
          hover: '#6352C7',
          soft: '#EFECFC',
        },
        border: '#E9E6DF',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Playfair Display', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 2px 14px rgba(25, 25, 25, 0.04)',
        'card-hover': '0 14px 36px rgba(25, 25, 25, 0.08)',
        subtle: '0 1px 3px rgba(25, 25, 25, 0.04)',
      },
      borderRadius: {
        editorial: '18px',
      },
    },
  },
  plugins: [],
};
