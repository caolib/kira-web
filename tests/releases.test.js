import assert from 'node:assert/strict'
import test from 'node:test'
import { effectScope } from 'vue'
import { site } from '../src/content/site.js'
import { useReleaseManifest } from '../src/composables/useReleaseManifest.js'
import { formatAssetSize, parseReleaseManifest, releaseManifestFromGithubApi } from '../src/utils/releases.js'
import { releaseManifest } from './release-fixture.js'

const flush = async (count = 3) => {
  for (let i = 0; i < count; i++) await new Promise(resolve => setImmediate(resolve))
}
const response = () => ({ ok: true, json: async () => structuredClone(releaseManifest) })

function setup(t, fetcher) {
  t.mock.method(globalThis, 'fetch', fetcher)
  const scope = effectScope()
  const state = scope.run(() => useReleaseManifest(site.releaseManifestUrl, site.repoUrl, site.releaseApiUrl, site.downloadMirrorPrefix))
  t.after(() => scope.stop())
  return { ...state, stop: () => scope.stop() }
}

test('读取发布清单，按平台识别安装包并优先展示 ARM64', () => {
  const data = { ...releaseManifest, assets: [...releaseManifest.assets].reverse() }
  const release = parseReleaseManifest(data, site.repoUrl)
  assert.equal(release.tag, 'v1.7.6')
  assert.deepEqual(release.assets.filter(asset => asset.platform === 'android').map(asset => asset.arch), ['arm64-v8a', 'armeabi-v7a', 'x86_64'])
  assert.equal(release.assets.find(asset => asset.platform === 'windows').label, 'Windows x64')
  const macos = release.assets.find(asset => asset.platform === 'macos')
  assert.equal(macos.arch, 'universal')
  assert.equal(macos.name, 'kira-1.7.6+629-macos-universal.dmg')
  assert.equal(formatAssetSize(30070797), '28.7 MB')
})

test('不接受错误的协议、版本或安装包列表', () => {
  for (const data of [null, {}, { ...releaseManifest, schema_version: 2 },
    { ...releaseManifest, version: '1.7.6-beta' }, { ...releaseManifest, tag: 'v1.7.5' },
    { ...releaseManifest, build_number: 0 }, { ...releaseManifest, build_number: '629' },
    { ...releaseManifest, build_number: 1.5 }, { ...releaseManifest, build_number: Number.MAX_SAFE_INTEGER + 1 },
    { ...releaseManifest, release_url: `${site.repoUrl}/releases/tag/v1.7.5` },
    { ...releaseManifest, release_url: 'https://example.com/releases/tag/v1.7.6' },
    { ...releaseManifest, assets: null }]) {
    assert.throws(() => parseReleaseManifest(data, site.repoUrl), /Invalid release manifest/)
  }
})

test('仅使用该仓库和版本的有效安装包直链，忽略未知平台、非法资产和重复项', () => {
  const valid = releaseManifest.assets[0]
  const assets = [valid, valid, null,
    ...['javascript:alert(1)', valid.download_url.replace('github.com', 'example.com'),
      valid.download_url.replace('v1.7.6/', 'v1.7.5/'),
      valid.download_url.replace('/caolib/kira/', '/other/kira/')].map(download_url => ({ ...valid, download_url })),
    { ...valid, platform: '__proto__' }, { ...valid, arch: 'constructor' },
    { ...valid, platform: 'harmonyos' }, { ...valid, size: 0 }, { ...valid, size: '30070797' },
    { ...valid, name: 'kira-checksums.txt' }, { ...valid, name: {} },
  ]
  const release = parseReleaseManifest({ ...releaseManifest, assets }, site.repoUrl)
  assert.equal(release.assets.length, 1)
  assert.equal(release.assets[0].url, valid.download_url)
  assert.deepEqual(parseReleaseManifest({ ...releaseManifest, assets: [] }, site.repoUrl).assets, [])
})

test('安装包文件名必须与版本、构建号、平台和架构一致', () => {
  const android = releaseManifest.assets[0]
  const windows = releaseManifest.assets[3]
  const mac = releaseManifest.assets[4]
  const renamed = [
    [android, android.name.replace('v1.7.6', 'v1.7.5')],
    [android, android.name.replace('-629-', '-628-')],
    [android, android.name.replace('arm64-v8a', 'armeabi-v7a')],
    [android, 'kira-other.apk'],
    [windows, windows.name.replace('-setup', '')],
    [windows, windows.name.replace('x64', 'arm64')],
    [mac, mac.name.replace('universal', 'arm64')],
    [mac, mac.name.replace('1.7.6', '1.7.5')],
  ].map(([asset, name]) => ({ ...asset, name, download_url: `${site.repoUrl}/releases/download/v1.7.6/${encodeURIComponent(name)}` }))
  const release = parseReleaseManifest({ ...releaseManifest, assets: renamed }, site.repoUrl)
  assert.deepEqual(release.assets, [])
})

test('识别清单中的 iOS IPA 附件，文件名需与版本和构建号一致', () => {
  const ios = {
    name: 'kira-1.7.8+676-ios-unsigned.ipa',
    platform: 'ios',
    arch: 'arm64',
    size: 15386953,
    download_url: `${site.repoUrl}/releases/download/v1.7.8/kira-1.7.8%2B676-ios-unsigned.ipa`,
    sha256: 'b'.repeat(64),
  }
  const data = {
    ...releaseManifest, version: '1.7.8', tag: 'v1.7.8', build_number: 676,
    release_url: `${site.repoUrl}/releases/tag/v1.7.8`, assets: [ios],
  }
  const release = parseReleaseManifest(data, site.repoUrl)
  assert.equal(release.assets.length, 1)
  assert.equal(release.assets[0].url, ios.download_url)
  assert.equal(release.assets[0].label, 'ARM64')
  const renamed = { ...ios, name: 'kira-1.7.9+676-ios-unsigned.ipa' }
  assert.deepEqual(parseReleaseManifest({ ...data, assets: [renamed] }, site.repoUrl).assets, [])
})

test('GitHub Releases API 响应转换为同一清单结构并复用严格校验', () => {
  const apiPayload = {
    tag_name: 'v1.7.8', html_url: `${site.repoUrl}/releases/tag/v1.7.8`, draft: false, prerelease: false,
    assets: [
      ...releaseManifest.assets.map(asset => ({
        name: asset.name.replace('v1.7.6-629', 'v1.7.8-677').replace('1.7.6+629', '1.7.8+677'),
        size: asset.size,
        browser_download_url: asset.download_url.replace('v1.7.6/', 'v1.7.8/').replace('v1.7.6-629', 'v1.7.8-677').replace('1.7.6%2B629', '1.7.8%2B677'),
        digest: `sha256:${asset.sha256}`,
      })),
      { name: 'release.json', size: 3000, browser_download_url: `${site.repoUrl}/releases/download/v1.7.8/release.json`, digest: 'sha256:' + 'a'.repeat(64) },
    ],
  }
  const release = releaseManifestFromGithubApi(apiPayload, site.repoUrl)
  assert.equal(release.tag, 'v1.7.8')
  assert.equal(release.assets.length, 5)
  assert.equal(release.assets.find(asset => asset.platform === 'macos').name, 'kira-1.7.8+677-macos-universal.dmg')

  for (const bad of [
    { ...apiPayload, draft: true },
    { ...apiPayload, prerelease: true },
    { ...apiPayload, html_url: `${site.repoUrl}/releases/tag/v1.7.7` },
    { ...apiPayload, tag_name: 'ios-build' },
  ]) assert.throws(() => releaseManifestFromGithubApi(bad, site.repoUrl))

  const badDigest = structuredClone(apiPayload)
  badDigest.assets[0].digest = 'md5:abc'
  assert.deepEqual(releaseManifestFromGithubApi(badDigest, site.repoUrl).assets.map(a => a.platform).includes('android'), true)
  const firstAndroid = releaseManifestFromGithubApi(badDigest, site.repoUrl).assets.find(a => a.platform === 'android')
  assert.equal(firstAndroid.arch, 'armeabi-v7a')
})

test('SHA-256 字段只接受完整的小写十六进制值，异常条目不影响其他安装包', () => {
  const asset = releaseManifest.assets[0]
  const invalid = [undefined, null, 123, '', 'a'.repeat(63), 'a'.repeat(65), 'g'.repeat(64), 'A'.repeat(64), `sha256:${'a'.repeat(64)}`]
    .map(sha256 => ({ ...asset, sha256 }))
  const windows = releaseManifest.assets[3]
  const release = parseReleaseManifest({ ...releaseManifest, assets: [...invalid, windows] }, site.repoUrl)
  assert.equal(release.assets.length, 1)
  assert.equal(release.assets[0].name, windows.name)
  assert.equal(release.assets[0].sha256, windows.sha256)
})

test('首个镜像清单可用时只请求一次镜像地址', async t => {
  const requests = []
  const state = setup(t, async (url, options) => { requests.push({ url, options }); return response() })
  assert.equal(state.status.value, 'loading')
  assert.equal(state.release.value, null)
  await flush()
  assert.equal(state.status.value, 'ready')
  assert.equal(state.release.value.assets.length, 5)
  assert.equal(requests.length, 1)
  assert.equal(requests[0].url, site.releaseManifestUrl)
  assert.equal(requests[0].options.credentials, 'omit')
  assert.equal(requests[0].options.cache, 'no-store')
})

test('镜像清单失败时按顺序回退 GitHub API，再回退镜像重试', async t => {
  const cases = {
    network: () => { throw new TypeError('Failed to fetch') },
    http: () => ({ ok: false, status: 404 }),
    json: () => ({ ok: true, json: async () => { throw new SyntaxError('Unexpected token') } }),
    schema: () => ({ ok: true, json: async () => ({ schema_version: 2 }) }),
  }
  for (const [name, fail] of Object.entries(cases)) {
    await t.test(`${name} -> GitHub API 成功`, async t => {
      const urls = []
      const state = setup(t, async url => {
        urls.push(url)
        if (urls.length === 1) return fail()
        if (url === site.releaseApiUrl) {
          return { ok: true, json: async () => ({
            tag_name: releaseManifest.tag, html_url: releaseManifest.release_url, draft: false, prerelease: false,
            assets: releaseManifest.assets.map(asset => ({ name: asset.name, size: asset.size, browser_download_url: asset.download_url, digest: `sha256:${asset.sha256}` })),
          }) }
        }
        throw new Error('unexpected extra request')
      })
      await flush()
      assert.equal(state.status.value, 'ready')
      assert.equal(state.release.value.assets.length, 5)
      assert.deepEqual(urls, [site.releaseManifestUrl, site.releaseApiUrl])
    })
  }

  await t.test('镜像与 GitHub API 都失败时使用镜像重试一次并成功', async t => {
    const urls = []
    const state = setup(t, async url => {
      urls.push(url)
      if (urls.length < 3) return { ok: false, status: 502 }
      return response()
    })
    await flush(6)
    assert.equal(state.status.value, 'ready')
    assert.deepEqual(urls, [site.releaseManifestUrl, site.releaseApiUrl, site.releaseManifestUrl])
  })

  await t.test('三个来源全部失败时不留下下载数据，共请求三次', async t => {
    for (const fail of Object.values(cases)) {
      let count = 0
      const state = setup(t, async () => { count++; return fail() })
      await flush(6)
      assert.equal(state.status.value, 'error')
      assert.equal(state.release.value, null)
      assert.equal(count, 3)
      state.stop()
    }
  })
})

test('可以手动重试，不并发请求；再次读取全部失败时不沿用旧链接', async t => {
  const urls = []
  let batch = 0
  const state = setup(t, async url => {
    urls.push(url)
    if (batch === 0) return { ok: false, status: 500 }
    if (batch === 1) return response()
    return { ok: false, status: 500 }
  })
  await flush(6)
  assert.equal(state.status.value, 'error')
  assert.deepEqual(urls, [site.releaseManifestUrl, site.releaseApiUrl, site.releaseManifestUrl])

  urls.length = 0
  batch = 1
  const retry = state.reload()
  const duplicate = state.reload()
  await Promise.all([retry, duplicate])
  assert.equal(state.status.value, 'ready')
  assert.deepEqual(urls, [site.releaseManifestUrl])

  urls.length = 0
  batch = 2
  await state.reload()
  assert.equal(state.status.value, 'error')
  assert.equal(state.release.value, null)
  assert.deepEqual(urls, [site.releaseManifestUrl, site.releaseApiUrl, site.releaseManifestUrl])
})

test('12 秒超时中止当前源请求并继续回退', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const urls = []
  const signals = []
  const state = setup(t, (url, options) => {
    urls.push(url)
    if (urls.length === 1) {
      signals.push(options.signal)
      return new Promise((_, reject) => {
        options.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })
      })
    }
    return Promise.resolve(response())
  })
  t.mock.timers.tick(12000)
  await flush()
  assert.equal(signals[0].aborted, true)
  assert.equal(state.status.value, 'ready')
  assert.deepEqual(urls, [site.releaseManifestUrl, site.releaseApiUrl, site.releaseManifestUrl])
})

test('离开页面时中止请求，忽略迟到的响应', async t => {
  let resolve
  let signal
  const state = setup(t, (_, options) => {
    signal = options.signal
    return new Promise(done => { resolve = done })
  })
  state.stop()
  assert.equal(signal.aborted, true)
  resolve(response())
  await flush()
  assert.equal(state.release.value, null)
  assert.equal(state.status.value, 'loading')
})
