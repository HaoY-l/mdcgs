/**
 * 任务相关的公共显示逻辑 —— 数据库分类任务页 与 文件分类任务页 共用
 *
 * 抽出来的原因：两个页面原本各写一份状态/执行方式映射，改一处忘另一处
 * 就会出现「同一个状态两个页面颜色不一样」的情况。
 */
import { levelLabel } from '@/composables/useLevels'

/** 任务状态 → 文案 / 标签颜色 */
export const taskStatusMap: Record<string, { label: string; tag: string }> = {
  pending: { label: '待执行', tag: 'info' },
  queued: { label: '排队中', tag: 'warning' },
  running: { label: '执行中', tag: 'warning' },
  completed: { label: '已完成', tag: 'success' },
  stopped: { label: '已停止', tag: '' },
  failed: { label: '执行失败', tag: 'danger' },
}

export function taskStatusLabel(status?: string | null): string {
  if (!status) return '-'
  return taskStatusMap[status]?.label || status
}

export function taskStatusTag(
  status?: string | null
): 'success' | 'warning' | 'info' | 'danger' | 'primary' | undefined {
  const tag = status ? taskStatusMap[status]?.tag : ''
  return (tag || 'info') as 'success' | 'warning' | 'info' | 'danger' | 'primary' | undefined
}

/** 执行方式 → 文案 / 标签颜色 */
export const taskExecuteTypeMap: Record<string, { label: string; tag: string }> = {
  immediate: { label: '立即执行', tag: '' },
  scheduled: { label: '定时执行', tag: 'primary' },
  periodic: { label: '周期执行', tag: 'success' },
  manual: { label: '手动执行', tag: '' },
}

export function taskExecuteTypeLabel(type?: string | null): string {
  if (!type) return '-'
  return taskExecuteTypeMap[type]?.label || type
}

export function taskExecuteTypeTag(
  type?: string | null
): 'success' | 'warning' | 'info' | 'danger' | 'primary' | undefined {
  const tag = type ? taskExecuteTypeMap[type]?.tag : ''
  return (tag || 'info') as 'success' | 'warning' | 'info' | 'danger' | 'primary' | undefined
}

/**
 * AI 分类的完整描述（tooltip 内容）
 * 格式：父类 | 子类 | 级别
 */
export function fullAiCategory(aiCategory: any): string {
  if (!aiCategory || aiCategory === '{}') return ''
  try {
    const data = typeof aiCategory === 'string' ? JSON.parse(aiCategory) : aiCategory
    const parts: string[] = []

    // 没匹配到模板（unmatched）时，路径里"父类 > 子类"的格式照样解析
    if (data.unmatched) {
      const path = data.category_path || ''
      if (path && path !== '无') {
        const pathParts = path.split('>').map((p: string) => p.trim()).filter(Boolean)
        parts.push('父类: ' + (pathParts[0] || '无'))
        parts.push('子类: ' + (pathParts[pathParts.length - 1] || '无'))
      } else {
        parts.push('父类: 无')
        parts.push('子类: ' + (data.data_type_name || '无'))
      }
      if (data.level_code) {
        parts.push('级别: ' + levelLabel(data.level_code))
      }
      return parts.join(' | ')
    }

    const path = data.category_path || ''
    if (path) {
      const pathParts = path.split('>').map((p: string) => p.trim()).filter(Boolean)
      parts.push('父类: ' + (pathParts[0] || ''))
      parts.push('子类: ' + (pathParts[pathParts.length - 1] || ''))
    }
    if (data.level_code) {
      parts.push('级别: ' + levelLabel(data.level_code))
    }
    return parts.join(' | ')
  } catch {
    return typeof aiCategory === 'string' ? aiCategory : ''
  }
}
