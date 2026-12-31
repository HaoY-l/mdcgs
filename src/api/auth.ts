import client from './client'
import axios from 'axios'
import { setAccessToken, getAccessToken } from '@/utils/tokenStore'

export interface LoginParams {
  username: string
  password: string
}

export interface UserInfo {
  id: number
  username: string
  real_name: string | null
  email: string | null
  avatar: string | null
  role_id: number | null
  role_name: string | null
  role_code: string | null
  permissions: Record<string, boolean>
  status: number
  must_change_password?: number
}

export async function login(params: LoginParams) {
  const res = await client.post('/auth/login', params)
  // 访问令牌只放内存；刷新令牌由服务端写入 HttpOnly Cookie，前端不接触
  if (res.data?.access_token) {
    setAccessToken(res.data.access_token)
  }
  return res
}

export async function logout() {
  // 必须通知服务端：由后端撤销会话、清除 HttpOnly 刷新令牌 Cookie。
  // 不调用的话 Cookie 会残留，刷新页面或新标签页会被静默自动登录。
  //
  // 这里用原生 axios 直连而不是 client：
  // 登出请求本身返回 401 时不应再触发刷新令牌重试（否则会递归）。
  const token = getAccessToken()
  try {
    await axios.post('/api/v1/auth/logout', {}, {
      withCredentials: true,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
  } catch {
    // 令牌已失效等情况忽略，本地状态照常清理
  }
}

/**
 * 刷新访问令牌
 * 刷新令牌在 HttpOnly Cookie 中，无需（也无法）从 JS 读取，直接调用即可。
 */
export async function refreshToken() {
  return client.post('/auth/refresh', {})
}

export async function changePassword(old_password: string, new_password: string) {
  const res = await client.post('/auth/password/change', { old_password, new_password })
  // 后端改密后密码版本号+1，旧令牌立即失效，必须保存返回的新令牌，
  // 否则改完密码会被踢回登录页（密码过期强制改密流程依赖这一点）
  const data = res.data
  if (data?.access_token) {
    setAccessToken(data.access_token)
  }
  return res
}

export async function getMe(): Promise<UserInfo> {
  const res = await client.get('/auth/me')
  return res.data
}

export async function ldapLogin(params: LoginParams) {
  const res = await client.post('/auth/ldap-login', params)
  if (res.data?.access_token) {
    setAccessToken(res.data.access_token)
  }
  return res
}
