// 把本插件打成 npm 风格的 tgz，放到 DSH-Go/ 下方便转到电脑上安装。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import path from 'node:path'

const root = path.resolve('armor-toggle')
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))
const files = ['package.json', 'cordis.patch.yml', 'lib/index.js', 'README.md']

function tarHeader(name, size) {
  const h = Buffer.alloc(512)
  h.write(name, 0, 100, 'utf8')
  h.write('0000644\0', 100, 8, 'ascii')
  h.write('0000000\0', 108, 8, 'ascii')
  h.write('0000000\0', 116, 8, 'ascii')
  h.write(size.toString(8).padStart(11, '0') + '\0', 124, 12, 'ascii')
  h.write(Math.floor(Date.now() / 1000).toString(8).padStart(11, '0') + '\0', 136, 12, 'ascii')
  h.write('        ', 148, 8, 'ascii')
  h.write('0', 156, 1, 'ascii')
  h.write('ustar\0', 257, 6, 'ascii')
  h.write('00', 263, 2, 'ascii')
  let sum = 0
  for (let i = 0; i < 512; i++) sum += h[i]
  h.write(sum.toString(8).padStart(6, '0') + '\0 ', 148, 8, 'ascii')
  return h
}

const chunks = []
for (const rel of files) {
  const data = readFileSync(path.join(root, rel))
  const name = 'package/' + rel
  chunks.push(tarHeader(name, data.length))
  chunks.push(data)
  const pad = (512 - (data.length % 512)) % 512
  if (pad) chunks.push(Buffer.alloc(pad))
}
chunks.push(Buffer.alloc(1024))
const tgz = gzipSync(Buffer.concat(chunks))
const out = path.join(root, '..', 'DSH-Go', pkg.name + '-' + pkg.version + '.tgz')
mkdirSync(path.dirname(out), { recursive: true })
writeFileSync(out, tgz)
console.log('wrote', out, tgz.length, 'bytes')
