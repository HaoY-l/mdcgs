<template>
  <PageShell title="更新日志" description="记录每个版本的更新内容，便于运维核对与用户告知">
    <template #header-actions>
      <el-button size="small" :loading="loading" @click="loadChangelog">
        <el-icon><Refresh /></el-icon>&nbsp;刷新
      </el-button>
      <el-button size="small" @click="viewRaw">
        <el-icon><Document /></el-icon>&nbsp;查看原始 Markdown
      </el-button>
    </template>

    <el-alert
      v-if="errorMsg"
      type="error"
      show-icon
      :closable="false"
      class="changelog-alert"
      :title="errorMsg"
      description="更新日志文件由前端 public/CHANGELOG.md 提供，若刚完成前端升级请点击「刷新」重试。"
    >
      <template #default>
        <el-button size="small" type="danger" plain :loading="loading" @click="loadChangelog">重新加载</el-button>
      </template>
    </el-alert>

    <div v-else class="changelog-layout">
      <!-- 版本目录：点击跳转到对应版本 -->
      <aside class="changelog-toc">
        <div class="toc-title">版本目录</div>
        <div
          v-for="item in toc"
          :key="item.id"
          class="toc-item"
          :class="{ active: activeId === item.id }"
          @click="scrollTo(item.id)"
        >
          <span class="toc-version">{{ item.version }}</span>
          <span class="toc-date">{{ item.date }}</span>
        </div>
        <div v-if="toc.length === 0" class="toc-empty">暂无版本记录</div>
      </aside>

      <!-- 正文 -->
      <article ref="contentRef" class="changelog-content" v-loading="loading"></article>
    </div>
  </PageShell>
</template>

<script setup lang="ts">
import { ref, nextTick, onMounted } from 'vue'
import MarkdownIt from 'markdown-it'
import { Refresh, Document } from '@element-plus/icons-vue'
import PageShell from '@/components/common/PageShell.vue'

/**
 * 更新日志来源：前端 public/CHANGELOG.md。
 *
 * 这个文件是更新记录的唯一真相源：每次发布新版本，在文件最前面追加一节
 * `## vX.Y.Z - YYYY-MM-DD` 即可，页面会自动解析出版本目录。
 *
 * 用 public/ 而不是 import 的原因：public 下的文件会原样复制到产物根目录，
 * 浏览器可直接访问 /CHANGELOG.md（"查看原始 Markdown"用的就是它），
 * 不需要后端参与，也不会被打包工具内联进 JS。
 */
const CHANGELOG_URL = '/CHANGELOG.md'

const loading = ref(false)
const errorMsg = ref('')
const contentRef = ref<HTMLElement | null>(null)
const toc = ref<{ id: string; version: string; date: string }[]>([])
const activeId = ref('')

const md = new MarkdownIt({
  html: false,       // 更新日志是纯文本，不允许内嵌 HTML，避免注入
  linkify: true,
  breaks: false,
  typographer: false,
})

/** 把版本号转成稳定的锚点 id：v1.2.0 -> v1-2-0 */
function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\w一-龥]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** 从 markdown 源码里解析版本目录（## vX.Y.Z - YYYY-MM-DD） */
function parseToc(source: string) {
  const items: { id: string; version: string; date: string }[] = []
  const re = /^##\s+(v[\d.]+)\s*[-—–]\s*(\d{4}-\d{2}-\d{2})\s*$/gm
  let m: RegExpExecArray | null
  while ((m = re.exec(source)) !== null) {
    items.push({ id: slugify(m[1]), version: m[1], date: m[2] })
  }
  return items
}

/** 渲染 markdown，并把 h2 版本标题替换成带 id 的锚点，便于目录跳转 */
function renderMarkdown(source: string): string {
  const html = md.render(source)
  // markdown-it 生成的标题没有 id，这里按顺序把版本标题的 id 补上
  const ids = parseToc(source).map((i) => i.id)
  let idx = 0
  return html.replace(/<h2>(.*?)<\/h2>/g, (_all, inner: string) => {
    const id = ids[idx++] || ''
    return `<h2 id="${id}">${inner}</h2>`
  })
}

async function loadChangelog() {
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await fetch(`${CHANGELOG_URL}?t=${Date.now()}`, { cache: 'no-store' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const text = await res.text()
    if (!text.trim()) throw new Error('更新日志文件为空')
    toc.value = parseToc(text)
    await nextTick()
    if (contentRef.value) {
      contentRef.value.innerHTML = renderMarkdown(text)
      activeId.value = toc.value[0]?.id || ''
    }
  } catch (e: any) {
    errorMsg.value = `加载更新日志失败：${e?.message || e}`
  } finally {
    loading.value = false
  }
}

function scrollTo(id: string) {
  const el = contentRef.value?.querySelector(`#${CSS.escape(id)}`)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    activeId.value = id
  }
}

/** 在新标签页打开原始 markdown 文件 */
function viewRaw() {
  window.open(CHANGELOG_URL, '_blank', 'noopener')
}

onMounted(loadChangelog)
</script>

<style scoped>
.changelog-layout {
  display: flex;
  gap: var(--spacing-24);
  align-items: flex-start;
}

/* ========== 左侧版本目录 ========== */
.changelog-toc {
  flex: 0 0 180px;
  position: sticky;
  top: var(--spacing-16);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-card);
  padding: var(--spacing-16);
}

.toc-title {
  font-size: var(--font-size-13);
  font-weight: var(--font-weight-600);
  color: var(--fg-default);
  margin-bottom: var(--spacing-12);
}

.toc-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--spacing-8) var(--spacing-12);
  border-radius: var(--radius-sm);
  cursor: pointer;
}

.toc-item:hover {
  background: var(--bg-surface-hover);
}

.toc-item.active {
  background: var(--bg-surface-sunken);
  box-shadow: inset 2px 0 0 var(--accent-solid);
}

.toc-version {
  font-size: var(--font-size-13);
  font-weight: var(--font-weight-600);
  color: var(--fg-default);
}

.toc-date {
  font-size: var(--font-size-12);
  color: var(--fg-muted);
}

.toc-empty {
  font-size: var(--font-size-12);
  color: var(--fg-muted);
}

/* ========== 右侧正文 ========== */
.changelog-content {
  flex: 1;
  min-width: 0;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-card);
  padding: var(--spacing-24);
  line-height: 1.75;
}

.changelog-content :deep(h1) {
  font-size: var(--font-size-20);
  font-weight: var(--font-weight-600);
  color: var(--fg-default);
  margin: 0 0 var(--spacing-16);
  padding-bottom: var(--spacing-12);
  border-bottom: 1px solid var(--border-subtle);
}

.changelog-content :deep(h2) {
  font-size: var(--font-size-18);
  font-weight: var(--font-weight-600);
  color: var(--fg-default);
  margin: var(--spacing-24) 0 var(--spacing-12);
  padding-top: var(--spacing-8);
  scroll-margin-top: var(--spacing-16);
}

.changelog-content :deep(h3) {
  font-size: var(--font-size-15);
  font-weight: var(--font-weight-600);
  color: var(--fg-default);
  margin: var(--spacing-16) 0 var(--spacing-8);
}

.changelog-content :deep(p) {
  font-size: var(--font-size-14);
  color: var(--fg-default);
  margin: var(--spacing-8) 0;
}

.changelog-content :deep(ul) {
  margin: var(--spacing-8) 0;
  padding-left: var(--spacing-24);
}

.changelog-content :deep(li) {
  font-size: var(--font-size-14);
  color: var(--fg-default);
  margin: var(--spacing-4) 0;
}

.changelog-content :deep(strong) {
  font-weight: var(--font-weight-600);
  color: var(--fg-default);
}

.changelog-content :deep(blockquote) {
  margin: var(--spacing-12) 0;
  padding: var(--spacing-12) var(--spacing-16);
  border-left: 3px solid var(--accent-solid);
  background: var(--bg-surface-sunken);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
}

.changelog-content :deep(blockquote p) {
  margin: var(--spacing-4) 0;
  color: var(--fg-muted);
}

.changelog-content :deep(code) {
  font-family: var(--font-family-mono, monospace);
  font-size: var(--font-size-13);
  background: var(--bg-surface-sunken);
  padding: 1px 5px;
  border-radius: var(--radius-sm);
}

.changelog-content :deep(a) {
  color: var(--accent-solid);
  text-decoration: none;
}

.changelog-content :deep(a:hover) {
  text-decoration: underline;
}

.changelog-content :deep(hr) {
  border: none;
  border-top: 1px solid var(--border-subtle);
  margin: var(--spacing-24) 0;
}

.changelog-alert {
  margin-bottom: var(--spacing-16);
}

@media (max-width: 900px) {
  .changelog-layout {
    flex-direction: column;
  }

  .changelog-toc {
    flex: none;
    width: 100%;
    position: static;
  }
}
</style>
