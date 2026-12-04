import siteOptions from '@plugin-chat/options'

/**
 * 构建期序列化配置（不可含函数）与运行时扩展（可含函数）分开保存。
 * 这样既能利用 VuePress 的 define/alias，又不会把密钥或函数塞进静态包。
 */
let runtimeOptions = Object.create(null)

export function getSiteOptions() {
  return siteOptions
}

export function getRuntimeOptions() {
  return runtimeOptions
}

export function mergeRuntimeOptions(partial = {}) {
  runtimeOptions = { ...runtimeOptions, ...partial }
  return runtimeOptions
}
