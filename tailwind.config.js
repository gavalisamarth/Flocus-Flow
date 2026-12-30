/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Orbitron"', '"Rajdhani"', 'sans-serif'],
        hud: ['"Rajdhani"', '"Orbitron"', 'sans-serif'],
        sans: ['"Space Grotesk"', '"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        abyss: 'var(--bg-abyss)',
        panel: 'var(--bg-panel)',
        'panel-elevated': 'var(--bg-panel-elevated)',
        cyan: {
          system: '#00E5FF',
          dim: 'rgba(0, 229, 255, 0.16)',
        },
        violet: {
          shadow: '#9D4EDD',
        },
        crimson: {
          alert: '#FF2A5F',
        },
        emerald: {
          clear: '#00F5A0',
        },
        amber: {
          warn: '#FFB703',
        },
        ice: '#E6F1FF',
        steel: '#7B8FA6',
        muted: '#41536B',
      },
      boxShadow: {
        hud: '0 0 14px rgba(0, 229, 255, 0.22), inset 0 0 8px rgba(0, 229, 255, 0.06)',
        'hud-crimson': '0 0 14px rgba(255, 42, 95, 0.28), inset 0 0 8px rgba(255, 42, 95, 0.08)',
        'hud-emerald': '0 0 14px rgba(0, 245, 160, 0.25), inset 0 0 8px rgba(0, 245, 160, 0.07)',
        'hud-violet': '0 0 14px rgba(157, 78, 221, 0.28), inset 0 0 8px rgba(157, 78, 221, 0.08)',
        'hud-amber': '0 0 14px rgba(255, 183, 3, 0.24), inset 0 0 8px rgba(255, 183, 3, 0.06)',
      },
    },
  },
  plugins: [],
};
