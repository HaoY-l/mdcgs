import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
/* Element Plus 暗色变量（.dark 作用域），需在 global.css 之前引入，
   这样我们自己的主题桥接（element-overrides.css）始终拥有最终决定权 */
import 'element-plus/theme-chalk/dark/css-vars.css'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'

import App from './App.vue'
import router from './router'
import './assets/styles/global.css'
import { initTheme } from './composables/useTheme'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(ElementPlus, { locale: zhCn as any })

// 主题初始化（index.html 已做首屏前置，此处补齐响应式状态与系统偏好监听）
initTheme()

app.mount('#app')
