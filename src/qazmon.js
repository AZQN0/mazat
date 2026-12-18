import { Matrix3, Vector3 } from "three";
import { bounds, bell } from "./fit.js";

function smooth(x, start, end) {
  const t = Math.max(0, Math.min(1, (x - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// Use the skull, not the top of a hairstyle, to locate shoulders and legs.
// The reference in front view has a 0.168 head/height ratio and the lower
// edge of the jacket at 0.52 of standing height measured up from the sole.
export function qazmonProportions(model) {
  const cap = bounds(model, /_HairBack_/);
  const iris = bounds(model, /_EyeIris_/);
  const eyeY = (iris.min[1] + iris.max[1]) / 2;
  const eyeX = iris.max[0] * 0.69;
  const unit = cap.min[1] / 1.527;
  const headScale = 1.104;

  function head(x, y, z, face = false) {
    const u = (Math.abs(x) - eyeX) / unit;
    const v = (y - eyeY) / unit;
    const front = face ? smooth(z / unit, -0.02, 0.038) : 0;
    const eye = front * bell(u, 0, 0.042) * bell(v, 0, 0.04);
    const ear = face ? smooth(Math.abs(x) / unit, 0.065, 0.096) * bell(v, -0.02, 0.088) : 0;
    const cheek = front * bell(v, -0.038, 0.052);
    const chin = front * bell(v, -0.091, 0.03);
    const mouth = front * bell(v, -0.062, 0.016) * bell(x / unit, 0, 0.031);
    const nose = front * bell(v, -0.033, 0.023) * bell(x / unit, 0, 0.014);
    // Soften the jaw, keep the smile corners above the centre and shorten the nose.
    return [
      x * (headScale + 0.025 * cheek + 0.09 * chin + 0.055 * mouth) +
        Math.sign(x) * unit * eye * (0.0007 + 0.015 * u) * smooth(Math.abs(x / unit), 0, 0.015),
      y + unit * (0.075 * v * bell(v, 0, 0.25) + 0.19 * eye * v +
        0.004 * mouth * smooth(Math.abs(x / unit), 0.005, 0.023) + 0.001 * chin - 0.017 * ear),
      z + (z + 0.026 * unit) * 0.048 - unit * (0.007 * nose + 0.002 * chin),
    ];
  }

  function body(x, y, z, skin = false) {
    const h = y / unit, a = Math.abs(x) / unit;
    const leg = 1 - smooth(h, 0.85, 1.05);
    const foot = 1 - smooth(h, 0.16, 0.39);
    const arm = smooth(h, 1.13, 1.35) * smooth(a, 0.16, 0.32);
    const hand = arm * smooth(a, 0.57, 0.69);
    const hip = smooth(h, 0.1, 0.99) * (1 - smooth(h, 1, 1.49));
    const radius = 0.20 * leg + 0.46 * foot + 0.21 * bell(h, 0.50, 0.109) + 0.12 * bell(h, 0.27, 0.09);
    const side = Math.sign(x) * smooth(a, 0, 0.085);
    // Widen each boot about its own ankle, leaving the feet on the floor.
    const X = x * (1.047 + 0.038 * hip) +
      (x - side * 0.087 * unit) * radius +
      side * unit * (-arm * Math.max(0, a - 0.18) * 0.063 + hand * Math.max(0, a - 0.61) * 0.21);
    const shoulder = smooth(h, 1.03, 1.40);
    const Y = y - unit * (hip * 0.084 + shoulder * 0.033) + foot * y * 0.26 +
      (y - 1.44 * unit) * (0.18 * arm + 0.10 * hand);
    const Z = z * (1.035 + 0.12 * leg + 0.13 * foot + 0.1 * arm + 0.14 * hand - 0.065 * smooth(h, 1.38, 1.51) * (1 - arm));
    const blend = skin ? smooth(h, 1.48, 1.53) : 0;
    if (!blend) return [X, Y, Z];
    const skull = head(x, y, z);
    return [X, Y, Z].map((n, k) => n + (skull[k] - n) * blend);
  }

  // Transform authored smooth normals with the local inverse transpose.
  const matrix = new Matrix3(), n = new Vector3();
  function normal(buffer, i, warp, detail, x, y, z, point) {
    const h = 0.00002;
    const dx = warp(x + h, y, z, detail);
    const dy = warp(x, y + h, z, detail);
    const dz = warp(x, y, z + h, detail);
    for (let k = 0; k < 3; k++) {
      matrix.elements[k] = (dx[k] - point[k]) / h;
      matrix.elements[k + 3] = (dy[k] - point[k]) / h;
      matrix.elements[k + 6] = (dz[k] - point[k]) / h;
    }
    n.fromArray(buffer, i).applyMatrix3(matrix.invert().transpose()).normalize();
    if (warp === head && detail) {
      // Keep the philtrum and lip seam from casting a heavy band below the nose.
      const soft = bell((y - eyeY) / unit, -0.067, 0.035) *
        bell(x / unit, 0, 0.059) * smooth(z / unit, 0.02, 0.06);
      n.y *= 1 - 0.68 * soft;
      n.z += 0.48 * soft;
    }
    n.normalize().toArray(buffer, i);
  }
  return { head, body, headScale, bodyScale: 1.05, normal };
}
