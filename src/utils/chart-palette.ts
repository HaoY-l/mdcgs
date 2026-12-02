/* ============================================
   Chart Palette & Shared ECharts Config
   ------------------------------------------------------------
   图表配色唯一入口。所有颜色运行时从 design-tokens.css 的
   CSS 变量读取，因此：
     · 换肤 / 切换暗色模式时图表自动跟随，无需改图表代码
     · 不再在业务代码里出现任何字面色值

   主题切换时通过 onThemeChange() 订阅，图表重新 setOption 即可。
   ============================================ */

import { cssVar } from './css-var'

/* ─── 令牌读取 ───────────────────────────────────────────── */

const read = (name: string, fallback: string) => cssVar(name, fallback)  // 兜底优先用 TOKEN_DEFAULTS

/** 系列色阶（图表主色，8 色） */
export function getChartPalette(): string[] {
  return [
    read('--chart-1', '#06b6d4'),
    read('--chart-2', '#10b981'),
    read('--chart-3', '#f59e0b'),
    read('--chart-4', '#ec4899'),
    read('--chart-5', '#8b5cf6'),
    read('--chart-6', '#0ea5e9'),
    read('--chart-7', '#f97316'),
    read('--chart-8', '#14b8a6'),
  ]
}

/** 语义色：按业务含义取色（敏感=危险、正常=成功…） */
export const CHART_SEMANTIC = {
  /** 主色 / 总量 */
  primary: () => read('--accent-solid', '#06b6d4'),
  /** 敏感 / 高危 */
  danger: () => read('--danger-solid', '#ef4444'),
  /** 中危 / 警示 */
  warning: () => read('--warning-solid', '#f59e0b'),
  /** 正常 / 低危 */
  success: () => read('--success-solid', '#10b981'),
  /** 中性 / 其它 */
  neutral: () => read('--info-solid', '#475569'),
  /** 分类维度 */
  violet: () => read('--violet-solid', '#7c3aed'),
  /** 危险的浅色档（用于渐变末端，与 danger 形成层次） */
  dangerSoft: () => read('--color-danger-400', '#f87171'),
  /** 敏感语义图形色（大面积柱/扇区用，柔和不刺眼） */
  sensitive: () => read('--chart-sensitive', '#d15b5b'),
  /** 橙色档（图表分类） */
  orange: () => read('--chart-7', '#f97316'),
  /** 次要分类 */
  sky: () => read('--color-sky-500', '#0ea5e9'),
} as const

/** 文字色 */
export const CHART_TEXT = {
  default: () => read('--fg-default', '#0f172a'),
  muted: () => read('--fg-muted', '#475569'),
  subtle: () => read('--fg-subtle', '#616f86'),
  inverse: () => read('--fg-inverse', '#ffffff'),
  accent: () => read('--accent-text', '#0e7490'),
  success: () => read('--success-text', '#047857'),
  warning: () => read('--warning-text', '#b45309'),
  danger: () => read('--danger-text', '#b91c1c'),
  /** 深色 tooltip 浮层上的文字（底色深，文字必须用浅色档） */
  onTooltip: () => read('--fg-on-tooltip', '#e2e8f0'),
  onTooltipMuted: () => read('--fg-on-tooltip-muted', '#94a3b8'),
} as const

/** tooltip 浮层内的语义强调色 */
export const CHART_ON_TOOLTIP = {
  accent: () => read('--accent-on-tooltip', '#67e8f9'),
  success: () => read('--success-on-tooltip', '#6ee7b7'),
  warning: () => read('--warning-on-tooltip', '#fcd34d'),
  danger: () => read('--danger-on-tooltip', '#fca5a5'),
} as const

/**
 * 分类维度单色阶（青→蓝，浅→深）。
 * 分类图用它代替彩虹配色，视觉焦点集中；超过 4 项时其余归入 other。
 */
export const CHART_SEQ = {
  1: () => read('--chart-seq-1', '#22d3ee'),
  2: () => read('--chart-seq-2', '#06b6d4'),
  3: () => read('--chart-seq-3', '#0284c7'),
  4: () => read('--chart-seq-4', '#0369a1'),
  other: () => read('--chart-other', '#cbd5e1'),
} as const

/** 按序号取分类色阶，超过 4 项返回「其他」灰 */
export function seqColor(index: number): string {
  const n = index + 1
  if (n >= 1 && n <= 4) return CHART_SEQ[n as 1 | 2 | 3 | 4]()
  return CHART_SEQ.other()
}

/**
 * 分类色阶的微渐变（扇区 / 柱体）。
 * 渐变对象走缓存，主题切换时统一失效重建，不在热路径 new。
 */
export function seqGradient(index: number, horizontal = false): unknown {
  const c = seqColor(index)
  return horizontal ? hgradient(c, 0.95, 0.55) : gradient(c, 0.95, 0.5)
}

/** 描边 / 分隔线色 */
export const CHART_BORDER = {
  subtle: () => read('--border-subtle', '#f1f5f9'),
  default: () => read('--border-default', '#e2e8f0'),
  strong: () => read('--border-strong', '#cbd5e1'),
} as const

/** 背景色 */
export const CHART_BG = {
  surface: () => read('--bg-surface', '#ffffff'),
  sunken: () => read('--bg-surface-sunken', '#f1f5f9'),
  canvas: () => read('--bg-canvas', '#f6f8fb'),
  tooltip: () => read('--bg-tooltip', '#1e293b'),
} as const

/* ─── 常用配置 ───────────────────────────────────────────── */

/**
 * 统一的 tooltip 配置（深色浮层 + 浅色文字）。
 * 所有图表共用，避免一部分深底、一部分白底的混搭。
 */
export function tooltipConfig(trigger: 'axis' | 'item' = 'axis') {
  return {
    trigger,
    backgroundColor: CHART_BG.tooltip(),
    borderColor: CHART_BORDER.strong(),
    borderWidth: 1,
    textStyle: { color: CHART_TEXT.onTooltip(), fontSize: 12 },
    extraCssText:
      'border-radius: 8px; padding: 10px 14px; box-shadow: 0 4px 20px rgba(0,0,0,0.35);',
  }
}

export function getChartTooltipConfig(trigger: 'axis' | 'item' = 'axis') {
  return {
    trigger,
    backgroundColor: CHART_BG.tooltip(),
    borderColor: CHART_BORDER.strong(),
    borderWidth: 1,
    textStyle: { color: CHART_TEXT.inverse(), fontSize: 12 },
    extraCssText:
      'border-radius: 8px; padding: 10px 14px; box-shadow: 0 4px 20px rgba(0,0,0,0.35);',
  }
}

export const CHART_TOOLTIP = getChartTooltipConfig('axis')
export const CHART_TOOLTIP_ITEM = getChartTooltipConfig('item')

export const CHART_GRID = { left: 48, right: 16, top: 16, bottom: 28 }

export const CHART_XAXIS_LABEL = { fontSize: 11, color: CHART_TEXT.subtle() }
export const CHART_YAXIS_LABEL = { fontSize: 11, color: CHART_TEXT.subtle() }

export const CHART_SPLIT_LINE = {
  lineStyle: { color: CHART_BORDER.subtle(), type: 'dashed' as const },
}

export const CHART_AXIS_LINE = {
  lineStyle: { color: CHART_BORDER.strong() },
}

/* ─── 主题变更订阅 ───────────────────────────────────────── */

const THEME_EVENT = 'mdcgs:theme-change'

/** 主题变化事件名 */
export const CHEME_CHANGE_EVENT = THEME_EVENT

/**
 * 订阅主题（明/暗）变化。
 * 图表在回调里重新 setOption，即可跟随主题。
 */
export function onThemeChange(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const handler = () => cb()
  window.addEventListener(THEME_EVENT, handler)
  return () => window.removeEventListener(THEME_EVENT, handler)
}

/** 广播主题变化（由 useTheme 统一调用） */
export function emitThemeChange(): void {
  if (typeof window === 'undefined') return
  // 渐变对象里固化了颜色，主题切换后必须失效重建
  clearGradientCache()
  window.dispatchEvent(new CustomEvent(THEME_EVENT))
}

/* ─── 渐变对象缓存 ─────────────────────────────────────────
   LinearGradient 对象在 setOption 时构造一次并复用；
   绝不在 formatter / 动画回调里新建（那是热路径）。
   主题切换时颜色会变，缓存必须一并清空。 */
const gradientCache = new Map<string, ReturnType<typeof createGradient>>()

/**
 * 取（并缓存）一个线性渐变对象。
 * @param color 渐变起始色
 * @param opacityTop 顶端不透明度（0~1）
 * @param opacityBottom 底端不透明度（0~1）
 */
export function gradient(
  color: string,
  opacityTop = 0.25,
  opacityBottom = 0.03
) {
  const key = `${color}|${opacityTop}|${opacityBottom}`
  let g = gradientCache.get(key)
  if (!g) {
    g = createGradient(color, opacityTop, opacityBottom)
    gradientCache.set(key, g)
  }
  return g
}

const hGradientCache = new Map<string, ReturnType<typeof createHorizontalGradient>>()

/** 取（并缓存）一个横向线性渐变对象 */
export function hgradient(
  color: string,
  opacityLeft = 0.9,
  opacityRight = 0.4
) {
  const key = `${color}|${opacityLeft}|${opacityRight}`
  let g = hGradientCache.get(key)
  if (!g) {
    g = createHorizontalGradient(color, opacityLeft, opacityRight)
    hGradientCache.set(key, g)
  }
  return g
}

/** 清空渐变缓存（主题切换时调用） */
export function clearGradientCache(): void {
  gradientCache.clear()
  hGradientCache.clear()
}

/**
 * Create a linear gradient for chart areas/bars
 */
export function createGradient(
  color: string,
  opacityTop = 0.25,
  opacityBottom = 0.03
) {
  return {
    type: 'linear' as const,
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: [
      { offset: 0, color: color + Math.round(opacityTop * 255).toString(16).padStart(2, '0') },
      { offset: 1, color: color + Math.round(opacityBottom * 255).toString(16).padStart(2, '0') },
    ],
  }
}

/**
 * Create a horizontal gradient (for horizontal bar charts)
 */
export function createHorizontalGradient(
  color: string,
  opacityLeft = 0.9,
  opacityRight = 0.4
) {
  return {
    type: 'linear' as const,
    x: 0,
    y: 0,
    x2: 1,
    y2: 0,
    colorStops: [
      { offset: 0, color: color + Math.round(opacityLeft * 255).toString(16).padStart(2, '0') },
      { offset: 1, color: color + Math.round(opacityRight * 255).toString(16).padStart(2, '0') },
    ],
  }
}
