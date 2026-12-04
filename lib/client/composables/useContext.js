import { computed, getCurrentInstance, ref } from 'vue'
import { usePageData } from 'vuepress/client'

function safePageData() {
  if (!getCurrentInstance()) return ref(null)
  try {
    return usePageData()
  } catch {
    return ref(null)
  }
}

/** 从 VuePress 页面数据中提取对话上下文，避免重复样板代码。 */
export function usePageContext() {
  const pageData = safePageData()

  const path = computed(
    () => pageData.value?.path || (typeof location !== 'undefined' ? location.pathname : '/')
  )
  const title = computed(
    () =>
      pageData.value?.title ||
      pageData.value?.frontmatter?.title ||
      (typeof document !== 'undefined' ? document.title : '')
  )
  const description = computed(() => pageData.value?.frontmatter?.description || '')
  const headings = computed(() => pageData.value?.headers || [])
  const suggestions = computed(() => {
    const custom = pageData.value?.frontmatter?.chatSuggestions
    return Array.isArray(custom) ? custom.filter((item) => typeof item === 'string') : []
  })

  function snapshot(includeExcerpt = true) {
    return {
      path: path.value,
      title: title.value,
      excerpt: includeExcerpt ? description.value : '',
      headings: headings.value.map((item) => item.title || '').slice(0, 8)
    }
  }

  return { path, title, description, headings, suggestions, snapshot }
}
