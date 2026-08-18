/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#1a5276',
        'primary-light': '#2980b9',
        'primary-dark': '#0e3a56',
        accent: '#e8a317',
        surface: '#f0f4f8',
        card: '#ffffff',
        success: '#27ae60',
        danger: '#e74c3c',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
