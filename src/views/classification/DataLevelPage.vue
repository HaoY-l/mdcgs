<template>
  <PageShell title="数据分级" description="配置数据安全分级的颜色、管控原则及敏感属性，启用/停用后自动同步到其他模块">
    <div class="content-wrap">
      <!-- 全局级别显示方式 -->
      <div class="toolbar">
        <span class="toolbar-label">级别显示方式</span>
        <el-radio-group v-model="displayMode" @change="handleDisplayModeChange">
          <el-radio-button value="code">编码（L1、L2…）</el-radio-button>
          <el-radio-button value="name">名称（核心数据、重要数据…）</el-radio-button>
        </el-radio-group>
        <span class="toolbar-tip">全站统一生效：数据目录、分类任务、数量分级、敏感表盘、报告等地方的级别都按这个显示</span>
      </div>

      <!-- 分级列表 -->
      <DataTable :data="levels" :loading="loading" stripe v-bind="$attrs" size="small">
        <el-table-column prop="level_code" label="级别" min-width="72" />
        <el-table-column label="级别名称" min-width="130">
          <template #default="{ row }">
            <el-input
              v-if="row.editing"
              v-model="row.edit_name"
              size="small"
              maxlength="50"
              placeholder="如：核心数据"
            />
            <span v-else class="text-ellipsis">{{ row.level_name || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="颜色" min-width="76">
          <template #default="{ row }">
            <el-color-picker v-if="row.editing" v-model="row.edit_color" size="small" />
            <div v-else class="color-dot" :style="{ background: row.color || CHART_TEXT.subtle() }" />
          </template>
        </el-table-column>
        <el-table-column label="是否敏感" min-width="86" align="center">
          <template #default="{ row }">
            <el-switch
              v-if="row.editing"
              v-model="row.edit_sensitive"
              size="small"
            />
            <el-switch
              v-else
              :model-value="!!row.is_sensitive"
              disabled
              size="small"
            />
          </template>
        </el-table-column>
        <el-table-column label="启用" min-width="70" align="center">
          <template #default="{ row }">
            <el-switch
              :model-value="!!row.is_active"
              size="small"
              @change="handleToggleActive(row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="管控原则" min-width="260">
          <template #default="{ row }">
            <el-input
              v-if="row.editing"
              v-model="row.edit_principle"
              type="textarea"
              :rows="2"
              size="small"
            />
            <span v-else class="text-ellipsis">{{ row.control_principle || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="描述" min-width="180">
          <template #default="{ row }">
            <el-input
              v-if="row.editing"
              v-model="row.edit_description"
              type="textarea"
              :rows="2"
              size="small"
            />
            <span v-else class="text-ellipsis">{{ row.description || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" min-width="150" fixed="right">
          <template #default="{ row }">
            <el-button v-if="!row.editing" text type="primary" size="small" @click="startEdit(row)">
              编辑
            </el-button>
            <template v-else>
              <el-button text type="success" size="small" @click="saveEdit(row)">保存</el-button>
              <el-button text size="small" @click="cancelEdit(row)">取消</el-button>
            </template>
            <el-button text type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </DataTable>
    </div>
  </PageShell>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getLevels, updateLevel, deleteLevel } from '@/api/classification'
import { CHART_BG, CHART_BORDER, CHART_SEMANTIC, CHART_TEXT } from '@/utils/chart-palette'
import {
  levelDisplayMode,
  loadLevelDisplayMode,
  refreshLevels,
  saveLevelDisplayMode,
} from '@/composables/useLevels'
import { useApiError } from '@/composables/useApiError'

const { setApiError } = useApiError()

const loading = ref(false)
const levels = ref<any[]>([])

/** 全局级别显示方式（code=编码 / name=名称） */
const displayMode = ref<'code' | 'name'>('code')

async function handleDisplayModeChange(val: string | number | boolean | undefined) {
  const mode = val === 'name' ? 'name' : 'code'
  try {
    await ElMessageBox.confirm(
      `切换为「${mode === 'name' ? '名称（核心数据、重要数据…）' : '编码（L1、L2…）'}」后，全站显示的级别都会随之改变（不影响已存储的数据与匹配逻辑）。`,
      '确认切换级别显示方式',
      { type: 'warning', confirmButtonText: '确认切换', cancelButtonText: '取消' }
    )
  } catch {
    // 取消 → 还原为服务端值
    await loadLevelDisplayMode(true)
    displayMode.value = levelDisplayMode.value
    return
  }
  try {
    await saveLevelDisplayMode(mode)
    displayMode.value = levelDisplayMode.value
    await refreshLevels()
    ElMessage.success('级别显示方式已更新，全站生效')
  } catch (e) {
    await loadLevelDisplayMode(true)
    displayMode.value = levelDisplayMode.value
    setApiError(e, '级别显示方式保存失败')
  }
}



async function fetchLevels() {
  loading.value = true
  try {
    const res = await getLevels()
    const items = Array.isArray(res.data) ? res.data : []
    // 显示所有级别（包括未启用的）
    levels.value = items
      .map((l: any) => ({
        ...l,
        editing: false,
        edit_color: l.color,
        edit_sensitive: !!l.is_sensitive,
        edit_principle: l.control_principle,
        edit_description: l.description,
        edit_name: l.level_name || '',
      }))
  } finally {
    loading.value = false
  }
}

function startEdit(row: any) {
  row.editing = true
  row.edit_color = row.color
  row.edit_sensitive = !!row.is_sensitive
  row.edit_principle = row.control_principle
  row.edit_description = row.description
  row.edit_name = row.level_name || ''
}

async function saveEdit(row: any) {
  try {
    const payload: Record<string, any> = {
      color: row.edit_color,
      control_principle: row.edit_principle,
      description: row.edit_description,
      level_name: (row.edit_name || '').trim(),
    }
    if (row.edit_sensitive !== !!row.is_sensitive) {
      payload.is_sensitive = row.edit_sensitive
    }
    await updateLevel(row.id, payload)
    row.color = row.edit_color
    row.is_sensitive = row.edit_sensitive ? 1 : 0
    row.control_principle = row.edit_principle
    row.description = row.edit_description
    row.level_name = (row.edit_name || '').trim() || null
    row.editing = false
    // 刷新共享分级数据：全站（含其他页面）立即用上新的名称
    await refreshLevels()
    ElMessage.success('保存成功')
  } catch (e) {
    setApiError(e, '级别更新失败')
  }
}

function cancelEdit(row: any) {
  row.editing = false
}

async function handleToggleActive(row: any) {
  try {
    const newActive = row.is_active ? 0 : 1
    await updateLevel(row.id, { is_active: newActive })
    row.is_active = newActive
    ElMessage.success(row.is_active ? '已启用' : '已停用')
    // 停用后刷新列表（移除停用的行）
    if (!row.is_active) {
      fetchLevels()
    }
  } catch (e) {
    // 失败则恢复switch状态
    row.is_active = row.is_active ? 0 : 1
    setApiError(e, '状态更新失败')
  }
}

async function handleDelete(row: any) {
  try {
    await ElMessageBox.confirm(`确定要删除级别 ${row.level_code} 吗？`, '确认删除', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await deleteLevel(row.id)
    ElMessage.success('删除成功')
    fetchLevels()
  } catch (e) {
    setApiError(e, '删除级别失败')
  }
}

onMounted(async () => {
  await fetchLevels()
  await loadLevelDisplayMode(true)
  displayMode.value = levelDisplayMode.value
})
</script>

<style scoped>
.content-wrap {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.toolbar-label {
  font-size: 14px;
  color: var(--fg-muted);
}
.toolbar-tip {
  font-size: 12px;
  color: var(--fg-muted);
}

.color-dot {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1px solid rgba(0,0,0,0.06);
}

.text-ellipsis {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: var(--fg-muted);
  font-size: 13px;
}
</style>
