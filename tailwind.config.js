/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // 1. Definição da Fonte Profissional
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'], // Define Inter como padrão
      },
      // 2. Paleta de Cores Exata do Design (Extraída da Imagem)
      colors: {
        ministerial: {
          DEFAULT: '#1a3c5e', // O Azul Profundo do Fundo
          dark: '#122b44',
        },
        gold: {
          DEFAULT: '#cfa156', // O Dourado dos Botões
          light: '#e2b96e', // O Dourado mais claro do texto secundário
          hover: '#b88d46', // Cor para quando passar o mouse
        },
        surface: {
          DEFAULT: '#ffffff', // Branco Puro
          muted: '#f8fafc', // Cinza muito claro (Slate-50) para fundos internos
        },
      },
      // 3. Sombras Personalizadas para o efeito "High-End"
      boxShadow: {
        card: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
        premium:
          '0 20px 40px -5px rgba(26, 60, 94, 0.2), 0 10px 20px -5px rgba(26, 60, 94, 0.1)', // Sombra flutuante azulada
      },
    },
  },
  plugins: [],
};
