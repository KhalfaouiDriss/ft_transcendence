/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        yellow: {
          DEFAULT: '#facc15',
          light: '#fde047',
          dark: '#eab308'
        },
        dark: {
          DEFAULT: '#080808',
          soft: '#111111',
          card: '#151515'
        },
        card: 'rgba(255, 255, 255, 0.055)',
        text: '#f5f5f5',
        muted: '#a1a1aa',
        border: 'rgba(255, 255, 255, 0.1)',
        purple: '#c4b5fd',
        green: '#22c55e',
        red: {
          DEFAULT: 'rgb(var(--red-rgb) / <alpha-value>)',
          500: 'rgb(var(--red-rgb) / <alpha-value>)',
          600: 'rgb(var(--danger-solid-rgb) / <alpha-value>)',
          700: 'rgb(var(--danger-hover-rgb) / <alpha-value>)',
        },
        danger: {
          DEFAULT: 'rgb(var(--red-rgb) / <alpha-value>)',
          solid: 'rgb(var(--danger-solid-rgb) / <alpha-value>)',
          hover: 'rgb(var(--danger-hover-rgb) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      animation: {
        'arrow-bounce': 'arrowBounce 1.8s infinite cubic-bezier(0.45, 0, 0.55, 1)',
        'arrow-pulse': 'arrowPulse 1.5s infinite alternate',
        'bounce-slow': 'bounce 2s infinite',
        'jump-letter': 'jumpLetter 1.5s infinite ease-in-out',
        'marquee-left': 'marqueeLeft 1s linear infinite',
        'marquee-right': 'marqueeRight 1s linear infinite',
        'marquee-up': 'marqueeUp 1s linear infinite',
        'marquee-down': 'marqueeDown 1s linear infinite',
        'intro-fade': 'introFade 0.45s cubic-bezier(0.16, 1, 0.3, 1)',
        'auth-form-fade': 'authFormFade 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        arrowBounce: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(5px)' },
        },
        arrowPulse: {
          '0%': { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(4px)' },
        },
        bounce: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(6px)' },
        },
        jumpLetter: {
          '0%, 100%': { transform: 'translateY(0)' },
          '30%': { transform: 'translateY(-4px)' },
          '50%': { transform: 'translateY(0)' },
        },
        marqueeLeft: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-100%)' },
        },
        marqueeRight: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        marqueeUp: {
          '0%': { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(-100%)' },
        },
        marqueeDown: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        introFade: {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        authFormFade: {
          '0%': { opacity: '0', transform: 'translateY(8px) scale(0.99)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        }
      }
    },
  },
  plugins: [],
}

