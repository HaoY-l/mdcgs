<template>
  <PageShell title="用户管理" description="管理系统用户账号和权限">
    <template #header-actions>
      <el-input v-model="searchKeyword" placeholder="搜索用户" clearable size="small" style="width: 200px; margin-right: 12px" @clear="fetchUsers" @keyup.enter="fetchUsers" />
      <el-button type="primary" size="small" @click="handleAdd">新增用户</el-button>
    </template>

    <DataTable :data="users" :loading="loading" :total="total" :current-page="currentPage" :page-size="pageSize" @page-change="handlePageChange">
      <el-table-column prop="username" label="用户账号" min-width="120" />
      <el-table-column label="来源" min-width="80">
        <template #default="{ row }">
          <el-tooltip
            v-if="row.auth_type === 'ldap'"
            content="该账号密码由LDAP服务器管理，只能在LDAP服务器上重置"
            placement="top"
          >
            <el-tag type="warning" size="small">LDAP</el-tag>
          </el-tooltip>
          <el-tag v-else type="success" size="small">本地</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="real_name" label="姓名" min-width="120" />
      <el-table-column prop="email" label="邮箱" min-width="180" />
      <el-table-column label="角色" min-width="120">
        <template #default="{ row }"><el-tag size="small">{{ row.role_name || '-' }}</el-tag></template>
      </el-table-column>
      <el-table-column label="状态" min-width="150">
        <template #default="{ row }">
          <el-switch :model-value="row.status" :active-value="1" :inactive-value="0" size="small" @change="toggleUserStatus(row)" />
          <el-tooltip v-if="row.locked" content="该账号因短时间内登录失败次数过多已被锁定，需管理员手动解除" placement="top">
            <el-tag type="danger" size="small" style="margin-left: 6px">已锁定</el-tag>
          </el-tooltip>
        </template>
      </el-table-column>
      <el-table-column prop="valid_until" label="有效期" min-width="160" />
      <el-table-column prop="created_at" label="创建时间" min-width="160" />
      <el-table-column label="操作" min-width="260" fixed="right">
        <template #default="{ row }">
          <ActionColumn :actions="getUserActions(row)" />
        </template>
      </el-table-column>
    </DataTable>

    <el-dialog v-model="showDialog" :title="isEdit ? '编辑用户' : '新增用户'" width="500px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="用户账号" required>
          <el-input v-model="form.username" :disabled="isEdit" placeholder="5-20位字母数字" />
        </el-form-item>
        <el-form-item v-if="!isEdit" label="密码" required>
          <el-input v-model="form.password" type="password" show-password placeholder="6-20位" />
        </el-form-item>
        <el-form-item label="姓名">
          <el-input v-model="form.real_name" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="form.role_id" placeholder="选择角色" style="width: 100%">
            <el-option v-for="r in roles" :key="r.id" :label="r.name" :value="r.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
        </el-form-item>
        <el-form-item label="有效期">
          <el-date-picker v-model="form.valid_range" type="daterange" range-separator="至" start-placeholder="开始" end-placeholder="结束" value-format="YYYY-MM-DD" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSave">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showLockDialog" title="登录锁定详情" width="640px">
      <el-descriptions :column="2" border size="small" style="margin-bottom: 12px">
        <el-descriptions-item label="用户账号">{{ lockInfo.username }}</el-descriptions-item>
        <el-descriptions-item label="当前状态">
          <el-tag :type="lockInfo.locked ? 'danger' : 'success'" size="small">{{ lockInfo.locked ? '已锁定' : '未锁定' }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="来源 IP">{{ lockInfo.ip_address || '-' }}</el-descriptions-item>
        <el-descriptions-item label="失败次数">{{ lockInfo.failed_count || 0 }}</el-descriptions-item>
        <el-descriptions-item label="锁定截止">{{ lockInfo.locked_until || '-' }}</el-descriptions-item>
        <el-descriptions-item label="原因" :span="2">{{ lockInfo.reason || '-' }}</el-descriptions-item>
      </el-descriptions>
      <el-table :data="lockInfo.lockouts" size="small" empty-text="无锁定记录">
        <el-table-column prop="ip_address" label="来源IP" min-width="130" />
        <el-table-column prop="failed_count" label="失败次数" width="90" />
        <el-table-column prop="locked_until" label="锁定截止" min-width="170" />
        <el-table-column prop="reason" label="原因" min-width="200" show-overflow-tooltip />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.active ? 'danger' : 'info'" size="small">{{ row.active ? '锁定中' : '已解除' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作人" min-width="100">
          <template #default="{ row }">{{ row.unlocked_by || '-' }}</template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button @click="showLockDialog = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showPasswordDialog" title="重置密码" width="400px">
      <el-form :model="passwordForm" label-width="80px">
        <el-form-item label="新密码" required>
          <el-input v-model="passwordForm.new_password" type="password" show-password placeholder="6-20位" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showPasswordDialog = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitPasswordReset">确定</el-button>
      </template>
    </el-dialog>
  </PageShell>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getUsers, createUser, updateUser, deleteUser, toggleUserStatus as toggleUserStatusApi, resetUserPassword, getRoles, unlockUser, getUserLockouts } from '@/api/user'
import PageShell from '@/components/common/PageShell.vue'
import DataTable from '@/components/common/DataTable.vue'
import ActionColumn from '@/components/common/ActionColumn.vue'

const loading = ref(false)
const submitting = ref(false)
const users = ref<any[]>([])
const roles = ref<any[]>([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(20)
const searchKeyword = ref('')
const showDialog = ref(false)
const isEdit = ref(false)
const editId = ref<number | null>(null)
const showPasswordDialog = ref(false)
const showLockDialog = ref(false)
const lockInfo = ref<any>({ username: '', locked: false, lockouts: [], ip_address: '', failed_count: 0, locked_until: '', reason: '' })
const passwordTarget = ref<any>(null)
const passwordForm = reactive({ new_password: '' })
const form = reactive({
  username: '', password: '', real_name: '', email: '',
  role_id: null as number | null,
  status: 1,
  valid_range: null as [string, string] | null,
})

async function fetchUsers() {
  loading.value = true
  try {
    const params: any = { page: currentPage.value, page_size: pageSize.value }
    if (searchKeyword.value.trim()) params.keyword = searchKeyword.value.trim()
    const res = await getUsers(params)
    users.value = res.data?.items || []
    total.value = res.data?.total || 0
  } finally { loading.value = false }
}

function handlePageChange({ page, pageSize: size }: { page: number; pageSize: number }) {
  currentPage.value = page
  pageSize.value = size
  fetchUsers()
}

async function fetchRoles() {
  const res = await getRoles()
  roles.value = res.data || []
}

function resetForm() {
  form.username = ''; form.password = ''; form.real_name = ''; form.email = ''
  form.role_id = null; form.status = 1; form.valid_range = null
  isEdit.value = false; editId.value = null
}

function handleAdd() {
  resetForm(); showDialog.value = true
}

function handleEdit(row: any) {
  isEdit.value = true; editId.value = row.id
  form.username = row.username; form.real_name = row.real_name || ''; form.email = row.email || ''
  form.role_id = row.role_id; form.status = row.status
  form.password = ''; form.valid_range = null
  showDialog.value = true
}

async function handleSave() {
  // 用户账号格式仅在「新增」时校验：编辑时账号不可修改，
  // 其格式是历史既成事实（后端 UserUpdate 也不包含 username 字段），
  // 若在这里校验，会导致短账号（如 test）等无法保存其他信息。
  if (!isEdit.value) {
    if (!form.username) { ElMessage.warning('请输入用户账号'); return }
    if (!/^[a-zA-Z0-9]{5,20}$/.test(form.username)) { ElMessage.warning('用户账号为5-20位字母数字'); return }
    if (!form.password) { ElMessage.warning('请输入密码'); return }
    if (!/^.{6,20}$/.test(form.password)) { ElMessage.warning('密码为6-20位'); return }
  }
  submitting.value = true
  try {
    const data: any = {
      real_name: form.real_name, email: form.email,
      role_id: form.role_id, status: form.status,
    }
    // 编辑时账号不可修改，不提交 username
    if (!isEdit.value) data.username = form.username
    if (form.password) data.password = form.password
    if (form.valid_range) {
      data.valid_from = form.valid_range[0]
      data.valid_until = form.valid_range[1]
    }
    if (isEdit.value && editId.value) {
      await updateUser(editId.value, data)
      ElMessage.success('更新成功')
    } else {
      await createUser(data)
      ElMessage.success('创建成功')
    }
    showDialog.value = false; fetchUsers()
  } finally { submitting.value = false }
}

async function toggleUserStatus(row: any) {
  const targetStatus = row.status === 1 ? 0 : 1
  try {
    await toggleUserStatusApi(row.id, targetStatus)
    ElMessage.success(targetStatus === 1 ? '已启用' : '已禁用')
    fetchUsers()
  } catch { fetchUsers() }
}

function handleResetPassword(row: any) {
  passwordTarget.value = row
  passwordForm.new_password = ''
  showPasswordDialog.value = true
}

async function submitPasswordReset() {
  if (!passwordForm.new_password) {
    ElMessage.warning('请输入新密码')
    return
  }
  submitting.value = true
  try {
    await resetUserPassword(passwordTarget.value.id, passwordForm.new_password)
    ElMessage.success('密码重置成功')
    showPasswordDialog.value = false
  } catch (err: any) {
    // 后端会返回密码策略错误
    ElMessage.error(err?.response?.data?.message || '重置失败')
  } finally { submitting.value = false }
}

function handleDelete(row: any) {
  ElMessageBox.confirm(`确定删除用户 "${row.username}" 吗？`, '提示', { type: 'warning' }).then(async () => {
    await deleteUser(row.id)
    ElMessage.success('已删除'); fetchUsers()
  }).catch(() => {})
}

function isLdapUser(row: any): boolean {
  return row?.auth_type === 'ldap'
}

/** 管理员解除登录锁定 */
async function handleUnlock(row: any) {
  try {
    const res = await unlockUser(row.id)
    ElMessage.success(res?.data?.message || '已解除登录锁定')
    fetchUsers()
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || '解锁失败')
  }
}

/** 查看登录锁定详情（解释） */
async function handleExplain(row: any) {
  try {
    const res = await getUserLockouts(row.id)
    const data = res?.data || {}
    const active = (data.lockouts || []).find((item: any) => item.active)
    lockInfo.value = {
      username: data.username || row.username,
      locked: !!data.locked,
      lockouts: data.lockouts || [],
      ip_address: active?.ip_address || row.lock_info?.ip_address || '',
      failed_count: active?.failed_count || row.lock_info?.failed_count || 0,
      locked_until: active?.locked_until || row.lock_info?.locked_until || '',
      reason: active?.reason || row.lock_info?.reason || '',
    }
    showLockDialog.value = true
  } catch (err: any) {
    ElMessage.error(err?.response?.data?.message || '获取锁定详情失败')
  }
}

function getUserActions(row: any) {
  const ldapTip = '该账号为LDAP账号，密码由LDAP服务器管理，请在LDAP服务器上重置密码'
  const actions: any[] = [
    { label: '编辑', click: () => handleEdit(row) },
    {
      label: '重置密码',
      disabled: isLdapUser(row),
      disabledTip: ldapTip,
      click: () => handleResetPassword(row),
    },
  ]
  // 仅当账号处于锁定状态时才出现「解锁」「解释」
  if (row.locked) {
    actions.push({ label: '解锁', type: 'success' as const, click: () => handleUnlock(row) })
    actions.push({ label: '解释', type: 'info' as const, click: () => handleExplain(row) })
  }
  actions.push({ label: '删除', type: 'danger' as const, click: () => handleDelete(row) })
  return actions
}

onMounted(() => { fetchUsers(); fetchRoles() })
</script>

<style scoped>
</style>