import { onScopeDispose, ref } from 'vue'
import { parseReleaseManifest, releaseManifestFromGithubApi } from '../utils/releases.js'

const TIMEOUT_MS = 12000

// 请求顺序：镜像清单 -> GitHub 官方 Releases API（支持浏览器 CORS）-> 镜像清单重试一次。
export function useReleaseManifest(url, repoUrl, apiUrl, mirrorPrefix = 'https://gh-proxy.org/') {
  const release = ref(null)
  const status = ref('loading')
  let controller = null
  let disposed = false

  const directManifestUrl = url.startsWith(mirrorPrefix) ? url.slice(mirrorPrefix.length) : url
  const sources = [
    { kind: 'manifest', url: `${mirrorPrefix}${directManifestUrl}` },
    { kind: 'api', url: apiUrl },
    { kind: 'manifest', url: `${mirrorPrefix}${directManifestUrl}` },
  ]

  async function fetchSource(source, signal) {
    const response = await fetch(source.url, { signal, credentials: 'omit', cache: 'no-store' })
    if (!response.ok) throw new Error(`Release manifest: HTTP ${response.status}`)
    const data = await response.json()
    return source.kind === 'api'
      ? releaseManifestFromGithubApi(data, repoUrl)
      : parseReleaseManifest(data, repoUrl)
  }

  async function load() {
    release.value = null
    status.value = 'loading'
    for (const source of sources) {
      if (disposed) return
      const request = new AbortController()
      controller = request
      const timer = setTimeout(() => request.abort(), TIMEOUT_MS)
      try {
        const manifest = await fetchSource(source, request.signal)
        if (!disposed) {
          release.value = manifest
          status.value = 'ready'
        }
        return
      } catch {
        // 单个源失败继续下一个源；离开页面或手动中止则不继续。
        if (disposed) return
      } finally {
        clearTimeout(timer)
        if (controller === request) controller = null
      }
    }
    if (!disposed) status.value = 'error'
  }

  function reload() {
    if (controller || disposed) return Promise.resolve()
    return load()
  }

  onScopeDispose(() => {
    disposed = true
    controller?.abort()
  })
  void load()

  return { release, status, reload }
}
