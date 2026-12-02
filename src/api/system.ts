import client from './client'

// ============================================================
// 系统设置
// ============================================================

export async function getSettings(params?: Record<string, any>) {
  return client.get('/settings', { params })
}

export async function getBasicSettings() {
  return client.get('/settings/basic')
}

export async function updateSettings(data: Record<string, any>) {
  return client.put('/settings', data)
}

export async function uploadLogo(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return client.post('/settings/logo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export async function getLogoUrl() {
  return client.get('/settings/logo-url')
}

// ============================================================
// 系统信息
// ============================================================

/** 获取后端服务版本（GET /api/v1/health，返回 data.version） */
export async function getAppVersion() {
  return client.get('/health')
}

// ============================================================
// LDAP设置
// ============================================================

export async function getLdapSettings() {
  return client.get('/settings/ldap')
}

export async function updateLdapSettings(data: Record<string, any>) {
  return client.put('/settings/ldap', data)
}

export async function testLdapConnection(data: Record<string, any>) {
  return client.post('/settings/ldap/test', data)
}

// ============================================================
// 系统监控
// ============================================================

export interface MonitorStatus {
  cpu_usage: number
  cpu_count: number
  memory_usage: number
  memory_used: string
  memory_total: string
  disk_usage: number
  disk_used: string
  disk_total: string
  load_avg_1m: number
  load_avg_5m: number
  load_avg_15m: number
  services: { name: string; status: string; uptime: string }[]
}

export interface PerformanceData {
  period: string
  timestamps: string[]
  cpu_history: number[]
  memory_history: number[]
  disk_history: number[]
  count: number
}

export async function getMonitorStatus() {
  return client.get('/monitor/status')
}

export async function getPerformanceData(params?: Record<string, any>) {
  return client.get('/monitor/performance', { params })
}

// ============================================================
// 数据备份
// ============================================================

export interface BackupItem {
  id: string
  name: string
  size: string
  size_bytes: number
  created_at: string
}

export async function getBackups() {
  return client.get('/monitor/backups')
}

export async function createBackup() {
  return client.post('/monitor/backups')
}

export async function deleteBackup(id: string) {
  return client.delete(`/monitor/backups/${id}`)
}

export async function restoreBackup(id: string) {
  return client.post(`/monitor/backups/${id}/restore`)
}

export async function downloadBackup(id: string) {
  return client.get(`/monitor/backups/${id}/download`, {
    responseType: 'blob',
  })
}

// ============================================================
// 系统日志
// ============================================================

export interface SystemLogItem {
  id: string
  name: string
  path: string
  size: string
  size_bytes: number
  updated_at: string
}

export interface LogContent {
  name: string
  lines: string[]
  total_lines: number
}

export async function getSystemLogs(params?: Record<string, any>) {
  return client.get('/monitor/logs', { params })
}

export async function getLogContent(logName: string, lines?: number, reverse?: boolean) {
  return client.get(`/monitor/logs/${encodeURIComponent(logName)}/content`, {
    params: { lines: lines || 500, reverse: reverse || false },
  })
}

export async function downloadSystemLog(logName: string) {
  return client.get('/monitor/logs/download', {
    params: { log_name: logName },
    responseType: 'blob',
  })
}

export async function deleteSystemLog(id: string) {
  return client.delete(`/monitor/logs/${id}`)
}

// ============================================================
// 审核申请
// ============================================================

export async function getAuditApplications(params: Record<string, any>) {
  return client.get('/audit-applications', { params })
}

export async function getAuditApplication(id: number) {
  return client.get(`/audit-applications/${id}`)
}

export async function approveApplication(id: number, comment?: string) {
  return client.post(`/audit-applications/${id}/approve`, { comment })
}

export async function rejectApplication(id: number, comment?: string) {
  return client.post(`/audit-applications/${id}/reject`, { comment })
}

// ============================================================
// 授权码管理
// ============================================================

export async function getAuthorizations(params: Record<string, any>) {
  return client.get('/authorizations', { params })
}

export async function getAuthorization(id: number) {
  return client.get(`/authorizations/${id}`)
}

export async function createAuthorization(data: Record<string, any>) {
  return client.post('/authorizations', data)
}

export async function invalidateAuthorization(id: number) {
  return client.post(`/authorizations/${id}/invalidate`)
}

// ============================================================
// 安全设置 - 审计日志设置
// ============================================================

export async function updateAuditLogSettings(data: Record<string, any>) {
  return client.put('/audit-logs/settings', data)
}

// ============================================================
// 开放接口
// ============================================================

export async function getApiKeys() {
  return client.get('/api-keys')
}

export async function createApiKey(data: Record<string, any>) {
  return client.post('/api-keys', data)
}

export async function deleteApiKey(id: number) {
  return client.delete(`/api-keys/${id}`)
}

/** 可授权给密钥的开放接口清单 */
export async function getApiKeyScopeOptions() {
  return client.get('/api-keys/scopes/options')
}

/** 查询密钥的接口授权 */
export async function getApiKeyScopes(keyId: number) {
  return client.get(`/api-keys/${keyId}/scopes`)
}

/** 设置密钥可调用的开放接口（空列表表示开放全部） */
export async function updateApiKeyScopes(keyId: number, endpoints: string[]) {
  return client.put(`/api-keys/${keyId}/scopes`, { endpoints })
}

// ============================================================
// 数据安全应用集成
// ============================================================

export async function getDataApps() {
  return client.get('/data-apps')
}

export async function createDataApp(data: Record<string, any>) {
  return client.post('/data-apps', data)
}

export async function deleteDataApp(id: number) {
  return client.delete(`/data-apps/${id}`)
}

export async function testDataAppConnection(id: number) {
  return client.post(`/data-apps/${id}/test`)
}

// ============================================================
// IP白名单
// ============================================================

export async function getIpWhitelist() {
  return client.get('/ip-whitelist')
}

export async function updateIpWhitelist(data: Record<string, any>) {
  return client.put('/ip-whitelist', data)
}

// ============================================================
// 密码策略
// ============================================================

export async function getPasswordPolicy() {
  return client.get('/password-policy')
}

export async function updatePasswordPolicy(data: Record<string, any>) {
  return client.put('/password-policy', data)
}

// ============================================================
// 登录锁定设置
// ============================================================

export async function getLoginLockout() {
  return client.get('/login-lockout')
}

export async function updateLoginLockout(data: Record<string, any>) {
  return client.put('/login-lockout', data)
}

// ============================================================
// 会话超时设置
// ============================================================

export async function getSessionTimeout() {
  return client.get('/session-timeout')
}

export async function updateSessionTimeout(data: Record<string, any>) {
  return client.put('/session-timeout', data)
}

// ============================================================
// 软件授权管理
// ============================================================

export interface LicenseInfo {
  activated: boolean
  machine_code: string
  start_time: string | null
  end_time: string | null
  remaining_days: number | null
  status: string
}

export async function getMachineCode() {
  return client.get('/license/machine-code')
}

export async function getLicenseInfo() {
  return client.get('/license/info-public')
}

export async function activateLicense(license_key: string) {
  return client.post('/license/activate', null, {
    params: { license_key }
  })
}

export async function deactivateLicense() {
  return client.post('/license/deactivate')
}

// ============================================================
// AI 模型配置
// ============================================================

export async function getAiSettings() {
  return client.get('/ai-settings')
}

export async function saveAiSettings(data: Record<string, any>) {
  return client.put('/ai-settings', data)
}

export async function getAiModelConfigs() {
  return client.get('/ai-model-configs')
}

export async function getAiModelConfig(id: number) {
  return client.get(`/ai-model-configs/${id}`)
}

export async function createAiModelConfig(data: Record<string, any>) {
  return client.post('/ai-model-configs', data)
}

export async function updateAiModelConfig(id: number, data: Record<string, any>) {
  return client.put(`/ai-model-configs/${id}`, data)
}

export async function deleteAiModelConfig(id: number) {
  return client.delete(`/ai-model-configs/${id}`)
}

export async function activateAiModelConfig(id: number) {
  return client.post(`/ai-model-configs/${id}/activate`)
}

export async function testAiModelConfig(id: number) {
  return client.post(`/ai-model-configs/${id}/test`)
}

export async function testAiModelConnection(data: Record<string, any>) {
  return client.post('/ai-model-configs/test-connection', data)
}

// ============================================================
// AI 厂商目录（厂商清单 / 模型清单 / 手动刷新数据源）
// ============================================================

export async function getAiProviders() {
  return client.get('/ai-providers')
}

export async function getAiProviderModels(code: string) {
  return client.get(`/ai-providers/${encodeURIComponent(code)}/models`)
}

export async function fetchAiProviderModels(data: Record<string, any>) {
  return client.post('/ai-providers/fetch-models', data)
}

export async function refreshAiProviderSource(source: string) {
  return client.post('/ai-providers/refresh', { source })
}

// ============================================================
// 文档下载
// ============================================================

export interface DocItem {
  name: string
  size_bytes: number
  size: string
  updated_at: number
}

export async function getDocs() {
  return client.get('/system/docs')
}

export async function downloadDoc(filename: string) {
  return client.get(`/system/docs/${encodeURIComponent(filename)}`, {
    responseType: 'blob',
  })
}

export async function getAiKnowledge(params?: Record<string, any>) {
  return client.get('/ai-knowledge', { params })
}

export async function uploadAiKnowledge(file: File, title?: string) {
  const formData = new FormData()
  formData.append('file', file)
  if (title) formData.append('title', title)
  return client.post('/ai-knowledge/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export async function deleteAiKnowledge(id: number) {
  return client.delete(`/ai-knowledge/${id}`)
}

export async function getAiKnowledgeHits(knowledgeId: number, params?: Record<string, any>) {
  return client.get(`/ai-knowledge/${knowledgeId}/hits`, { params })
}

// ============================================================
// 插件管理（纯上传模式）
// ============================================================

export interface PluginItem {
  name: string
  display_name: string
  description: string
  category: string
  version: string
  architectures: string[]
  upload_instructions: {
    source: string
    url: string
    file_pattern: string
    version_required: string
    notes: string
  }
  file_exists: boolean
  file_valid: boolean
  installed: boolean
  file_size: string
  file_path: string
  error: string
}

export async function getPlugins() {
  return client.get('/system/plugins')
}

/** 上传插件文件到 plugin/ 目录 */
export async function uploadPlugin(name: string, file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return client.post(`/system/plugins/${name}/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

/** 检测已上传的插件文件完整性 */
export async function validatePlugin(name: string) {
  return client.post(`/system/plugins/${name}/validate`)
}

/** 部署已上传并验证通过的插件到系统 */
export async function deployPlugin(name: string) {
  return client.post(`/system/plugins/${name}/deploy`)
}

/** 卸载插件 */
export async function uninstallPlugin(name: string) {
  return client.post(`/system/plugins/${name}/uninstall`)
}

/** 删除已上传的插件文件 */
export async function deletePluginFile(name: string) {
  return client.delete(`/system/plugins/${name}/file`)
}

/** 重启后端服务（插件部署后生效） */
export async function restartService() {
  return client.post('/system/plugins/restart')
}

// ============================================================
// 告警通知对象（人员 / Webhook）
// ============================================================

export async function getNotifyTargets(params?: Record<string, any>) {
  return client.get('/notify-targets', { params })
}

/** 规则表单用的精简选项 */
export async function getNotifyTargetOptions() {
  return client.get('/notify-targets/options')
}

export async function createNotifyTarget(data: Record<string, any>) {
  return client.post('/notify-targets', data)
}

export async function updateNotifyTarget(id: number, data: Record<string, any>) {
  return client.put(`/notify-targets/${id}`, data)
}

export async function deleteNotifyTarget(id: number) {
  return client.delete(`/notify-targets/${id}`)
}

/** 未保存时测试 Webhook */
export async function testWebhookUrl(data: { webhook_url: string; webhook_secret?: string; webhook_protocol?: string }) {
  return client.post('/notify-targets/test', data)
}

/** 对已保存的告警对象发送测试消息 */
export async function testNotifyTarget(id: number) {
  return client.post(`/notify-targets/${id}/test`)
}

/** Webhook 消息默认关键字（用于界面提示） */
export async function getWebhookKeyword() {
  return client.get('/notify-targets/webhook-keyword')
}

/** 品牌信息（LOGO + 系统名称），公开接口，登录页与顶栏共用 */
export async function getBranding() {
  return client.get('/settings/branding')
}
