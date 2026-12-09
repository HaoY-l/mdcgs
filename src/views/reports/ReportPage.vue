<template>
  <PageShell title="报告中心" description="各类数据安全报告的生成与管理">

    <!-- ============ 统计卡片 ============ -->
    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-icon total"><el-icon :size="22"><Document /></el-icon></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.total }}</div>
          <div class="stat-label">报告总数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon completed"><el-icon :size="22"><CircleCheck /></el-icon></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.completed }}</div>
          <div class="stat-label">已生成</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon generating"><el-icon :size="22"><Loading /></el-icon></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.generating }}</div>
          <div class="stat-label">生成中</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon draft"><el-icon :size="22"><EditPen /></el-icon></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.draft }}</div>
          <div class="stat-label">草稿</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon failed"><el-icon :size="22"><CircleClose /></el-icon></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.failed }}</div>
          <div class="stat-label">生成失败</div>
        </div>
      </div>
    </div>

    <!-- ============ 操作栏 ============ -->
    <div class="action-bar">
      <div class="filter-group">
        <el-input
          v-model="filters.keyword"
          placeholder="报告编号 / 标题"
          clearable
          style="width: 220px"
          @clear="fetchList"
          @keyup.enter="fetchList"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>

        <el-select
          v-model="filters.report_type"
          placeholder="报告类型"
          clearable
          style="width: 220px"
          @change="fetchList"
        >
          <el-option
            v-for="t in reportTypes"
            :key="t.value"
            :label="t.label"
            :value="t.value"
          />
        </el-select>

        <el-select
          v-model="filters.status"
          placeholder="状态"
          clearable
          style="width: 140px"
          @change="fetchList"
        >
          <el-option label="草稿" value="draft" />
          <el-option label="已完成" value="completed" />
          <el-option label="生成中" value="generating" />
          <el-option label="生成失败" value="failed" />
          <el-option label="待生成" value="pending" />
        </el-select>
      </div>

      <el-button type="primary" @click="openCreateDialog">
        <el-icon style="margin-right: 4px"><Plus /></el-icon>新建报告
      </el-button>
    </div>

    <!-- ============ 报告列表 ============ -->
    <DataTable
      :data="list"
      :loading="listLoading"
      :total="total"
      :current-page="page"
      :page-size="pageSize"
      @page-change="onPageChange"
    >
      <el-table-column prop="report_no" label="报告编号" min-width="175" />
      <el-table-column prop="report_type_label" label="报告类型" min-width="170">
        <template #default="{ row }">
          <el-tag size="small" effect="plain" type="info">{{ (row as CenterReportRow).report_type_label }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="title" label="报告标题" min-width="200" show-overflow-tooltip />
      <el-table-column prop="description" label="评估范围" min-width="150" show-overflow-tooltip>
        <template #default="{ row }">{{ (row as CenterReportRow).description || '—' }}</template>
      </el-table-column>
      <el-table-column label="状态" width="110">
        <template #default="{ row }">
          <el-tag
            v-if="(row as CenterReportRow).status === 'completed'"
            type="success" size="small" effect="light"
          >已生成</el-tag>
          <el-tag
            v-else-if="(row as CenterReportRow).status === 'generating'"
            type="primary" size="small" effect="light"
          >生成中</el-tag>
          <el-tag
            v-else-if="(row as CenterReportRow).status === 'failed'"
            type="danger" size="small" effect="light"
          >生成失败</el-tag>
          <el-tag
            v-else-if="(row as CenterReportRow).status === 'draft'"
            type="warning" size="small" effect="light"
          >草稿</el-tag>
          <el-tag
            v-else-if="(row as CenterReportRow).need_regenerate"
            type="warning" size="small" effect="light"
          >需重新生成</el-tag>
          <el-tag v-else type="info" size="small" effect="light">
            {{ (row as CenterReportRow).status_label }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="file_format" label="格式" width="80">
        <template #default="{ row }">
          <span v-if="(row as CenterReportRow).file_format">
            {{ (row as CenterReportRow).file_format.toUpperCase() }}
          </span>
          <span v-else>—</span>
        </template>
      </el-table-column>
      <el-table-column prop="file_size" label="文件大小" width="100">
        <template #default="{ row }">
          <span v-if="(row as CenterReportRow).file_size">{{ formatSize((row as CenterReportRow).file_size) }}</span>
          <span v-else>—</span>
        </template>
      </el-table-column>
      <el-table-column prop="updated_at" label="更新时间" min-width="165">
        <template #default="{ row }">{{ formatTime((row as CenterReportRow).updated_at || (row as CenterReportRow).created_at) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="270" fixed="right">
        <template #default="{ row }">
          <div class="action-btns">
            <el-button
              v-if="(row as CenterReportRow).editable"
              type="primary" link size="small"
              @click="openEditor(row as CenterReportRow)"
            >编辑</el-button>
            <el-button
              v-if="(row as CenterReportRow).downloadable || (row as CenterReportRow).editable"
              type="success" link size="small"
              @click="downloadReport(row as CenterReportRow)"
            >{{ (row as CenterReportRow).need_regenerate ? '重新生成' : '下载' }}</el-button>
            <el-button
              v-if="(row as CenterReportRow).editable"
              type="success" link size="small"
              @click="copyReport(row as CenterReportRow)"
            >复制</el-button>
            <el-button
              type="danger" link size="small"
              @click="removeReport(row as CenterReportRow)"
            >删除</el-button>
          </div>
        </template>
      </el-table-column>
    </DataTable>

    <!-- ============ 新建报告：类型选择 ═══���════════ -->
    <el-dialog v-model="createVisible" title="新建报告" width="720px" align-center>
      <div class="type-grid">
        <div
          v-for="t in reportTypes"
          :key="t.value"
          class="type-card"
          @click="selectType(t)"
        >
          <div class="type-icon" :class="t.value">
            <el-icon :size="20"><component :is="iconOf(t)" /></el-icon>
          </div>
          <div class="type-body">
            <div class="type-title">
              {{ t.label }}
              <span v-if="t.standard" class="type-std">{{ t.standard }}</span>
            </div>
            <div class="type-desc">{{ t.description }}</div>
          </div>
        </div>
      </div>
    </el-dialog>
  </PageShell>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Document, CircleCheck, CircleClose, Loading, EditPen, Search, Plus,
  DataAnalysis, WarningFilled,
} from '@element-plus/icons-vue'
import PageShell from '@/components/common/PageShell.vue'
import DataTable from '@/components/common/DataTable.vue'
import { getReportTypes, type ReportTypeOption } from '@/api/reports'
import { getCenterReports, type CenterReportRow } from '@/api/reportCenter'
import { downloadReport as downloadTaskReport } from '@/api/reports'
import {
  deleteClassificationReport, copyClassificationReport,
} from '@/api/classificationReport'
import { deleteRiskAssessment, copyRiskAssessment } from '@/api/riskAssessment'

const router = useRouter()
const activeTab = ref('classification')
const list = ref<CenterReportRow[]>([])
const listLoading = ref(false)
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const filters = reactive({ keyword: '', report_type: '', status: '' })
const reportTypes = ref<any[]>([])
const createVisible = ref(false)

const stats = reactive({
  total: 0, completed: 0, generating: 0, failed: 0, draft: 0,
})

const ICONS: Record<string, any> = {
  classification_catalog: DataAnalysis,
  data_security_risk: WarningFilled,
}

function iconOf(t: any) {
  return ICONS[t.value] || Document
}

function formatTime(v?: string | null) {
  if (!v) return '—'
  return v.replace('T', ' ').slice(0, 19)
}

function formatSize(n?: number | null) {
  if (!n) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

async function fetchList() {
  listLoading.value = true
  try {
    const d = await getCenterReports({
      page: page.value,
      page_size: pageSize.value,
      keyword: filters.keyword || undefined,
      report_type: filters.report_type || undefined,
      status: filters.status || undefined,
    })
    list.value = d.items || []
    total.value = d.total || 0
    if (d.stats) Object.assign(stats, d.stats)
  } catch (e: any) {
    ElMessage.error(e?.message || '加载报告列表失败')
  } finally {
    listLoading.value = false
  }
}

function onPageChange(payload: { page: number; pageSize: number }) {
  page.value = payload.page
  pageSize.value = payload.pageSize
  fetchList()
}

function openCreateDialog() {
  createVisible.value = true
}

function selectType(t: any) {
  createVisible.value = false
  // 直接进入该类型的报告编辑界面（不经过列表页）
  if (t.value === 'data_security_risk') {
    router.push({ path: '/reports/risk', query: { new: '1' } })
  } else {
    router.push({ path: '/reports/classification', query: { new: '1' } })
  }
}

function openEditor(row: CenterReportRow) {
  if (row.source === 'classification') {
    router.push({ path: '/reports/classification', query: { id: String(row.source_id) } })
  } else if (row.source === 'risk') {
    router.push({ path: '/reports/risk', query: { id: String(row.source_id) } })
  }
}

async function copyReport(row: CenterReportRow) {
  try {
    if (row.source === 'risk') {
      await copyRiskAssessment(row.source_id)
    } else {
      await copyClassificationReport(row.source_id)
    }
    ElMessage.success('已复制')
    fetchList()
  } catch (e: any) {
    ElMessage.error(e?.message || '复制失败')
  }
}

async function downloadReport(row: CenterReportRow) {
  // 已生成且内容未变更 → 直接下载
  if (row.report_id && row.downloadable && !row.need_regenerate) {
    try {
      await downloadTaskReport(row.report_id)
    } catch (e: any) {
      ElMessage.error(e?.message || '下载失败')
    }
    return
  }
  // 尚未生成 / 生成后内容已修改 → 进入对应报告的编辑器，定位到「汇总与报告」并自动重新生成
  if (row.editable) {
    ElMessage.info(
      row.need_regenerate
        ? '报告内容已修改，正在重新生成…'
        : '该报告尚未生成，正在进入编辑界面生成…',
    )
    const path = row.source === 'risk' ? '/reports/risk' : '/reports/classification'
    router.push({ path, query: { id: String(row.source_id), gen: '1' } })
    return
  }
  ElMessage.warning('报告尚未生成完成，暂不可下载')
}

async function removeReport(row: CenterReportRow) {
  try {
    await ElMessageBox.confirm(
      `确定删除「${row.title || row.report_no}」？该操作不可恢复，已生成的报告文件也会一并删除。`,
      '删除确认', { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' }
    )
  } catch { return }
  try {
    if (row.source === 'classification') {
      await deleteClassificationReport(row.source_id)
    } else if (row.source === 'risk') {
      await deleteRiskAssessment(row.source_id)
    } else if (row.source === 'generated' && row.report_id) {
      const { deleteReport } = await import('@/api/reports')
      await deleteReport(row.report_id)
    } else {
      ElMessage.warning('该类型暂不支持在此删除')
      return
    }
    ElMessage.success('已删除')
    fetchList()
  } catch (e: any) {
    ElMessage.error(e?.message || '删除失败')
  }
}

onMounted(async () => {
  try {
    const res: any = await getReportTypes()
    reportTypes.value = (res as any)?.data || res || []
  } catch {
    reportTypes.value = []
  }
  fetchList()
})
</script>

<style scoped>
.stats-row {
  display: flex; gap: 14px; margin-bottom: 18px; flex-wrap: wrap;
}
.stat-card {
  flex: 1; min-width: 150px; display: flex; align-items: center; gap: 12px;
  padding: 14px 16px; background: var(--bg-surface);
  border: 1px solid var(--border-default); border-radius: 10px;
}
.stat-icon {
  width: 40px; height: 40px; border-radius: 8px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  background: var(--bg-surface-sunken); color: var(--accent-text);
}
.stat-icon.completed { color: #52c41a; }
.stat-icon.generating { color: #1890ff; }
.stat-icon.failed { color: #ff4d4f; }
.stat-icon.draft { color: #faad14; }
.stat-value { font-size: 22px; font-weight: 700; color: var(--fg-default); line-height: 1.2; }
.stat-label { font-size: 12px; color: var(--fg-subtle); margin-top: 2px; }

.action-bar {
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; margin-bottom: 14px; flex-wrap: wrap;
}
.filter-group { display: flex; gap: 10px; flex-wrap: wrap; }
.action-btns { display: flex; gap: 6px; flex-wrap: wrap; }

.type-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 14px;
}
.type-card {
  display: flex; gap: 14px; padding: 16px;
  background: var(--bg-surface); border: 1px solid var(--border-default);
  border-radius: 10px; cursor: pointer; transition: border-color 0.2s, box-shadow 0.2s;
}
.type-card:hover { border-color: var(--accent-text); box-shadow: 0 2px 10px rgba(0,0,0,0.06); }
.type-icon {
  width: 40px; height: 40px; border-radius: 8px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  background: var(--bg-surface-sunken); color: var(--accent-text);
}
.type-icon.data_security_risk { color: #faad14; }
.type-body { min-width: 0; flex: 1; }
.type-title {
  font-size: 14px; font-weight: 600; color: var(--fg-default);
  display: flex; align-items: center; gap: 8px; margin-bottom: 6px; flex-wrap: wrap;
}
.type-std {
  font-size: 11px; font-weight: 400; color: var(--fg-subtle);
  border: 1px solid var(--border-default); border-radius: 4px; padding: 1px 6px;
}
.type-desc {
  font-size: 12px; color: var(--fg-subtle); line-height: 1.6; margin-bottom: 8px;
}
</style>
