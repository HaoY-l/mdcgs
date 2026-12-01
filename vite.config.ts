import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    vue(),
    AutoImport({
      resolvers: [ElementPlusResolver()],
    }),
    Components({
      // main.ts 已全量引入 element-plus/dist/index.css，
      // 若这里再按需注入组件样式，会生成 el-*.css 等分片并晚于全局主题样式加载，
      // 导致 element-overrides.css 的主题覆写被 Element Plus 原生样式覆盖。
      // 故关闭按需样式注入，主题覆写始终生效，同时减少重复 CSS 体积。
      resolvers: [ElementPlusResolver({ importStyle: false })],
    }),
  ],
  build: {
    // 改用 /static/ 目录，避免与前端路由 /assets/ 冲突（nginx try_files 会误匹配到同名目录导致403）
    assetsDir: 'static',
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
