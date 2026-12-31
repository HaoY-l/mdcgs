/**
 * 访问令牌存储（仅内存）
 *
 * 为什么不再使用 localStorage：
 * 1. localStorage 里的内容可被同源任意脚本读取，一旦发生 XSS，令牌立刻泄漏；
 * 2. localStorage 里的令牌关掉浏览器也不失效，共享电脑上别人打开页面仍是登录态；
 * 3. 刷新令牌（有效期远长于访问令牌）已改由服务端写入 HttpOnly Cookie，
 *    前端 JS 根本读不到它，XSS 也偷不走。
 *
 * 代价：刷新页面后内存令牌丢失。此时由路由守卫用 HttpOnly Cookie 静默续期，
 * 续期成功即恢复登录态，用户无感知。
 */
let accessToken: string | null = null

/** 写入访问令牌（传空值表示清空） */
export function setAccessToken(token: string | null | undefined): void {
  accessToken = token || null
}

/** 读取访问令牌 */
export function getAccessToken(): string | null {
  return accessToken
}

/** 清空访问令牌 */
export function clearAccessToken(): void {
  accessToken = null
}
