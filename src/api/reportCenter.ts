import client from './client'

// ===== 报告中心（统一报告列表）=====

/** 统一报告行模型：包含各类型的已生成报告与草稿档期 */
export interface CenterReportRow {
  source: 'generated' | 'classification' | 'risk'
  source_id: number
  report_id?: number | null
  report_no: string
  title: string
  report_type: string
  report_type_label: string
  status: string
  status_label: string
  file_format: string
  file_size?: number | null
  description?: string | null
  error_message?: string | null
  generated_by?: string | null
  created_at?: string | null
  updated_at?: string | null
  generated_at?: string | null
  editable: boolean
  downloadable: boolean
  /** 已生成过但内容在生成后被修改过 → 需重新生成才能下载到最新内容 */
  need_regenerate?: boolean
}

export interface CenterStats {
  total: number
  completed: number
  generating: number
  failed: number
  draft: number
}

export interface CenterListResult {
  items: CenterReportRow[]
  total: number
  page: number
  page_size: number
  total_pages: number
  stats: CenterStats
}

async function get<T>(url: string, params?: Record<string, any>): Promise<T> {
  const res = await client.get(url, { params })
  if ((res as any).code !== 0) {
    throw new Error((res as any).message || '请求失败')
  }
  return (res as any).data as T
}

/** 统一报告列表（含各类型） */
export async function getCenterReports(params: Record<string, any> = {}) {
  return get<CenterListResult>('/reports/center', params)
}
