module.exports = {
  // Use 'class' for manual dark mode toggling as set up in App.jsx
  darkMode: 'class', 
  
  // Ensure Tailwind scans all your component files
  content: ['./src/**/*.{js,jsx,ts,tsx}', './public/index.html'],
  
  theme: {
    extend: {
      colors: {
        // --- 1. Custom Colors Matching CSS Variables ---
        // These names align better with common use (e.g., 'bg-primary', 'text-accent-red')
        'matte-black': '#0b0f13', // For direct use as bg-matte-black
        'card-bg': 'rgba(255,255,255,0.04)', // For the subtle card background
        
        // Define primary accent colors for ease of use
        'accent-blue': '#38bdf8',
        'accent-green': '#22c55e',
        'accent-red': '#ef4444',
        'text-light': '#e5e7eb', // Light gray for general text
      },
      
      // --- 2. Fix Custom Theme Names ---
      // Your previous 'matte' and 'accent' nested names were complex.
      // This flatter structure is easier to use (e.g., `bg-matte-black`).
      
    },
  },
  plugins: [],
}
