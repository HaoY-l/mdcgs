import client from './client'

export interface UserLockInfo {
  locked_until: string | null
  ip_address: string | null
  failed_count: number
  reason: string | null
}

export interface UserItem {
  id: number
  username: string
  real_name: string | null
  email: string | null
  role_id: number | null
  role_name: string | null
  status: number
  auth_type?: 'local' | 'ldap'
  valid_from: string | null
  valid_until: string | null
  created_at: string | null
  /** 登录失败锁定（账号 × 来源IP 维度） */
  locked?: boolean
  lock_info?: UserLockInfo | null
}

export async function getUsers(params: Record<string, any>) {
  return client.get('/users', { params })
}

export async function createUser(data: Record<string, any>) {
  return client.post('/users', data)
}

export async function updateUser(id: number, data: Record<string, any>) {
  return client.put(`/users/${id}`, data)
}

export async function deleteUser(id: number) {
  return client.delete(`/users/${id}`)
}

export async function toggleUserStatus(id: number, status: number) {
  return client.put(`/users/${id}/status`, { status })
}

export async function resetUserPassword(id: number, new_password: string) {
  return client.put(`/users/${id}/password`, { new_password })
}

/** 解除登录锁定（管理员操作） */
export async function unlockUser(id: number) {
  return client.post(`/users/${id}/unlock`)
}

/** 查询登录锁定详情（供「解释」按钮展示） */
export async function getUserLockouts(id: number) {
  return client.get(`/users/${id}/lock-info`)
}

export async function getRoles() {
  return client.get('/roles')
}
