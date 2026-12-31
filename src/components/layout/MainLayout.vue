<template>
  <div class="app-shell">
    <!-- Top Navigation Bar -->
    <header class="app-header on-dark">
      <div class="header-left">
        <button
          class="sidebar-toggle"
          :title="isCollapse ? '展开菜单' : '收起菜单'"
          @click="toggleCollapse"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <line v-if="!isCollapse" x1="3" y1="6" x2="21" y2="6" />
            <line v-if="!isCollapse" x1="3" y1="12" x2="21" y2="12" />
            <line v-if="!isCollapse" x1="3" y1="18" x2="21" y2="18" />
            <line v-if="isCollapse" x1="9" y1="6" x2="3" y2="12" />
            <line v-if="isCollapse" x1="9" y1="18" x2="3" y2="12" />
            <line v-if="isCollapse" x1="3" y1="12" x2="21" y2="12" />
          </svg>
        </button>
        <div class="brand">
          <div class="brand-icon">
            <img v-if="customLogoUrl" :src="customLogoUrl" class="brand-logo-img" />
            <svg v-else width="36" height="36" viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="9" fill="var(--accent-solid)" />
              <path d="M10 12l8-5 8 5v11l-8 5-8-5V12z" fill="var(--fg-inverse)" opacity="0.92" />
              <circle cx="18" cy="18" r="3.5" fill="var(--accent-solid)" />
            </svg>
          </div>
          <span class="brand-name">{{ systemName }}</span>
          <span v-if="appVersion" class="app-version">{{ appVersion }}</span>
        </div>
      </div>

      <div class="header-right">
        <div class="header-breadcrumb">
          <span class="breadcrumb-current">{{ pageTitle }}</span>
        </div>
        <div class="header-actions">
          <el-popover
            v-model:visible="notifyVisible"
            placement="bottom-end"
            :width="440"
            trigger="click"
            popper-class="notify-popper"
          >
            <template #reference>
              <!-- 外层 span 作为 popover 的点击触发元素；tooltip 只包按钮负责悬浮提示 -->
              <span class="notify-ref">
                <el-tooltip content="通知中心" placement="bottom">
                  <button class="header-action-btn notify-btn" type="button">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                      <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
                      <path d="M13.73 21a2 2 0 01-3.46 0" />
                    </svg>
                    <span v-if="unreadCount > 0" class="notify-badge">
                      {{ unreadCount > 99 ? '99+' : unreadCount }}
                    </span>
                  </button>
                </el-tooltip>
              </span>
            </template>

            <div class="notify-panel">
              <div class="notify-header">
                <span class="notify-title">通知中心</span>
                <div class="notify-header-actions">
                  <el-button v-if="unreadCount > 0" link type="primary" size="small" @click="handleAckAll">
                    全部已读
                  </el-button>
                </div>
              </div>

              <!-- 类型标签页：点分类只看该类通知 -->
              <div class="notify-tabs">
                <span
                  v-for="tab in notifyTabs"
                  :key="tab.key"
                  class="notify-tab"
                  :class="{ active: notifyTypeFilter === tab.key }"
                  @click="notifyTypeFilter = tab.key"
                >
                  {{ tab.label }}
                  <span v-if="tab.count" class="notify-tab-count">{{ tab.count }}</span>
                </span>
              </div>

              <div v-if="filteredNotifyItems.length === 0" class="notify-empty">
                暂无通知消息
              </div>

              <div v-else class="notify-list">
                <div
                  v-for="item in filteredNotifyItems"
                  :key="item.id"
                  class="notify-item"
                  @click="handleNotifyClick(item)"
                >
                  <span class="notify-level" :class="`level-${item.level || 'warning'}`"></span>
                  <div class="notify-body">
                    <div class="notify-item-title" :class="{ 'notify-item-unread': item.read === false }">
                      {{ item.title }}
                    </div>
                    <div class="notify-item-msg">{{ item.message }}</div>
                    <div class="notify-item-time">{{ formatNotifyTime(item.created_at) }}</div>
                  </div>
                </div>
              </div>
            </div>
          </el-popover>

          <el-tooltip :content="isDark ? '切换到亮色模式' : '切换到暗色模式'" placement="bottom">
            <button class="header-action-btn" @click="toggleTheme">
              <svg v-if="isDark" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <circle cx="12" cy="12" r="4" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
              <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            </button>
          </el-tooltip>

          <el-tooltip content="更新日志" placement="bottom">
            <button class="header-action-btn" @click="router.push('/changelog')">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 3v5h5" />
                <path d="M3.05 13A9 9 0 106 5.3L3 8" />
                <path d="M12 7v5l4 2" />
              </svg>
            </button>
          </el-tooltip>

          <el-tooltip content="文档下载" placement="bottom">
            <button class="header-action-btn" @click="showDocsDialog = true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="9 13 12 11 15 13" />
              </svg>
            </button>
          </el-tooltip>

          <el-dropdown trigger="click" @command="handleCommand" size="small">
            <span class="user-avatar-btn">
              <span class="user-avatar">{{ displayName.charAt(0).toUpperCase() }}</span>
              <span class="user-name">{{ displayName }}</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="changelog">更新日志</el-dropdown-item>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </header>

    <div class="app-body">
      <!-- Sidebar -->
      <aside class="app-sidebar on-dark" :class="{ collapsed: isCollapse }">
        <nav class="sidebar-nav">
          <template v-for="item in userStore.menuItems" :key="item.path">
            <div v-if="item.children" class="nav-group">
              <div v-if="!isCollapse" class="nav-group-title">{{ item.title }}</div>
              <router-link
                v-for="child in item.children"
                :key="child.path"
                :to="child.path"
                class="nav-item"
                :class="{ active: route.path === child.path }"
                :title="isCollapse ? child.title : ''"
              >
                <span class="nav-icon" v-html="iconSvg(child.icon)" />
                <transition name="fade">
                  <span v-if="!isCollapse" class="nav-label">{{ child.title }}</span>
                </transition>
              </router-link>
            </div>
            <router-link
              v-else
              :to="item.path"
              class="nav-item"
              :class="{ active: route.path.startsWith(item.path) }"
              :title="isCollapse ? item.title : ''"
            >
              <span class="nav-icon" v-html="iconSvg(item.icon)" />
              <transition name="fade">
                <span v-if="!isCollapse" class="nav-label">{{ item.title }}</span>
              </transition>
            </router-link>
          </template>
        </nav>
      </aside>

      <!-- Main Content -->
      <main class="app-content">
        <router-view v-slot="{ Component }">
          <transition name="fade-slide">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>

    <!-- 底部行内错误提示（替代原来的顶部弹窗）：
         页面自己处理过的错误不会出现在这里（页面在自己的位置显示），
         这里只兜底「没人接住的错误」，且不遮挡页面内容。 -->
    <transition name="fade-slide">
      <div v-if="apiError" class="inline-error-bar">
        <el-icon class="inline-error-icon"><WarningFilled /></el-icon>
        <span class="inline-error-text">{{ apiError }}</span>
        <el-button link class="inline-error-close" @click="clearApiError()">
          <el-icon><Close /></el-icon>
        </el-button>
      </div>
    </transition>
  </div>

  <!-- 文档下载弹窗 -->
  <el-dialog
    v-model="showDocsDialog"
    title="文档下载"
    width="500px"
    :close-on-click-modal="false"
    @open="loadDocs"
  >
    <div v-if="docLoading" class="docs-loading">
      <span class="docs-loading-text">加载中...</span>
    </div>
    <div v-else class="docs-list">
      <!-- 更新日志：随前端产物发布的 md 文件，单独放在首位，点击进入更新日志页 -->
      <div class="docs-item">
        <div class="docs-item-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 3v5h5" />
            <path d="M3.05 13A9 9 0 106 5.3L3 8" />
            <path d="M12 7v5l4 2" />
          </svg>
        </div>
        <div class="docs-item-info">
          <div class="docs-item-name">更新日志.md</div>
          <div class="docs-item-meta">Markdown</div>
        </div>
        <button class="docs-download-btn" @click="router.push('/changelog')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          查看
        </button>
      </div>

      <div v-if="docList.length === 0" class="docs-empty">
        暂无可用文档
      </div>

      <div
        v-for="doc in docList"
        :key="doc.name"
        class="docs-item"
      >
        <div class="docs-item-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        </div>
        <div class="docs-item-info">
          <div class="docs-item-name">{{ doc.name }}</div>
          <div class="docs-item-meta">{{ doc.size }}</div>
        </div>
        <button class="docs-download-btn" @click="handleDownload(doc.name)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          下载
        </button>
      </div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useApiError, installUnhandledErrorHandler } from '@/composables/useApiError'
import { WarningFilled, Close } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import { ElMessageBox, ElMessage } from 'element-plus'
import { getBranding } from '@/api/system'
import { isDark, toggleTheme } from '@/composables/useTheme'
import { getDocs, downloadDoc, type DocItem } from '@/api/system'
import { getAppVersion } from '@/api/system'
import {
  getUnreadAlerts, acknowledgeAllAlerts,
  getUnreadNotifications, readNotification, readAllNotifications,
} from '@/api/audit'

const route = useRoute()
const router = useRouter()
const { apiError, setApiErrorText, clearApiError } = useApiError()

// 路由切换时清空底部错误条，避免上一页的错误留在新页面上
watch(() => route.path, () => clearApiError())
const userStore = useUserStore()

const isCollapse = ref(false)
const customLogoUrl = ref('')
const systemName = ref('MDCGS')
const appVersion = ref('')

const showDocsDialog = ref(false)
const docList = ref<DocItem[]>([])
const docLoading = ref(false)

// 右上角通知中心
// 目前只有「审计告警」一种来源，结构与类型已按多来源设计，
// 后续接入报告生成通知/任务完成通知时，只需在 NOTIFY_TYPES 增加一项并在 fetchNotifications 里补充数据源。
type NotifyType = 'audit_alert' | 'asset' | 'task' | 'report'

interface NotifyItem {
  id: number | string
  type: NotifyType
  title: string
  message: string
  level: string
  created_at: string
  /** 点击跳转路由（后端下发） */
  link?: string
  /** 是否已读（系统通知有已读态，审计告警未确认即未读） */
  read?: boolean
}

const ALL_NOTIFY_TYPES: { key: NotifyType; label: string; needAudit?: boolean }[] = [
  { key: 'audit_alert', label: '审计告警', needAudit: true },
  { key: 'task', label: '任务完成' },
  { key: 'report', label: '报告生成' },
  { key: 'asset', label: '资产变更' },
]

// 后端通知类型 -> 前端标签页
const NOTIFY_TYPE_MAP: Record<string, NotifyType> = {
  task_complete: 'task',
  report_complete: 'report',
  asset_discovery: 'asset',
  asset_update: 'asset',
}

const notifyVisible = ref(false)
const unreadCount = ref(0)
const notifyItems = ref<NotifyItem[]>([])
const notifyTypeFilter = ref<NotifyType | 'all'>('all')
let notifyTimer: number | null = null

// ADMIN 角色 permissions 为 {"*": true}，需单独放行
const canViewAudit = computed(() =>
  userStore.userInfo?.role_code === 'ADMIN' || userStore.hasPermission('log_view')
)

// 无审计权限的用户不展示"审计告警"标签
const visibleNotifyTypes = computed(() =>
  ALL_NOTIFY_TYPES.filter(t => !t.needAudit || canViewAudit.value)
)

// 顶部类型标签（带各类型未读数）
const notifyTabs = computed<{ key: NotifyType | 'all'; label: string; count: number }[]>(() => {
  const tabs: { key: NotifyType | 'all'; label: string; count: number }[] = [
    { key: 'all', label: '全部', count: notifyItems.value.length },
  ]
  for (const t of visibleNotifyTypes.value) {
    tabs.push({
      key: t.key,
      label: t.label,
      count: notifyItems.value.filter(i => i.type === t.key).length,
    })
  }
  return tabs
})

const filteredNotifyItems = computed(() =>
  notifyTypeFilter.value === 'all'
    ? notifyItems.value
    : notifyItems.value.filter(i => i.type === notifyTypeFilter.value)
)

/** 通知数据源：审计告警 + 系统通知（任务完成/报告生成/资产变更） */
async function fetchNotifications() {
  const items: NotifyItem[] = []
  let unread = 0

  // 两个数据源互不依赖，并行拉取（原先串行 await，多一个往返）
  const auditPromise = canViewAudit.value
    ? (getUnreadAlerts(20) as any).then((r: any) => r).catch(() => null)
    : Promise.resolve(null)
  const sysPromise = (getUnreadNotifications(20) as any)
    .then((r: any) => r).catch(() => null)
  const [auditRes, sysRes] = await Promise.all([auditPromise, sysPromise])

  // 1) 审计告警（需要 log_view 权限）
  if (auditRes && auditRes.code === 0) {
    unread += auditRes.data?.unread || 0
    for (const a of (auditRes.data?.items || [])) {
      items.push({
        id: `audit_${a.id}`,
        type: 'audit_alert',
        title: a.rule_name || '审计告警',
        message: a.message,
        level: a.alert_level || 'warning',
        created_at: a.created_at,
        read: false,
      })
    }
  }

  // 2) 系统通知
  if (sysRes && sysRes.code === 0) {
    unread += sysRes.data?.unread || 0
    for (const n of (sysRes.data?.items || [])) {
      const tab = NOTIFY_TYPE_MAP[n.type]
      if (!tab) continue
      items.push({
        id: `sys_${n.id}`,
        type: tab,
        title: n.title,
        message: n.message || '',
        level: n.level || 'info',
        created_at: n.created_at,
        link: n.link || undefined,
        read: n.status === 'read',
      })
    }
  }

  items.sort((a, b) => {
    const ta = a.created_at ? new Date(a.created_at).getTime() : 0
    const tb = b.created_at ? new Date(b.created_at).getTime() : 0
    return tb - ta
  })
  notifyItems.value = items
  unreadCount.value = unread
}

async function handleAckAll() {
  try {
    // 系统通知对所有登录用户开放；审计告警需要 log_view 权限，无权限时不发请求，
    // 避免 403 把整批操作判为失败
    const tasks: Promise<any>[] = [readAllNotifications() as any]
    if (canViewAudit.value) tasks.push(acknowledgeAllAlerts() as any)
    await Promise.all(tasks)
    ElMessage.success('已全部处理')
    // 乐观更新：先本地清零角标并清空列表，用户立即看到结果，
    // 再后台静默刷新校准 —— 避免等待「ack + 重新拉取」的整条串行链
    unreadCount.value = 0
    notifyItems.value = []
    fetchNotifications()
  } catch {
    ElMessage.error('操作失败')
  }
}

function goToAuditAlerts(alertId?: number | string) {
  notifyVisible.value = false
  const query: Record<string, string> = { alerts: '1' }
  if (alertId !== undefined && alertId !== null) query.alert_id = String(alertId)
  router.push({ path: '/audit', query })
}

/** 点击某条通知：跳到对应页面并定位到该条记录 */
async function handleNotifyClick(item: NotifyItem) {
  if (item.type === 'audit_alert') {
    // 审计告警：跳到审计日志页并打开告警弹窗，自动定位到这条告警
    goToAuditAlerts(String(item.id).replace('audit_', ''))
    return
  }

  // 系统通知：先标记已读，再把该条从列表中移除（避免等待网络回来才消失）
  const isSys = String(item.id).startsWith('sys_')
  const nid = isSys ? Number(String(item.id).replace('sys_', '')) : 0
  if (isSys) {
    try {
      await readNotification(nid)
    } catch {
      // 标记失败不阻断跳转
    }
    // 本地即时移除，保证"已读即消失"，随后 fetchNotifications 以前端为准再校准一次
    notifyItems.value = notifyItems.value.filter(i => i.id !== item.id)
    unreadCount.value = Math.max(0, unreadCount.value - 1)
  }

  notifyVisible.value = false
  if (item.link) {
    router.push(item.link)
  }
  // 不论是否跳转，都刷新一次，保证角标与列表和后端一致
  fetchNotifications()
}

function formatNotifyTime(v?: string | null): string {
  if (!v) return ''
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return v
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

const displayName = computed(() =>
  userStore.userInfo?.real_name || userStore.userInfo?.username || '用户'
)

const pageTitle = computed(() => String(route.meta?.title || ''))

function toggleCollapse() {
  isCollapse.value = !isCollapse.value
}

async function loadDocs() {
  docLoading.value = true
  try {
    const res = await getDocs() as any
    docList.value = res.data || []
  } catch {
    docList.value = []
  } finally {
    docLoading.value = false
  }
}

async function handleDownload(filename: string) {
  try {
    const res = await downloadDoc(filename) as any
    const blob = res.data || res
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  } catch {
    ElMessage.error('下载失败')
  }
}

function handleCommand(cmd: string) {
  if (cmd === 'changelog') {
    router.push('/changelog')
    return
  }
  if (cmd === 'logout') {
    ElMessageBox.confirm('确定要退出登录吗？', '确认', {
      confirmButtonText: '退出',
      cancelButtonText: '取消',
      type: 'warning',
    })
      .then(async () => {
        await userStore.logout()
        router.push('/login')
      })
      .catch(() => {})
  }
}

function iconSvg(icon: string): string {
  const icons: Record<string, string> = {
    DataAnalysis:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/><path d="M2 20h20"/></svg>',
    List: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
    Collection:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>',
    Monitor:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    Search:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    Finished:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>',
    FolderOpened:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/><path d="M2 7h20"/></svg>',
    Rank: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="14" width="4" height="6"/><rect x="10" y="8" width="4" height="12"/><rect x="16" y="2" width="4" height="18"/></svg>',
    Setting:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.32 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>',
    Hide: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
    Lock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>',
    Document:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    Tools:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>',
    User: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    Key: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 11-7.778 7.778 5.5 5.5 0 017.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>',
    CircleCheck:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    DataBoard:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/><path d="M15 21V9"/></svg>',
    Database:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
    TrendCharts:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
  }
  return icons[icon] || ''
}

onMounted(() => {
  // 兜底：没人接住的接口错误 → 底部行内错误条（不弹顶部提示）
  installUnhandledErrorHandler()
  if (!userStore.userInfo) {
    userStore.fetchUserInfo().catch(() => router.push('/login'))
  }
  // 获取自定义Logo
  ;(getBranding() as any).then((res: any) => {
    if (res.data?.logo_url) {
      customLogoUrl.value = res.data.logo_url
    }
    if (res.data?.system_name) {
      systemName.value = res.data.system_name
    }
  }).catch(() => {})
  // 获取后端版本号（取不到则不显示）
  ;(getAppVersion() as any).then((res: any) => {
    const version = res?.data?.version
    if (version) {
      const text = String(version)
      appVersion.value = text.startsWith('v') ? text : `v${text}`
    }
  }).catch(() => {})
  // 通知中心：登录后立即拉一次，之后每 60 秒刷新
  fetchNotifications()
  notifyTimer = window.setInterval(() => {
    fetchNotifications()
  }, 60000)
})

// userInfo 是异步加载的：Mounted 时通常还没拿到，权限到位后补拉一次，避免通知中心一直空着
watch(canViewAudit, (ok) => {
  if (ok && notifyItems.value.length === 0) fetchNotifications()
})

// 打开面板时主动刷新，保证点开就看到最新
watch(notifyVisible, (open) => {
  if (open) fetchNotifications()
})

onUnmounted(() => {
  if (notifyTimer) {
    clearInterval(notifyTimer)
    notifyTimer = null
  }
})
</script>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--bg-canvas);
}

/* ─── Header（深色框架的一部分）───
   与侧栏共用 frame 渐变端点：顶栏横向渐变、侧栏纵向渐变，
   左上转角同色相接，视觉上是一整块连续的导航框架。 */
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--header-height);
  padding: 0 var(--spacing-16);
  background: linear-gradient(90deg, var(--bg-frame-start) 0%, var(--bg-frame-end) 100%);
  border-bottom: 1px solid var(--border-sidebar);
  box-shadow: var(--shadow-frame);
  z-index: 100;
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--spacing-12);
}

.sidebar-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: none;
  background: transparent;
  color: var(--fg-subtle);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: color, background-color, border-color, box-shadow, transform, opacity var(--transition-fast);
}

.sidebar-toggle:hover {
  background: var(--bg-surface-sunken);
  color: var(--fg-default);
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--spacing-8);
}

.brand-name {
  font-size: var(--font-size-16);
  font-weight: var(--font-weight-700);
  color: var(--fg-default);
  letter-spacing: var(--letter-spacing-tight);
}

.brand-icon {
  display: flex;
  align-items: center;
}

.brand-logo-img {
  height: 32px;
  width: auto;
  max-width: 120px;
  object-fit: contain;
  border-radius: 8px;
  /* 顶栏为深色，logo 由后端上传、底色不可控，
     统一加浅色托底，保证任何 logo 在深色框架上都清晰可辨 */
  background: var(--bg-logo-plate);
  padding: 3px 8px;
  box-shadow: 0 2px 10px var(--accent-glow-color);
}

.brand-name {
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--font-size-18);
  font-weight: var(--font-weight-700);
  color: var(--fg-default);
  letter-spacing: var(--letter-spacing-tight);
}

/* 版本号（后端 /api/v1/health 返回） */
.app-version {
  font-size: var(--font-size-12);
  font-weight: var(--font-weight-500);
  color: var(--fg-subtle);
  background: var(--bg-surface-sunken);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-tag);
  padding: 1px 6px;
  line-height: 18px;
  white-space: nowrap;
}

.header-right {
  display: flex;
  align-items: center;
  gap: var(--spacing-16);
}

.header-breadcrumb {
  font-size: var(--font-size-14);
  color: var(--fg-subtle);
}

.breadcrumb-current {
  font-weight: var(--font-weight-500);
  color: var(--fg-muted);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-4);
}

.header-action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: none;
  background: transparent;
  color: var(--fg-subtle);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: color, background-color, border-color, box-shadow, transform, opacity var(--transition-fast);
}

.header-action-btn:hover {
  background: var(--bg-surface-sunken);
  color: var(--fg-default);
}

/* ─── 通知中心 ─── */
.notify-ref {
  display: inline-flex;
  align-items: center;
}

.notify-btn {
  position: relative;
}

.notify-badge {
  position: absolute;
  top: 2px;
  right: 2px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 8px;
  background: var(--el-color-danger);
  color: var(--fg-inverse);
  font-size: 11px;
  line-height: 16px;
  text-align: center;
}

.notify-panel {
  margin: -12px;
}

.notify-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border-subtle);
}

.notify-title {
  font-weight: 600;
  font-size: 14px;
}

.notify-header-actions {
  display: flex;
  gap: 12px;
}

.notify-empty {
  padding: 32px 0;
  text-align: center;
  color: var(--fg-subtle);
  font-size: 13px;
}

/* ─── 通知类型标签 ─── */
.notify-tabs {
  display: flex;
  flex-wrap: nowrap;
  gap: 4px;
  padding: 8px 14px;
  border-bottom: 1px solid var(--border-subtle);
  /* 分类过多时横向滚动，不换行 */
  overflow-x: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.notify-tabs::-webkit-scrollbar {
  display: none;
}

.notify-tab {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 4px;
  padding: 3px 10px;
  font-size: 12px;
  color: var(--fg-muted);
  border-radius: 12px;
  cursor: pointer;
  transition: color, background-color, border-color, box-shadow, transform, opacity 0.2s;
  white-space: nowrap;
}

.notify-tab:hover {
  background: var(--bg-surface-sunken);
}

.notify-tab.active {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-weight: 500;
}

.notify-tab-count {
  flex: none;
  min-width: 16px;
  padding: 0 4px;
  border-radius: 8px;
  background: var(--el-color-danger);
  color: var(--fg-inverse);
  font-size: 10px;
  line-height: 16px;
  text-align: center;
}

.notify-list {
  max-height: 360px;
  overflow-y: auto;
}

.notify-item {
  display: flex;
  gap: 10px;
  padding: 10px 14px;
  cursor: pointer;
  border-bottom: 1px solid var(--border-subtle);
}

.notify-item:hover {
  background: var(--bg-surface-sunken);
}

.notify-level {
  flex: none;
  width: 6px;
  height: 6px;
  margin-top: 7px;
  border-radius: 50%;
  background: var(--el-color-info);
}

.notify-level.level-warning {
  background: var(--el-color-warning);
}

.notify-level.level-critical,
.notify-level.level-error {
  background: var(--el-color-danger);
}

.notify-level.level-info {
  background: var(--el-color-primary);
}

.notify-item-unread {
  font-weight: 600;
}

.notify-body {
  flex: 1;
  min-width: 0;
}

.notify-item-title {
  font-size: 13px;
  font-weight: 500;
  color: var(--fg-default);
}

.notify-item-msg {
  margin-top: 2px;
  font-size: 12px;
  color: var(--fg-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notify-item-time {
  margin-top: 4px;
  font-size: 11px;
  color: var(--fg-subtle);
}

/* ─── User Avatar ─── */
.user-avatar-btn {
  display: flex;
  align-items: center;
  gap: var(--spacing-8);
  padding: 4px 10px 4px 4px;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background var(--transition-fast);
}

.user-avatar-btn:hover {
  background: var(--bg-surface-sunken);
}

.user-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, var(--accent-solid), var(--accent-bright));
  color: var(--fg-inverse);
  font-size: var(--font-size-13);
  font-weight: var(--font-weight-600);
}

.user-name {
  font-size: var(--font-size-14);
  font-weight: var(--font-weight-500);
  color: var(--fg-default);
}

/* ─── Body ─── */
.app-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* ─── Sidebar（暗色）─── */
.app-sidebar {
  width: var(--sidebar-width);
  flex-shrink: 0;
  background: linear-gradient(180deg, var(--bg-sidebar) 0%, var(--bg-sidebar-end) 100%);
  border-right: 1px solid var(--border-sidebar);
  box-shadow: var(--shadow-sidebar);
  display: flex;
  flex-direction: column;
  transition: width var(--transition-base);
  overflow: hidden;
}

.app-sidebar.collapsed {
  width: var(--sidebar-collapsed-width);
}

.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding: var(--spacing-8) 0;
}

.sidebar-nav::-webkit-scrollbar {
  width: 3px;
}

.sidebar-nav::-webkit-scrollbar-thumb {
  background: var(--border-strong);
  border-radius: var(--radius-full);
}

/* ─── Nav Group ─── */
.nav-group {
  margin-bottom: var(--spacing-4);
}

.nav-group-title {
  font-size: 11px;
  font-weight: var(--font-weight-600);
  color: var(--fg-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  padding: var(--spacing-12) var(--spacing-16) var(--spacing-6);
}

/* ─── Nav Item ─── */
.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--spacing-12);
  padding: 9px var(--spacing-16);
  margin: 1px var(--spacing-8);
  border-radius: var(--radius-md);
  color: var(--fg-muted);
  font-size: var(--font-size-14);
  font-weight: var(--font-weight-500);
  cursor: pointer;
  transition: color, background-color, border-color, box-shadow, transform, opacity var(--transition-fast);
  text-decoration: none;
  white-space: nowrap;
}

.nav-item:hover {
  background: var(--bg-surface-hover);
  color: var(--fg-default);
}

.nav-item.active,
.nav-item.router-link-exact-active {
  background: var(--accent-subtle);
  color: var(--accent-text);
}

.nav-item.active::before {
  content: '';
  position: absolute;
  left: calc(-1 * var(--spacing-8) - 1px);
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 20px;
  background: var(--accent-solid);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  box-shadow: 0 0 8px var(--accent-glow-color);
}

.nav-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  opacity: 0.8;
}

.nav-item.active .nav-icon {
  opacity: 1;
}

.nav-item:hover .nav-icon {
  opacity: 1;
}

.nav-label {
  line-height: 1;
}

/* ─── Content ─── */
.app-content {
  flex: 1;
  overflow-y: auto;
  background: var(--bg-canvas);
}

.app-content > .page-shell:first-child {
  padding-top: var(--spacing-24);
}

/* ─── 文档下载弹窗 ─── */
.docs-loading {
  text-align: center;
  padding: 40px 0;
}

.docs-loading-text {
  color: var(--fg-subtle);
  font-size: var(--font-size-14);
}

.docs-empty {
  text-align: center;
  padding: 40px 0;
  color: var(--fg-subtle);
  font-size: var(--font-size-14);
}

.docs-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-8);
  max-height: 400px;
  overflow-y: auto;
}

.docs-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-12);
  padding: var(--spacing-12) var(--spacing-12);
  border-radius: var(--radius-md);
  background: var(--bg-surface-sunken);
  transition: background var(--transition-fast);
}

.docs-item:hover {
  background: var(--bg-surface-hover);
}

.docs-item-icon {
  flex-shrink: 0;
  color: var(--accent-solid);
  display: flex;
  align-items: center;
}

.docs-item-info {
  flex: 1;
  min-width: 0;
}

.docs-item-name {
  font-size: var(--font-size-14);
  font-weight: var(--font-weight-500);
  color: var(--fg-default);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.docs-item-meta {
  font-size: var(--font-size-12);
  color: var(--fg-subtle);
  margin-top: 2px;
}

.docs-download-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  padding: 6px 14px;
  border: 1px solid var(--accent-border);
  background: var(--accent-subtle);
  color: var(--accent-text);
  border-radius: var(--radius-md);
  font-size: var(--font-size-13);
  font-weight: var(--font-weight-500);
  cursor: pointer;
  transition: color, background-color, border-color, box-shadow, transform, opacity var(--transition-fast);
}

.docs-download-btn:hover {
  background: var(--accent-solid);
  color: var(--fg-inverse);
  border-color: var(--accent-solid);
}
/* 底部行内错误条（替代顶部弹窗） */
.inline-error-bar {
  position: fixed;
  left: 50%;
  bottom: 24px;
  transform: translateX(-50%);
  z-index: 3000;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: min(720px, calc(100vw - 48px));
  padding: 10px 14px;
  border: 1px solid var(--color-danger-300, #f56c6c);
  border-radius: 8px;
  background: var(--bg-surface);
  color: var(--fg-default);
  font-size: 13px;
  line-height: 1.5;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18);
}
.inline-error-icon { color: #f56c6c; flex-shrink: 0; }
.inline-error-text { flex: 1; word-break: break-word; }
.inline-error-close { flex-shrink: 0; color: var(--fg-subtle); }

</style>
