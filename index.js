/**
 * dsh-yolo-marker · DSH 插件宿主端
 * ----------------------------------------------------------------------------
 * HTTP 路由：
 *   GET  /yolo-marker/config          — 读取配置（inputDir/outputDir/classes/valRatio）
 *   POST /yolo-marker/config          — 更新配置
 *   GET  /yolo-marker/images          — 扫描输入文件夹，返回图片列表 + 标注状态
 *   GET  /yolo-marker/image           — 代理读取单张图片（?file=xxx）
 *   GET  /yolo-marker/annotation      — 读取某张图的标注（?file=xxx）
 *   POST /yolo-marker/annotation      — 保存某张图的标注
 *   DELETE /yolo-marker/annotation    — 删除某张图的标注
 *   POST /yolo-marker/export          — 导出整理：拆分 train/val + 生成 data.yaml
 *   POST /yolo-marker/install-deps    — 一键安装依赖（预留）
 */

import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

const PLUGIN_NAME = 'dsh-yolo-marker'
const VERSION = '0.1.0'

/* ─────────────────────────── 默认配置 ─────────────────────────── */

const DEFAULTS = {
  inputDir: '',
  outputDir: '',
  classes: ['sofa', 'table', 'chair', 'bed', 'lamp', 'tv', 'cabinet', 'curtain'],
  valRatio: 0.2,
  imageExts: ['.jpg', '.jpeg', '.png', '.bmp', '.webp'],
}

/* ─────────────────────────── 工具函数 ─────────────────────────── */

/** 安全拼接路径，防止路径穿越 */
function safeJoin(base, target) {
  const resolved = path.resolve(base, target)
  if (!resolved.startsWith(path.resolve(base))) throw new Error('路径穿越')
  return resolved
}

/** 递归扫描目录，返回匹配扩展名的文件相对路径列表 */
function scanImages(dir, exts, prefix = '') {
  const results = []
  if (!dir || !fs.existsSync(dir)) return results
  let entries
  try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return results }
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...scanImages(full, exts, rel))
    } else if (exts.includes(path.extname(entry.name).toLowerCase())) {
      results.push(rel)
    }
  }
  return results.sort()
}

/** 读取 JSON 文件，不存在返回 null */
function readJson(filePath) {
  try { return JSON.parse(fs.readFileSync(filePath, 'utf8')) } catch { return null }
}

/** 写入 JSON 文件（自动创建目录） */
function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8')
}

/** 获取标注文件路径（与图片同目录，扩展名 .txt） */
function annotationPath(outputDir, imageRel) {
  const parsed = path.parse(imageRel)
  return path.join(outputDir, 'labels', parsed.dir, parsed.name + '.txt')
}

/** 获取图片在输出目录的对应路径 */
function imageOutputPath(outputDir, imageRel) {
  return path.join(outputDir, 'images', imageRel)
}

/* ─────────────────────────── 插件入口 ─────────────────────────── */

export default {
  name: PLUGIN_NAME,
  version: VERSION,
  inject: ['webServer'],
  apply(ctx) {
  // 配置从插件家目录的 config.json 加载（运行时可改）
  const home = path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'yolo-marker')
  const savedCfg = readJson(path.join(home, 'config.json')) || {}
  const cfg = { ...DEFAULTS, ...savedCfg }

  /* ─────────────────────────── HTTP 路由 ─────────────────────────── */
  const errs = []
  const send = (res, code, obj) => {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify(obj))
  }
  const readBody = req => new Promise(r => {
    let b = ''
    req.on('data', c => b += c)
    req.on('end', () => { try { r(JSON.parse(b || '{}')) } catch { r({}) } })
  })
  const reg = (route, label) => {
    try { ctx.effect(() => ctx.webServer.register(route), 'ym: ' + label) }
    catch (e) { errs.push(label + ': ' + String(e?.message ?? e).slice(0, 120)) }
  }
  const api = (p, fn) => reg({
    kind: 'exact', path: p,
    handler: async (req, res) => { const u = new URL(req.url, 'http://127.0.0.1'); return fn(req, res, u) },
  }, p)

  /* panel.js 静态资源 */
  reg({
    kind: 'exact', path: '/yolo-marker/panel.js',
    handler: (req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
      try { res.end(fs.readFileSync(new URL('./lib/client.js', import.meta.url), 'utf8')) }
      catch { res.end('') }
    },
  }, 'panel.js')

  /* ── 配置读写 ── */
  api('/yolo-marker/config', async (req, res) => {
    if (req.method === 'POST') {
      const b = await readBody(req)
      Object.assign(cfg, b)
      // 持久化到插件家目录
      writeJson(path.join(home, 'config.json'), cfg)
      return send(res, 200, { ok: true, config: cfg })
    }
    send(res, 200, cfg)
  })

  /* ── 图片列表 ── */
  api('/yolo-marker/images', async (req, res, u) => {
    const inputDir = u.searchParams.get('dir') || cfg.inputDir
    if (!inputDir) return send(res, 400, { error: '未设置输入文件夹' })
    if (!fs.existsSync(inputDir)) return send(res, 400, { error: '输入文件夹不存在: ' + inputDir })

    const images = scanImages(inputDir, cfg.imageExts)
    const outputDir = cfg.outputDir || path.join(path.dirname(inputDir), 'yolo-dataset')

    // 检查每张图是否已有标注
    const items = images.map(rel => {
      const annFile = annotationPath(outputDir, rel)
      const hasAnnotation = fs.existsSync(annFile)
      let boxCount = 0
      if (hasAnnotation) {
        try {
          const lines = fs.readFileSync(annFile, 'utf8').trim().split('\n').filter(Boolean)
          boxCount = lines.length
        } catch { /* ignore */ }
      }
      return { file: rel, hasAnnotation, boxCount }
    })

    send(res, 200, {
      inputDir,
      outputDir,
      total: items.length,
      annotated: items.filter(i => i.hasAnnotation).length,
      items,
    })
  })

  /* ── 代理读取图片 ── */
  reg({
    kind: 'exact', path: '/yolo-marker/image',
    handler: async (req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1')
      const file = u.searchParams.get('file')
      if (!file) { res.writeHead(400); return res.end('missing file param') }
      const inputDir = cfg.inputDir
      if (!inputDir) { res.writeHead(400); return res.end('no inputDir') }
      try {
        const fullPath = safeJoin(inputDir, file)
        if (!fs.existsSync(fullPath)) { res.writeHead(404); return res.end('not found') }
        const ext = path.extname(fullPath).toLowerCase()
        const mimeMap = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.bmp': 'image/bmp', '.webp': 'image/webp' }
        res.writeHead(200, { 'Content-Type': mimeMap[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' })
        fs.createReadStream(fullPath).pipe(res)
      } catch (e) {
        res.writeHead(403); res.end(String(e.message))
      }
    },
  }, 'image proxy')

  /* ── 标注读写 ── */
  api('/yolo-marker/annotation', async (req, res, u) => {
    const file = u.searchParams.get('file')
    if (!file) return send(res, 400, { error: 'missing file param' })

    const outputDir = cfg.outputDir || path.join(path.dirname(cfg.inputDir), 'yolo-dataset')
    const annFile = annotationPath(outputDir, file)

    if (req.method === 'GET') {
      if (!fs.existsSync(annFile)) return send(res, 200, { boxes: [] })
      try {
        const lines = fs.readFileSync(annFile, 'utf8').trim().split('\n').filter(Boolean)
        const boxes = lines.map(line => {
          const parts = line.split(/\s+/)
          return {
            classId: parseInt(parts[0], 10),
            cx: parseFloat(parts[1]),
            cy: parseFloat(parts[2]),
            w: parseFloat(parts[3]),
            h: parseFloat(parts[4]),
          }
        })
        send(res, 200, { boxes })
      } catch {
        send(res, 200, { boxes: [] })
      }
    } else if (req.method === 'POST') {
      const b = await readBody(req)
      const boxes = b.boxes || []
      const lines = boxes.map(box =>
        `${box.classId} ${box.cx.toFixed(6)} ${box.cy.toFixed(6)} ${box.w.toFixed(6)} ${box.h.toFixed(6)}`
      )
      fs.mkdirSync(path.dirname(annFile), { recursive: true })
      fs.writeFileSync(annFile, lines.join('\n') + (lines.length ? '\n' : ''), 'utf8')
      send(res, 200, { ok: true, count: boxes.length })
    } else if (req.method === 'DELETE') {
      try { fs.unlinkSync(annFile) } catch { /* ignore */ }
      send(res, 200, { ok: true })
    }
  })

  /* ── 导出整理 ── */
  api('/yolo-marker/export', async (req, res) => {
    const b = await readBody(req)
    const inputDir = b.inputDir || cfg.inputDir
    const outputDir = b.outputDir || cfg.outputDir || path.join(path.dirname(inputDir), 'yolo-dataset')
    const valRatio = b.valRatio ?? cfg.valRatio
    const classes = b.classes || cfg.classes

    if (!inputDir || !fs.existsSync(inputDir)) return send(res, 400, { error: '输入文件夹不存在' })
    if (!classes.length) return send(res, 400, { error: '类别列表为空' })

    const images = scanImages(inputDir, cfg.imageExts)
    if (!images.length) return send(res, 400, { error: '输入文件夹中没有图片' })

    // 收集有标注的图片，并预读标注内容到内存（因为后面要清空 outputDir）
    const annotated = []
    const annContents = new Map() // rel -> string
    for (const rel of images) {
      const annFile = annotationPath(outputDir, rel)
      if (fs.existsSync(annFile)) {
        annotated.push(rel)
        annContents.set(rel, fs.readFileSync(annFile, 'utf8'))
      }
    }

    if (!annotated.length) return send(res, 400, { error: '没有任何已标注的图片' })

    // 基于文件名哈希的确定性拆分：同一张图无论导出多少次都落在同一集合
    // 改 valRatio 时只有边界附近的图会换集合，不会全盘洗牌
    const crypto = await import('node:crypto')
    const hashVal = (name) => {
      const h = crypto.createHash('md5').update(name).digest()
      return ((h[0] << 8 | h[1]) % 10000) / 10000 // 0~0.9999
    }
    const valThreshold = Math.min(Math.max(valRatio, 0), 1)
    const valSet = new Set()
    const trainSet = new Set()
    for (const rel of annotated) {
      if (hashVal(rel) < valThreshold) valSet.add(rel)
      else trainSet.add(rel)
    }
    // 保底：至少一张进 val（如果标注图 > 1）
    if (valSet.size === 0 && annotated.length > 1) {
      const first = annotated[0]
      trainSet.delete(first)
      valSet.add(first)
    }

    // 清空输出目录后重建，避免历史残留
    if (fs.existsSync(outputDir)) {
      fs.rmSync(outputDir, { recursive: true, force: true })
    }
    const dirs = [
      path.join(outputDir, 'images', 'train'),
      path.join(outputDir, 'images', 'val'),
      path.join(outputDir, 'labels', 'train'),
      path.join(outputDir, 'labels', 'val'),
    ]
    for (const d of dirs) fs.mkdirSync(d, { recursive: true })

    // 复制文件（标注从内存写入，不依赖已删除的 outputDir）
    let copied = 0
    for (const rel of annotated) {
      const split = valSet.has(rel) ? 'val' : 'train'
      const srcImg = safeJoin(inputDir, rel)
      const dstImg = path.join(outputDir, 'images', split, rel)
      const dstAnn = path.join(outputDir, 'labels', split, path.parse(rel).dir, path.parse(rel).name + '.txt')

      fs.mkdirSync(path.dirname(dstImg), { recursive: true })
      fs.mkdirSync(path.dirname(dstAnn), { recursive: true })
      fs.copyFileSync(srcImg, dstImg)
      fs.writeFileSync(dstAnn, annContents.get(rel), 'utf8')
      copied++
    }

    // 生成 data.yaml
    const yaml = [
      `path: ${outputDir}`,
      `train: images/train`,
      `val: images/val`,
      ``,
      `nc: ${classes.length}`,
      `names:`,
      ...classes.map((c, i) => `  ${i}: ${c}`),
      ``,
    ].join('\n')
    fs.writeFileSync(path.join(outputDir, 'data.yaml'), yaml, 'utf8')

    send(res, 200, {
      ok: true,
      outputDir,
      total: annotated.length,
      train: trainSet.size,
      val: valSet.size,
      copied,
      classes: classes.length,
    })
  })

  /* ── 一键安装依赖（预留） ── */
  api('/yolo-marker/install-deps', async (req, res) => {
    // 当前版本无需额外依赖，纯 Node.js + Canvas API
    send(res, 200, { ok: true, message: '当前版本无需额外依赖' })
  })

  /* ─────────────────────────── 启动日志 ─────────────────────────── */
  if (errs.length) console.warn(`[${PLUGIN_NAME}] 路由注册警告:`, errs.join('; '))
  },
}
