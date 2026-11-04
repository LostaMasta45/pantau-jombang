import { readFile, writeFile } from 'node:fs/promises';
import { Box3, Group, Mesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The exporter only needs this browser API to turn its binary Blob into a GLB.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then(result => {
      this.result = result;
      this.onloadend?.();
    });
  }
};

const input = new URL('../public/models/menara-ringin-contong.glb', import.meta.url);
const output = new URL('../public/models/menara-ringin-contong-ready.glb', import.meta.url);
const bytes = await readFile(input);
const { scene } = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
const batches = new Map();
let meshes = 0;
let triangles = 0;
scene.updateMatrixWorld(true);
scene.traverse(object => {
  if (!(object instanceof Mesh)) return;
  if (Array.isArray(object.material)) throw new Error('Expected one material per landmark mesh.');
  if (object.name === 'Green_Corrugated_Tank_Drum') object.material.color.setHex(0x00703e);
  const geometry = object.geometry.clone().applyMatrix4(object.matrixWorld);
  if (!geometry.index) geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, index) => index));
  const batch = batches.get(object.material) ?? [];
  batch.push(geometry);
  batches.set(object.material, batch);
  triangles += (geometry.index?.count ?? geometry.attributes.position.count) / 3;
  meshes++;
});
const model = new Group();
for (const [material, geometries] of batches) {
  const geometry = mergeGeometries(geometries);
  if (!geometry) throw new Error(`Cannot merge material ${material.name}.`);
  model.add(new Mesh(geometry, material));
}
const bounds = new Box3().setFromObject(model);
const scale = 4 / bounds.getSize(new Vector3()).y;
const offset = bounds.getCenter(new Vector3()).multiplyScalar(-scale);
// Bake the framing as well, so the browser only parses and renders 14 meshes.
for (const mesh of model.children) mesh.geometry.scale(scale, scale, scale).translate(offset.x, offset.y, offset.z);
const binary = await new GLTFExporter().parseAsync(model, { binary: true });
await writeFile(output, Buffer.from(binary));
console.log(JSON.stringify({ meshesBefore: meshes, meshesAfter: model.children.length, triangles, bytesBefore: bytes.length, bytesAfter: binary.byteLength }));
