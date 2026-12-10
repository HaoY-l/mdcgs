<template>
  <el-dialog
    v-model="visible"
    title="AI 生成模板"
    width="960px"
    top="6vh"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    @closed="handleClosed"
  >
    <!-- ============ 步骤 1：填写 + 上传 ============ -->
    <div v-if="step === 'form'">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="AI 会严格按上传的标准文件抽取分类目录与分级"
        description="「行业标准文件」是严格执行的依据；「辅助参考文件」只用于让 AI 学习术语口径，不会进入生成结果。"
        style="margin-bottom: 16px"
      />

      <el-form :model="form" label-width="100px">
        <el-form-item label="模板名称" required>
          <el-input v-model="form.name" placeholder="如：教育行业分类模板" maxlength="200" />
        </el-form-item>
        <el-form-item label="模板描述">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="2"
            placeholder="如：依据《教育行业数据分类分级指南》生成"
          />
        </el-form-item>
        <el-form-item label="模板类型">
          <el-select
            v-model="form.template_type"
            placeholder="请选择或直接输入"
            filterable
            allow-create
            default-first-option
            style="width: 100%"
          >
            <el-option label="通用模板" value="general" />
            <el-option label="金融类" value="financial" />
            <el-option label="医疗类" value="medical" />
            <el-option label="教育类" value="education" />
            <el-option label="政务类" value="government" />
          </el-select>
        </el-form-item>
        <el-form-item label="启用状态">
          <el-switch v-model="form.is_active" active-text="启用" inactive-text="停用" />
        </el-form-item>

        <el-form-item label="用户要求">
          <el-input
            v-model="form.extra_prompt"
            type="textarea"
            :rows="3"
            maxlength="2000"
            show-word-limit
            placeholder="可选。例如：只要学校侧的数据，不要教育行政部门的数据；数据特征里多补充中英文同义词"
          />
          <div class="form-tip">
            生成前就可以提要求，AI 会按要求抽取分类目录，并自动剔除不符合的类目。生成结果不满意时，
            回到这里修改要求后点「重新生成」即可。
          </div>
        </el-form-item>

        <el-form-item label="行业标准文件" required>
          <el-upload
            drag
            :auto-upload="false"
            :limit="1"
            :accept="ACCEPT"
            :file-list="stdFileList"
            :on-change="onStdChange"
            :on-remove="onStdRemove"
            :on-exceed="onStdExceed"
          >
            <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
            <div class="el-upload__text">把标准文件拖到此处，或<em>点击选择</em></div>
            <template #tip>
              <div class="el-upload__tip">
                支持 PDF / Word(docx) / Excel / txt / md，单个不超过 {{ MAX_MB }}MB。
                必须是可复制文字的文件（扫描件图片型 PDF 无法识别）。
              </div>
            </template>
          </el-upload>
        </el-form-item>

        <el-form-item label="辅助参考文件">
          <el-upload
            drag
            multiple
            :auto-upload="false"
            :limit="5"
            :accept="ACCEPT"
            :file-list="auxFileList"
            :on-change="onAuxChange"
            :on-remove="onAuxRemove"
            :on-exceed="onAuxExceed"
          >
            <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
            <div class="el-upload__text">把辅助标准拖到此处，或<em>点击选择</em></div>
            <template #tip>
              <div class="el-upload__tip">
                选填，最多 5 个。用于让 AI 学习术语与分级口径（如通用数据分类分级标准），
                <b>不会</b>作为分类条目进入生成结果。
              </div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
    </div>

    <!-- ============ 步骤 2：生成中 ============ -->
    <div v-else-if="step === 'generating'" class="gen-box">
      <el-progress
        :percentage="progress"
        :status="genStatus === 'failed' ? 'exception' : undefined"
        :stroke-width="14"
        striped
        :striped-flow="genStatus !== 'failed'"
      />
      <p class="gen-step">{{ genStep || '正在生成...' }}</p>
      <p v-if="genStatus === 'failed'" class="gen-error">{{ genError }}</p>
      <p v-else class="gen-hint">
        整份标准的解析与特征生成通常需要 1~3 分钟，生成期间请勿关闭页面。
      </p>
    </div>

    <!-- ============ 步骤 3：预览 ============ -->
    <div v-else class="preview-box">
      <div class="preview-summary">
        <el-tag v-if="draft.extra_prompt" type="warning" effect="plain" class="req-tag">
          用户要求：{{ draft.extra_prompt }}
        </el-tag>
        <el-tag type="success" effect="plain">分类目录 {{ stats.categories }}</el-tag>
        <el-tag type="success" effect="plain">数据类型 {{ stats.data_types }}</el-tag>
        <el-tag type="success" effect="plain">数据特征 {{ stats.features }}</el-tag>
        <el-tag v-if="warnCount" type="warning" effect="plain">提示 {{ warnCount }}</el-tag>
      </div>

      <el-tabs v-model="activeTab">
        <!-- 分类目录 -->
        <el-tab-pane label="分类目录" name="categories">
          <el-table
            :data="categoryTree"
            row-key="path"
            :tree-props="{ children: 'children' }"
            default-expand-all
            height="400"
            size="small"
          >
            <el-table-column prop="name" label="分类名称" min-width="200" />
            <el-table-column prop="path" label="分类路径" min-width="320" show-overflow-tooltip />
            <el-table-column label="数据分级" width="140" align="center">
              <template #default="{ row }">
                <el-tag v-if="row.level_code" :color="getLevelColor(row.level_code)" :style="levelTextStyle(row.level_code)">
                  {{ levelLabel(row.level_code) }}
                </el-tag>
                <span v-else style="color: #909399">—</span>
                <el-tag v-if="row.level_source === 'suggested'" type="warning" size="small" effect="plain" style="margin-left: 4px">
                  建议
                </el-tag>
                <el-tag v-else-if="row.level_source === 'aggregate'" type="info" size="small" effect="plain" style="margin-left: 4px">
                  子项聚合
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="标准级别" width="100" align="center">
              <template #default="{ row }">{{ row.level_text || '—' }}</template>
            </el-table-column>
            <el-table-column prop="description" label="标准说明" min-width="200" show-overflow-tooltip />
          </el-table>
        </el-tab-pane>

        <!-- 数据类型 -->
        <el-tab-pane label="数据类型" name="dataTypes">
          <el-table :data="draft.data_types || []" height="400" size="small">
            <el-table-column prop="name" label="数据类型名称" min-width="180" />
            <el-table-column prop="category_path" label="所属分类" min-width="300" show-overflow-tooltip />
            <el-table-column label="数据分级" width="140" align="center">
              <template #default="{ row }">
                <el-tag v-if="row.level_code" :color="getLevelColor(row.level_code)" :style="levelTextStyle(row.level_code)">
                  {{ levelLabel(row.level_code) }}
                </el-tag>
                <span v-else style="color: #909399">—</span>
              </template>
            </el-table-column>
            <el-table-column prop="level_text" label="标准级别" width="100" align="center">
              <template #default="{ row }">{{ row.level_text || '—' }}</template>
            </el-table-column>
            <el-table-column prop="hit_threshold" label="命中率阈值" width="100" align="center" />
          </el-table>
        </el-tab-pane>

        <!-- 数据特征 -->
        <el-tab-pane label="数据特征" name="features">
          <el-table :data="draft.features || []" height="400" size="small">
            <el-table-column prop="name" label="特征名称" min-width="160" />
            <el-table-column prop="directory_name" label="特征目录" min-width="120" />
            <el-table-column prop="rule_type" label="规则组合" width="90" align="center">
              <template #default="{ row }">
                <el-tag size="small" effect="plain">{{ row.rule_type === 'and' ? '且' : '或' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="匹配规则" min-width="480">
              <template #default="{ row }">
                <div class="rule-list">
                  <el-tag
                    v-for="(rule, idx) in row.rules"
                    :key="idx"
                    size="small"
                    effect="plain"
                    :type="fieldTagType(rule.field_type)"
                    class="rule-tag"
                  >
                    {{ fieldLabel(rule.field_type) }} · {{ matchLabel(rule.match_type) }}：{{ rule.value }}
                  </el-tag>
                </div>
              </template>
            </el-table-column>
          </el-table>
          <p class="gen-hint">
            每条特征都应同时覆盖「字段名 / 字段注释 / 字段内容」三个维度，中英文同义词都要有；
            规则引擎按「或」匹配，命中任意一条规则即视为该特征命中。
          </p>
        </el-tab-pane>

        <!-- 等级映射与提示 -->
        <el-tab-pane name="levels">
          <template #label>
            <span>等级映射与提示<el-badge v-if="warnCount" :value="warnCount" class="tab-badge" /></span>
          </template>
          <el-table :data="draft.level_mapping || []" size="small" style="margin-bottom: 12px">
            <el-table-column prop="standard_text" label="标准级别" width="140" />
            <el-table-column label="系统等级" width="140" align="center">
              <template #default="{ row }">
                <el-tag v-if="row.system_code" :color="getLevelColor(row.system_code)" :style="levelTextStyle(row.system_code)">
                  {{ row.system_code }}
                </el-tag>
                <span v-else style="color: #909399">未映射</span>
              </template>
            </el-table-column>
            <el-table-column prop="system_name" label="级别名称" min-width="120">
              <template #default="{ row }">{{ row.system_name || '—' }}</template>
            </el-table-column>
            <el-table-column label="系统状态" width="120" align="center">
              <template #default="{ row }">
                <el-tag v-if="row.system_code && !row.system_active" type="warning" size="small" effect="plain">
                  未启用
                </el-tag>
                <el-tag v-else-if="row.system_code" type="success" size="small" effect="plain">已启用</el-tag>
                <span v-else>—</span>
              </template>
            </el-table-column>
            <el-table-column label="级别来源" width="110" align="center">
              <template #default="{ row }">{{ levelSourceLabel(row.level_source) }}</template>
            </el-table-column>
          </el-table>

          <div v-if="!warnings.length" class="gen-hint">没有需要人工确认的提示。</div>
          <el-alert
            v-for="(w, idx) in warnings"
            :key="idx"
            :type="w.level === 'error' ? 'error' : w.level === 'info' ? 'info' : 'warning'"
            :title="w.category"
            :description="w.message"
            :closable="false"
            show-icon
            style="margin-bottom: 8px"
          />
          <el-button v-if="hasInactiveLevel" size="small" type="warning" plain @click="gotoLevels">
            前往「数据分级」页面启用对应等级
          </el-button>
        </el-tab-pane>
      </el-tabs>
    </div>

    <template #footer>
      <template v-if="step === 'form'">
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="starting" @click="handleStart">开始生成</el-button>
      </template>
      <template v-else-if="step === 'generating'">
        <el-button v-if="genStatus === 'failed'" type="primary" @click="backToForm">返回修改</el-button>
        <el-button v-else @click="handleBackground">后台继续生成</el-button>
      </template>
      <template v-else>
        <el-button @click="backToForm">重新生成</el-button>
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存为模板</el-button>
      </template>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, type UploadFile, type UploadFiles } from 'element-plus'
import { UploadFilled } from '@element-plus/icons-vue'
import {
  generateTemplateByAI,
  getAITemplateStatus,
  createTemplateFromAI,
} from '@/api/classification'
import { MAX_FILE_SIZE } from '@/constants/fileUpload'
import { getLevelColor, getLevelTextColor, levelLabel, loadLevels } from '@/composables/useLevels'

const props = defineProps<{ modelValue: boolean; presetToken?: string }>()
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'saved', id: number): void }>()

const router = useRouter()

const ACCEPT = '.pdf,.docx,.xlsx,.xls,.txt,.md,.markdown'
const MAX_MB = Math.floor(MAX_FILE_SIZE / 1024 / 1024)

const visible = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v),
})

const step = ref<'form' | 'generating' | 'preview'>('form')
const starting = ref(false)
const saving = ref(false)

const form = reactive({
  name: '',
  description: '',
  template_type: 'custom',
  is_active: true,
  extra_prompt: '',
})

// ===== 上传 =====
const stdFileList = ref<UploadFiles>([])
const auxFileList = ref<UploadFiles>([])
const stdFile = ref<File | null>(null)
const auxFiles = ref<File[]>([])

function checkSize(file: UploadFile): boolean {
  const raw = file.raw
  if (raw && raw.size > MAX_FILE_SIZE) {
    ElMessage.error(`「${file.name}」超过 ${MAX_MB}MB 上限`)
    return false
  }
  return true
}

function onStdChange(file: UploadFile) {
  if (!checkSize(file)) {
    stdFileList.value = []
    stdFile.value = null
    return
  }
  stdFile.value = file.raw || null
  if (!form.name.trim() && file.name) {
    form.name = file.name.replace(/\.[^.]+$/, '')
  }
}

function onStdRemove() {
  stdFile.value = null
  stdFileList.value = []
}

function onStdExceed() {
  ElMessage.warning('行业标准文件只能上传 1 个')
}

function onAuxChange(file: UploadFile) {
  if (!checkSize(file)) {
    auxFileList.value = auxFileList.value.filter((f) => f.uid !== file.uid)
    return
  }
  if (file.raw && !auxFiles.value.some((f) => f.name === file.raw!.name && f.size === file.raw!.size)) {
    auxFiles.value.push(file.raw)
  }
}

function onAuxRemove(file: UploadFile) {
  auxFiles.value = auxFiles.value.filter((f) => !(f.name === file.name && f.size === file.size))
}

function onAuxExceed() {
  ElMessage.warning('辅助参考文件最多 5 个')
}

// ===== 生成 =====
const token = ref('')
const progress = ref(0)
const genStep = ref('')
const genError = ref('')
const genStatus = ref<'running' | 'failed'>('running')
const draft = ref<any>({})
let timer: any = null

async function handleStart() {
  if (!form.name.trim()) {
    ElMessage.warning('请输入模板名称')
    return
  }
  if (!stdFile.value) {
    ElMessage.warning('请上传行业标准文件')
    return
  }
  starting.value = true
  try {
    const res: any = await generateTemplateByAI(stdFile.value, auxFiles.value, {
      name: form.name.trim(),
      description: form.description.trim(),
      template_type: form.template_type || 'custom',
      extra_prompt: form.extra_prompt.trim(),
    })
    token.value = res.data?.token || ''
    if (!token.value) {
      ElMessage.error('未获取到生成任务标识')
      return
    }
    step.value = 'generating'
    genStatus.value = 'running'
    genError.value = ''
    progress.value = 0
    genStep.value = '正在启动...'
    startPolling()
  } catch (e: any) {
    ElMessage.error(e?.message || '启动生成失败')
  } finally {
    starting.value = false
  }
}

function startPolling() {
  stopPolling()
  timer = setInterval(pollStatus, 1500)
  pollStatus()
}

function stopPolling() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

async function pollStatus() {
  if (!token.value) return
  try {
    const res: any = await getAITemplateStatus(token.value)
    const data = res.data || {}
    genStatus.value = data.status === 'failed' ? 'failed' : 'running'
    genStep.value = data.step || ''
    progress.value = data.progress ?? 0
    if (data.status === 'done') {
      stopPolling()
      draft.value = data.draft || {}
      step.value = 'preview'
      activeTab.value = 'categories'
      ElMessage.success('AI 生成完成，请核对预览结果')
    } else if (data.status === 'failed') {
      stopPolling()
      genError.value = (data.errors && data.errors[0]) || data.step || '生成失败'
    }
  } catch (e: any) {
    stopPolling()
    genStatus.value = 'failed'
    genError.value = e?.message || '查询生成状态失败'
  }
}

/** 转入后台：关闭弹窗但保持生成，提示用户去「AI 生成记录」找回 */
function handleBackground() {
  visible.value = false
  ElMessage.info('生成已转入后台，可在模板列表页的「AI 生成记录」中随时查看进度与结果')
}

function backToForm() {
  stopPolling()
  step.value = 'form'
  genStatus.value = 'running'
  genError.value = ''
  progress.value = 0
}

/** 打开弹窗时带 token：直接恢复那次生成（进度或预览） */
function loadPreset(t: string) {
  token.value = t
  step.value = 'generating'
  genStatus.value = 'running'
  genError.value = ''
  progress.value = 0
  genStep.value = '正在恢复生成状态...'
  startPolling()
}

watch(
  () => props.modelValue,
  (open) => {
    if (open && props.presetToken) {
      loadPreset(props.presetToken)
    }
  }
)

// ===== 预览 =====
const activeTab = ref('categories')
const warnings = computed<any[]>(() => draft.value?.warnings || [])
/** 级别显示文本：跟随「数据分级」的全局开关，名称来自 data_level.level_name */
const warnCount = computed(() => warnings.value.length)
const stats = computed(() => draft.value?.stats || { categories: 0, data_types: 0, features: 0 })
const hasInactiveLevel = computed(() =>
  (draft.value?.level_mapping || []).some((m: any) => m.system_code && !m.system_active)
)

const categoryTree = computed(() => {
  const list = draft.value?.categories || []
  const map = new Map<string, any>()
  list.forEach((c: any) => map.set(c.path, { ...c, children: [] }))
  const roots: any[] = []
  map.forEach((node: any) => {
    if (node.parent_path && map.has(node.parent_path)) {
      map.get(node.parent_path).children.push(node)
    } else {
      roots.push(node)
    }
  })
  const strip = (arr: any[]): any[] =>
    arr.map((n: any) => {
      const children = strip(n.children || [])
      return children.length ? { ...n, children } : { ...n, children: undefined }
    })
  return strip(roots)
})

function levelTextStyle(code: string) {
  return { color: getLevelTextColor(code), border: 'none' }
}

function fieldLabel(ft: string) {
  if (ft === 'column_name') return '字段名'
  if (ft === 'column_comment') return '字段注释'
  if (ft === 'column_value') return '字段内容'
  return ft
}

function fieldTagType(ft: string) {
  if (ft === 'column_name') return 'primary'
  if (ft === 'column_comment') return 'success'
  if (ft === 'column_value') return 'warning'
  return 'info'
}

function matchLabel(mt: string) {
  const map: Record<string, string> = {
    contains: '包含',
    not_contains: '不包含',
    equals: '等于',
    starts_with: '开头为',
    ends_with: '结尾为',
    regex: '正则',
    dictionary: '字典',
  }
  return map[mt] || mt
}

function levelSourceLabel(src: string) {
  const map: Record<string, string> = {
    standard: '标准明确',
    inherit: '继承上级',
    aggregate: '子项聚合',
    suggested: 'AI 建议',
  }
  return map[src] || '—'
}

function gotoLevels() {
  visible.value = false
  router.push('/classification/levels')
}

// ===== 保存 =====
async function handleSave() {
  if (!token.value) {
    ElMessage.error('生成结果已失效，请重新生成')
    return
  }
  saving.value = true
  try {
    const res: any = await createTemplateFromAI({
      token: token.value,
      name: form.name.trim(),
      description: form.description.trim(),
      template_type: form.template_type || 'custom',
      is_active: form.is_active,
    })
    ElMessage.success(`模板「${res.data?.name || form.name}」已保存`)
    emit('saved', res.data?.id)
    visible.value = false
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

function handleClosed() {
  stopPolling()
  step.value = 'form'
  genStatus.value = 'running'
  genError.value = ''
  progress.value = 0
  token.value = ''
  draft.value = {}
  stdFile.value = null
  auxFiles.value = []
  stdFileList.value = []
  auxFileList.value = []
  form.name = ''
  form.description = ''
  form.template_type = 'custom'
  form.is_active = true
  form.extra_prompt = ''
}

loadLevels()
onBeforeUnmount(stopPolling)
</script>

<style scoped>
.gen-box {
  padding: 24px 8px;
  text-align: center;
}
.gen-step {
  margin: 14px 0 6px;
  font-size: 14px;
  color: #303133;
}
.gen-error {
  margin: 6px 0;
  color: #f56c6c;
  font-size: 13px;
}
.gen-hint {
  margin: 8px 0 0;
  font-size: 12px;
  color: #909399;
  line-height: 1.7;
}
.preview-summary {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}
.rule-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.rule-tag {
  max-width: 100%;
}
.tab-badge {
  margin-left: 6px;
  vertical-align: top;
}
.form-tip {
  font-size: 12px;
  color: #909399;
  line-height: 1.7;
  margin-top: 2px;
}
.lv-name {
  margin-left: 4px;
  font-size: 12px;
  color: #909399;
}
.req-tag {
  max-width: 420px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
