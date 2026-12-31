import { createPinia } from 'pinia'

/**
 * 全局唯一的 Pinia 实例
 *
 * 路由守卫里需要在组件之外访问用户 store，必须显式传入这个实例，
 * 否则会因为拿不到 activePinia 而报错。
 */
export const pinia = createPinia()

export default pinia
