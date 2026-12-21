import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/modules/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4f8',
          100: '#d9e2ec',
          700: '#1f3a5f',
          800: '#162b47',
          900: '#0f1f33',
        },
        teal: {
          600: '#0d7377',
          700: '#095a5d',
        },
        triage: {
          red: '#dc2626',
          yellow: '#d97706',
          green: '#16a34a',
          black: '#1f2937',
        },
      },
    },
  },
  plugins: [],
};

export default config;
