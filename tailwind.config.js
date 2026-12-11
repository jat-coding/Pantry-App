/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // Without this, a `hover:` style on mobile Safari/Chrome applies on tap and only
  // clears on the NEXT tap elsewhere -- the exact "button stays pressed/darker" bug
  // reported 2026-09-12. Touch has no real hover to release, so this makes every
  // `hover:` utility in the app apply only on devices that actually support hovering
  // (mouse/trackpad); `active:` classes (already used everywhere for tap feedback)
  // are untouched and still work on touch.
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      colors: {
        eggshell: '#F0EAD6',
        'surface-2': '#FAF4E8',
        peach: '#FFCBA4',
        'peach-dark': '#F2A977',
        // Reserved for the primary action only (white text passes AA).
        cta: '#BE531F',
        'cta-dark': '#9C4019',
        // Positive / "in pantry" accent.
        herb: '#5E7C4F',
        'herb-dark': '#4C6740',
        warm: '#2C2416',
        'warm-soft': '#6B5E4A',
      },
      fontFamily: {
        sans: ['Nunito', 'system-ui', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
      },
      borderRadius: {
        '2xl': '1rem',
      },
      boxShadow: {
        // Layered, like Jacked's lifted surfaces: a tight contact shadow plus a soft ambient one.
        card: '0 1px 2px rgba(44, 36, 22, 0.06), 0 6px 18px -6px rgba(44, 36, 22, 0.12)',
        'card-hover': '0 2px 4px rgba(44, 36, 22, 0.08), 0 14px 30px -10px rgba(44, 36, 22, 0.2)',
        // Terracotta glow under the primary action (Jacked's accent glow, in Pantry's color).
        cta: '0 1px 0 rgba(255, 255, 255, 0.18) inset, 0 8px 18px -8px rgba(190, 83, 31, 0.6)',
      },
      transitionTimingFunction: {
        DEFAULT: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
      },
      keyframes: {
        pop: {
          '0%': { transform: 'scale(1)' },
          '40%': { transform: 'scale(1.35)' },
          '100%': { transform: 'scale(1)' },
        },
        fadein: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        toastin: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        // Selected-tab jiggle: a quick excited wobble, ending at the active tab's
        // resting scale (1.1) so there's no jump when the animation hands back.
        jiggle: {
          '0%': { transform: 'rotate(0) scale(1.1)' },
          '20%': { transform: 'rotate(-14deg) scale(1.2)' },
          '40%': { transform: 'rotate(11deg) scale(1.2)' },
          '60%': { transform: 'rotate(-7deg) scale(1.15)' },
          '80%': { transform: 'rotate(3deg) scale(1.1)' },
          '100%': { transform: 'rotate(0) scale(1.1)' },
        },
      },
      animation: {
        pop: 'pop 0.35s ease-out',
        fadein: 'fadein 0.3s ease-out',
        toastin: 'toastin 0.25s ease-out',
        jiggle: 'jiggle 0.55s ease-in-out',
      },
    },
  },
  plugins: [],
}
