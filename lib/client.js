/**
 * dsh-yolo-marker · 客户端
 * ----------------------------------------------------------------------------
 *  YOLO 标注工具面板：Canvas 框选标注、类别管理、图片浏览、导出整理
 *  以 DSH client bundle 格式加载，注册 settings.section「YOLO 标注」页
 */
window.__ModuleLoader__.load({ id: 'dsh-yolo-marker', factory: (() => {
  const detectAppBase = (doc, href) => {
    const strip = (p) => String(p || '').replace(/\/+$/, '')
    const fromPath = (p) => { const m = /^(.*?)\/plugins\//.exec(String(p || '')); return m ? strip(m[1]) : null }
    if (!doc) return ''
    try { const src = doc.currentScript && doc.currentScript.src; if (src) { const base = fromPath(new URL(src, doc.baseURI || href).pathname); if (base !== null) return base } } catch {}
    try { for (const el of doc.querySelectorAll('script[src]')) { const base = fromPath(new URL(el.src, doc.baseURI || href).pathname); if (base !== null) return base } } catch {}
    try { const p = new URL(doc.baseURI).pathname; if (p.endsWith('/')) return strip(p) } catch {}
    return ''
  }
  const APP_BASE = detectAppBase(typeof document === 'undefined' ? null : document, typeof location === 'undefined' ? '' : location.href)
  const absAppPath = (u) => { const s = String(u == null ? '' : u); if (!s || s[0] !== '/' || s[1] === '/') return s; if (!APP_BASE || s === APP_BASE || s.indexOf(APP_BASE + '/') === 0) return s; return APP_BASE + s }

  return (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement

    const API = '/yolo-marker'
    const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

    /* ─────────────────────────── CSS ─────────────────────────── */
    const CSS = `
    .ym-panel{display:flex;flex-direction:column;height:100%;font:13px/1.6 -apple-system,"PingFang SC",sans-serif;color:var(--dsw-alias-label-primary,#e8eefc)}
    .ym-toolbar{display:flex;gap:8px;padding:10px 14px;border-bottom:1px solid var(--dsw-alias-border-l1,#1d273c);flex-wrap:wrap;align-items:center}
    .ym-toolbar button,.ym-toolbar input[type=text],.ym-toolbar select{border:1px solid var(--dsw-alias-border-l2,#24304a);background:var(--dsw-alias-bg-layer-1,#0d1424);color:inherit;border-radius:8px;padding:5px 12px;font-size:12px;cursor:pointer}
    .ym-toolbar button:hover{background:var(--dsw-alias-interactive-bg-hover,#1d273c)}
    .ym-toolbar button.primary{background:var(--dsw-alias-button-primary-fill,#2477c4);border-color:transparent;color:#fff}
    .ym-toolbar button.primary:hover{background:var(--dsw-alias-button-primary-hover,#2e8bdd)}
    .ym-toolbar button.danger{color:#ff8a8a;border-color:rgba(255,138,138,.3)}
    .ym-toolbar button:disabled{opacity:.4;cursor:not-allowed}
    .ym-toolbar .sep{width:1px;height:20px;background:var(--dsw-alias-border-l1,#1d273c)}
    .ym-toolbar .info{font-size:11px;color:var(--dsw-alias-label-secondary,#8fa2c4);margin-left:auto}
    .ym-body{display:flex;flex:1;min-height:0;overflow:hidden}
    .ym-sidebar{width:200px;flex:none;border-right:1px solid var(--dsw-alias-border-l1,#1d273c);display:flex;flex-direction:column;overflow:hidden}
    .ym-sidebar-head{padding:8px 10px;font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary,#8fa2c4);text-transform:uppercase;letter-spacing:.04em;border-bottom:1px solid var(--dsw-alias-border-l1,#1d273c)}
    .ym-imglist{flex:1;overflow-y:auto;padding:4px 0}
    .ym-imgitem{display:flex;align-items:center;gap:6px;padding:4px 10px;cursor:pointer;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .ym-imgitem:hover{background:var(--dsw-alias-interactive-bg-hover,#1d273c)}
    .ym-imgitem.active{background:var(--dsw-alias-interactive-bg-hover-accent,rgba(36,119,196,.18))}
    .ym-imgitem .dot{width:6px;height:6px;border-radius:50%;flex:none}
    .ym-imgitem .dot.done{background:#38b06a}
    .ym-imgitem .dot.empty{background:#6f7f9c}
    .ym-canvas-wrap{flex:1;display:flex;flex-direction:column;min-width:0;position:relative}
    .ym-canvas-area{flex:1;position:relative;overflow:hidden;background:#0a0f1a;display:flex;align-items:center;justify-content:center}
    .ym-canvas-area canvas{max-width:100%;max-height:100%;cursor:crosshair}
    .ym-canvas-area .placeholder{color:var(--dsw-alias-label-tertiary,#6e97ba);font-size:14px}
    .ym-classbar{display:flex;gap:4px;padding:6px 10px;border-top:1px solid var(--dsw-alias-border-l1,#1d273c);align-items:center;position:relative}
    .ym-classbar .cls-search{border:1px solid var(--dsw-alias-border-l2,#24304a);background:var(--dsw-alias-bg-layer-1,#0d1424);color:inherit;border-radius:6px;padding:2px 8px;font-size:11px;width:120px;flex:none;outline:none}
    .ym-classbar .cls-search:focus{border-color:var(--dsw-alias-brand-primary,#4D6BFE)}
    .ym-classbar .cls-search::placeholder{color:var(--dsw-alias-label-tertiary,#6e97ba)}
    .ym-classbar .cls-scroll{display:flex;gap:4px;align-items:center;overflow-x:auto;flex:1;min-width:0;padding-right:8px;scrollbar-width:thin;scrollbar-color:var(--dsw-alias-border-l2,#24304a) transparent}
    .ym-classbar .cls-scroll::-webkit-scrollbar{height:4px}
    .ym-classbar .cls-scroll::-webkit-scrollbar-thumb{background:var(--dsw-alias-border-l2,#24304a);border-radius:2px}
    .ym-classbar .cls-btn{border:1px solid var(--dsw-alias-border-l2,#24304a);background:transparent;color:inherit;border-radius:6px;padding:2px 8px;font-size:11px;cursor:pointer;white-space:nowrap;flex:none}
    .ym-classbar .cls-btn.active{background:var(--dsw-alias-button-primary-fill,#2477c4);border-color:transparent;color:#fff}
    .ym-classbar .cls-btn:hover{background:var(--dsw-alias-interactive-bg-hover,#1d273c)}
    .ym-classbar .cls-more{border:1px solid var(--dsw-alias-border-l2,#24304a);background:transparent;color:var(--dsw-alias-label-tertiary,#6e97ba);border-radius:6px;padding:2px 8px;font-size:11px;cursor:pointer;white-space:nowrap;flex:none}
    .ym-classbar .cls-more:hover{background:var(--dsw-alias-interactive-bg-hover,#1d273c);color:inherit}
    .ym-classbar .cls-overflow{position:absolute;bottom:100%;left:0;right:0;background:var(--dsw-alias-bg-layer-1,#0d1424);border:1px solid var(--dsw-alias-border-l2,#24304a);border-radius:8px;padding:6px 10px;display:flex;flex-wrap:wrap;gap:4px;max-height:120px;overflow-y:auto;box-shadow:0 -4px 16px rgba(0,0,0,.3);z-index:10}
    .ym-right{width:220px;flex:none;border-left:1px solid var(--dsw-alias-border-l1,#1d273c);display:flex;flex-direction:column;overflow:hidden}
    .ym-right-head{padding:8px 10px;font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary,#8fa2c4);text-transform:uppercase;letter-spacing:.04em;border-bottom:1px solid var(--dsw-alias-border-l1,#1d273c)}
    .ym-boxlist{flex:1;overflow-y:auto;padding:4px 0}
    .ym-boxitem{display:flex;align-items:center;gap:6px;padding:3px 10px;font-size:11px}
    .ym-boxitem .cls-tag{padding:1px 6px;border-radius:4px;font-size:10px;color:#fff}
    .ym-boxitem .del-btn{margin-left:auto;border:0;background:transparent;color:#ff8a8a;cursor:pointer;font-size:14px;padding:0 4px}
    .ym-boxitem .del-btn:hover{background:rgba(255,138,138,.15);border-radius:4px}
    .ym-settings{padding:10px 14px;display:flex;flex-direction:column;gap:12px}
    .ym-settings label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--dsw-alias-label-secondary,#8fa2c4)}
    .ym-settings input[type=text],.ym-settings input[type=number]{border:1px solid var(--dsw-alias-border-l2,#24304a);background:var(--dsw-alias-bg-layer-1,#0d1424);color:inherit;border-radius:8px;padding:6px 10px;font-size:12px}
    .ym-settings .cls-list{display:flex;flex-direction:column;gap:4px}
    .ym-settings .cls-row{display:flex;gap:4px;align-items:center}
    .ym-settings .cls-row input{flex:1}
    .ym-settings .cls-row button{border:0;background:transparent;color:#ff8a8a;cursor:pointer;font-size:14px}
    .ym-toast{position:fixed;top:16px;right:16px;z-index:99999;padding:8px 16px;border-radius:8px;font-size:12px;animation:ym-fade .3s ease}
    .ym-toast.ok{background:#169668;color:#fff}
    .ym-toast.err{background:#c43e3e;color:#fff}
    @keyframes ym-fade{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
    `

    function insertStyle(css) {
      if (typeof document === 'undefined') return () => {}
      const tag = document.createElement('style')
      tag.dataset.plugin = 'dsh-yolo-marker'
      tag.textContent = css
      document.head.append(tag)
      return () => tag.remove()
    }

    /* ─────────────────────────── API helpers ─────────────────────────── */
    async function apiGet(path) { const r = await fetch(absAppPath(API + path)); return r.json() }
    async function apiPost(path, body) { const r = await fetch(absAppPath(API + path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return r.json() }
    async function apiDel(path) { const r = await fetch(absAppPath(API + path), { method: 'DELETE' }); return r.json() }

    /* ─────────────────────────── Toast ─────────────────────────── */
    function showToast(msg, type = 'ok') {
      const el = document.createElement('div')
      el.className = 'ym-toast ' + type
      el.textContent = msg
      document.body.append(el)
      setTimeout(() => el.remove(), 2500)
    }

    /* ─────────────────────────── Color palette for classes ─────────────────────────── */
    const COLORS = [
      '#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#38d9a9',
      '#4dabf7', '#748ffc', '#da77f2', '#f783ac', '#e599f7',
      '#63e6be', '#a9e34b', '#ff8787', '#74c0fc', '#b197fc',
    ]
    function classColor(idx) { return COLORS[idx % COLORS.length] }

    /* ─────────────────────────── Main Panel Component ─────────────────────────── */
    const ctxRef = { current: null }

    function YoloPanel() {
      const [config, setConfig] = React.useState(null)
      const [images, setImages] = React.useState([])
      const [currentIdx, setCurrentIdx] = React.useState(-1)
      const [boxes, setBoxes] = React.useState([])
      const [activeClass, setActiveClass] = React.useState(0)
      const [classSearch, setClassSearch] = React.useState('')
      const [classExpanded, setClassExpanded] = React.useState(false)
      const [drawing, setDrawing] = React.useState(false)
      const [drawStart, setDrawStart] = React.useState(null)
      const [drawEnd, setDrawEnd] = React.useState(null)
      const [imgSize, setImgSize] = React.useState({ w: 0, h: 0 })
      const [loading, setLoading] = React.useState(false)
      const [view, setView] = React.useState('annotate') // 'annotate' | 'settings'
      const canvasRef = React.useRef(null)
      const imgRef = React.useRef(null)

      /* ── Load config on mount ── */
      React.useEffect(() => {
        apiGet('/config').then(c => { setConfig(c); if (c.inputDir) loadImages(c.inputDir) })
        const dispose = insertStyle(CSS)
        return dispose
      }, [])

      /* ── Load images ── */
      async function loadImages(dir) {
        setLoading(true)
        try {
          const data = await apiGet('/images?dir=' + encodeURIComponent(dir || ''))
          setImages(data.items || [])
          if (data.items?.length && currentIdx < 0) setCurrentIdx(0)
        } catch (e) { showToast('加载图片失败: ' + e.message, 'err') }
        setLoading(false)
      }

      /* ── Load annotation for current image ── */
      React.useEffect(() => {
        if (currentIdx < 0 || !images[currentIdx]) { setBoxes([]); return }
        const file = images[currentIdx].file
        apiGet('/annotation?file=' + encodeURIComponent(file)).then(d => setBoxes(d.boxes || []))
      }, [currentIdx, images])

      /* ── Load image into canvas ── */
      React.useEffect(() => {
        if (view !== 'annotate') return
        if (currentIdx < 0 || !images[currentIdx]) return
        const file = images[currentIdx].file
        const img = new Image()
        img.onload = () => {
          imgRef.current = img
          setImgSize({ w: img.naturalWidth, h: img.naturalHeight })
          drawCanvas()
        }
        img.onerror = () => {
          console.error('[yolo-marker] 图片加载失败:', file)
          imgRef.current = null
          setImgSize({ w: 0, h: 0 })
        }
        img.src = absAppPath('/yolo-marker/image?file=' + encodeURIComponent(file))
      }, [currentIdx, images, view])

      /* ── Redraw canvas when returning from settings ── */
      React.useEffect(() => {
        if (view === 'annotate' && imgRef.current) {
          // canvas DOM 可能刚重建，延迟一帧确保 ref 已绑定
          requestAnimationFrame(() => drawCanvas())
        }
      }, [view])

      /* ── Redraw canvas ── */
      React.useEffect(() => { drawCanvas() }, [boxes, drawStart, drawEnd, imgSize, activeClass])

      function drawCanvas() {
        const canvas = canvasRef.current
        const img = imgRef.current
        if (!canvas || !img) return
        const ctx = canvas.getContext('2d')
        const cw = canvas.width = canvas.clientWidth * (window.devicePixelRatio || 1)
        const ch = canvas.height = canvas.clientHeight * (window.devicePixelRatio || 1)
        ctx.clearRect(0, 0, cw, ch)

        // Draw image scaled to fit
        const scale = Math.min(cw / img.naturalWidth, ch / img.naturalHeight)
        const dw = img.naturalWidth * scale
        const dh = img.naturalHeight * scale
        const dx = (cw - dw) / 2
        const dy = (ch - dh) / 2
        ctx.drawImage(img, dx, dy, dw, dh)

        // Draw existing boxes
        const classes = config?.classes || []
        for (const box of boxes) {
          const x = dx + (box.cx - box.w / 2) * img.naturalWidth * scale
          const y = dy + (box.cy - box.h / 2) * img.naturalHeight * scale
          const w = box.w * img.naturalWidth * scale
          const h = box.h * img.naturalHeight * scale
          const color = classColor(box.classId)
          ctx.strokeStyle = color
          ctx.lineWidth = 2
          ctx.strokeRect(x, y, w, h)
          // Label
          const label = classes[box.classId] || `class ${box.classId}`
          ctx.font = `${12 * (window.devicePixelRatio || 1)}px sans-serif`
          const tm = ctx.measureText(label)
          ctx.fillStyle = color
          ctx.fillRect(x, y - 16 * (window.devicePixelRatio || 1), tm.width + 8, 16 * (window.devicePixelRatio || 1))
          ctx.fillStyle = '#fff'
          ctx.fillText(label, x + 4, y - 4 * (window.devicePixelRatio || 1))
        }

        // Draw current drawing box
        if (drawing && drawStart && drawEnd) {
          const x1 = Math.min(drawStart.x, drawEnd.x) * (window.devicePixelRatio || 1)
          const y1 = Math.min(drawStart.y, drawEnd.y) * (window.devicePixelRatio || 1)
          const w = Math.abs(drawEnd.x - drawStart.x) * (window.devicePixelRatio || 1)
          const h = Math.abs(drawEnd.y - drawStart.y) * (window.devicePixelRatio || 1)
          const color = classColor(activeClass)
          ctx.strokeStyle = color
          ctx.lineWidth = 2
          ctx.setLineDash([6, 3])
          ctx.strokeRect(x1, y1, w, h)
          ctx.setLineDash([])
        }
      }

      /* ── Canvas mouse handlers ── */
      function getCanvasPos(e) {
        const canvas = canvasRef.current
        if (!canvas) return { x: 0, y: 0 }
        const rect = canvas.getBoundingClientRect()
        return { x: e.clientX - rect.left, y: e.clientY - rect.top }
      }

      function onMouseDown(e) {
        if (e.button !== 0) return
        const pos = getCanvasPos(e)
        setDrawing(true)
        setDrawStart(pos)
        setDrawEnd(pos)
      }

      function onMouseMove(e) {
        if (!drawing) return
        setDrawEnd(getCanvasPos(e))
      }

      function onMouseUp(e) {
        if (!drawing || !drawStart || !drawEnd) { setDrawing(false); return }
        const canvas = canvasRef.current
        const img = imgRef.current
        if (!canvas || !img) { setDrawing(false); return }

        // 全部用 CSS 像素坐标系（鼠标坐标就是 CSS 像素）
        const cw = canvas.clientWidth
        const ch = canvas.clientHeight
        const scale = Math.min(cw / img.naturalWidth, ch / img.naturalHeight)
        const dx = (cw - img.naturalWidth * scale) / 2
        const dy = (ch - img.naturalHeight * scale) / 2

        // 鼠标 CSS 像素 → 图片归一化坐标
        const px1 = Math.min(drawStart.x, drawEnd.x)
        const py1 = Math.min(drawStart.y, drawEnd.y)
        const px2 = Math.max(drawStart.x, drawEnd.x)
        const py2 = Math.max(drawStart.y, drawEnd.y)

        const x1 = (px1 - dx) / (img.naturalWidth * scale)
        const y1 = (py1 - dy) / (img.naturalHeight * scale)
        const x2 = (px2 - dx) / (img.naturalWidth * scale)
        const y2 = (py2 - dy) / (img.naturalHeight * scale)

        // Clamp to [0, 1]
        const cx = Math.max(0, Math.min(1, (x1 + x2) / 2))
        const cy = Math.max(0, Math.min(1, (y1 + y2) / 2))
        const w = Math.max(0, Math.min(1, Math.abs(x2 - x1)))
        const h = Math.max(0, Math.min(1, Math.abs(y2 - y1)))

        // Only add if box is big enough (> 5px in each dimension)
        if (w * img.naturalWidth > 5 && h * img.naturalHeight > 5) {
          const newBox = { classId: activeClass, cx, cy, w, h }
          setBoxes(prev => [...prev, newBox])
        }

        setDrawing(false)
        setDrawStart(null)
        setDrawEnd(null)
      }

      /* ── Save annotation ── */
      async function saveAnnotation() {
        if (currentIdx < 0 || !images[currentIdx]) return
        const file = images[currentIdx].file
        try {
          await apiPost('/annotation?file=' + encodeURIComponent(file), { boxes })
          // Update image list status
          setImages(prev => prev.map((item, i) => i === currentIdx ? { ...item, hasAnnotation: boxes.length > 0, boxCount: boxes.length } : item))
          showToast(`已保存 ${boxes.length} 个标注`)
        } catch (e) { showToast('保存失败: ' + e.message, 'err') }
      }

      /* ── Delete annotation ── */
      async function deleteAnnotation() {
        if (currentIdx < 0 || !images[currentIdx]) return
        const file = images[currentIdx].file
        try {
          await apiDel('/annotation?file=' + encodeURIComponent(file))
          setBoxes([])
          setImages(prev => prev.map((item, i) => i === currentIdx ? { ...item, hasAnnotation: false, boxCount: 0 } : item))
          showToast('已删除标注')
        } catch (e) { showToast('删除失败: ' + e.message, 'err') }
      }

      /* ── Export ── */
      async function doExport() {
        try {
          const result = await apiPost('/export', {})
          if (result.ok) {
            showToast(`导出完成！train=${result.train}, val=${result.val}`)
          } else {
            showToast(result.error || '导出失败', 'err')
          }
        } catch (e) { showToast('导出失败: ' + e.message, 'err') }
      }

      /* ── Navigation ── */
      function goPrev() { if (currentIdx > 0) setCurrentIdx(currentIdx - 1) }
      function goNext() { if (currentIdx < images.length - 1) setCurrentIdx(currentIdx + 1) }

      /* ── Keyboard shortcuts ── */
      React.useEffect(() => {
        function onKey(e) {
          if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
          if (e.key === 'ArrowLeft' || e.key === 'a') goPrev()
          else if (e.key === 'ArrowRight' || e.key === 'd') goNext()
          else if (e.key === 's' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); saveAnnotation() }
          else if (e.key === 'Delete' || e.key === 'Backspace') {
            if (boxes.length) setBoxes(prev => prev.slice(0, -1))
          }
          else if (e.key >= '1' && e.key <= '9') {
            // 按过滤后的可见位置选，但 classId 用原始索引
            const visIdx = parseInt(e.key) - 1
            const allClasses = config?.classes || []
            const q = classSearch.trim().toLowerCase()
            const filtered = q ? allClasses.map((c, i) => ({ c, i })).filter(x => x.c.toLowerCase().includes(q)) : allClasses.map((c, i) => ({ c, i }))
            if (visIdx < filtered.length) setActiveClass(filtered[visIdx].i)
          }
          else if (e.key === '/') {
            // 按 / 聚焦搜索框
            e.preventDefault()
            const input = document.querySelector('.ym-classbar .cls-search')
            if (input) input.focus()
          }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [currentIdx, images, boxes, config, classSearch])

      /* ── Pick directory via native OS dialog ── */
      async function pickDir(field) {
        try {
          const remote = ctxRef.current?.get?.('remote')
          if (remote?.directoryPicker?.pick) {
            const result = await remote.directoryPicker.pick()
            // result 可能是字符串路径，也可能是 { path: "..." } 对象
            const dirPath = typeof result === 'string' ? result : (result?.path || result?.value || JSON.stringify(result))
            if (dirPath && dirPath !== 'null') setConfig(c => ({ ...c, [field]: dirPath }))
          } else {
            showToast('当前环境不支持文件夹选择器，请手动输入路径', 'err')
          }
        } catch (e) {
          showToast('选择文件夹失败: ' + e.message, 'err')
        }
      }

      /* ── Settings view ── */
      if (view === 'settings') {
        return h('div', { className: 'ym-panel' },
          h('div', { className: 'ym-toolbar' },
            h('button', { onClick: () => setView('annotate') }, '← 返回标注'),
            h('span', { className: 'info' }, '设置'),
          ),
          h('div', { className: 'ym-settings' },
            h('label', {}, '输入文件夹（原始图片）',
              h('div', { style: { display: 'flex', gap: 6 } },
                h('input', {
                  type: 'text', value: config?.inputDir || '',
                  onChange: e => setConfig(c => ({ ...c, inputDir: e.target.value })),
                  placeholder: '/path/to/images',
                  style: { flex: 1 },
                }),
                h('button', { onClick: () => pickDir('inputDir'), style: { flex: 'none' } }, '📂 选择'),
              ),
            ),
            h('label', {}, '输出文件夹（YOLO 数据集）',
              h('div', { style: { display: 'flex', gap: 6 } },
                h('input', {
                  type: 'text', value: config?.outputDir || '',
                  onChange: e => setConfig(c => ({ ...c, outputDir: e.target.value })),
                  placeholder: '/path/to/yolo-dataset',
                  style: { flex: 1 },
                }),
                h('button', { onClick: () => pickDir('outputDir'), style: { flex: 'none' } }, '📂 选择'),
              ),
            ),
            h('label', {}, '验证集比例 (0-1)',
              h('input', {
                type: 'number', step: '0.05', min: '0', max: '1',
                value: config?.valRatio ?? 0.2,
                onChange: e => setConfig(c => ({ ...c, valRatio: parseFloat(e.target.value) || 0.2 })),
              }),
            ),
            h('div', {},
              h('div', { style: { fontSize: 12, fontWeight: 600, marginBottom: 6, color: 'var(--dsw-alias-label-secondary)' } }, '类别列表'),
              h('div', { className: 'cls-list' },
                ...(config?.classes || []).map((cls, i) =>
                  h('div', { key: i, className: 'cls-row' },
                    h('span', { style: { width: 10, height: 10, borderRadius: '50%', background: classColor(i), flex: 'none' } }),
                    h('input', {
                      type: 'text', value: cls,
                      onChange: e => {
                        const nc = [...config.classes]
                        nc[i] = e.target.value
                        setConfig(c => ({ ...c, classes: nc }))
                      },
                    }),
                    h('button', { onClick: () => {
                      const nc = config.classes.filter((_, j) => j !== i)
                      setConfig(c => ({ ...c, classes: nc }))
                    } }, '✕'),
                  )
                ),
                h('button', {
                  onClick: () => setConfig(c => ({ ...c, classes: [...(c.classes || []), 'new_class'] })),
                  style: { marginTop: 4 },
                }, '+ 添加类别'),
              ),
            ),
            h('div', { style: { display: 'flex', gap: 8 } },
              h('button', {
                className: 'primary',
                onClick: async () => {
                  await apiPost('/config', config)
                  showToast('配置已保存')
                  if (config.inputDir) loadImages(config.inputDir)
                },
              }, '保存配置'),
              h('button', {
                onClick: async () => {
                  await apiPost('/config', config)
                  if (config.inputDir) await loadImages(config.inputDir)
                  setView('annotate')
                  showToast('配置已保存并刷新')
                },
              }, '保存并刷新图片'),
            ),
          ),
        )
      }

      /* ── Annotate view ── */
      const currentItem = currentIdx >= 0 ? images[currentIdx] : null
      const classes = config?.classes || []

      return h('div', { className: 'ym-panel' },
        /* Toolbar */
        h('div', { className: 'ym-toolbar' },
          h('button', { onClick: goPrev, disabled: currentIdx <= 0 }, '◀ 上一张'),
          h('button', { onClick: goNext, disabled: currentIdx >= images.length - 1 }, '下一张 ▶'),
          h('div', { className: 'sep' }),
          h('button', { className: 'primary', onClick: saveAnnotation, disabled: !currentItem }, '💾 保存 (Ctrl+S)'),
          h('button', { className: 'danger', onClick: deleteAnnotation, disabled: !currentItem || !boxes.length }, '🗑 删除标注'),
          h('div', { className: 'sep' }),
          h('button', { onClick: doExport, disabled: !images.length }, '📦 导出数据集'),
          h('button', { onClick: () => setView('settings') }, '⚙ 设置'),
          h('span', { className: 'info' },
            currentItem
              ? `${currentIdx + 1}/${images.length} · ${currentItem.file} · ${boxes.length} 框`
              : images.length ? `${images.length} 张图片` : '未加载',
          ),
        ),

        /* Body */
        h('div', { className: 'ym-body' },
          /* Left sidebar: image list */
          h('div', { className: 'ym-sidebar' },
            h('div', { className: 'ym-sidebar-head' }, `图片 (${images.length})`),
            h('div', { className: 'ym-imglist' },
              ...images.map((item, i) =>
                h('div', {
                  key: item.file,
                  className: 'ym-imgitem' + (i === currentIdx ? ' active' : ''),
                  onClick: () => setCurrentIdx(i),
                },
                  h('span', { className: 'dot ' + (item.hasAnnotation ? 'done' : 'empty') }),
                  h('span', {}, item.file.split('/').pop()),
                  item.boxCount > 0 ? h('span', { style: { marginLeft: 'auto', fontSize: 10, color: 'var(--dsw-alias-label-tertiary)' } }, item.boxCount) : null,
                )
              ),
            ),
          ),

          /* Center: canvas */
          h('div', { className: 'ym-canvas-wrap' },
            h('div', { className: 'ym-canvas-area' },
              currentItem
                ? h('canvas', {
                    ref: canvasRef,
                    style: { width: '100%', height: '100%' },
                    onMouseDown, onMouseMove, onMouseUp,
                    onMouseLeave: () => { if (drawing) { setDrawing(false); setDrawStart(null); setDrawEnd(null) } },
                  })
                : h('div', { className: 'placeholder' }, loading ? '加载中...' : '请在设置中配置输入文件夹'),
            ),
            /* Class selector bar */
            (() => {
              const allClasses = config?.classes || []
              const q = classSearch.trim().toLowerCase()
              // 过滤列表：每项保留原始索引 i 作为 classId
              const filtered = q
                ? allClasses.map((c, i) => ({ c, i })).filter(x => x.c.toLowerCase().includes(q))
                : allClasses.map((c, i) => ({ c, i }))
              // 一行能放多少个（粗略估算：每个按钮约 80px，搜索框 120px，更多按钮 50px）
              const maxVisible = Math.max(3, Math.floor((window.innerWidth - 400) / 80))
              const needExpand = filtered.length > maxVisible
              const visibleItems = classExpanded ? filtered : filtered.slice(0, maxVisible)
              const hiddenCount = filtered.length - visibleItems.length

              return h('div', { className: 'ym-classbar' },
                // 搜索框
                h('input', {
                  className: 'cls-search',
                  type: 'text',
                  placeholder: '🔍 搜索类别 (/)',
                  value: classSearch,
                  onChange: e => { setClassSearch(e.target.value); setClassExpanded(false) },
                  onKeyDown: e => { if (e.key === 'Escape') { setClassSearch(''); e.target.blur() } },
                }),
                // 类别按钮滚动区
                h('div', { className: 'cls-scroll' },
                  ...visibleItems.map(({ c, i }, visIdx) =>
                    h('button', {
                      key: i,
                      className: 'cls-btn' + (i === activeClass ? ' active' : ''),
                      style: i === activeClass ? { background: classColor(i), borderColor: 'transparent' } : {},
                      onClick: () => setActiveClass(i),
                      title: `classId=${i} · 快捷键 ${visIdx < 9 ? visIdx + 1 : ''}`,
                    }, `${visIdx + 1}. ${c}`),
                  ),
                  // 更多按钮
                  needExpand && !classExpanded
                    ? h('button', {
                        className: 'cls-more',
                        onClick: () => setClassExpanded(true),
                      }, `+${hiddenCount} 更多 ▾`)
                    : null,
                  needExpand && classExpanded
                    ? h('button', {
                        className: 'cls-more',
                        onClick: () => setClassExpanded(false),
                      }, '收起 ▴')
                    : null,
                ),
                // 展开浮层（显示被折叠的类别）
                classExpanded && hiddenCount > 0
                  ? h('div', { className: 'cls-overflow' },
                      ...filtered.slice(maxVisible).map(({ c, i }, extraIdx) =>
                        h('button', {
                          key: i,
                          className: 'cls-btn' + (i === activeClass ? ' active' : ''),
                          style: i === activeClass ? { background: classColor(i), borderColor: 'transparent' } : {},
                          onClick: () => { setActiveClass(i); setClassExpanded(false) },
                          title: `classId=${i}`,
                        }, `${maxVisible + extraIdx + 1}. ${c}`),
                      ),
                    )
                  : null,
              )
            })(),
          ),

          /* Right sidebar: box list */
          h('div', { className: 'ym-right' },
            h('div', { className: 'ym-right-head' }, `标注框 (${boxes.length})`),
            h('div', { className: 'ym-boxlist' },
              ...boxes.map((box, i) =>
                h('div', { key: i, className: 'ym-boxitem' },
                  h('span', { className: 'cls-tag', style: { background: classColor(box.classId) } }, classes[box.classId] || `?`),
                  h('span', {}, `(${box.cx.toFixed(2)}, ${box.cy.toFixed(2)}) ${box.w.toFixed(2)}×${box.h.toFixed(2)}`),
                  h('button', { className: 'del-btn', onClick: () => setBoxes(prev => prev.filter((_, j) => j !== i)) }, '✕'),
                )
              ),
            ),
          ),
        ),
      )
    }

    /* ─────────────────────────── Register slots ─────────────────────────── */
    const PANEL_ID = 'yolo-marker'

    // 侧栏图标组件
    function YoloIcon({ size }) {
      return h('svg', {
        viewBox: '0 0 16 16', width: size || 18, height: size || 18,
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.3,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
      },
        h('rect', { x: 2, y: 2, width: 12, height: 12, rx: 2 }),
        h('circle', { cx: 5.5, cy: 5.5, r: 1.5 }),
        h('path', { d: 'M2 11l3-3 2 2 3-4 4 5' }),
      )
    }

    module.exports = { inject: ['remote', 'remote.directoryPicker'], apply: (ctx) => {
      ctxRef.current = ctx
      const slots = ctx.get('slots')
      if (slots === undefined) return

      // 侧栏菜单项（图标按钮）
      slots.inject('sidebar.panellist', () => slots.register(
        { name: 'sidebar.panellist', id: PANEL_ID, order: 50, label: 'YOLO 标注' },
        YoloIcon,
      ))

      // 主面板内容（点击侧栏图标后显示）
      slots.inject('main', () => slots.register(
        { name: 'main', key: PANEL_ID },
        () => h(YoloPanel),
      ))

      // 设置页入口
      slots.inject('settings.section', () => slots.register(
        { name: 'settings.section', id: 'yolo-marker', order: 30, label: 'YOLO 标注' },
        () => h(YoloPanel),
      ))

      // 插件详情页入口
      slots.inject('plugins.bundle.config', () => slots.register(
        { name: 'plugins.bundle.config', key: 'dsh-yolo-marker' },
        () => h(YoloPanel),
      ))
    }}
    return module.exports
  }
})() })
