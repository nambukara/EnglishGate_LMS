import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-poppins)', 'Poppins', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        poppins: ['var(--font-poppins)', 'Poppins', 'sans-serif'],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: '#2563eb', // Primary Blue (#2563EB)
          light: '#3b82f6',
          dark: '#1d4ed8',
          hover: '#1d4ed8',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#F1F5F9',
          foreground: '#0F172A',
        },
        accent: {
          DEFAULT: '#c9182b', // English Gate Signature Crimson Red
          hover: '#b91c1c',
          foreground: '#FFFFFF',
        },
        brand: {
          navy: '#0c2340',
          navyMid: '#1e3a8a',
          navyLight: '#3b82f6',
          red: '#c9182b',
          redLight: '#e11d48',
          redDark: '#991b1b',
          gold: '#d97706',
          emerald: '#059669',
          sky: '#0284c7',
        },
        destructive: {
          DEFAULT: '#c9182b',
          foreground: '#FFFFFF',
        },
        muted: {
          DEFAULT: '#F8FAFC',
          foreground: '#64748B',
        },
        card: {
          DEFAULT: '#FFFFFF',
          foreground: '#0F172A',
        },
      },
      borderRadius: {
        '2xl': '1rem',
        xl: '0.75rem',
        lg: '0.625rem',
        md: '0.5rem',
        sm: '0.375rem',
      },
      boxShadow: {
        'brand': '0 4px 20px -2px rgba(12, 35, 64, 0.12)',
        'brand-lg': '0 10px 30px -4px rgba(12, 35, 64, 0.18)',
        'accent': '0 4px 16px -2px rgba(201, 24, 43, 0.25)',
      },
    },
  },
  plugins: [],
};

export default config;
