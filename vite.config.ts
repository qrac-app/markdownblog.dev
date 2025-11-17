import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { defineConfig } from 'vite'
import tsConfigPaths from 'vite-tsconfig-paths'
import tailwindcss from '@tailwindcss/vite'
import viteReact from '@vitejs/plugin-react'
import Icons from 'unplugin-icons/vite'
import netlify from '@netlify/vite-plugin-tanstack-start'

export default defineConfig(({ mode }) => {
  const deployTarget = process.env.DEPLOY_TARGET || mode
  const plugins = [
    tailwindcss(),
    tsConfigPaths({
      projects: ['./tsconfig.json'],
    }),
    tanstackStart(),
    viteReact(),
    Icons({
      compiler: 'jsx',
      jsx: 'react',
    }),
  ]

  if (deployTarget === 'netlify') {
    plugins.push(netlify())
  }

  return {
    server: {
      port: 3000,
    },
    plugins,
    base: deployTarget === 'cloudflare' ? (process.env.PUBLIC_ASSETS_BASE_URL || '/') : '/',
  }
})
