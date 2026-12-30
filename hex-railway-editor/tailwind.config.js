/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        rail: {
          ink: '#172033',
          teal: '#0f766e',
          mint: '#ccfbf1',
          paper: '#f8fafc',
        },
      },
      boxShadow: {
        panel: '0 12px 35px rgba(15, 23, 42, 0.10)',
      },
    },
  },
  plugins: [],
};
