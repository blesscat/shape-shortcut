import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST_DIR = path.resolve(__dirname, 'dist')
const PORT = Number.parseInt(process.env.PORT || '8080', 10)
const HOST = '0.0.0.0'

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.pdf': 'application/pdf',
  '.zip': 'application/zip',
  '.stl': 'model/stl',
  '.step': 'application/step',
  '.stp': 'application/step',
  '.3mf': 'model/3mf',
  '.obj': 'text/plain; charset=utf-8',
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function compilePattern(pattern) {
  if (pattern.endsWith('/*')) {
    const prefix = pattern.slice(0, -1)
    return {
      regex: new RegExp(`^${escapeRegExp(prefix)}(.*)$`),
      hasSplat: true,
    }
  }
  const parts = pattern.split('*').map(escapeRegExp)
  return {
    regex: new RegExp(`^${parts.join('.*')}$`),
    hasSplat: false,
  }
}

function loadRedirects() {
  const filePath = path.join(DIST_DIR, '_redirects')
  if (!fs.existsSync(filePath)) return []
  const rules = []
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const parts = line.split(/\s+/)
    if (parts.length < 2) continue
    const [source, destination, statusStr] = parts
    const status = statusStr ? Number.parseInt(statusStr, 10) : 302
    const compiled = compilePattern(source)
    rules.push({
      source,
      destination,
      status: Number.isFinite(status) ? status : 302,
      regex: compiled.regex,
      hasSplat: compiled.hasSplat,
    })
  }
  return rules
}

function loadHeaderRules() {
  const filePath = path.join(DIST_DIR, '_headers')
  if (!fs.existsSync(filePath)) return []
  const rules = []
  let current = null
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = rawLine.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    if (/^\s+/.test(rawLine) && current) {
      const colonIdx = trimmed.indexOf(':')
      if (colonIdx > 0) {
        const name = trimmed.slice(0, colonIdx).trim()
        const value = trimmed.slice(colonIdx + 1).trim()
        current.headers.push([name, value])
      }
    } else {
      current = {
        pattern: trimmed,
        regex: compilePattern(trimmed).regex,
        headers: [],
      }
      rules.push(current)
    }
  }
  return rules
}

const REDIRECT_RULES = loadRedirects()
const HEADER_RULES = loadHeaderRules()

function getMatchedHeaders(pathname) {
  const out = {}
  for (const rule of HEADER_RULES) {
    if (rule.regex.test(pathname)) {
      for (const [name, value] of rule.headers) {
        out[name] = value
      }
    }
  }
  return out
}

function matchRedirect(pathname) {
  for (const rule of REDIRECT_RULES) {
    const match = pathname.match(rule.regex)
    if (match) {
      const target = rule.hasSplat
        ? rule.destination.replace(':splat', match[1] ?? '')
        : rule.destination
      return { status: rule.status, location: target }
    }
  }
  return null
}

function safeResolve(pathname) {
  let decoded
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return null
  }
  if (decoded.includes('\0')) return null
  if (decoded === '/_redirects' || decoded === '/_headers') return null
  const candidate = path.resolve(DIST_DIR, `.${decoded}`)
  if (candidate !== DIST_DIR && !candidate.startsWith(DIST_DIR + path.sep)) {
    return null
  }
  return candidate
}

function statFile(filePath) {
  try {
    const stat = fs.statSync(filePath)
    return stat.isFile() ? stat : null
  } catch {
    return null
  }
}

function resolveStaticFile(pathname) {
  const base = safeResolve(pathname)
  if (!base) return null

  const exact = statFile(base)
  if (exact) return { filePath: base, stat: exact }

  const indexFile = path.join(base, 'index.html')
  const indexStat = statFile(indexFile)
  if (indexStat) return { filePath: indexFile, stat: indexStat }

  const htmlFile = `${base}.html`
  const htmlStat = statFile(htmlFile)
  if (htmlStat) return { filePath: htmlFile, stat: htmlStat }

  return null
}

function getCacheControl(pathname) {
  if (pathname.startsWith('/_astro/')) {
    return 'public, max-age=31536000, immutable'
  }
  if (pathname.endsWith('.html') || pathname === '/' || !path.extname(pathname)) {
    return 'public, max-age=0, must-revalidate'
  }
  return 'public, max-age=3600'
}

const server = http.createServer((req, res) => {
  const method = req.method || 'GET'
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Method Not Allowed')
    return
  }

  let parsedUrl
  try {
    parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Bad Request')
    return
  }

  const pathname = parsedUrl.pathname
  const redirect = matchRedirect(pathname)
  if (redirect) {
    res.writeHead(redirect.status, {
      Location: `${redirect.location}${parsedUrl.search}`,
      'Cache-Control': 'public, max-age=0, must-revalidate',
    })
    res.end()
    return
  }

  const resolved = resolveStaticFile(pathname)
  if (!resolved) {
    const notFoundPath = path.join(DIST_DIR, '404.html')
    const notFoundStat = statFile(notFoundPath)
    if (notFoundStat) {
      res.writeHead(404, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': notFoundStat.size,
      })
      if (method === 'HEAD') {
        res.end()
        return
      }
      fs.createReadStream(notFoundPath).pipe(res)
      return
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not Found')
    return
  }

  const { filePath, stat } = resolved
  const ext = path.extname(filePath).toLowerCase()
  const contentType = MIME_TYPES[ext] || 'application/octet-stream'
  const matchedHeaders = getMatchedHeaders(pathname)
  const headers = {
    'Content-Type': contentType,
    'Cache-Control': getCacheControl(pathname),
    'X-Content-Type-Options': 'nosniff',
    ...matchedHeaders,
  }

  const acceptsRanges =
    String(headers['Accept-Ranges'] || '').toLowerCase() === 'bytes' ||
    ext === '.mp4' ||
    ext === '.webm'
  if (acceptsRanges && !headers['Accept-Ranges']) {
    headers['Accept-Ranges'] = 'bytes'
  }

  const rangeHeader = req.headers.range
  if (acceptsRanges && rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim())
    if (!match) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` })
      res.end()
      return
    }
    let start = match[1] === '' ? null : Number.parseInt(match[1], 10)
    let end = match[2] === '' ? null : Number.parseInt(match[2], 10)
    if (start === null && end !== null) {
      start = Math.max(stat.size - end, 0)
      end = stat.size - 1
    } else if (start !== null && end === null) {
      end = stat.size - 1
    }
    if (
      start === null ||
      end === null ||
      Number.isNaN(start) ||
      Number.isNaN(end) ||
      start < 0 ||
      start >= stat.size ||
      start > end
    ) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` })
      res.end()
      return
    }
    end = Math.min(end, stat.size - 1)
    const chunkSize = end - start + 1
    res.writeHead(206, {
      ...headers,
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Content-Length': chunkSize,
    })
    if (method === 'HEAD') {
      res.end()
      return
    }
    fs.createReadStream(filePath, { start, end }).pipe(res)
    return
  }

  res.writeHead(200, {
    ...headers,
    'Content-Length': stat.size,
  })
  if (method === 'HEAD') {
    res.end()
    return
  }
  fs.createReadStream(filePath).pipe(res)
})

server.listen(PORT, HOST, () => {
  console.log(`Serving ./dist on http://${HOST}:${PORT}`)
})
