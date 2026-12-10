/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#101B2D',
        primary: '#2563EB',
        emergency: '#DC2626',
        warning: '#F59E0B',
        success: '#16A34A',
        surface: '#F5F7FA',
      },
    },
  },
  plugins: [],
};
