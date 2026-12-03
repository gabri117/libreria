/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                brand: {
                    primary: {
                        50: '#edf6fc',
                        100: '#d6eaf9',
                        200: '#b0d6f4',
                        300: '#7cb9ec',
                        400: '#2b8ce6',
                        500: '#0084c9', // Azul Cerúleo del logotipo
                        600: '#0d56b8', // Azul Cobalto del logotipo
                        700: '#0a4394',
                        800: '#0b3778',
                        900: '#0c2b5c',
                    },
                    secondary: {
                        50: '#ecfeff',
                        100: '#cffafe',
                        200: '#a5f3fc',
                        300: '#67e8f9',
                        400: '#22c3d6', // Turquesa luminoso del logotipo
                        500: '#1ab6c9',
                        600: '#0e9eb8',
                        700: '#0e7490',
                        800: '#155e75',
                        900: '#164e63',
                    },
                    accent: {
                        yellow: '#d97706',
                        green: '#059669',
                        blue: '#0d56b8',
                    }
                }
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'Avenir', 'Helvetica', 'Arial', 'sans-serif'],
            },
            animation: {
                'fade-in': 'fadeIn 0.5s ease-in-out',
                'slide-up': 'slideUp 0.4s ease-out',
                'scale-in': 'scaleIn 0.3s ease-out',
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                slideUp: {
                    '0%': { transform: 'translateY(20px)', opacity: '0' },
                    '100%': { transform: 'translateY(0)', opacity: '1' },
                },
                scaleIn: {
                    '0%': { transform: 'scale(0.95)', opacity: '0' },
                    '100%': { transform: 'scale(1)', opacity: '1' },
                },
            },
        },
    },
    plugins: [],
}
