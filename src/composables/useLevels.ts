/**
 * 分级数据共享模块 - 从 API 获取分级配置，移除前端硬编码
 *
 * 全站只有一个「级别显示方式」开关（编码 / 名称），在「数据分级」页设置：
 * - code：显示 L1、L2…
 * - name：显示 data_level.level_name（没配置名称时回退显示编码）
 */
import { ref, computed } from 'vue'
import { getLevels, getLevelDisplayMode, updateLevelDisplayMode } from '@/api/classification'
import { adaptColorForTheme } from '@/utils/color'
import {
  levelColor as resolveLevelColor,
  levelTextColor as resolveLevelTextColor,
} from '@/utils/level-colors'

export interface Level {
  id: number
  level_code: string
  /** 级别显示名称（可为空，为空时显示编码） */
  level_name?: string | null
  level_value: number
  color: string
  control_principle?: string
  description?: string
  is_sensitive: number
  is_restricted?: number
  is_active: number
  sort_order: number
}

export const levels = ref<Level[]>([])
const levelsLoading = ref(false)
const levelsLoaded = ref(false)

// 颜色映射缓存（从 API 获取后构建）—— 存的是数据库原始色值
export const levelColorMap = ref<Record<string, string>>({})
// 敏感级别映射
const sensitiveLevelCodes = ref<Set<string>>(new Set())

// 进行中的加载请求（用于并发去重）
let levelsPromise: Promise<void> | null = null

/** 级别显示方式：code=编码(L1/L2) / name=名称(核心数据/重要数据) */
export const levelDisplayMode = ref<'code' | 'name'>('code')
const displayModeLoaded = ref(false)

/**
 * 加载分级数据（从 API）
 * 并发调用共享同一个 Promise，避免模块自动加载与页面加载重复请求
 */
export function loadLevels(force = false): Promise<void> {
  if (!force && levelsLoaded.value) return Promise.resolve()
  if (levelsPromise) return levelsPromise
  levelsPromise = doLoadLevels().finally(() => {
    levelsPromise = null
  })
  return levelsPromise
}

async function doLoadLevels() {
  if (levelsLoading.value) return
  levelsLoading.value = true
  try {
    const res = await getLevels()
    const data = res.data || []
    levels.value = data

    // 构建颜色映射
    const colorMap: Record<string, string> = {}
    const sensitiveSet = new Set<string>()
    for (const level of data) {
      colorMap[level.level_code] = level.color
      if (level.is_sensitive && level.is_active) {
        sensitiveSet.add(level.level_code)
      }
    }
    levelColorMap.value = colorMap
    sensitiveLevelCodes.value = sensitiveSet
    levelsLoaded.value = true
  } catch (e) {
    console.error('Failed to load levels:', e)
    // 失败时使用默认颜色
    levelColorMap.value = {
      'L0': '#C7D2FE',
      'L1': '#818CF8',
      'L2': '#4F46E5',
      'L3': '#312E81',
      'L4': '#92D050',
      'L5': '#00B0F0',
      'L6': '#A6A6A6',
      'L7': '#A6A6A6',
      'L8': '#A6A6A6',
      'L9': '#A6A6A6',
    }
  } finally {
    levelsLoading.value = false
  }
}

/**
 * 读取级别显示方式开关。
 * 未登录时这里会 401 —— 不能标记为已加载，否则登录后永远不再拉取。
 */
export function loadLevelDisplayMode(force = false): Promise<void> {
  if (!force && displayModeLoaded.value) return Promise.resolve()
  return getLevelDisplayMode()
    .then((res: any) => {
      const mode = res?.data?.display_mode
      if (mode === 'name' || mode === 'code') levelDisplayMode.value = mode
      displayModeLoaded.value = true
    })
    .catch(() => {
      // 取不到时保持默认（编码）
    })
}

/** 保存级别显示方式开关（立即生效，全站统一） */
export async function saveLevelDisplayMode(mode: 'code' | 'name'): Promise<void> {
  const res: any = await updateLevelDisplayMode({ display_mode: mode })
  levelDisplayMode.value = res?.data?.display_mode === 'name' ? 'name' : 'code'
  displayModeLoaded.value = true
}

/**
 * 确保「级别数据」和「显示方式」都已加载。
 *
 * 这两样是全站级别显示的输入，缺任何一个都会让 levelLabel() 回退显示编码。
 * 模块级自动加载发生在登录之前（会 401），所以任何页面渲染时都按需补拉一次。
 */
export function ensureLevelContext(): void {
  if (!levelsLoaded.value) loadLevels()
  if (!displayModeLoaded.value) loadLevelDisplayMode()
}

/**
 * 强制刷新分级数据（数据分级页修改名称/开关后调用，保证全站立即生效）。
 */
export function refreshLevels(): Promise<void> {
  return loadLevels(true)
}

/** 按级别编码取其名称（忽略显示方式开关） */
export function levelNameOf(code?: string | null): string {
  const raw = (code || '').trim()
  if (!raw) return ''
  ensureLevelContext()
  const lv = levels.value.find(
    (l) => (l.level_code || '').toUpperCase() === raw.toUpperCase()
  )
  return (lv?.level_name || '').trim()
}

/**
 * 级别显示文本 —— 跟随全局「级别显示方式」开关：
 * code 模式 → L1；name 模式 → 核心数据（没填名称时回退 L1）
 */
export function levelLabel(code?: string | null): string {
  const raw = (code || '').trim()
  if (!raw) return ''
  ensureLevelContext()
  if (levelDisplayMode.value === 'name') {
    const nm = levelNameOf(raw)
    if (nm) return nm
  }
  return raw
}

/**
 * 级别显示文本（带编码）：名称模式下显示「核心数据 (L1)」，编码模式下显示 L1
 */
export function levelLabelWithCode(code?: string | null): string {
  const raw = (code || '').trim()
  if (!raw) return ''
  ensureLevelContext()
  if (levelDisplayMode.value === 'name') {
    const nm = levelNameOf(raw)
    if (nm) return `${nm} (${raw})`
  }
  return raw
}

/**
 * 获取级别底色（徽章背景）。
 * data_level.color 存的是浅色底，明暗主题下都可读，无需再适配。
 */
export function getLevelColor(levelCode: string): string {
  // 真值 = 数据库 data_level.color（可在「数据分级」页配置）
  return resolveLevelColor(levelCode, levelColorMap.value[levelCode])
}

/**
 * 获取级别文字色（徽章前景）。
 * 与浅底底色配套，保证 ≥4.5:1。
 */
export function getLevelTextColor(levelCode: string): string {
  // 文字色由实际底色自动计算对比色，任何自定义底色都可读
  return resolveLevelTextColor(levelCode, levelColorMap.value[levelCode])
}

/**
 * 获取级别标签类型 (el-tag type)
 */
export function getLevelTagType(levelCode: string): string {
  // 根据敏感性和级别值判断
  if (sensitiveLevelCodes.value.has(levelCode)) {
    // 敏感级别
    const levelValue = levels.value.find(l => l.level_code === levelCode)?.level_value || 0
    if (levelValue <= 2) return 'danger'
    if (levelValue <= 4) return 'warning'
    return 'danger'
  }
  return 'info'
}

/**
 * 判断是否为敏感级别
 */
export function isSensitiveLevel(levelCode: string): boolean {
  return sensitiveLevelCodes.value.has(levelCode)
}

/**
 * 获取所有启用的级别（按 sort_order 排序）
 */
export const activeLevels = computed(() =>
  levels.value
    .filter(l => l.is_active)
    .sort((a, b) => a.sort_order - b.sort_order)
)

/**
 * 获取级别选项（用于下拉框，包含所有级别，区分禁用状态）
 */
export const levelOptions = computed(() =>
  levels.value
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(l => ({
      id: l.id,
      name: l.level_code,
      // 下拉选项文案跟随显示方式开关
      label: levelDisplayMode.value === 'name' && l.level_name ? l.level_name : l.level_code,
      level_code: l.level_code,
      level_name: l.level_name,
      color: l.color,
      is_sensitive: l.is_sensitive,
      is_active: l.is_active,
      disabled: !l.is_active,
    }))
)

/**
 * 根据 level_code 获取级别信息
 */
export function getLevelByCode(levelCode: string): Level | undefined {
  return levels.value.find(l => l.level_code === levelCode)
}

// 自动加载
loadLevels()
loadLevelDisplayMode()
