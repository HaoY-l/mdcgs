/**
 * 运行时读取 CSS 变量的工具。
 *
 * 用途：ECharts 等需要「具体颜色字符串」的库，无法直接消费 CSS 变量，
 * 通过本模块把设计令牌（--chart-* / --fg-* / --border-*）读出来，
 * 保证图表颜色与页面主题同源——换肤只改 design-tokens.css。
 *
 * 兜底值集中在 TOKEN_DEFAULTS 一处维护（不再散落在各调用点），
 * 避免令牌改名时出现「调用点兜底值与令牌值不一致」的静默漂移。
 * 读取结果带缓存；主题切换后调用 clearCssVarCache() 即可失效重读。
 */

/** 令牌兜底值：与 design-tokens.css 中的亮色主题取值保持一致 */
const TOKEN_DEFAULTS: Record<string, string> = {
  '--accent-solid': '#06b6d4',
  '--accent-text': '#0e7490',
  '--accent-bright': '#22d3ee',
  '--bg-canvas': '#f6f8fb',
  '--bg-surface': '#ffffff',
  '--bg-surface-sunken': '#f1f5f9',
  '--bg-surface-raised': '#e2e8f0',
  '--bg-tooltip': '#1e293b',
  '--border-subtle': '#f1f5f9',
  '--border-default': '#e2e8f0',
  '--border-strong': '#cbd5e1',
  '--border-sidebar': '#1e293b',
  '--fg-default': '#0f172a',
  '--fg-muted': '#475569',
  '--fg-subtle': '#616f86',
  '--fg-inverse': '#ffffff',
  '--success-solid': '#10b981',
  '--success-text': '#047857',
  '--warning-solid': '#f59e0b',
  '--warning-text': '#b45309',
  '--danger-solid': '#ef4444',
  '--danger-text': '#b91c1c',
  '--info-solid': '#475569',
  '--info-text': '#475569',
  '--violet-solid': '#7c3aed',
  '--violet-text': '#6d28d9',
  '--color-sky-500': '#0ea5e9',
  '--chart-1': '#06b6d4',
  '--chart-2': '#10b981',
  '--chart-3': '#f59e0b',
  '--chart-4': '#ec4899',
  '--chart-5': '#8b5cf6',
  '--chart-6': '#0ea5e9',
  '--chart-7': '#f97316',
  '--chart-8': '#14b8a6',
}

const cache = new Map<string, string>()

/**
 * 读取 :root 上的 CSS 变量值
 * @param name 变量名（含前导 --）
 * @param fallback 可选的显式兜底值；不传则用 TOKEN_DEFAULTS 中的登记值
 */
export function cssVar(name: string, fallback?: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return fallback ?? TOKEN_DEFAULTS[name] ?? ''
  }
  const cached = cache.get(name)
  if (cached !== undefined) return cached
  let value = ''
  try {
    value = getComputedStyle(document.documentElement)
      .getPropertyValue(name)
      .trim()
  } catch {
    value = ''
  }
  const result = value || fallback || TOKEN_DEFAULTS[name] || ''
  cache.set(name, result)
  return result
}

/**
 * 批量读取 CSS 变量
 * @param names 变量名数组
 * @param fallbacks 对应的兜底值数组（可省略）
 */
export function cssVars(names: string[], fallbacks: string[] = []): string[] {
  return names.map((n, i) => cssVar(n, fallbacks[i]))
}

/**
 * 清空缓存（主题切换后调用）
 */
export function clearCssVarCache(): void {
  cache.clear()
}
