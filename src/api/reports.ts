import client from './client'
import { getAccessToken } from '@/utils/tokenStore'

// ===== 报告中心 =====

export type ReportType =
  | 'classification_catalog'
  | 'data_security_risk'

/** 报告中心统一输出 Word 格式 */
export type ReportFormat = 'word'

export type ReportStatus = 'pending' | 'generating' | 'completed' | 'failed'

export interface ReportTypeOption {
  value: string
  label: string
  description: string
  file_formats: string[]
}

export interface PreviewData {
  id: number
  report_no: string
  title?: string
  task_name?: string
  report_type: string
  file_format?: string
  file_size?: number
  summary?: Record<string, any>
  generated_at?: string
  status: ReportStatus
  message?: string
  error_message?: string
  /** 生成进度 0-100（生成中用于进度条） */
  progress?: number
  /** 当前生成步骤文案 */
  current_step?: string
}

// ===== 内部统一响应处理 =====

async function get<T>(url: string, params?: Record<string, any>): Promise<T> {
  const res = await client.get(url, { params })
  // client 拦截器已返回 response.data（{code, data, message}）
  // 所以 res 已经是 {code, data, message} 对象
  if ((res as any).code !== 0) {
    throw new Error((res as any).message || '请求失败')
  }
  return (res as any).data as T
}

// ===== API 方法 =====

export async function getReportTypes() {
  return get<ReportTypeOption[]>('/reports/types')
}

export async function previewReport(id: number) {
  return get<PreviewData>(`/reports/${id}/preview`)
}

/** 删除已生成的报告记录 */
export async function deleteReport(id: number) {
  const res = await client.delete(`/reports/${id}`)
  if ((res as any).code !== 0) {
    throw new Error((res as any).message || '删除失败')
  }
  return (res as any).data
}

/** 真实下载文件 */
export async function downloadReport(id: number): Promise<void> {
  const token = getAccessToken() || ''
  const response = await fetch(`/api/v1/reports/${id}/download`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response.ok) {
    // 后端返回的错误体里带有真实原因（如「报告状态为 failed，暂不可下载」），
    // 直接抛状态码会让人以为服务器出错，这里把后端消息透出来。
    let msg = `下载失败: ${response.status}`
    try {
      const j: any = await response.json()
      msg = j?.message || j?.detail || msg
    } catch {
      /* 非 JSON 响应，保留状态码文案 */
    }
    throw new Error(msg)
  }
  const contentDisposition = response.headers.get('content-disposition') || ''
  let fileName = `report_${id}.docx`
  // 优先按 RFC 5987 解析 filename*=utf-8''%E7%80%9A...，
  // 直接用 filename[^;=]*= 会把 "utf-8''" 当成文件名的一部分（导致下载名多出 utf-8 前缀）
  const starMatch = contentDisposition.match(/filename\*\s*=\s*[^']*'[^']*'([^;\n]+)/i)
  if (starMatch) {
    try {
      fileName = decodeURIComponent(starMatch[1].trim())
    } catch {
      fileName = starMatch[1].trim()
    }
  } else {
    const match = contentDisposition.match(/filename\s*=\s*(?:"([^"]*)"|'([^']*)'|([^;\n]*))/i)
    if (match) {
      const raw = (match[1] ?? match[2] ?? match[3] ?? '').trim()
      try {
        fileName = decodeURIComponent(raw)
      } catch {
        fileName = raw
      }
    }
  }
  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}
