import { ref } from 'vue'

/**
 * 全局行内错误提示通道
 *
 * 背景：以前所有接口错误都由 axios 拦截器用 ElMessage 弹在页面顶部，
 *      1) 会和页面自己的错误提示重复（一个错误弹两三条）；
 *      2) 403 之类还会被写死文案覆盖，看不到后端返回的真实原因；
 *      3) 弹窗会遮住页面内容。
 * 现在改为：**错误一律在页面内（下方/列表上方）显示，不再弹顶部提示**。
 *
 * 用法：
 *   const { apiError, setApiError, clearApiError } = useApiError()
 *   try { await doSomething() } catch (e) { setApiError(e) }
 */
const apiError = ref('')

/** 从异常对象里取真实原因（后端 message → detail → 通用文案） */
export function extractErrorMessage(err: any, fallback = '操作失败'): string {
  const data = err?.response?.data
  if (data?.message) return String(data.message)
  if (data?.detail) return String(data.detail)
  if (err?.__mdcgs_msg) return String(err.__mdcgs_msg)
  if (err?.message && !/^Request failed with status code/.test(String(err.message))) {
    return String(err.message)
  }
  return fallback
}

export function useApiError() {
  function setApiError(err: any, fallback = '操作失败') {
    apiError.value = extractErrorMessage(err, fallback)
  }
  function setApiErrorText(text: string) {
    apiError.value = text || ''
  }
  function clearApiError() {
    apiError.value = ''
  }
  return { apiError, setApiError, setApiErrorText, clearApiError }
}

/**
 * 兜底：把「没人接住的接口错误」送到行内错误条。
 *
 * 页面自己 try/catch 处理过的错误不会触发 unhandledrejection，
 * 因此不会和页面自己的提示重复；
 * 而像某些页面里的空 catch（吞掉异常）也会被视为「已处理」，
 * 这类页面需要自己调用 setApiError 显式提示。
 */
export function installUnhandledErrorHandler() {
  if (typeof window === 'undefined') return
  window.addEventListener('unhandledrejection', (e: PromiseRejectionEvent) => {
    const reason: any = e.reason
    if (!reason) return
    // 已被页面显式提示过的错误（带 __mdcgs_handled 标记）不再重复显示
    if (reason?.__mdcgs_handled) return
    const msg = extractErrorMessage(reason, '请求失败，请稍后重试')
    if (msg) apiError.value = msg
  })
}
