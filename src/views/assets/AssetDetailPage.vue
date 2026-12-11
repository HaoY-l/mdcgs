<template>
  <div class="page-container">
    <div class="back-nav">
      <el-button link @click="$router.back()">
        <el-icon><ArrowLeft /></el-icon> 返回资产列表
      </el-button>
    </div>

    <!-- 基本信息 -->
    <el-card shadow="hover" class="mb-20" v-loading="loading">
      <template #header>
        <span><strong>{{ asset?.name || '资产详情' }}</strong></span>
        <el-tag size="small" style="margin-left: 8px">{{ asset?.asset_type }}</el-tag>
      </template>
      <el-descriptions :column="3" border>
        <el-descriptions-item label="资产名称">{{ asset?.name || '-' }}</el-descriptions-item>
        <el-descriptions-item label="数据库类型">{{ asset?.asset_type || '-' }}</el-descriptions-item>
        <el-descriptions-item label="IP地址">{{ asset?.host || '-' }}</el-descriptions-item>
        <el-descriptions-item label="端口">{{ asset?.port || '-' }}</el-descriptions-item>
        <el-descriptions-item label="数据库名">{{ asset?.database_name || '-' }}</el-descriptions-item>
        <el-descriptions-item v-if="asset?.asset_type === 'oracle'" label="服务名">{{ asset?.service_name || '-' }}</el-descriptions-item>
        <el-descriptions-item label="版本">{{ asset?.version || '-' }}</el-descriptions-item>
        <el-descriptions-item label="用户名">{{ asset?.username || '-' }}</el-descriptions-item>
        <el-descriptions-item label="更新状态">
          <el-tag :type="asset?.update_status === 'idle' ? 'success' : 'warning'" size="small">
            {{ asset?.update_status === 'idle' ? '空闲' : '更新中' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="更新时间">{{ asset?.last_update_time || '-' }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <!-- Tab: 库表结构 / 样本数据 -->
    <el-card shadow="hover">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="库表结构" name="dbs">
          <el-table :data="dbList" stripe v-loading="dbLoading" style="width: 100%" row-key="db_id" @expand-change="handleDbExpand">
            <!-- 数据库行 -->
            <el-table-column type="expand" min-width="30">
              <template #default="{ row }">
                <div style="padding: 8px 0 8px 20px; background: var(--bg-canvas); border-radius: 4px; margin: 4px;">
                  <div v-loading="row.tableLoading" style="min-height: 40px;">
                    <div v-if="!row.tables?.length && !row.tableLoading" style="color: var(--fg-subtle); font-size: 12px; padding: 6px 12px;">
                      该数据库下暂无数据表
                    </div>
                    <div v-for="tbl in row.tables" :key="tbl.id" style="margin-bottom: 8px;">
                    <div @click="toggleTable(tbl)" style="display: flex; align-items: center; gap: 8px; padding: 6px 12px; background: var(--bg-surface); border-radius: 4px; border: 1px solid var(--border-default); cursor: pointer; user-select: none;">
                      <el-icon :color="tbl._expanded ? 'var(--accent-solid)' : 'var(--fg-subtle)'">
                        <ArrowRight v-if="!tbl._expanded" /><ArrowDown v-else />
                      </el-icon>
                      <el-icon color=CHART_TEXT.accent()><Folder /></el-icon>
                      <strong style="flex: 1">{{ tbl.name }}</strong>
                      <el-tag v-if="tbl.comment" size="small" type="info" effect="plain">{{ tbl.comment }}</el-tag>
                      <span style="color: var(--info-text); font-size: 12px;">{{ tbl.row_count || 0 }} 行</span>
                      <span v-if="tbl._colsLoaded" style="color: var(--info-text); font-size: 12px;">{{ tbl.columns?.length || 0 }} 字段</span>
                      <el-tag size="small" :type="tbl._expanded ? 'primary' : 'info'" effect="plain">{{ tbl._expanded ? '收起' : '展开' }}</el-tag>
                    </div>
                    <!-- 字段列表（按需加载：展开某张表时才拉该表字段） -->
                    <div v-show="tbl._expanded" v-loading="tbl._colsLoading" style="padding: 4px 0 0 24px;">
                      <div v-if="tbl._colsLoaded && !tbl.columns?.length" style="color: var(--fg-subtle); font-size: 12px; padding: 3px 8px;">
                        该表无字段信息
                      </div>
                      <div v-for="col in tbl.columns" :key="col.id" style="display: flex; align-items: center; gap: 8px; padding: 3px 8px; font-size: 13px;">
                        <el-icon :size="12" color=CHART_TEXT.success()><Coin /></el-icon>
                        <span style="font-weight: 500; min-width: 120px;">{{ col.name }}</span>
                        <el-tag size="small" effect="plain" class="col-type-tag" :title="col.data_type">{{ col.data_type }}</el-tag>
                        <span style="color: var(--info-text); flex: 1;">{{ col.comment || '' }}</span>
                        <span style="color: var(--info-text); font-size: 12px; white-space: nowrap;">{{ tbl.row_count || 0 }} 条</span>
                        <el-tag v-if="col.is_primary_key" size="small" type="danger" effect="dark" style="min-width: 32px; text-align: center;">PK</el-tag>
                      </div>
                    </div>
                    </div>
                    <!-- 表列表分页 -->
                    <el-pagination
                      v-if="row.tableTotal > 0"
                      style="margin: 8px 0 4px 24px; justify-content: flex-end;"
                      background
                      :current-page="row.tablePage"
                      :page-size="row.tablePageSize"
                      :page-sizes="tablePageSizes"
                      :total="row.tableTotal"
                      layout="total, sizes, prev, pager, next"
                      @size-change="(s: number) => { row.tablePageSize = s; loadTablesOfDb(row, 1) }"
                      @current-change="(p: number) => loadTablesOfDb(row, p)"
                    />
                  </div>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="数据库" min-width="250">
              <template #default="{ row }">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <el-icon color=CHART_TEXT.warning()><FolderOpened /></el-icon>
                  <strong>{{ row.name }}</strong>
                  <el-tag size="small" type="info" effect="plain">{{ row.charset || 'utf8mb4' }}</el-tag>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="表数量" min-width="100" align="center">
              <template #default="{ row }">{{ row.table_count || 0 }}</template>
            </el-table-column>
          </el-table>
          <!-- 数据库列表分页 -->
          <el-pagination
            v-if="dbTotal > 0"
            style="margin-top: 12px; justify-content: flex-end;"
            background
            :current-page="dbPage"
            :page-size="dbPageSize"
            :page-sizes="dbPageSizes"
            :total="dbTotal"
            layout="total, sizes, prev, pager, next"
            @size-change="(s: number) => { dbPageSize = s; dbPage = 1; fetchDatabases() }"
            @current-change="(p: number) => { dbPage = p; fetchDatabases() }"
          />
        </el-tab-pane>

        <el-tab-pane v-if="isAdmin" label="样本数据" name="samples">
          <div style="padding: 16px">
            <el-form inline>
              <el-form-item label="数据库">
                <el-select v-model="sampleDbId" placeholder="选数据库" @change="loadSampleTables" style="width: 200px">
                  <el-option v-for="db in sampleDbList" :key="db.id || db.db_id" :label="db.name" :value="db.id || db.db_id" />
                </el-select>
              </el-form-item>
              <el-form-item label="数据表">
                <el-select v-model="sampleTableId" placeholder="选数据表" @change="loadSampleColumns" style="width: 200px">
                  <el-option v-for="tbl in sampleTables" :key="tbl.id" :label="tbl.name" :value="tbl.id" />
                </el-select>
              </el-form-item>
              <el-form-item label="字段">
                <el-select v-model="sampleColumnId" placeholder="选字段" @change="loadSamples" style="width: 200px">
                  <el-option v-for="col in sampleColumns" :key="col.id" :label="col.name" :value="col.id" />
                </el-select>
              </el-form-item>
            </el-form>
            <div v-if="samples.length > 0" style="margin-top: 16px">
              <h4>样本数据 ({{ samples.length }} 条)</h4>
              <el-table :data="samples.map((v, i) => ({ index: i + 1, value: v }))" stripe>
                <el-table-column type="index" label="#" min-width="60" />
                <el-table-column prop="value" label="值" min-width="300" />
              </el-table>
            </div>
            <div v-else-if="sampleColumnId && !sampleLoaded" style="text-align: center; padding: 40px; color: var(--info-text)">正在加载样本数据...</div>
            <div v-else-if="sampleColumnId && sampleLoaded" style="text-align: center; padding: 40px; color: var(--info-text)">
              <el-empty description="无样本数据" />
            </div>
            <div v-else style="text-align: center; padding: 40px; color: var(--info-text)">请选择数据库、表和字段查看样本数据</div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, ArrowDown, ArrowRight, FolderOpened, Folder, Coin } from '@element-plus/icons-vue'
import { getAssetDetail, getAssetSamples } from '@/api/assets'
import { useUserStore } from '@/store/user'
import { CHART_BG, CHART_BORDER, CHART_SEMANTIC, CHART_TEXT } from '@/utils/chart-palette'
import { useApiError } from '@/composables/useApiError'

const { setApiError } = useApiError()

const route = useRoute()
const assetId = Number(route.params.id)

const userStore = useUserStore()
const isAdmin = computed(() => userStore.userInfo?.role_code === 'ADMIN')

const loading = ref(false)
const dbLoading = ref(false)
const activeTab = ref('dbs')
const asset = ref<any>(null)
const dbList = ref<any[]>([])
// 数据库列表分页
const dbPage = ref(1)
const dbPageSize = ref(50)
const dbPageSizes = [50, 100, 200]
const dbTotal = ref(0)
// 表列表分页（每个数据库下的表独立分页）
const tablePageSize = ref(50)
const tablePageSizes = [50, 100, 200]

// Sample data
const sampleDbList = ref<any[]>([])
const sampleDbId = ref<number | null>(null)
const sampleTableId = ref<number | null>(null)
const sampleColumnId = ref<number | null>(null)
const sampleTables = ref<any[]>([])
const sampleColumns = ref<any[]>([])
const samples = ref<any[]>([])
const sampleLoaded = ref(false)

async function fetchAsset() {
  loading.value = true
  try {
    const res = await getAssetDetail(assetId)
    asset.value = res.data
  } finally { loading.value = false }
}

function toggleTable(tbl: any) {
  tbl._expanded = !tbl._expanded
  if (!tbl._expanded) return
  // 字段按需加载：展开某张表时才拉该表字段
  if (tbl._colsLoaded) return
  loadTableColumns(tbl)
}

async function loadTableColumns(tbl: any) {
  tbl._colsLoading = true
  try {
    const { getAssetColumns } = await import('@/api/assets')
    const res = await getAssetColumns(assetId, { table_id: tbl.id, page_size: 9999 })
    const data = res.data || {}
    tbl.columns = data.items || []
    tbl._colsLoaded = true
  } catch (e) {
    tbl.columns = []
    setApiError(e, '字段列表加载失败')
  } finally {
    tbl._colsLoading = false
  }
}

/** 展开数据库行：按需加载该库下的表（分页）
 *  Element Plus 的 expand-change 有两种载荷：
 *  展开列场景发 (row, expandedRows[])，树形表格发 (row, expanded:boolean)，这里两种都兼容
 */
function handleDbExpand(row: any, expanded: any) {
  const isExpanded = Array.isArray(expanded)
    ? expanded.some((r: any) => r === row || (r && row && r.db_id === row.db_id))
    : !!expanded
  if (!isExpanded) return
  if (row.tablesLoaded) return
  loadTablesOfDb(row, 1)
}

async function loadTablesOfDb(row: any, page: number) {
  row.tableLoading = true
  try {
    const { getAssetTables } = await import('@/api/assets')
    const res = await getAssetTables(assetId, {
      database_id: row.db_id,
      page,
      page_size: row.tablePageSize,
    })
    const data = res.data || {}
    row.tables = data.items || []
    row.tableTotal = data.total || 0
    row.tablePage = page
    row.tablesLoaded = true
  } catch (e) {
    row.tables = []
    setApiError(e, '表列表加载失败')
  } finally {
    row.tableLoading = false
  }
}

async function fetchDatabases() {
  dbLoading.value = true
  try {
    const { getAssetDatabases } = await import('@/api/assets')
    // 只拉数据库列表（分页）：表按需展开加载、字段按需展开加载
    const dbRes = await getAssetDatabases(assetId, { page: dbPage.value, page_size: dbPageSize.value })
    const data = dbRes.data || {}
    const dbs = data.items || []
    dbTotal.value = data.total || 0
    dbList.value = (Array.isArray(dbs) ? dbs : []).map((db: any) => {
      const dbId = db.id || db.db_id
      return {
        db_id: dbId,
        id: dbId,
        name: db.name || db.database_name,
        type: 'database',
        charset: db.charset || '',
        table_count: db.table_count || 0,
        // 表列表：展开该库时按需分页加载
        tables: [] as any[],
        tableTotal: 0,
        tablePage: 1,
        tablePageSize: tablePageSize.value,
        tablesLoaded: false,
        tableLoading: false,
      }
    })
  } finally { dbLoading.value = false }
}

// ===== 样本数据 =====
/** 样本数据页的数据库下拉：拉全量（与库表结构列表的分页无关） */
async function fetchSampleDbs() {
  try {
    const { getAssetDatabases } = await import('@/api/assets')
    const res = await getAssetDatabases(assetId, { page_size: 9999 })
    const items = res.data?.items || res.data || []
    sampleDbList.value = Array.isArray(items) ? items : []
  } catch (e) {
    sampleDbList.value = []
    setApiError(e, '数据库列表加载失败')
  }
}

async function loadSampleTables() {
  sampleTableId.value = null
  sampleColumnId.value = null
  samples.value = []
  sampleLoaded.value = false
  if (!sampleDbId.value) {
    sampleTables.value = []
    return
  }
  // 该库的全部表（后端已走表结构缓存，此处查询开销很小）
  try {
    const { getAssetTables } = await import('@/api/assets')
    const res = await getAssetTables(assetId, { database_id: sampleDbId.value, page_size: 9999 })
    const items = res.data?.items || res.data || []
    sampleTables.value = (Array.isArray(items) ? items : []).map((t: any) => ({ id: t.id || t.table_id, name: t.name }))
  } catch (e) {
    sampleTables.value = []
    setApiError(e, '表列表加载失败')
  }
}

async function loadSampleColumns() {
  sampleColumnId.value = null
  samples.value = []
  sampleLoaded.value = false
  if (!sampleTableId.value) {
    sampleColumns.value = []
    return
  }
  // 该表的字段（按需加载）
  try {
    const { getAssetColumns } = await import('@/api/assets')
    const res = await getAssetColumns(assetId, { table_id: sampleTableId.value, page_size: 9999 })
    const items = res.data?.items || res.data || []
    sampleColumns.value = (Array.isArray(items) ? items : []).map((c: any) => ({ id: c.id, name: c.name }))
  } catch (e) {
    sampleColumns.value = []
    setApiError(e, '字段列表加载失败')
  }
}

async function loadSamples() {
  if (!sampleDbId.value || !sampleTableId.value || !sampleColumnId.value) return
  sampleLoaded.value = false
  try {
    const res = await getAssetSamples(assetId, {
      database_id: sampleDbId.value,
      table_id: sampleTableId.value,
      column_id: sampleColumnId.value,
      limit: 5,
    })
    if (res.data?.samples) {
      samples.value = res.data.samples
    } else {
      samples.value = []
    }
  } catch (err: any) {
    if (err?.response?.data?.message?.includes('权限不足')) {
      ElMessage.warning('仅管理员可查看样本数据')
    }
    samples.value = []
  } finally {
    sampleLoaded.value = true
  }
}

onMounted(async () => {
  await fetchAsset()
  await fetchDatabases()
  // 样本数据页的数据库下拉需要全量列表（库表结构列表是分页的）
  if (isAdmin.value) await fetchSampleDbs()
})
</script>

<style scoped>
.back-nav { margin-bottom: 12px; }
.mb-20 { margin-bottom: 20px; }

/* 字段类型：enum/set 的完整定义可能几百字符，超出部分省略，悬浮可见全文 */
.col-type-tag {
  max-width: 220px;
}
.col-type-tag :deep(.el-tag__content) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
