<template>
  <div class="login-page">
    <div class="login-bg">
      <div class="bg-grid"></div>
      <div class="bg-glow"></div>
      <div class="bg-glow-secondary"></div>
      <div class="bg-glow-tertiary"></div>
      <div class="particle particle-1"></div>
      <div class="particle particle-2"></div>
      <div class="particle particle-3"></div>
      <div class="particle particle-4"></div>
      <div class="particle particle-5"></div>
    </div>
    <div class="login-content">
      <div class="login-brand">
        <div class="brand-icon">
          <img v-if="customLogoUrl" :src="customLogoUrl" class="brand-logo-img" />
          <svg v-else width="72" height="72" viewBox="0 0 72 72" fill="none">
            <rect width="72" height="72" rx="18" fill="var(--color-primary-500)"/>
            <path d="M20 24l16-10 16 10v24l-16 10-16-10V24z" fill="var(--fg-login-heading)" opacity="0.9"/>
            <circle cx="36" cy="36" r="8" fill="var(--color-primary-500)"/>
          </svg>
        </div>
        <h1 class="brand-title">{{ brandTitle }}</h1>
        <p class="brand-desc">{{ brandDesc }}</p>
      </div>
      <div class="login-card">
        <h2 class="login-title">{{ isLdapLogin ? 'LDAP登录' : '登录' }}</h2>
        <p class="login-subtitle">欢迎回到数据分类分级管理系统</p>
        <!-- 未授权 / 授权过期：行内提示，不弹窗；并禁用登录按钮 -->
        <el-alert
          v-if="licenseAlert"
          type="warning"
          show-icon
          :closable="false"
          class="login-license-alert"
        >
          <template #title>{{ licenseAlert }}</template>
          <div class="login-license-actions">
            <el-button link type="primary" @click="handleOpenLicense">去激活授权</el-button>
            <span class="field-hint">激活成功后即可正常登录</span>
          </div>
        </el-alert>
        <el-form ref="formRef" :model="loginForm" :rules="rules" class="login-form" @keyup.enter="handleLogin">
          <el-form-item prop="username">
            <div class="input-label">用户名</div>
            <el-input v-model="loginForm.username" placeholder="请输入用户名" size="large" />
          </el-form-item>
          <el-form-item prop="password">
            <div class="input-label">密码</div>
            <el-input v-model="loginForm.password" type="password" placeholder="请输入密码" size="large" show-password />
          </el-form-item>
          <el-form-item>
            <div class="login-options">
              <el-checkbox v-model="rememberPassword">记住密码</el-checkbox>
            </div>
          </el-form-item>
          <el-form-item>
            <el-button
              type="primary"
              size="large"
              class="login-btn"
              :loading="loading"
              :disabled="!!licenseAlert"
              @click="handleLogin"
            >
              {{ loading ? '登录中...' : (isLdapLogin ? 'LDAP登录' : '登录') }}
            </el-button>
          </el-form-item>
        </el-form>
        <div v-if="errorMsg" class="login-error">
          <el-alert :title="errorMsg" type="error" show-icon :closable="false" />
        </div>
        <div class="login-links">
          <el-link type="primary" @click="handleOpenLicense">授权管理</el-link>
          <el-divider direction="vertical" />
          <el-link type="primary" @click="toggleLoginMode">
            {{ isLdapLogin ? '本地登录' : 'LDAP登录' }}
          </el-link>
        </div>
      </div>
    </div>

    <!-- 授权管理弹窗 -->
    <el-dialog v-model="licenseDialogVisible" title="授权管理" width="500px" :close-on-click-modal="false">
      <div v-loading="licenseLoading">
        <el-alert
          v-if="licenseInfo.activated"
          :title="`已激活 - 剩余 ${licenseInfo.remaining_days} 天`"
          type="success"
          :closable="false"
          style="margin-bottom: 20px"
        >
          <template #default>
            <div>授权开始时间: {{ licenseInfo.start_time || '-' }}</div>
            <div>授权结束时间: {{ licenseInfo.end_time || '-' }}</div>
            <div>机器码: {{ licenseInfo.machine_code }}</div>
          </template>
        </el-alert>

        <el-alert
          v-else
          :title="licenseInfo.status"
          type="warning"
          :closable="false"
          style="margin-bottom: 20px"
        >
          <template #default>
            <div>机器码: {{ licenseInfo.machine_code }}</div>
            <div style="color: var(--fg-login-muted); font-size: 12px; margin-top: 4px;">请输入授权码进行激活</div>
          </template>
        </el-alert>

        <el-form label-width="100px">
          <el-form-item label="授权码">
            <el-input
              v-model="licenseKeyForm.license_key"
              placeholder="请输入授权码"
              type="textarea"
              :rows="3"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleActivateLicense" :loading="activateLoading">
              激活授权
            </el-button>
          </el-form-item>
        </el-form>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { login, ldapLogin } from '@/api/auth'
import { loadLevels, loadLevelDisplayMode } from '@/composables/useLevels'
import { getLicenseInfo, checkLicense, activateLicense, deactivateLicense, getBranding, type LicenseInfo } from '@/api/system'
import { useUserStore } from '@/store/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const formRef = ref()
const loading = ref(false)
const errorMsg = ref('')
/** 授权状态提示（未授权 / 已过期）；非空时禁用登录按钮 */
const licenseAlert = ref('')
// 记住登录模式：LDAP 用户每次回来若被重置为「本地登录」，
// 会用本地密码接口校验 LDAP 账号而失败（LDAP 账号无本地密码）。
const isLdapLogin = ref(localStorage.getItem('mdcgs_login_mode') === 'ldap')

/** 切换登录模式并持久化 */
function toggleLoginMode() {
  isLdapLogin.value = !isLdapLogin.value
  localStorage.setItem('mdcgs_login_mode', isLdapLogin.value ? 'ldap' : 'local')
}
const customLogoUrl = ref('')
const systemName = ref('MDCGS')

const DEFAULT_SYSTEM_NAME = 'MDCGS'
const DEFAULT_SYSTEM_DESC = '数据分类分级系统'

// 系统名称未改动（默认/为空）时，登录页保留原有品牌文案；
// 一旦管理员改成了别的名字，登录页标题同步显示新名称
const isDefaultName = computed(
  () => !systemName.value || systemName.value.trim() === DEFAULT_SYSTEM_NAME,
)
const brandTitle = computed(() => (isDefaultName.value ? DEFAULT_SYSTEM_NAME : systemName.value))
const brandDesc = computed(() => (isDefaultName.value ? DEFAULT_SYSTEM_DESC : ''))

const loginForm = reactive({ username: '', password: '' })
const rememberPassword = ref(false)
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

// 授权管理
const licenseDialogVisible = ref(false)
const licenseLoading = ref(false)
const activateLoading = ref(false)
const deactivateLoading = ref(false)
const licenseInfo = reactive<LicenseInfo>({
  activated: false,
  machine_code: '',
  start_time: null,
  end_time: null,
  remaining_days: null,
  status: '未激活',
})
const licenseKeyForm = reactive({ license_key: '' })

// 获取自定义Logo
async function fetchCustomLogo() {
  try {
    const res = await getBranding()
    if (res.data?.logo_url) {
      customLogoUrl.value = res.data.logo_url
    }
    if (res.data?.system_name) {
      systemName.value = res.data.system_name
    }
  } catch {}
}

onMounted(() => {
  fetchCustomLogo()
  // 加载记住的账号密码
  const savedUsername = localStorage.getItem('remembered_username')
  const savedPassword = localStorage.getItem('remembered_password')
  if (savedUsername) loginForm.username = savedUsername
  if (savedPassword) {
    loginForm.password = savedPassword
    rememberPassword.value = true
  }
  // 会话过期提示（由请求拦截器写入，这里行内展示，不弹窗）
  try {
    const expired = sessionStorage.getItem('mdcgs_session_expired')
    if (expired) {
      errorMsg.value = expired
      sessionStorage.removeItem('mdcgs_session_expired')
    }
  } catch { /* ignore */ }
  // 登录前先校验授权：未授权/已过期时在页面上方行内提示并禁用登录按钮
  checkLicenseStatus()
})

/** 登录前授权校验（未授权 / 已过期 → 行内提示，登录按钮禁用） */
async function checkLicenseStatus() {
  try {
    await checkLicense()
    licenseAlert.value = ''
  } catch (e: any) {
    licenseAlert.value = extractErrorMessage(e, '系统未授权，请联系管理员')
  }
}

/** 从异常中取出后端返回的真实错误信息 */
function extractErrorMessage(err: any, fallback: string): string {
  // 页面自己构造的错误（如「登录成功但获取用户信息失败」），直接用原文
  if (err?.__userMessage) return err.message
  const data = err?.response?.data
  if (data?.message) return data.message
  if (data?.detail) return data.detail
  // 没有响应体：网络异常 / 超时，给出可读的中文提示
  if (!err?.response && err?.message) {
    if (String(err.message).includes('timeout')) return '请求超时，请稍后重试'
    return '网络错误，请检查网络连接'
  }
  return fallback
}

async function handleLogin() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  errorMsg.value = ''
  try {
    let res
    if (isLdapLogin.value) {
      res = await ldapLogin(loginForm)
    } else {
      res = await login(loginForm)
    }
    // 记住登录模式
    localStorage.setItem('mdcgs_login_mode', isLdapLogin.value ? 'ldap' : 'local')
    // 记住密码
    if (rememberPassword.value) {
      localStorage.setItem('remembered_username', loginForm.username)
      localStorage.setItem('remembered_password', loginForm.password)
    } else {
      localStorage.removeItem('remembered_username')
      localStorage.removeItem('remembered_password')
    }
    const mustChangePassword = res.data?.must_change_password === 1
    // 登录本身已成功；获取用户信息失败不应被当成「登录失败」，
    // 否则真实原因（如会话异常）会被覆盖成一句笼统的提示。
    try {
      await userStore.fetchUserInfo()
    } catch (e: any) {
      throw Object.assign(
        new Error(extractErrorMessage(e, '登录成功，但获取用户信息失败，请重试')),
        { __userMessage: true }
      )
    }

    // 登录后加载分级数据与模版级别形态
    // （useLevels 的模块级自动加载发生在登录之前，会 401，导致全站级别显示退回编码）
    loadLevels(true)
    loadLevelDisplayMode(true)

    if (mustChangePassword) {
      router.push('/force-change-password')
    } else {
      ElMessage.success('登录成功')
      router.push((route.query.redirect as string) || '/')
    }
  } catch (err: any) {
    // 错误只在按钮下方展示，不再叠加顶部 toast
    errorMsg.value = extractErrorMessage(err, '登录失败，请检查用户名和密码')
  } finally {
    loading.value = false
  }
}

// 授权管理
async function handleOpenLicense() {
  licenseDialogVisible.value = true
  await loadLicenseInfo()
}

async function loadLicenseInfo() {
  licenseLoading.value = true
  try {
    const res = await getLicenseInfo()
    if (res.data) {
      Object.assign(licenseInfo, res.data)
    }
  } catch (err: any) {
    ElMessage.error(err?.message || '获取授权信息失败')
  } finally {
    licenseLoading.value = false
  }
}

async function handleActivateLicense() {
  if (!licenseKeyForm.license_key.trim()) {
    ElMessage.warning('请输入授权码')
    return
  }
  activateLoading.value = true
  try {
    const res = await activateLicense(licenseKeyForm.license_key) as any
    await checkLicenseStatus()
    ElMessage.success(res?.message || '授权激活成功')
    licenseKeyForm.license_key = ''
    await loadLicenseInfo()
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '授权激活失败')
  } finally {
    activateLoading.value = false
  }
}

async function handleDeactivateLicense() {
  deactivateLoading.value = true
  try {
    await deactivateLicense()
    ElMessage.success('授权已注销')
    licenseKeyForm.license_key = ''
    await loadLicenseInfo()
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '注销失败')
  } finally {
    deactivateLoading.value = false
  }
}
</script>

<style scoped>
/* ─── Animations ─── */
@keyframes grid-move {
  0% { background-position: 0 0; }
  100% { background-position: 40px 40px; }
}

@keyframes glow-pulse {
  0%, 100% { opacity: 0.6; transform: translate(-50%, -50%) scale(1); }
  50% { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
}

/* LOGO 专用呼吸动画：只动阴影，不动 transform（glow-pulse 带 translate(-50%,-50%) 会让图片偏移） */
@keyframes logo-glow {
  0%, 100% { box-shadow: var(--shadow-login-logo); }
  50% { box-shadow: var(--shadow-login-logo-strong); }
}

@keyframes glow-secondary {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 0.6; }
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}

@keyframes card-enter {
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes brand-enter {
  from { opacity: 0; transform: translateY(-20px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes border-glow {
  0%, 100% { border-color: var(--border-login-card); }
  50% { border-color: var(--glow-login-border); }
}

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

/* ─── Login Page ─── */
.login-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: var(--bg-login-canvas);
  position: relative;
  overflow: hidden;
}

/* ─── Background Effects ─── */
.login-bg { position: absolute; inset: 0; }

.bg-grid {
  position: absolute; inset: 0;
  background-image:
    linear-gradient(var(--glow-login-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--glow-login-grid) 1px, transparent 1px);
  background-size: 40px 40px;
  animation: grid-move 20s linear infinite;
}

.bg-glow {
  position: absolute;
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  width: 600px; height: 600px;
  background: radial-gradient(circle, var(--glow-login-orb) 0%, transparent 70%);
  animation: glow-pulse 4s ease-in-out infinite;
  pointer-events: none;
}

.bg-glow-secondary {
  position: absolute;
  top: 20%; left: 80%;
  width: 300px; height: 300px;
  background: radial-gradient(circle, var(--glow-login-orb-2) 0%, transparent 70%);
  animation: glow-secondary 6s ease-in-out infinite;
  pointer-events: none;
}

.bg-glow-tertiary {
  position: absolute;
  bottom: 30%; left: 10%;
  width: 250px; height: 250px;
  background: radial-gradient(circle, var(--glow-login-orb-3) 0%, transparent 70%);
  animation: glow-secondary 8s ease-in-out infinite reverse;
  pointer-events: none;
}

/* ─── Floating Particles ─── */
.particle {
  position: absolute;
  width: 4px;
  height: 4px;
  background: var(--glow-login-particle);
  border-radius: 50%;
  pointer-events: none;
}

.particle-1 { top: 20%; left: 15%; animation: float 6s ease-in-out infinite; }
.particle-2 { top: 60%; left: 85%; animation: float 8s ease-in-out infinite 1s; }
.particle-3 { top: 80%; left: 25%; animation: float 7s ease-in-out infinite 2s; }
.particle-4 { top: 30%; left: 75%; animation: float 5s ease-in-out infinite 0.5s; }
.particle-5 { top: 70%; left: 60%; animation: float 9s ease-in-out infinite 1.5s; }

/* ─── Login Content ─── */
.login-content {
  position: relative;
  display: flex; align-items: center; gap: 60px; z-index: 1;
}

/* ─── Brand Section ─── */
.login-brand {
  /* 定宽：让图标盒子与下方标题共用同一条中轴线 */
  width: 260px;
  flex-shrink: 0;
  text-align: center;
  animation: brand-enter 0.8s ease-out;
}
.brand-icon {
  margin: 0 auto 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  /* 与 .login-brand 同宽：内部图片水平居中，中轴线与下方标题一致 */
  width: 100%;
  height: 88px;
  animation: float 4s ease-in-out infinite;
}
.brand-logo-img {
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 16px;
  animation: logo-glow 3s ease-in-out infinite;
}
.brand-title {
  font-size: 36px; font-weight: 700;
  background: linear-gradient(135deg, var(--fg-login-heading) 0%, var(--color-primary-300) 50%, var(--fg-login-heading) 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0 0 8px;
  letter-spacing: -0.02em;
  animation: shimmer 3s linear infinite;
}
.brand-desc {
  font-size: 16px;
  color: var(--fg-login-muted);
  margin: 0;
  letter-spacing: 0.1em;
}

/* 副标题为空时不占位（自定义系统名称时） */
.brand-desc:empty {
  display: none;
}

/* ─── Login Card ─── */
.login-card {
  width: 400px;
  padding: 40px;
  background: var(--bg-login-card);
  backdrop-filter: blur(12px);
  border-radius: 16px;
  border: 1px solid var(--border-login-card);
  animation: card-enter 0.6s ease-out, border-glow 3s ease-in-out infinite;
  position: relative;
  overflow: hidden;
}

.login-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--glow-login-shimmer), transparent);
  animation: shimmer 2s linear infinite;
}

.login-title {
  font-size: 22px; font-weight: 700;
  color: var(--fg-login-heading);
  margin: 0 0 4px;
}
.login-subtitle {
  font-size: 14px; color: var(--fg-login-muted);
  margin: 0 0 28px;
}
.login-form { margin-bottom: 8px; }
.login-options { display: flex; align-items: center; }
.input-label {
  font-size: 13px; font-weight: 500;
  color: var(--color-primary-300); margin-bottom: 6px;
  transition: color var(--transition-fast);
}
.login-form:focus-within .input-label {
  color: var(--color-primary-400);
}
:deep(.el-input__wrapper) {
  background: var(--bg-login-input);
  border: 1px solid var(--border-login-input);
  box-shadow: none; border-radius: 8px;
  transition: all var(--transition-fast);
}
:deep(.el-input__wrapper:hover) { border-color: var(--border-login-input-hover); }
:deep(.el-input__wrapper.is-focus) {
  border-color: var(--color-primary-500);
  box-shadow: var(--shadow-login-focus);
}
:deep(.el-input__inner) { color: var(--fg-login-primary); height: 44px; font-size: 15px; }
:deep(.el-input__inner::placeholder) { color: var(--color-info-600); }
.login-btn {
  width: 100%; height: 44px; font-size: 15px;
  font-weight: 600; border-radius: 8px; margin-top: 8px;
  background: linear-gradient(135deg, var(--color-primary-600) 0%, var(--color-primary-500) 100%);
  border: none;
  position: relative;
  overflow: hidden;
  transition: all var(--transition-fast);
}
.login-btn::before {
  content: '';
  position: absolute;
  top: 0; left: -100%;
  width: 100%; height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s;
}
.login-btn:hover::before {
  left: 100%;
}
.login-btn:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-login-btn);
}
.login-btn:active {
  transform: translateY(0);
}
.login-license-alert { margin-bottom: 14px; }
.login-license-actions { margin-top: 4px; display: flex; align-items: center; gap: 8px; }

.login-error { margin-top: 16px; }
.login-links {
  margin-top: 16px;
  text-align: center;
}
:deep(.el-link) {
  font-size: 13px;
  color: var(--color-primary-500);
  transition: color var(--transition-fast);
}
:deep(.el-link:hover) {
  color: var(--color-primary-400);
}
:deep(.el-divider--vertical) {
  border-color: var(--border-login-divider);
}
:deep(.el-checkbox__label) {
  color: var(--fg-login-muted);
}
:deep(.el-checkbox__input.is-checked .el-checkbox__inner) {
  background-color: var(--color-primary-500);
  border-color: var(--color-primary-500);
}
:deep(.el-alert--error) {
  background: var(--bg-login-alert);
  border: 1px solid var(--border-login-alert);
}
</style>
