import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    react()
  ],
  define: {
    __firebase_config: JSON.stringify({
      projectId: "amphorae-social-v1",
      appId: "1:514375898392:web:75313fa64c7f82c4f9fa6d",
      storageBucket: "amphorae-social-v1.firebasestorage.app",
      apiKey: "AIzaSyCrCorbsdVHgMyYRzMP5dCGp6bzKOCactY",
      authDomain: "amphorae-social-v1.firebaseapp.com",
      messagingSenderId: "514375898392"
    }),
    __app_id: JSON.stringify("amphorae-social")
  }
})
