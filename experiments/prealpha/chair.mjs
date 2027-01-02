// GPT-6（小版本、变体未知）· Codex · 2027-01-02（美东）
// 独立实验。按 CatsUp test/catsup-file-save.test.ts 的产品登记建模和读回。
import assert from 'node:assert/strict'
import { productDocument, productDocumentOptions, PRODUCT_API_MODULES } from '../../../20260627 CatsUp/scripts/gen-commands.mts'
import { APIRegistry } from '../../../20260627 CatsUp/src/systems/api/index.ts'
import { fileOf, inspectDocument } from '../../../20260627 CatsUp/test/document-file-kit.ts'
import { packageBytes, packageSource } from '../../../20260627 CatsUp/src/systems/document-lifecycle/document-file.ts'
import { nodeZipCodec as codec } from '../../../20260627 CatsUp/test/node-zip-codec.ts'

export const chairId = '11111111-0000-4000-a000-000000000011'

export async function createChair() {
  const doc = productDocument()
  const api = new APIRegistry(doc, PRODUCT_API_MODULES)
  const asset = chairId
  api.runGesture([{ name: 'document.asset.add', args: {
    asset, type: 'definitions', properties: { name: { value: '窗边的椅子' }, geometry_type: { value: 'mesh' } }
  } }])
  // 米。盒子的原点在底面中点，+Z 向上。
  function box(o, size) {
    const frame = { o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }
    return { name: 'mesh.add_primitive', args: { asset, kind: 'box', frame, size } }
  }
  const pieces = [box([0, 0, .40], [.46, .44, .05]), box([0, .20, .45], [.46, .04, .50])]
  for (const x of [-.20, .20]) for (const y of [-.19, .19]) pieces.push(box([x, y, 0], [.04, .04, .40]))
  api.runGesture(pieces)
  return packageBytes(fileOf(doc).freeze(), codec)
}

async function open(bytes) {
  const door = await inspectDocument(await packageSource(bytes, codec), productDocumentOptions())
  assert.deepEqual([door.blocking, door.droppable], [[], []])
  return door.open()
}

function points(doc, id) {
  const table = doc.reader.table(id, 'point')
  assert.equal(table.count, 48)
  const xyz = table.column('position') // 1 µm
  return Array.from({ length: table.end }, (_, i) => [i, ...xyz.slice(i * 3, i * 3 + 3)])
}

export async function shortenBack(bytes) {
  const doc = await open(bytes)
  const top = points(doc, chairId).filter(([, , , z]) => z === 950000).map(([i]) => i)
  assert.equal(top.length, 4)
  new APIRegistry(doc, PRODUCT_API_MODULES).runGesture([{
    name: 'mesh.transform_points',
    args: { asset: chairId, points: top, matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -.10] }
  }])
  return packageBytes(fileOf(doc).freeze(), codec)
}

export async function backHeightCm(bytes, id) {
  const doc = await open(bytes)
  if (!doc.reader.has(id)) return null
  const z = points(doc, id).map(row => row[3])
  return (Math.max(...z) - 450000) / 10000
}
