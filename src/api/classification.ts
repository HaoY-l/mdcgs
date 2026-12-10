import client from './client'

// ===== 分类分级模板 =====
export async function getTemplates(params: Record<string, any> = {}) {
  return client.get('/templates', { params })
}

export async function createTemplate(data: Record<string, any>) {
  return client.post('/templates', data)
}

export async function getTemplateDetail(id: number) {
  return client.get(`/templates/${id}`)
}

export async function updateTemplate(id: number, data: Record<string, any>) {
  return client.put(`/templates/${id}`, data)
}

export async function deleteTemplate(id: number) {
  return client.delete(`/templates/${id}`)
}

export async function copyTemplate(id: number) {
  return client.post(`/templates/${id}/copy`)
}

export async function activateTemplate(id: number) {
  return client.post(`/templates/${id}/activate`)
}

export async function deactivateTemplate(id: number) {
  return client.post(`/templates/${id}/deactivate`)
}

// ===== 分类目录 =====
export async function createCategory(templateId: number, data: Record<string, any>) {
  return client.post(`/templates/${templateId}/categories`, data)
}

export async function updateCategory(templateId: number, catId: number, data: Record<string, any>) {
  return client.put(`/templates/${templateId}/categories/${catId}`, data)
}

export async function deleteCategory(templateId: number, catId: number) {
  return client.delete(`/templates/${templateId}/categories/${catId}`)
}

export async function getCategoryTree(templateId: number) {
  return client.get(`/templates/${templateId}/categories/tree`)
}

// ===== 数据类型 =====
export async function getDataTypes(templateId: number, params: Record<string, any> = {}) {
  return client.get(`/templates/${templateId}/data-types`, { params })
}

export async function createDataType(templateId: number, data: Record<string, any>) {
  return client.post(`/templates/${templateId}/data-types`, data)
}

export async function updateDataType(templateId: number, typeId: number, data: Record<string, any>) {
  return client.put(`/templates/${templateId}/data-types/${typeId}`, data)
}

export async function deleteDataType(templateId: number, typeId: number) {
  return client.delete(`/templates/${templateId}/data-types/${typeId}`)
}

// ===== 数据特征 =====
export async function getFeatures(templateId: number, params: Record<string, any> = {}) {
  return client.get(`/templates/${templateId}/features`, { params })
}

export async function createFeature(templateId: number, data: Record<string, any>) {
  return client.post(`/templates/${templateId}/features`, data)
}

export async function updateFeature(templateId: number, featureId: number, data: Record<string, any>) {
  return client.put(`/templates/${templateId}/features/${featureId}`, data)
}

export async function deleteFeature(templateId: number, featureId: number) {
  return client.delete(`/templates/${templateId}/features/${featureId}`)
}

// ===== 数据分级 =====
export async function getLevels() {
  return client.get('/levels')
}

export async function updateLevel(id: number, data: Record<string, any>) {
  return client.put(`/levels/${id}`, data)
}

export async function deleteLevel(id: number) {
  return client.delete(`/levels/${id}`)
}


// ===== 脱敏规则 =====
export async function getMaskingRules(params: Record<string, any> = {}) {
  return client.get('/masking-rules', { params })
}

export async function createMaskingRule(data: Record<string, any>) {
  return client.post('/masking-rules', data)
}

export async function updateMaskingRule(id: number, data: Record<string, any>) {
  return client.put(`/masking-rules/${id}`, data)
}

export async function deleteMaskingRule(id: number) {
  return client.delete(`/masking-rules/${id}`)
}

export async function activateMaskingRule(id: number) {
  return client.post(`/masking-rules/${id}/activate`)
}

export async function deactivateMaskingRule(id: number) {
  return client.post(`/masking-rules/${id}/deactivate`)
}

// ===== 加密方式 =====
export async function getEncryptionTypes(params: Record<string, any> = {}) {
  return client.get('/encryption-types', { params })
}

export async function createEncryptionType(data: Record<string, any>) {
  return client.post('/encryption-types', data)
}

export async function updateEncryptionType(id: number, data: Record<string, any>) {
  return client.put(`/encryption-types/${id}`, data)
}

export async function deleteEncryptionType(id: number) {
  return client.delete(`/encryption-types/${id}`)
}

// ===== 模板导入 =====

export async function validateTemplateImport(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return client.post('/templates/import/validate', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export async function importTemplateFromExcel(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return client.post('/templates/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

// ===== AI 生成模板 =====

/** 上传行业标准（+可选辅助标准）启动 AI 生成，返回草稿 token */
export async function generateTemplateByAI(
  file: File,
  auxFiles: File[],
  meta: {
    name: string
    description?: string
    template_type?: string
    extra_prompt?: string
  }
) {
  const formData = new FormData()
  formData.append('file', file)
  auxFiles.forEach((f) => formData.append('aux_files', f))
  formData.append('name', meta.name)
  formData.append('description', meta.description || '')
  formData.append('template_type', meta.template_type || 'custom')
  formData.append('extra_prompt', meta.extra_prompt || '')
  return client.post('/templates/ai/generate', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 300000,
  })
}

/** 轮询 AI 生成状态 */
export async function getAITemplateStatus(token: string) {
  return client.get(`/templates/ai/generate/${token}`)
}

/** 把 AI 草稿保存为正式模板 */
export async function createTemplateFromAI(data: {
  token: string
  name: string
  description?: string
  template_type?: string
  is_active?: boolean
}) {
  return client.post('/templates/ai/create', data)
}

/** AI 生成记录（找回转后台生成的任务） */
export async function getAITemplateHistory() {
  return client.get('/templates/ai/history')
}

/** 删除一条 AI 生成记录 */
export async function removeAITemplateHistory(token: string) {
  return client.delete(`/templates/ai/history/${token}`)
}


/** 级别显示方式：code（显示 L1/L2）/ name（显示核心数据/重要数据） */
export async function getLevelDisplayMode() {
  return client.get('/levels/display-mode')
}

/** 保存级别显示方式（全局开关，立即生效） */
export async function updateLevelDisplayMode(data: { display_mode: string }) {
  return client.put('/levels/display-mode', data)
}
