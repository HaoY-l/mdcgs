import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'
import { getAccessToken } from '@/utils/tokenStore'
import { ensureSession } from '@/api/client'
import { useUserStore } from '@/store/user'
import { pinia } from '@/store/pinia'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    icon?: string
    hidden?: boolean
    /** 免登录页面 */
    noAuth?: boolean
    /** 访问该页面所需的权限 key（与后端 PermissionChecker 口径一致） */
    permission?: string
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/LoginPage.vue'),
    meta: { title: '登录', noAuth: true },
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/system/ForbiddenPage.vue'),
    meta: { title: '无访问权限', noAuth: true },
  },
  {
    path: '/force-change-password',
    name: 'ForceChangePassword',
    component: () => import('@/views/system/ForceChangePassword.vue'),
    meta: { title: '修改密码', noAuth: true },
  },
  {
    path: '/',
    component: () => import('@/components/layout/MainLayout.vue'),
    redirect: '/overview',
    children: [
      {
        path: 'overview',
        name: 'Overview',
        component: () => import('@/views/overview/OverviewPage.vue'),
        meta: { title: '数据概览', icon: 'DataAnalysis', permission: 'overview_view' },
      },
      {
        path: 'overview/directory',
        name: 'DataDirectory',
        component: () => import('@/views/overview/DataDirectoryPage.vue'),
        meta: { title: '数据目录', icon: 'List', permission: 'overview_view' },
      },
      {
        path: 'overview/volume-grade',
        name: 'VolumeGrade',
        component: () => import('@/views/overview/VolumeGradePage.vue'),
        meta: { title: '数量分级', icon: 'TrendCharts', permission: 'overview_view' },
      },
      {
        path: 'overview/sensitive-tables',
        name: 'SensitiveTableDashboard',
        component: () => import('@/views/overview/SensitiveTableDashboard.vue'),
        meta: { title: '敏感表盘', icon: 'Collection', permission: 'overview_view' },
      },
      {
        path: 'overview/file-dashboard',
        name: 'FileDashboard',
        component: () => import('@/views/overview/FileDashboardPage.vue'),
        meta: { title: '文件表盘', icon: 'Document', permission: 'overview_view' },
      },
      {
        path: 'assets',
        name: 'AssetList',
        component: () => import('@/views/assets/AssetListPage.vue'),
        meta: { title: '资产列表', icon: 'Monitor', permission: 'asset_view' },
      },
      {
        path: 'assets/:id',
        name: 'AssetDetail',
        component: () => import('@/views/assets/AssetDetailPage.vue'),
        meta: { title: '资产详情', icon: 'Monitor', permission: 'asset_view' },
      },
      {
        path: 'assets/scan',
        name: 'ScanTask',
        component: () => import('@/views/assets/ScanTaskPage.vue'),
        meta: { title: '资产发现', icon: 'Search', permission: 'scan_execute' },
      },
      {
        path: 'assets/import',
        name: 'OfflineImport',
        component: () => import('@/views/assets/OfflineImportPage.vue'),
        meta: { title: '离线导入', permission: 'asset_create' },
      },
      {
        path: 'file-assets/create',
        name: 'FileAssetCreate',
        component: () => import('@/views/file-assets/FileAssetCreatePage.vue'),
        meta: { title: '新建文件资产', permission: 'asset_create' },
      },
      {
        path: 'file-assets/:id',
        name: 'FileAssetDetail',
        component: () => import('@/views/file-assets/FileAssetDetailPage.vue'),
        meta: { title: '文件资产详情', permission: 'asset_view' },
      },
      {
        path: 'classification/tasks',
        name: 'ClassifyTasks',
        component: () => import('@/views/classification/TaskTabPage.vue'),
        meta: { title: '分类任务', icon: 'Finished', permission: 'task_view' },
      },
      {
        path: 'classification/file-tasks',
        name: 'FileClassifyTasks',
        component: () => import('@/views/classification/TaskTabPage.vue'),
        meta: { title: '文件分类任务', permission: 'task_view' },
        props: () => ({ tab: 'file' }),
      },
      {
        path: 'classification/tasks/create',
        name: 'TaskCreate',
        component: () => import('@/views/classification/TaskCreatePage.vue'),
        meta: { title: '新建任务', permission: 'task_create' },
      },
      {
        path: 'classification/file-tasks/:id',
        name: 'FileClassifyTaskDetail',
        component: () => import('@/views/file-classification/FileTaskDetailPage.vue'),
        meta: { title: '文件分类任务详情', permission: 'task_view' },
      },
      {
        path: 'classification/file-tasks/:id/edit',
        name: 'FileTaskEdit',
        component: () => import('@/views/file-classification/FileTaskEditPage.vue'),
        meta: { title: '编辑文件分类任务', permission: 'task_edit' },
      },
      {
        path: 'file-classification-tasks/:id',
        name: 'FileClassifyTaskDetailAlt',
        component: () => import('@/views/file-classification/FileTaskDetailPage.vue'),
        meta: { title: '文件分类任务详情', permission: 'task_view' },
      },
      {
        path: 'file-classification-tasks/:id/edit',
        name: 'FileClassifyTaskEditAlt',
        component: () => import('@/views/file-classification/FileTaskEditPage.vue'),
        meta: { title: '编辑文件分类任务', permission: 'task_edit' },
      },
      {
        path: 'classification/tasks/:id/edit',
        name: 'TaskEdit',
        component: () => import('@/views/classification/TaskEditPage.vue'),
        meta: { title: '编辑任务', permission: 'task_edit' },
      },
      {
        path: 'classification/tasks/:id',
        name: 'TaskDetail',
        component: () => import('@/views/classification/TaskDetailPage.vue'),
        meta: { title: '任务详情', icon: 'Finished', permission: 'task_view' },
      },
      {
        path: 'classification/templates',
        name: 'ClassifyTemplates',
        component: () => import('@/views/classification/TemplateListPage.vue'),
        meta: { title: '分类模板', icon: 'FolderOpened', permission: 'template_view' },
      },
      {
        path: 'classification/templates/:id',
        name: 'TemplateDetail',
        component: () => import('@/views/classification/TemplateDetailPage.vue'),
        meta: { title: '模板详情', icon: 'FolderOpened', permission: 'template_view' },
      },
      {
        path: 'classification/levels',
        name: 'DataLevels',
        component: () => import('@/views/classification/DataLevelPage.vue'),
        meta: { title: '数据分级', icon: 'Rank', permission: 'classification_view' },
      },
      {
        path: 'classification/masking',
        name: 'MaskingRules',
        component: () => import('@/views/classification/MaskingRulePage.vue'),
        meta: { title: '脱敏方式', icon: 'Hide', permission: 'classification_view' },
      },
      {
        path: 'classification/encryption',
        name: 'EncryptionTypes',
        component: () => import('@/views/classification/EncryptionPage.vue'),
        meta: { title: '加密方式', icon: 'Lock', permission: 'classification_view' },
      },
      {
        path: 'reports',
        name: 'Reports',
        component: () => import('@/views/reports/ReportPage.vue'),
        meta: { title: '报告中心', icon: 'Document', permission: 'report_view' },
      },
      {
        path: 'reports/classification',
        name: 'ClassificationReport',
        component: () => import('@/views/reports/ClassificationReportPage.vue'),
        meta: { title: '数据分类分级综合报告', hidden: true, permission: 'report_view' },
      },
      {
        path: 'reports/risk',
        name: 'RiskAssessmentReport',
        component: () => import('@/views/reports/RiskAssessmentPage.vue'),
        meta: { title: '数据安全风险评估报告', hidden: true, permission: 'report_view' },
      },
      {
        path: 'audit',
        name: 'AuditLog',
        component: () => import('@/views/audit/AuditLogPage.vue'),
        meta: { title: '审计日志', icon: 'List', permission: 'log_view' },
      },
      {
        path: 'system/users',
        name: 'UserManage',
        component: () => import('@/views/system/UserManagePage.vue'),
        meta: { title: '用户管理', icon: 'User', permission: 'user_view' },
      },
      {
        path: 'system/roles',
        name: 'RoleManage',
        component: () => import('@/views/system/RoleManagePage.vue'),
        meta: { title: '角色管理', icon: 'Key', permission: 'role_view' },
      },
      {
        path: 'system/monitor',
        name: 'SystemMonitor',
        component: () => import('@/views/system/SystemMonitorPage.vue'),
        meta: { title: '性能监控', icon: 'DataBoard', permission: 'monitor_view' },
      },
      {
        path: 'system/settings',
        name: 'SystemSettings',
        component: () => import('@/views/system/SystemSettingsPage.vue'),
        meta: { title: '系统设置', icon: 'Tools', permission: 'setting_view' },
      },
      {
        // 更新日志：内容来自 public/CHANGELOG.md（随前端产物一起发布）。
        // 不设 permission，所有登录用户都能查看版本更新记录。
        path: 'changelog',
        name: 'Changelog',
        component: () => import('@/views/system/ChangelogPage.vue'),
        meta: { title: '更新日志', hidden: true },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// 路由守卫
router.beforeEach(async (to, _from, next) => {
  // 免登录页面（登录页 / 强制改密页 / 403 页）直接放行
  if (to.meta.noAuth) {
    next()
    return
  }

  // 访问令牌只存在内存里：页面刷新后先用 HttpOnly Cookie 静默续期恢复会话
  if (!getAccessToken()) {
    const restored = await ensureSession()
    if (!restored) {
      next('/login')
      return
    }
  }

  const userStore = useUserStore(pinia)
  if (!userStore.userInfo) {
    try {
      await userStore.fetchUserInfo()
    } catch {
      next('/login')
      return
    }
  }

  // 强制改密：后端会拦截除改密相关外的全部接口，这里同步收敛到改密页
  if (userStore.userInfo?.must_change_password === 1) {
    next('/force-change-password')
    return
  }

  // 权限校验：路由声明了 permission 的页面，必须具备对应权限
  const need = to.meta.permission
  if (need) {
    const allowed = userStore.userInfo?.role_code === 'ADMIN' || userStore.hasPermission(need)
    if (!allowed) {
      next('/403')
      return
    }
  }

  next()
})


export default router
