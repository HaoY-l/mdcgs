<template>
  <div class="page-container">
    <div class="page-header">
      <h2>资产发现</h2>
      <div class="header-actions">
        <el-button size="small" @click="fetchTasks">刷新</el-button>
        <el-button type="primary" size="small" @click="handleAdd">新增扫描任务</el-button>
      </div>
    </div>
    <el-card shadow="hover">
      <el-table :data="tasks" stripe style="width: 100%" v-loading="loading">
        <el-table-column prop="name" label="任务名称" min-width="150" />
        <el-table-column prop="ip_range" label="IP范围" min-width="180" />
        <el-table-column prop="port_range" label="端口范围" min-width="120" />
        <el-table-column label="执行方式" min-width="100">
          <template #default="{ row }">
            <el-tag size="small">{{ executeTypeLabel(row.execute_type) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="扫描状态" min-width="120">
          <template #default="{ row }">
            <el-tooltip v-if="row.status === 'failed'" :content="row.error_message || '执行失败'" placement="top">
              <el-tag type="danger" size="small">{{ statusLabel(row.status) }}</el-tag>
            </el-tooltip>
            <el-tag v-else :type="statusTag(row.status) as any" size="small">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="进度" min-width="140">
          <template #default="{ row }">
            <div v-if="row.status === 'running'" style="display: flex; align-items: center; gap: 8px;">
              <el-progress :percentage="row.progress || 0" :stroke-width="16" style="flex: 1" />
            </div>
            <span v-else-if="row.status === 'completed'" style="color: var(--success-text)">已完成</span>
            <span v-else-if="row.status === 'failed'" style="color: var(--danger-text)">执行失败</span>
            <span v-else style="color: var(--info-text)">--</span>
          </template>
        </el-table-column>
        <el-table-column label="最后执行" min-width="155">
          <template #default="{ row }">{{ row.last_run_at ? formatTime(row.last_run_at) : '-' }}</template>
        </el-table-column>
        <el-table-column prop="asset_count" label="发现资产" min-width="80" />
        <el-table-column label="操作" min-width="260" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status !== 'running'" link type="primary" size="small" @click="handleStart(row)">开始</el-button>
            <el-button v-if="row.status === 'running'" link type="warning" size="small" @click="handleStop(row)">停止</el-button>
            <el-button v-if="row.status === 'completed' && row.asset_count > 0" link type="success" size="small" @click="handleViewResult(row)">查看结果</el-button>
            <el-button v-if="row.status !== 'running'" link type="primary" size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="pagination-wrapper" v-if="total > 0">
        <el-pagination v-model:current-page="currentPage" :page-size="pageSize" :total="total" layout="total, prev, pager, next" @current-change="fetchTasks" />
      </div>
    </el-card>

    <!-- 查看结果弹窗 -->
    <el-dialog v-model="showResultDialog" :title="'扫描结果 - ' + (resultTaskName)" width="600px">
      <el-table :data="discoveredAssets" stripe style="width: 100%" v-loading="resultLoading" size="small">
        <el-table-column prop="host" label="主机" min-width="140" />
        <el-table-column prop="port" label="端口" width="80" />
        <el-table-column prop="asset_type" label="类型" width="80">
          <template #default="{ row }">{{ row.asset_type || '未知' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'claimed' ? 'success' : 'info'" size="small">
              {{ row.status === 'claimed' ? '已认领' : row.status === 'ignored' ? '已忽略' : '待处理' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="handleCreateAsset(row)">
              {{ row.status === 'claimed' ? '已创建' : '创建资产' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="!discoveredAssets.length && !resultLoading" description="未发现开放端口" />
    </el-dialog>

    <!-- 新增扫描任务弹窗 -->
    <el-dialog v-model="showDialog" :title="isEdit ? '编辑扫描任务' : '新增扫描任务'" width="550px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="任务名称" required><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="执行方式" required>
          <el-radio-group v-model="form.execute_type">
            <el-radio value="manual">手动</el-radio>
            <el-radio value="periodic">周期</el-radio>
          </el-radio-group>
        </el-form-item>
        <template v-if="form.execute_type === 'periodic'">
          <el-form-item label="执行频率" required>
            <el-radio-group v-model="form.schedule_freq">
              <el-radio value="daily">每天</el-radio>
              <el-radio value="weekly">每周</el-radio>
              <el-radio value="monthly">每月</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="执行时间" required>
            <el-time-picker v-model="form.schedule_time" format="HH:mm" placeholder="选择时间" style="width: 140px" />
          </el-form-item>
          <el-form-item v-if="form.schedule_freq === 'weekly'" label="选择星期" required>
            <el-checkbox-group v-model="form.schedule_week_days">
              <el-checkbox :label="1">周一</el-checkbox>
              <el-checkbox :label="2">周二</el-checkbox>
              <el-checkbox :label="3">周三</el-checkbox>
              <el-checkbox :label="4">周四</el-checkbox>
              <el-checkbox :label="5">周五</el-checkbox>
              <el-checkbox :label="6">周六</el-checkbox>
              <el-checkbox :label="0">周日</el-checkbox>
            </el-checkbox-group>
          </el-form-item>
          <el-form-item v-if="form.schedule_freq === 'monthly'" label="选择日期" required>
            <el-select v-model="form.schedule_month_day" style="width: 120px">
              <el-option v-for="d in 31" :key="d" :label="d + '日'" :value="d" />
            </el-select>
          </el-form-item>
        </template>
        <el-form-item label="IP范围" required>
          <el-input v-model="form.ip_range" placeholder="192.168.1.0/24">
            <template #suffix>
              <el-tooltip content="支持格式：
• 单个IP：192.168.1.100
• CIDR：192.168.1.0/24
• 逗号分隔：192.168.1.1,192.168.1.2
• 范围：192.168.1.1-192.168.1.50
最多支持256个IP地址" placement="top" :enterable="false">
                <el-icon style="cursor: pointer; color: var(--info-text);"><QuestionFilled /></el-icon>
              </el-tooltip>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item label="端口范围">
          <el-input v-model="form.port_range" placeholder="如：80,443,3306 或 1-1000" />
          <div class="form-tip">留空则自动扫描常见数据库端口</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSave">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElIcon } from 'element-plus'
import { QuestionFilled } from '@element-plus/icons-vue'
import client from '@/api/client'
import { getScanTasks, createScanTask, updateScanTask, deleteScanTask, startScanTask, stopScanTask } from '@/api/assets'

const router = useRouter()
const loading = ref(false)
const submitting = ref(false)
const tasks = ref<any[]>([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(20)
const showDialog = ref(false)

const isEdit = ref(false)
const editId = ref<number | null>(null)

// 自动刷新定时器
let refreshTimer: number | null = null

const form = reactive({
  name: '', execute_type: 'manual', cron_expression: '',
  ip_range: '', port_range: '',
  business_dept: '', app_system: '',
  schedule_freq: 'daily', schedule_time: null as Date | null,
  schedule_week_days: [] as number[], schedule_month_day: 1,
})

// 查看结果
const showResultDialog = ref(false)
const resultLoading = ref(false)
const resultTaskName = ref('')
const resultTaskId = ref(0)
const discoveredAssets = ref<any[]>([])

const statusMap: Record<string, { label: string; tag: string }> = {
  pending: { label: '待执行', tag: 'info' },
  running: { label: '执行中', tag: 'warning' },
  completed: { label: '已完成', tag: 'success' },
  failed: { label: '执行失败', tag: 'danger' },
  stopped: { label: '已停止', tag: 'info' },
}

function statusLabel(status: string): string { return statusMap[status]?.label || status }
function statusTag(status: string): 'success' | 'warning' | 'info' | 'danger' | 'primary' | 'error' | '' { return (statusMap[status]?.tag || 'info') as 'success' | 'warning' | 'info' | 'danger' | 'primary' | 'error' | '' }
function executeTypeLabel(type: string): string { return type === 'periodic' ? '周期执行' : '手动执行' }
function formatTime(time: string): string {
  if (!time) return '-'
  try {
    const d = new Date(time)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  } catch { return time }
}

async function fetchTasks() {
  loading.value = true
  try {
    const res = await getScanTasks({ page: currentPage.value, page_size: pageSize.value })
    tasks.value = res.data?.items || []
    total.value = res.data?.total || 0
  } finally { loading.value = false }
}

function handleAdd() {
  isEdit.value = false
  editId.value = null
  form.name = ''; form.execute_type = 'manual'; form.cron_expression = ''; form.ip_range = ''; form.port_range = ''; form.business_dept = ''; form.app_system = ''
  form.schedule_freq = 'daily'; form.schedule_time = null; form.schedule_week_days = []; form.schedule_month_day = 1
  showDialog.value = true
}

function handleEdit(row: any) {
  isEdit.value = true
  editId.value = row.id
  form.name = row.name
  form.execute_type = row.execute_type || 'manual'
  form.cron_expression = row.cron_expression || ''
  form.ip_range = row.ip_range || ''
  form.port_range = row.port_range || ''
  form.business_dept = row.business_dept || ''
  form.app_system = row.app_system || ''
  form.schedule_freq = 'daily'; form.schedule_time = null; form.schedule_week_days = []; form.schedule_month_day = 1
  // 解析 cron 回显
  if (form.cron_expression) {
    const parts = form.cron_expression.trim().split(/\s+/)
    if (parts.length >= 6) {
      const [, minute, hour, day, , dayOfWeek] = parts
      const h = parseInt(hour, 10); const m = parseInt(minute, 10)
      if (!isNaN(h) && !isNaN(m)) {
        const d = new Date(); d.setHours(h, m, 0, 0); form.schedule_time = d
      }
      if (dayOfWeek !== '*' && dayOfWeek !== '?') {
        form.schedule_freq = 'weekly'
        form.schedule_week_days = dayOfWeek.split(',').map(Number)
      } else if (day !== '*' && day !== '?') {
        form.schedule_freq = 'monthly'
        form.schedule_month_day = parseInt(day, 10) || 1
      } else {
        form.schedule_freq = 'daily'
      }
    }
  }
  showDialog.value = true
}

function buildCronExpression(): string {
  if (form.execute_type !== 'periodic') return ''
  const time = form.schedule_time
  if (!time) return ''
  const h = time.getHours().toString().padStart(2, '0')
  const m = time.getMinutes().toString().padStart(2, '0')
  if (form.schedule_freq === 'daily') return `0 ${m} ${h} * * ?`
  if (form.schedule_freq === 'weekly') {
    if (!form.schedule_week_days.length) return ''
    return `0 ${m} ${h} ? * ${form.schedule_week_days.join(',')}`
  }
  if (form.schedule_freq === 'monthly') return `0 ${m} ${h} ${form.schedule_month_day} * ?`
  return ''
}

async function handleSave() {
  if (!form.name || !form.ip_range) { ElMessage.warning('请填写必要信息'); return }
  if (form.execute_type === 'periodic') {
    if (!form.schedule_time) { ElMessage.warning('请选择执行时间'); return }
    if (form.schedule_freq === 'weekly' && !form.schedule_week_days.length) { ElMessage.warning('请选择至少一天'); return }
  }
  submitting.value = true
  try {
    const payload: Record<string, any> = { ...form }
    if (form.execute_type === 'periodic') payload.cron_expression = buildCronExpression()
    if (isEdit.value && editId.value) {
      await updateScanTask(editId.value, payload)
      ElMessage.success('更新成功')
    } else {
      await createScanTask(payload)
      ElMessage.success('创建成功')
    }
    showDialog.value = false
    fetchTasks()
  } finally { submitting.value = false }
}

async function handleStart(row: any) {
  try {
    await startScanTask(row.id)
    ElMessage.success('任务已启动')
    fetchTasks()
  } catch {}
}

async function handleStop(row: any) {
  try {
    await stopScanTask(row.id)
    ElMessage.success('任务已停止')
    fetchTasks()
  } catch {}
}

async function handleDelete(row: any) {
  try {
    await deleteScanTask(row.id)
    ElMessage.success('已删除')
    fetchTasks()
  } catch {}
}

async function handleViewResult(row: any) {
  resultTaskName.value = row.name
  resultTaskId.value = row.id
  showResultDialog.value = true
  resultLoading.value = true
  try {
    const res = await client.get(`/scan-tasks/${row.id}/discovered?page_size=100`)
    const data = res?.data || {}
    discoveredAssets.value = data.items || data || []
  } catch {
    ElMessage.error('获取扫描结果失败')
    discoveredAssets.value = []
  } finally {
    resultLoading.value = false
  }
}

function handleCreateAsset(row: any) {
  // 导航到资产列表页，并传入主机和端口参数
  router.push(`/assets?quick_host=${row.host}&quick_port=${row.port}`)
}

onMounted(() => {
  fetchTasks()
  startAutoRefresh()
})

onUnmounted(() => {
  if (refreshTimer) {
    clearInterval(refreshTimer)
    refreshTimer = null
  }
})

// 自动刷新：有运行中任务时每 5s 刷新，空闲时每 10s 刷新
// 保持空闲时也轮询，以便及时发现定时任务触发的状态变化
let tickCount = 0
function startAutoRefresh() {
  if (refreshTimer) return
  refreshTimer = window.setInterval(() => {
    tickCount++
    const hasRunning = tasks.value.some(t => t.status === 'running')
    // 有运行中任务每次都刷新，空闲时每 2 次（10s）刷新一次
    if (hasRunning || tickCount % 2 === 0) {
      fetchTasks()
    }
  }, 5000)
}
</script>

<style scoped>
.header-actions { display: flex; align-items: center; gap: 8px; }
.pagination-wrapper { display: flex; justify-content: center; margin-top: 20px; }
.form-tip { font-size: 12px; color: var(--info-text); margin-top: 4px; line-height: 1.4; }
</style>