const packages = {
  android: {
    'arm64-v8a': { label: 'ARM64', description: '大多数较新的 Android 手机和平板', order: 0 },
    'armeabi-v7a': { label: 'ARMv7', description: '较旧的 32 位 Android 设备', order: 1 },
    x86_64: { label: 'x86_64', description: '部分 64 位 Android 模拟器', order: 2 },
  },
  windows: {
    x64: { label: 'Windows x64', order: 0 },
  },
  linux: {
    x64: { label: 'Linux x64', order: 0 },
  },
  macos: {
    universal: { label: 'Universal', description: '通用二进制，同时支持 Intel 与 Apple 芯片', order: 0 },
  },
  ios: {
    arm64: { label: 'ARM64', order: 0 },
  },
}

const nameBuilders = {
  windows: (data, asset) => `kira-${data.tag}-${data.build_number}-windows-${asset.arch}-setup.exe`,
  linux: (data, asset) => `kira-${data.version}+${data.build_number}-linux-${asset.arch}.tar.gz`,
  macos: data => `kira-${data.version}+${data.build_number}-macos-universal.dmg`,
  ios: data => `kira-${data.version}+${data.build_number}-ios-unsigned.ipa`,
}

export function parseReleaseManifest(data, repoUrl) {
  if (data?.schema_version !== 1 || typeof data.version !== 'string' ||
      !/^\d+\.\d+\.\d+$/.test(data.version) || data.tag !== `v${data.version}` ||
      !Number.isSafeInteger(data.build_number) || data.build_number <= 0 ||
      data.release_url !== `${repoUrl}/releases/tag/${encodeURIComponent(data.tag)}` ||
      !Array.isArray(data.assets)) throw new Error('Invalid release manifest')

  const seen = new Set()
  const assets = data.assets.flatMap(asset => {
    if (!asset || typeof asset.platform !== 'string' || typeof asset.arch !== 'string') return []
    const variants = Object.hasOwn(packages, asset.platform) ? packages[asset.platform] : null
    const variant = variants && Object.hasOwn(variants, asset.arch) ? variants[asset.arch] : null
    if (!variant || !Number.isSafeInteger(asset.size) || asset.size <= 0 ||
        typeof asset.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(asset.sha256)) return []
    const buildName = nameBuilders[asset.platform] ?? ((manifest, item) => `kira-${manifest.tag}-${manifest.build_number}-${item.arch}.apk`)
    const name = buildName(data, asset)
    const url = `${repoUrl}/releases/download/${encodeURIComponent(data.tag)}/${encodeURIComponent(name)}`
    if (asset.name !== name || asset.download_url !== url || seen.has(name)) return []
    seen.add(name)
    return [{ name, platform: asset.platform, arch: asset.arch, size: asset.size, url, sha256: asset.sha256, ...variant }]
  }).sort((a, b) => a.order - b.order)

  return { version: data.version, tag: data.tag, assets }
}

// GitHub Releases API 支持浏览器 CORS（直连 release.json 附件没有 CORS 头）。
// 按已知平台与命名规则匹配 API 附件，还原成清单结构后走同一套校验。
export function releaseManifestFromGithubApi(payload, repoUrl) {
  const tag = payload?.tag_name
  const match = typeof tag === 'string' && tag.match(/^v(\d+\.\d+\.\d+)$/)
  if (!match || payload.draft !== false || payload.prerelease !== false ||
      payload.html_url !== `${repoUrl}/releases/tag/${tag}` || !Array.isArray(payload.assets)) {
    throw new Error('Invalid GitHub release')
  }
  const version = match[1]
  const byName = new Map()
  for (const asset of payload.assets) {
    if (asset && typeof asset.name === 'string' && typeof asset.size === 'number' &&
        typeof asset.browser_download_url === 'string' && typeof asset.digest === 'string') {
      byName.set(asset.name, asset)
    }
  }
  let buildNumber = null
  for (const asset of payload.assets) {
    if (!asset || typeof asset.name !== 'string') continue
    const isApk = asset.name.startsWith(`kira-${tag}-`) && asset.name.endsWith('.apk')
    const isOther = asset.name.startsWith(`kira-${version}+`) &&
      (asset.name.endsWith('-ios-unsigned.ipa') || asset.name.endsWith('-linux-x64.tar.gz') || asset.name.endsWith('-macos-universal.dmg'))
    if (!isApk && !isOther) continue
    const rest = asset.name.slice(isApk ? `kira-${tag}-`.length : `kira-${version}+`.length)
    const digits = rest.slice(0, rest.indexOf('-'))
    if (/^[1-9]\d*$/.test(digits)) {
      buildNumber = Number(digits)
      break
    }
  }
  if (!Number.isSafeInteger(buildNumber) || buildNumber <= 0) throw new Error('Invalid GitHub release build')
  const meta = { version, tag, build_number: buildNumber }
  const assets = []
  for (const [platform, variants] of Object.entries(packages)) {
    for (const arch of Object.keys(variants)) {
      const item = { platform, arch }
      const name = (nameBuilders[platform] ?? ((data, entry) => `kira-${data.tag}-${data.build_number}-${entry.arch}.apk`))(meta, item)
      const asset = byName.get(name)
      if (!asset) continue
      assets.push({
        name,
        platform,
        arch,
        size: asset.size,
        download_url: asset.browser_download_url,
        sha256: asset.digest.startsWith('sha256:') ? asset.digest.slice(7) : '',
      })
    }
  }
  return parseReleaseManifest({
    schema_version: 1, version, tag, build_number: buildNumber,
    release_url: `${repoUrl}/releases/tag/${tag}`, assets,
  }, repoUrl)
}

export function formatAssetSize(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
