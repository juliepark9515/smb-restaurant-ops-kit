import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const pagesBase = '/smb-restaurant-ops-kit/'

export default defineConfig(({ command }) => ({
  plugins: [react()],
  // GitHub Pages serves this project site under /smb-restaurant-ops-kit/.
  // Local `vite` and `vite preview` keep `/` so the same build works on a laptop.
  base: command === 'build' && process.env.GITHUB_PAGES === 'true' ? pagesBase : '/',
}))
