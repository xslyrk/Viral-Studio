/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        apple: {
          bg: '#000000',
          elevated: '#0f0f12',
          surface: '#18181c',
          border: 'rgba(255, 255, 255, 0.08)',
          'border-strong': 'rgba(255, 255, 255, 0.16)',
          text: '#f5f5f7',
          'text-secondary': '#86868b',
          'text-tertiary': '#6e6e73',
          blue: '#0A84FF',
          'blue-hover': '#409CFF',
          purple: '#BF5AF2',
          green: '#30D158',
          orange: '#FF9F0A',
          red: '#FF453A',
          yellow: '#FFD60A',
          teal: '#64D2FF',
          indigo: '#5E5CE6',
        }
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "'SF Pro Display'",
          "'SF Pro Text'",
          "'Inter'",
          "system-ui",
          "sans-serif"
        ],
        mono: [
          "'SF Mono'",
          "ui-monospace",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace"
        ]
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.45)',
        'glass-glow': '0 0 40px -10px rgba(10, 132, 255, 0.3)',
        'apple-card': '0 4px 20px rgba(0, 0, 0, 0.35)',
      },
      backdropBlur: {
        'xs': '2px',
        '2xl': '40px',
      }
    },
  },
  plugins: [],
}
