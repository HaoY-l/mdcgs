<template>
  <el-dialog v-model="visible" title="AI 生成记录" width="900px" @closed="load">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="这里记录了你发起的所有 AI 生成任务"
      description="转后台生成的任务也能在这里找回：可继续查看进度、查看生成结果并保存为模板。"
      style="margin-bottom: 12px"
    />

    <el-table :data="records" v-loading="loading" size="small" height="420">
      <el-table-column prop="name" label="模板名称" min-width="160" show-overflow-tooltip />
      <el-table-column prop="standard_file" label="标准文件" min-width="150" show-overflow-tooltip />
      <el-table-column label="状态" width="130" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.template_id" type="success" size="small" effect="plain">已保存</el-tag>
          <el-tag v-else-if="row.status === 'done'" type="success" size="small">生成完成</el-tag>
          <el-tag v-else-if="row.status === 'failed'" type="danger" size="small">生成失败</el-tag>
          <el-tag v-else-if="row.status === 'expired'" type="info" size="small" effect="plain">已过期</el-tag>
          <el-tag v-else type="warning" size="small">生成中</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="进度" min-width="150">
        <template #default="{ row }">
          <el-progress
            v-if="row.status !== 'done' && row.status !== 'expired' && row.status !== 'failed'"
            :percentage="row.progress || 0"
            :stroke-width="10"
          />
          <span v-else class="rec-step">{{ row.step || '—' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="生成结果" width="170" align="center">
        <template #default="{ row }">
          <span v-if="row.stats && row.stats.categories">
            分类 {{ row.stats.categories }} / 类型 {{ row.stats.data_types }} / 特征 {{ row.stats.features }}
          </span>
          <span v-else>—</span>
        </template>
      </el-table-column>
      <el-table-column prop="created_at" label="发起时间" width="150" align="center" />
      <el-table-column label="操作" width="190" fixed="right" align="center">
        <template #default="{ row }">
          <el-button
            v-if="row.template_id"
            link
            type="primary"
            @click="gotoTemplate(row.template_id)"
          >
            查看模板
          </el-button>
          <el-button
            v-else-if="row.status === 'done' || row.status === 'starting' || row.status === 'parsing' ||
                     row.status === 'extracting' || row.status === 'features' || row.status === 'merging'"
            link
            type="primary"
            @click="openResult(row)"
          >
            {{ row.status === 'done' ? '查看结果' : '继续查看' }}
          </el-button>
          <span v-else class="rec-step">—</span>
          <el-button link type="danger" @click="handleRemove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
      <el-button @click="load">刷新</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAITemplateHistory, removeAITemplateHistory } from '@/api/classification'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'open', token: string): void }>()

const router = useRouter()
const loading = ref(false)
const records = ref<any[]>([])

// 与父组件双向同步（不能只读 props：否则关闭一次后父组件的 true 没复位，
// 再次打开时 watcher 不触发，弹窗就打不开了）
const visible = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v),
})

watch(
  () => props.modelValue,
  (v) => {
    if (v) load()
  }
)

async function load() {
  loading.value = true
  try {
    const res: any = await getAITemplateHistory()
    records.value = res.data || []
  } catch (e: any) {
    ElMessage.error(e?.message || '加载生成记录失败')
  } finally {
    loading.value = false
  }
}

function openResult(row: any) {
  visible.value = false
  emit('open', row.token)
}


function gotoTemplate(id: number) {
  visible.value = false
  router.push('/classification/templates/' + id)
}

async function handleRemove(row: any) {
  try {
    await ElMessageBox.confirm(`确定删除生成记录「${row.name}」？`, '提示', { type: 'warning' })
  } catch {
    return
  }
  await removeAITemplateHistory(row.token)
  ElMessage.success('记录已删除')
  load()
}
</script>

<style scoped>
.rec-step {
  font-size: 12px;
  color: #909399;
}
</style>
