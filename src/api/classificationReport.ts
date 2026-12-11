import client from './client'

// ===== 数据分类分级综合报告 =====

export interface ClassificationReportItem {
  id: number
  report_no: string
  title?: string
  status: string
  org_name?: string
  scope?: string
  report_date?: string
  confidentiality?: string
  version?: string
  task_ids?: number[]
  report_id?: number
  created_by?: string
  created_at?: string
  updated_at?: string
}

export interface ClassificationReportDetail extends ClassificationReportItem {
  credit_code?: string
  org_address?: string
  org_type?: string
  industry?: string
  scope_desc?: string
  purpose?: string
  basis?: string
  findings?: string
  risks?: string
  suggestions?: string
  processing_info?: string
  measure_info?: string
  pi_info?: string
  pi_compliance?: string
  pi_scope?: string
  conclusion?: string
  work_plan?: string
  chapter_data?: any
  asset_scope?: { db?: number[]; file?: number[] }
  /** 内容在生成后被修改过 → 需重新生成才能下载到最新内容 */
  need_regenerate?: boolean
}

/** 完整性检测缺失项 */
export interface MissingItem {
  type: string
  label: string
  reason?: string
  title?: string
  field?: string
  index?: number
}

/** 系统数据预填（来自现有接口同源口径） */
export interface ClassificationPrefill {
  assets: Record<string, any>
  file_assets: Record<string, any>
  task_stats: Record<string, any>
  levels: any[]
  categories: any[]
  data_types: any[]
  template_count: number
  level_count: number
  category_count: number
  masking_rules: any[]
  encryption_types: any[]
  level_stats: Record<string, number>
}

// ===== 档期 CRUD =====

export async function getClassificationReports(params: Record<string, any> = {}) {
  const res: any = await client.get('/classification-reports', { params })
  return res.data
}

export async function createClassificationReport(data: Record<string, any> = {}) {
  const res: any = await client.post('/classification-reports', data)
  return res.data
}

export async function getClassificationReport(id: number) {
  const res: any = await client.get(`/classification-reports/${id}`)
  return res.data
}

export async function updateClassificationReport(id: number, data: Record<string, any>) {
  const res: any = await client.put(`/classification-reports/${id}`, data)
  return res.data
}

export async function copyClassificationReport(id: number) {
  const res: any = await client.post(`/classification-reports/${id}/copy`)
  return res.data
}

export async function deleteClassificationReport(id: number) {
  const res: any = await client.delete(`/classification-reports/${id}`)
  return res.data
}

/** 完整性检测 */
export async function getClassificationReportMissing(id: number) {
  const res: any = await client.get(`/classification-reports/${id}/missing`)
  return res.data
}

/** 生成 Word 报告 */
export async function generateClassificationReport(id: number, data: Record<string, any> = {}) {
  const res: any = await client.post(`/classification-reports/${id}/generate`, data)
  return res.data
}

/** 查询报告档期当前的生成状态与进度（页面刷新后恢复进度用） */
/** 取消正在进行的报告生成 */
export async function cancelClassificationGeneration(id: number) {
  const res: any = await client.post(`/classification-reports/${id}/cancel-generation`)
  return res.data
}

export async function getClassificationGenerationStatus(id: number) {
  const res: any = await client.get(`/classification-reports/${id}/generation-status`)
  return res.data
}

/** 系统数据预填（可按评估范围 + 分类模板过滤统计口径） */
export async function getClassificationPrefill(params: {
  db_asset_ids?: string; file_asset_ids?: string; template_id?: number
} = {}) {
  const res: any = await client.get('/classification-reports/prefill', { params })
  return res.data
}

/** 按行业获取评估依据清单（选择行业后自动带出） */
export async function getClassificationIndustryBasis(industry?: string) {
  const res: any = await client.get('/classification-reports/industry-basis', {
    params: { industry },
  })
  return res.data
}

/** 评估范围可选资产（数据资产 + 文件资产） */
export async function getClassificationScopeAssets() {
  const res: any = await client.get('/classification-reports/scope-assets')
  return res.data
}

/** 评估目的 / 评估依据的标准默认文本 */
export async function getClassificationStandards() {
  const res: any = await client.get('/classification-reports/standards')
  return res.data
}

/** AI 生成人工填报内容草稿（纯文本，用户可修改） */
export async function getClassificationAiDraft(params: {
  db_asset_ids?: string
  file_asset_ids?: string
  scope?: string
}) {
  const res: any = await client.post('/classification-reports/ai-draft', params)
  return res.data
}
