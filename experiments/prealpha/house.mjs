// GPT-6（小版本、变体未知）· Codex · 2027-01-02（美东）
// 从莉莉娜仓运行 node experiments/prealpha/house.mjs。只读同级 CatsUp，试件写到新临时目录。
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { ZipWriter, ZipReader, memorySink, memorySource, writeSafetensors, readSafetensors } from '../../../20260627 CatsUp/src/utilities/binary-layout/index.ts'
import { nodeZipCodec as codec } from '../../../20260627 CatsUp/test/node-zip-codec.ts'
import { createChair, chairId, shortenBack, backHeightCm } from './chair.mjs'

const encode = str => new TextEncoder().encode(str)
const decode = bytes => new TextDecoder('utf-8', { fatal: true }).decode(bytes)
const json = value => encode(JSON.stringify(value, null, 2) + '\n')
const readJson = bytes => JSON.parse(decode(bytes))
const house = '小屋.zip', chair = '窗边的椅子.catsup'
const left = 'blocks/left.jsonl', right = 'blocks/right.jsonl', params = 'data/net/weights.safetensors'
const weights = value => writeSafetensors(new Map([['W', {
  dtype: 'F64', shape: [1, 1], data: new Float64Array([value])
}]]), {})

async function pack(files) {
  const sink = memorySink(), zip = new ZipWriter(sink, codec)
  for (const [path, bytes] of files) await zip.add(path, bytes, !/\.jsonl?$/.test(path))
  await zip.finish()
  return sink.bytes()
}
async function unpack(bytes) {
  // Node Buffer.slice() 与 Uint8Array.slice() 的拷贝语义不同。给文件库普通的字节视图。
  const view = new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const zip = await ZipReader.open(memorySource(view), codec)
  const files = new Map()
  for (const { path } of zip.entries()) files.set(path, await zip.read(path))
  return files
}

// 两个积木区各有一份输入、一层线性变换、一把椅子的摆放。块号在区内寻址。
function source(withMinus) {
  const lines = ['{"block":"a","type":"number","ports":["v"],"value":2,"future":{"id":9007199254740993}}']
  if (withMinus) lines.push(
    '{"block":"m","type":"math.neg","ports":["x","v"],"label":"负号"}',
    '{"wire":"operand","ends":[["a","v"],["m","x"]]}'
  )
  lines.push(
    '{"block":"n","type":"linear","ports":["x","v"],"weights":"net"}',
    '{"wire":"input","ends":[["a","v"],["n","x"]]}',
    '{"block":"c","type":"placed","link":"chair"}'
  )
  return encode(lines.join('\n') + '\n')
}

// 只替换试件里已选中的唯一一段原文，保留其余字节。没有尝试实现通用 JSON 编辑器。
function edit(bytes, from, to) {
  const parts = decode(bytes).split(from)
  assert.equal(parts.length, 2)
  return encode(parts.join(to))
}
function parse(bytes) {
  const rows = [], broken = []
  for (const [index, raw] of decode(bytes).split('\n').entries()) {
    if (!raw) continue
    try { rows.push(JSON.parse(raw)) }
    catch { broken.push({ line: index + 1, raw }) }
  }
  return { rows, broken }
}

// 只解释本试件的三种计算。换供应商改工程绑定，已选的供应商缺席时不擅自改绑。
const alpha = { 'math.neg': x => -x }
const beta = { 'math.neg': x => 0 - x }
const full = { alpha, beta }
function run(rows, installed, manifest, files) {
  const blocks = new Map(rows.filter(r => r.block).map(r => [r.block, r]))
  const wires = rows.filter(r => r.wire)
  const impl = type => installed[manifest.bindings[type]]?.[type]
  const gray = [...blocks.values()].filter(b => b.type in manifest.bindings && !impl(b.type))
  const grayIds = gray.map(b => b.block)
  const evaluate = ([id, port]) => {
    const b = blocks.get(id)
    assert.equal(port, 'v')
    assert.ok(b.ports.includes(port))
    if (grayIds.includes(id)) return null
    if (b.type === 'number') return b.value
    const inputs = wires.filter(w => w.ends[1][0] === id && w.ends[1][1] === 'x')
    assert.equal(inputs.length, 1)
    const x = evaluate(inputs[0].ends[0])
    if (x === null) return null
    if (b.type !== 'linear') return impl(b.type)(x)
    const { path, tensor } = manifest.data[b.weights]
    const w = readSafetensors(files.get(path)).tensors.get(tensor)
    assert.deepEqual(w.shape, [1, 1])
    return w.data[0] * x
  }
  return { grayIds, value: evaluate(['n', 'v']) }
}

const root = await mkdtemp(join(tmpdir(), 'lilina-arcades-'))
const a = join(root, 'A'), b = join(root, 'B')
await mkdir(a)
await mkdir(b)
const manifest = { areas: [left, right], bindings: { 'math.neg': 'alpha' }, data: { net: { path: params, tensor: 'W' } } }
const links = { chair: { path: chair, asset: chairId } }
const original = new Map([
  ['manifest.json', json(manifest)], [left, source(true)], [right, source(false)],
  [params, weights(3)], ['links.json', json(links)]
])
async function save(dir, files) {
  const results = []
  for (const [path, bytes] of files) {
    try { await writeFile(join(dir, path), bytes); results.push([path, 'saved']) }
    catch (err) { results.push([path, err.code]) }
  }
  return results
}
async function optional(path) {
  try { return await readFile(path) }
  catch (err) { if (err.code !== 'ENOENT') throw err; return null }
}
async function observe(dir, installed) {
  const files = await unpack(await readFile(join(dir, house)))
  const m = readJson(files.get('manifest.json')), external = readJson(files.get('links.json'))
  const view = readJson(await optional(join(dir, 'view.json')) ?? json({}))
  return Promise.all(m.areas.map(async area => {
    const { rows, broken } = parse(files.get(area))
    const link = external[rows.find(r => r.type === 'placed').link]
    const bytes = await optional(join(dir, link.path))
    return { ...run(rows, installed, m, files), broken: broken.length,
      input: rows.find(r => r.block === 'a').value,
      weight: readSafetensors(files.get(m.data.net.path)).tensors.get('W').data[0],
      source: decode(files.get(area)), supplier: m.bindings['math.neg'],
      from: rows.find(r => r.wire === 'input').ends[0][0],
      mode: view[area]?.n ?? '数表', back: bytes ? await backHeightCm(bytes, link.asset) : null }
  }))
}
const samples = []
async function check(dir, installed, values, backs, mode, gray = []) {
  const pair = await observe(dir, installed)
  assert.deepEqual(pair.map(r => r.value), values)
  assert.deepEqual(pair.map(r => r.back), backs)
  assert.deepEqual(pair.map(r => r.mode), ['数表', mode])
  assert.deepEqual(pair.map(r => r.grayIds), [gray, []])
  samples.push(pair)
}
const receipts = [[chair, 'saved'], [house, 'saved']]
assert.deepEqual(await save(a, [[chair, await createChair()], [house, await pack(original)]]), receipts)
await check(a, full, [6, 6], [50, 50], '数表')

// 试带偏移的 Node Buffer，读到的 W 只能有一个数。
const stored = await readFile(join(a, house))
const offset = Buffer.concat([Buffer.alloc(3), stored, Buffer.alloc(7)]).subarray(3, 3 + stored.length)
const changed = await unpack(offset)
assert.deepEqual([...readSafetensors(changed.get(params)).tensors.get('W').data], [3])
const binding = readJson(changed.get('manifest.json'))
binding.bindings['math.neg'] = 'beta'
changed.set('manifest.json', json(binding))
assert.deepEqual(changed.get(left), original.get(left))
// 负号还没接到输出上。即使它变灰，同一张纸上的直连线路仍能算。
assert.deepEqual(run(parse(changed.get(left)).rows, { alpha }, binding, changed), { grayIds: ['m'], value: 6 })
changed.set(left, edit(changed.get(left), '[["a","v"],["n","x"]]', '[["m","v"],["n","x"]]'))
// 保持接线完全相同，两家都接得住原定义，输入、输出口号和块号不变。
const wired = parse(changed.get(left)).rows
assert.equal(run(wired, { alpha }, manifest, changed).value, -6)
assert.equal(run(wired, { beta }, binding, changed).value, -6)
await writeFile(join(a, 'view.json'), json({ [right]: { n: '像素' } }))
const short = await shortenBack(await readFile(join(a, chair)))
const shipment = new Map([[chair, short], [house, await pack(changed)]])
assert.deepEqual(await save(a, shipment), receipts)
await check(a, full, [-6, 6], [40, 40], '像素')

// “打包带走”从磁盘重新取两份文件。第二个目录只拿到拆出的东西，模拟少装一家。
const parcel = await pack(await Promise.all([...shipment.keys()].map(async name => [name, await readFile(join(a, name))])))
await writeFile(join(root, '带走小屋.zip'), parcel)
const delivered = await unpack(await readFile(join(root, '带走小屋.zip')))
assert.deepEqual([...delivered.keys()].sort(), [house, chair].sort())
await writeFile(join(b, house), delivered.get(house))
await check(b, { alpha }, [null, 6], [null, null], '数表', ['m'])
await writeFile(join(b, chair), delivered.get(chair))
await check(b, { alpha }, [null, 6], [40, 40], '数表', ['m'])

// 缺乙时仍能改左机的输入，再存再读。补装后重算。右机和未知数字原样留下。
const other = await unpack(await readFile(join(b, house)))
assert.deepEqual([...other.keys()], [...original.keys()])
for (const path of [right, params, 'links.json']) assert.deepEqual(other.get(path), original.get(path))
assert.deepEqual(other.get(left), changed.get(left))
const numberEdit = bytes => edit(bytes, '"value":2', '"value":4')
other.set(left, numberEdit(other.get(left)))
await writeFile(join(b, house), await pack(other))
await check(b, { alpha }, [null, 6], [40, 40], '数表', ['m'])
await check(b, full, [-12, 6], [40, 40], '数表')
const after = await unpack(await readFile(join(b, house)))
assert.match(decode(after.get(left)), /9007199254740993/)
assert.deepEqual(after.get(right), original.get(right))

// 从带走的版本单独分叉，只动共用权重。
const branch = await unpack(delivered.get(house))
branch.set(params, weights(5))
const fork = join(root, 'W')
await mkdir(fork)
assert.deepEqual(await save(fork, [[chair, short], [house, await pack(branch)]]), receipts)
await check(fork, full, [-10, 10], [40, 40], '数表')

// 反例。陌生数值与坏行不能被 JSON.parse → stringify 改写或清掉。
const fragment = '{"block":"unfinished"'
const damaged = edit(changed.get(left), '\n{"wire":"operand"', '\n' + fragment + '\n{"wire":"operand"')
const recovered = await unpack(await pack(new Map([[left, numberEdit(damaged)]])))
const readBack = parse(recovered.get(left))
assert.equal(readBack.rows.length, 6)
assert.deepEqual(readBack.broken, [{ line: 3, raw: fragment }])
assert.equal(decode(recovered.get(left)), decode(damaged).replace('"value":2', '"value":4'))

// 一个目标可写，另一个同名位置是目录。实测部分成功，不能报全部保存。
const failed = join(root, '冲突')
await mkdir(join(failed, house), { recursive: true })
const partial = await save(failed, shipment)
assert.deepEqual(partial, [[chair, 'saved'], [house, 'EISDIR']])
assert.equal(await backHeightCm(await readFile(join(failed, chair)), chairId), 40)
assert.equal(await backHeightCm(short, '11111111-0000-4000-a000-000000000012'), null)
const replay = await readFile(new URL('./replay.html', import.meta.url), 'utf8')
const payload = { samples, partial, broken: readBack.broken, archive: Buffer.from(parcel).toString('base64') }
const result = replay.replace('null /* results */', () => JSON.stringify(payload).replaceAll('<', '\\u003c'))
assert.notEqual(result, replay)
await writeFile(join(root, '莉莉娜·两台街机.html'), result)
console.log(root, samples.map(s => s.map(r => r.value)), partial)
