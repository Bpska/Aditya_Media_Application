/** @type {import('tailwindcss').Config} */
globalThis.tailwind = globalThis.tailwind || {};
globalThis.tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'logo-brown': '#45180C',
        'on-logo-brown': '#FFFFFF',
        'deep-maroon': '#2B0E06',
        'on-deep-maroon': '#FFFFFF',
        'sun-amber': '#FE9A00',
        'on-sun-amber': '#1A1210',
        'crimson-accent': '#A81C1C',
        'on-crimson-accent': '#FFFFFF',
        'warm-cream': '#FFFDF3',
        'on-warm-cream': '#1A1210',
        'surface': '#FFFDF3',
        'on-surface': '#1A1210',
        'surface-card': '#FDF8EC',
        'on-surface-card': '#1A1210',
        'surface-variant': '#F3EDE0',
        'on-surface-variant': '#534340',
        'outline': '#E6D7C3',
        'outline-variant': '#BBA7A2',
        'success': '#009865',
        'on-success': '#1E1E1E',
        'error': '#D1453B',
        'on-error': '#FFFFFF',
      },
      borderRadius: {
        'sm': '6px',
        'DEFAULT': '12px',
        'md': '16px',
        'lg': '20px',
        'xl': '24px',
        'full': '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '12px',
        'gutter-lg': '16px',
        'gutter-xl': '24px',
        'section': '24px',
        'page-margin': '16px',
      },
      fontFamily: {
        'display': ['"Sora"', 'sans-serif'],
        'headline': ['"Sora"', 'sans-serif'],
        'title': ['"Sora"', 'sans-serif'],
        'body': ['"Noto Sans"', 'sans-serif'],
        'label': ['"Sora"', 'sans-serif'],
      },
      fontSize: {
        'display-lg': ['36px', { lineHeight: '42px', letterSpacing: '-0.5px', fontWeight: '700' }],
        'display-lg-mobile': ['26px', { lineHeight: '32px', letterSpacing: '-0.25px', fontWeight: '700' }],
        'headline-lg': ['22px', { lineHeight: '28px', letterSpacing: '-0.2px', fontWeight: '700' }],
        'headline-md': ['18px', { lineHeight: '24px', letterSpacing: '-0.1px', fontWeight: '700' }],
        'title-md': ['15px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '600' }],
        'body-md': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '400' }],
        'body-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.1px', fontWeight: '400' }],
        'label-lg': ['13px', { lineHeight: '18px', letterSpacing: '0.1px', fontWeight: '600' }],
        'label-sm': ['11px', { lineHeight: '14px', letterSpacing: '0.2px', fontWeight: '600' }],
      },
      transitionDuration: {
        'state-change': '120ms',
        'surface-enter': '220ms',
        'surface-exit': '150ms',
      },
      transitionDelay: {
        'state-change': '0ms',
        'surface-enter': '0ms',
        'surface-exit': '0ms',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
        'surface-exit': 'cubic-bezier(0.3, 0, 1, 1)',
      },
    },
  },
};
if (typeof module !== 'undefined') module.exports = globalThis.tailwind.config;

module.exports.content=[__dirname+"/*.html"];module.exports.plugins=[require("@tailwindcss/forms"),require("@tailwindcss/container-queries")];
