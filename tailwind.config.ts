import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2563eb', // blue-600
          hover: '#1d4ed8',
        },
        danger: {
          DEFAULT: '#dc2626', // red-600
          hover: '#b91c1c',
        },
        success: {
          DEFAULT: '#16a34a', // green-600
        },
        muted: {
          DEFAULT: '#6b7280', // gray-500
        },
        priority: {
          low: { bg: '#f3f4f6', text: '#374151' }, // gray-100 / gray-700
          medium: { bg: '#fef3c7', text: '#92400e' }, // yellow-100 / yellow-800
          high: { bg: '#fee2e2', text: '#991b1b' }, // red-100 / red-800
        },
        due: {
          normal: { bg: '#f3f4f6', text: '#374151' },
          today: { bg: '#eab308', text: '#ffffff' }, // yellow-500
          overdue: { bg: '#dc2626', text: '#ffffff' }, // red-600
        },
      },
      borderRadius: {
        md: '6px',
      },
    },
  },
  plugins: [],
} satisfies Config;
