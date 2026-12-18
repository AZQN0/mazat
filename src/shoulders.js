import { Vector3 } from "three";
import { stream, syncBounds } from "./fit.js";
import { frame } from "./sculpt.js";

// One pass of local edge subdivision on the native Studio body. The
// extra samples follow the same deformation and armature as the base.
export function refineShoulders(model) {
  const { doc, binary } = model;
  const mesh = doc.meshes[doc.nodes.find(n => n.name === "Body" && n.mesh != null)?.mesh];
  const skin = mesh?.primitives.find(p => /_Body_00_SKIN/.test(doc.materials[p.material].name));
  if (!skin || skin.indices == null || (skin.mode ?? 4) !== 4) return;
  const attrs = skin.attributes;
  const widths = { POSITION: 3, NORMAL: 3, TEXCOORD_0: 2, JOINTS_0: 4, WEIGHTS_0: 4 };
  if (Object.keys(attrs).length !== 5 || Object.keys(widths).some(k => attrs[k] == null) ||
      mesh.primitives.some(p => p.targets?.length) ||
      doc.accessors[attrs.WEIGHTS_0].componentType !== 5126) return;
  const data = Object.fromEntries(Object.keys(widths).map(k => [k, stream(model, attrs[k])]));
  const { POSITION: pos, NORMAL: norm, TEXCOORD_0: uv, JOINTS_0: joints, WEIGHTS_0: weights } = data;
  const indices = stream(model, skin.indices);
  const extra = Object.fromEntries(Object.keys(widths).map(k => [k, []]));
  const unit = frame(model).arm.y / 1.428;
  const edges = new Map(), triangles = [];
  const count = pos.length / 3;
  const vertex = (arr, i) => new Vector3().fromArray(arr, 3*i);

  // Adjacent triangles must agree on every split, including at a UV
  // seam. Use the same tangent for coincident positions on the cap.
  const normals = new Map(), byIndex = new Map();
  for (const i of new Set(indices)) {
    if (pos[3*i+1] < unit*1.35) continue;
    const key = pos.subarray(3*i, 3*i+3).join();
    if (!normals.has(key)) normals.set(key, new Vector3());
    const n = normals.get(key).add(vertex(norm, i));
    byIndex.set(i, n);
  }
  for (const n of normals.values()) n.normalize();

  function middle(i, j) {
    const key = Math.min(i,j)*count + Math.max(i,j);
    if (edges.has(key)) return edges.get(key);
    const x = Math.abs(pos[3*i]+pos[3*j]) / (2*unit);
    const y = (pos[3*i+1]+pos[3*j+1]) / (2*unit);
    if (x < .084 || x > .328 || y < 1.413 || y > 1.498) return;
    const a = vertex(pos,i), b = vertex(pos,j);
    const chord = b.clone().sub(a);
    if (chord.lengthSq() < (.009*unit)**2) return;
    const l = byIndex.get(i), r = byIndex.get(j);
    if (!l || !r) return;
    // Cubic Hermite midpoint using the edge projected onto the two
    // tangent planes. Limit curvature near an authored normal break.
    const blend = .125 * Math.max(0, l.dot(r));
    a.lerp(b,.5).addScaledVector(r, blend*r.dot(chord)).addScaledVector(l, -blend*l.dot(chord));
    extra.POSITION.push(...a.toArray());
    extra.NORMAL.push(...vertex(norm,i).add(vertex(norm,j)).normalize().toArray());
    for (let k=0; k<2; k++) extra.TEXCOORD_0.push((uv[2*i+k]+uv[2*j+k])*.5);
    const influences = new Map();
    for (const v of [i,j]) for (let k=4*v; k<4*v+4; k++)
      influences.set(joints[k], (influences.get(joints[k]) ?? 0) + weights[k]);
    const top = [...influences].sort((a,b) => b[1]-a[1] || a[0]-b[0]).slice(0,4);
    const total = top.reduce((sum,pair) => sum + pair[1], 0);
    if (!(total > 0)) throw Error("Missing shoulder weights");
    for (let k=0; k<4; k++) {
      extra.JOINTS_0.push(top[k]?.[0] ?? 0);
      extra.WEIGHTS_0.push((top[k]?.[1] ?? 0) / total);
    }
    const index = count + edges.size;
    edges.set(key, index);
    return index;
  }

  for (let t=0; t<indices.length; t+=3) {
    let a=indices[t], b=indices[t+1], c=indices[t+2];
    let u=middle(a,b), v=middle(b,c), w=middle(c,a);
    if (!u && !v && !w) triangles.push(a,b,c);
    else if (u && v && w) triangles.push(a,u,w, u,b,v, w,v,c, u,v,w);
    else {
      // Rotate the winding until AB is split and CA is intact.
      while (!u || w) {
        [a,b,c] = [b,c,a];
        [u,v,w] = [v,w,u];
      }
      triangles.push(a,u,c);
      if (v) triangles.push(u,b,v, u,v,c);
      else triangles.push(u,b,c);
    }
  }
  if (!edges.size) return;
  const updates = [];
  let size = binary.length;
  function append(index, array, width) {
    const attr = doc.accessors[index];
    size = Math.ceil(size/4)*4;
    const view = { ...doc.bufferViews[attr.bufferView], byteOffset: size, byteLength: array.byteLength };
    attr.bufferView = doc.bufferViews.push(view)-1;
    attr.byteOffset = 0;
    attr.count = array.length/width;
    updates.push([size, new Uint8Array(array.buffer)]);
    size += array.byteLength;
  }
  for (const [k,width] of Object.entries(widths)) {
    const ArrayType = data[k].constructor;
    const values = new ArrayType(data[k].length + extra[k].length);
    values.set(data[k]);
    values.set(extra[k], data[k].length);
    append(attrs[k], values, width);
    if (k === "POSITION") syncBounds(doc.accessors[attrs[k]], values);
  }
  append(skin.indices, Uint32Array.from(triangles), 1);
  const index = doc.accessors[skin.indices];
  index.componentType = 5125;
  if (index.max) index.max = [count + edges.size - 1];
  model.binary = new Uint8Array(size);
  model.binary.set(binary);
  for (const [offset, bytes] of updates) model.binary.set(bytes, offset);
  doc.buffers[0].byteLength = size;
}
