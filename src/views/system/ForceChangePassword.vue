<template>
  <div class="force-change-page">
    <div class="change-card">
      <div class="card-header">
        <h2>修改密码</h2>
        <p>您使用的是初始密码，为保障账号安全，必须修改密码后才能继续使用系统</p>
      </div>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="原密码" prop="old_password">
          <el-input v-model="form.old_password" type="password" show-password placeholder="请输入原密码" />
        </el-form-item>
        <el-form-item label="新密码" prop="new_password">
          <el-input v-model="form.new_password" type="password" show-password placeholder="请输入新密码" />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirm_password">
          <el-input v-model="form.confirm_password" type="password" show-password placeholder="请再次输入新密码" />
        </el-form-item>
      </el-form>
      <div class="card-footer">
        <el-button type="primary" size="large" :loading="loading" @click="handleSubmit">
          确认修改
        </el-button>
        <el-button size="large" :disabled="loading" @click="handleLogout">
          退出登录 / 切换账号
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { changePassword } from '@/api/auth'
import { useUserStore } from '@/store/user'
import { loadLevels, loadLevelDisplayMode } from '@/composables/useLevels'
import { CHART_BG, CHART_BORDER, CHART_SEMANTIC, CHART_TEXT } from '@/utils/chart-palette'

const router = useRouter()
const userStore = useUserStore()
const formRef = ref()
const loading = ref(false)

const form = reactive({
  old_password: '',
  new_password: '',
  confirm_password: '',
})

const validateConfirm = (rule: any, value: string, callback: any) => {
  if (value !== form.new_password) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const rules = {
  old_password: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  new_password: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' },
  ],
  confirm_password: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    { validator: validateConfirm, trigger: 'blur' },
  ],
}

async function handleLogout() {
  await userStore.logout()
  router.replace('/login')
}

async function handleSubmit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    await changePassword(form.old_password, form.new_password)
    // 刷新用户信息，清除 must_change_password 标记，避免路由守卫再次拦回改密页
    try {
      await userStore.fetchUserInfo()
    } catch {
      // 获取失败时清空缓存，路由守卫会重新拉取最新的 must_change_password 状态
      userStore.userInfo = null
    }
    // 强制改密期间业务接口被后端拦截，分级数据未加载成功，改密后补拉一次
    loadLevels(true)
    loadLevelDisplayMode(true)
    ElMessage.success('密码修改成功，现在可以正常使用系统')
    router.push('/')
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || err?.message || '修改失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.force-change-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: CHART_TEXT.default();
}
.change-card {
  width: 480px;
  padding: 40px;
  background: var(--bg-tooltip);
  border-radius: 16px;
  border: 1px solid rgba(255,255,255,0.06);
}
.card-header h2 {
  color: var(--fg-inverse);
  margin: 0 0 12px;
  font-size: 24px;
}
.card-header p {
  color: var(--fg-placeholder);
  margin: 0 0 24px;
  font-size: 14px;
  line-height: 1.5;
}
.card-footer {
  margin-top: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.card-footer .el-button {
  width: 100%;
  height: 44px;
  font-size: 15px;
  font-weight: 600;
  margin-left: 0;
}
:deep(.el-input__wrapper) {
  background: CHART_TEXT.default();
  border: 1px solid rgba(255,255,255,0.1);
  box-shadow: none;
  border-radius: 8px;
}
:deep(.el-input__inner) {
  color: CHART_BORDER.default();
  height: 40px;
}
</style>
