import axios from 'axios'
import router from '@/router'

// 说明：拦截器**不再弹任何错误提示**（顶部弹窗全部去掉）。
//   错误一律由页面在页内展示（按钮下方 / 列表上方的行内提示条），
//   拦截器只负责把「真实原因」写进 err.message，避免各页面自己拼错误文案，
//   也避免同一个错误在顶部和页内重复出现。
const client = axios.create({
  baseURL: '/api/v1',
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 是否正在刷新 Token 的标记
let isRefreshing = false
// 等待刷新 Token 的请求队列
let pendingRequests: Array<{
  resolve: (token: string) => void
  reject: (err: any) => void
}> = []

// 认证入口接口：这些接口的 401 表示「凭据不正确」（用户名/密码/LDAP 密码错误），
// 而不是「会话过期」。若按会话过期处理，会弹出「登录已过期，请重新登录」并清空 token，
// 与登录页自己的错误提示重复且误导。这些接口的错误一律交由调用页面在页内展示。
const AUTH_ENTRY_URLS = ['/auth/login', '/auth/ldap-login']

// 会话过期提示：不再弹顶部 toast，改为记录下来，
// 由登录页在按钮下方行内展示（与其它登录提示同一个位置，不会重复弹）。
const SESSION_EXPIRED_KEY = 'mdcgs_session_expired'

// 登出
function doLogout(message?: string) {
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
  if (message) {
    try { sessionStorage.setItem(SESSION_EXPIRED_KEY, message) } catch { /* ignore */ }
  }
  router.push('/login')
}

// 刷新 Token
async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem('refresh_token')
  if (!refreshToken) return null
  try {
    const res = await axios.post('/api/v1/auth/refresh', { refresh_token: refreshToken })
    if (res.data?.code === 0 && res.data?.data?.access_token) {
      const newToken = res.data.data.access_token
      const newRefreshToken = res.data.data.refresh_token
      localStorage.setItem('access_token', newToken)
      if (newRefreshToken) {
        localStorage.setItem('refresh_token', newRefreshToken)
      }
      return newToken
    }
    return null
  } catch {
    return null
  }
}

// 请求拦截器 - 添加Token
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器 - 处理错误 + Token 自动刷新
client.interceptors.response.use(
  (response) => {
    // blob/file 响应直接返回，不检查 code
    if (response.config.responseType === 'blob') {
      return response
    }
    const data = response.data
    if (data.code !== 0) {
      const msg = data.message || '请求失败'
      const err: any = new Error(msg)
      err.__mdcgs_msg = msg
      err.response = { status: response.status, data }
      return Promise.reject(err)
    }
    return data
  },
  async (error) => {
    if (!error.response) {
      // 区分「请求超时」与「网络异常」：
      // axios 超时（ECONNABORTED / ETIMEDOUT）同样没有 error.response，
      // 原先会被统一报成「网络错误」，误导排查方向。
      const msg = (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT')
        ? '请求超时，请稍后重试'
        : '网络错误，请检查网络连接'
      error.__mdcgs_msg = msg
      error.message = msg
      return Promise.reject(error)
    }

    const { status, config } = error.response
    const resData = error.response.data

    // 认证入口接口：401 = 凭据错误，由调用页面在页内提示，
    // 不能当成「会话过期」去刷新 token / 登出，否则会多弹一个无意义的提示。
    if (AUTH_ENTRY_URLS.includes(config.url || '')) {
      error.__mdcgs_msg = resData?.message || '用户名或密码错误'
      error.message = error.__mdcgs_msg
      return Promise.reject(error)
    }

    // 会话空闲超时（后端在 Redis 中判定会话已过期）：
    // 这类 401 不能自动续期，否则用户永远不会被登出；
    // 直接清空令牌并跳登录页，由登录页行内提示「会话已超时」。
    if (status === 401 && typeof resData?.detail === 'string' && resData.detail.includes('会话已超时')) {
      error.__mdcgs_msg = resData.detail
      error.message = resData.detail
      isRefreshing = false
      pendingRequests.forEach(({ reject }) => reject(error))
      pendingRequests = []
      doLogout(resData.detail)
      return Promise.reject(error)
    }

    // 非 401 或已经是刷新 Token 的请求：把后端的真实原因写进 err.message
    // （不再弹顶部提示，也不再用写死的文案覆盖后端信息）
    if (status !== 401 || config.url === '/auth/refresh') {
      const msg = resData?.message || resData?.detail
        || (status === 403 ? '没有权限执行此操作' : '服务器错误')
      error.__mdcgs_msg = msg
      error.message = msg
      return Promise.reject(error)
    }

    // 401：尝试刷新 Token
    if (!isRefreshing) {
      isRefreshing = true
      try {
        const newToken = await refreshAccessToken()
        if (newToken) {
          // 刷新成功，重放所有等待队列中的请求
          isRefreshing = false
          pendingRequests.forEach(({ resolve }) => resolve(newToken))
          pendingRequests = []
          // 重试当前请求
          config.headers.Authorization = `Bearer ${newToken}`
          return client(config)
        }
      } catch {
        // 刷新失败
      }
      isRefreshing = false
      pendingRequests.forEach(({ reject }) => reject(error))
      pendingRequests = []
      doLogout('登录已过期，请重新登录')
      return Promise.reject(error)
    } else {
      // 正在刷新中，将当前请求加入等待队列
      return new Promise((resolve, reject) => {
        pendingRequests.push({
          resolve: (token: string) => {
            config.headers.Authorization = `Bearer ${token}`
            resolve(client(config))
          },
          reject,
        })
      })
    }
  }
)

/** 供登录页读取：会话过期提示（行内展示用） */
export const SESSION_EXPIRED_MSG_KEY = 'mdcgs_session_expired'

export default client