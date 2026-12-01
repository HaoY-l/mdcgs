/**
 * 全局主题（明色 / 暗色 / 跟随系统）
 *
 * - 主题状态持久化在 localStorage
 * - 首屏由 index.html 内的内联脚本前置应用，避免闪白
 * - 主题切换后清空 CSS 变量缓存并广播事件，图表据此重绘
 */
import { computed, ref } from 'vue'
import { clearCssVarCache } from '@/utils/css-var'
import { emitThemeChange } from '@/utils/chart-palette'
import { clearColorAdaptCache } from '@/utils/color'

export type ThemeMode = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'mdcgs_theme'

export const themeMode = ref<ThemeMode>('system')
export const resolvedTheme = ref<ResolvedTheme>('light')

/** 读取系统偏好 */
function systemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/** 按模式解析出实际生效的主题 */
export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'system') return systemPrefersDark() ? 'dark' : 'light'
  return mode
}

/**
 * 把主题应用到 <html>：
 *   data-theme  → 我们的令牌作用域
 *   .dark       → Element Plus 的暗色作用域
 */
export function applyTheme(mode: ThemeMode): ResolvedTheme {
  const resolved = resolveTheme(mode)
  themeMode.value = mode
  resolvedTheme.value = resolved
  if (typeof document !== 'undefined') {
    const root = document.documentElement
    root.setAttribute('data-theme', resolved)
    root.classList.toggle('dark', resolved === 'dark')
  }
  clearCssVarCache()
  clearColorAdaptCache()
  emitThemeChange()
  return resolved
}

/** 设置主题并持久化 */
export function setTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode)
  } catch {
    /* 隐私模式下 localStorage 不可用，忽略 */
  }
  applyTheme(mode)
}

/** 在明暗之间切换 */
export function toggleTheme(): void {
  const next: ThemeMode = resolvedTheme.value === 'dark' ? 'light' : 'dark'
  setTheme(next)
}

/** 是否为暗色主题 */
export const isDark = computed(() => resolvedTheme.value === 'dark')

/** 初始化：读取本地偏好 + 监听系统偏好变化 */
export function initTheme(): void {
  let saved: ThemeMode = 'system'
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === 'light' || raw === 'dark' || raw === 'system') saved = raw
  } catch {
    saved = 'system'
  }
  applyTheme(saved)

  if (typeof window !== 'undefined' && window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      if (themeMode.value === 'system') applyTheme('system')
    }
    if (mq.addEventListener) mq.addEventListener('change', onChange)
    else if (mq.addListener) mq.addListener(onChange)
  }
}
