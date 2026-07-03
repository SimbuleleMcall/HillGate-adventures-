import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // ── Brand Palette ──────────────────────
        forest:  { DEFAULT: '#1A3A2A', light: '#2D5A3D', dark: '#0F2219' },
        amber:   { DEFAULT: '#C8842A', light: '#D9973D', dark: '#9A6118' },
        cream:   { DEFAULT: '#F5F0E8', dark: '#E8E0D0' },
        stone:   { DEFAULT: '#8A8070', light: '#A89E8E', dark: '#6A5E50' },
        charcoal:{ DEFAULT: '#0F1A14', light: '#1A2E1E', dark: '#080E0A' },
        // ── Semantic ───────────────────────────
        success: '#1E7B4C',
        danger:  '#C0392B',
        warning: '#C8842A',
        info:    '#2980B9',
      },
      fontFamily: {
        sans:    ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Bebas Neue"', 'Impact', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'monospace'],
      },
      fontSize: {
        'display-xl': ['80px', { lineHeight: '0.92', letterSpacing: '0.02em' }],
        'display-lg': ['56px', { lineHeight: '0.95', letterSpacing: '0.02em' }],
        'display-md': ['36px', { lineHeight: '1.0',  letterSpacing: '0.01em' }],
        'display-sm': ['24px', { lineHeight: '1.1',  letterSpacing: '0.01em' }],
      },
      backgroundImage: {
        'hero-pattern':     "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23C8842A' fill-opacity='0.04'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/svg%3E\")",
        'slash-gradient':   'repeating-linear-gradient(135deg, rgba(200,132,42,.05) 0, rgba(200,132,42,.05) 1px, transparent 1px, transparent 40px)',
      },
      boxShadow: {
        'card':    '0 1px 3px rgba(15,26,20,.08), 0 4px 12px rgba(15,26,20,.06)',
        'card-lg': '0 4px 20px rgba(15,26,20,.12), 0 12px 40px rgba(15,26,20,.08)',
        'amber':   '0 4px 14px rgba(200,132,42,.35)',
        'inner-sm':'inset 0 1px 3px rgba(15,26,20,.1)',
      },
      borderRadius: {
        'xs': '4px',
        'sm': '6px',
        'md': '10px',
        'lg': '16px',
        'xl': '24px',
      },
      transitionTimingFunction: {
        'bounce-sm': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      animation: {
        'fade-up':   'fadeUp 0.4s ease forwards',
        'slide-in':  'slideIn 0.3s ease forwards',
        'pulse-slow':'pulse 3s ease-in-out infinite',
        'shimmer':   'shimmer 1.5s infinite',
      },
      keyframes: {
        fadeUp:  { '0%': { opacity: '0', transform: 'translateY(16px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        slideIn: { '0%': { opacity: '0', transform: 'translateX(-12px)' }, '100%': { opacity: '1', transform: 'translateX(0)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
    },
  },
  plugins: [],
}

export default config
