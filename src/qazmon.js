import { frame } from "./sculpt.js";
import { sculptSettings } from "./physiques.js";
import { Matrix3, Vector3 } from "three";
import { bounds, bell } from "./fit.js";

function smooth(x, start, end) {
  const t = Math.max(0, Math.min(1, (x - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// Rest half-widths of the two library meshes, in shoulder-normalised mm.
// Samples run from 0.84 to 1.36 in 0.04 steps. Cubic interpolation avoids
// reproducing an exaggerated waist when multiplying the original taper.
const torsoWidths = {
  Female: [179,183,184,179,169,157,141,123,106,102,110,121,131,140],
  Male: [153,155,154,152,148,140,132,124,118,113,121,136,155,179],
};

function restWidth(samples, height) {
  const x = Math.max(1, Math.min(11.99999, (height - .84) / .04));
  const i = Math.floor(x), t = x - i;
  const a = samples[i - 1], b = samples[i], c = samples[i + 1], d = samples[i + 2];
  return .001 * (b + .5 * t * (c - a + t * (2*a - 5*b + 4*c - d + t * (3*(b-c) + d-a))));
}

// Limb anchors come from the bind pose, independent of hair and head size.
export function qazmonProportions(model, values = {}, gender = "Male", settings) {
  const rig = frame(model);
  const cap = bounds(model, /_HairBack_/);
  const iris = bounds(model, /_EyeIris_/);
  return qazmonField({ rig, cap, iris }, values, gender, settings);
}

// A preview can reuse its rest landmarks while dragging a slider.
export function qazmonField({ rig, cap, iris }, values, gender, settings) {
  const eyeY = (iris.min[1] + iris.max[1]) / 2;
  const eyeX = iris.max[0] * 0.69;
  const unit = cap.min[1] / 1.527;
  const headSize = (values.headSize ?? 0) / 100;
  const size = 1 + headSize * (headSize > 0 ? 0.38 : 0.22);
  const headScale = 1.104 * size;
  const pivot = eyeY - 0.052 * unit;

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
    const [X, Y, Z] = [
      x * (1.104 + 0.025 * cheek + 0.09 * chin + 0.055 * mouth) +
        Math.sign(x) * unit * eye * (0.0007 + 0.015 * u) * smooth(Math.abs(x / unit), 0, 0.015),
      y + unit * (0.075 * v * bell(v, 0, 0.25) + 0.19 * eye * v +
        0.004 * mouth * smooth(Math.abs(x / unit), 0.005, 0.023) + 0.001 * chin - 0.017 * ear),
      z + (z + 0.026 * unit) * 0.048 - unit * (0.007 * nose + 0.002 * chin),
    ];
    // Keep the chin clear of the collar even on large-headed characters.
    return [X * size, Y + (Y - pivot) * (size - 1), Z + (Z + 0.026 * unit) * (size - 1)];
  }

  // One anatomical field for the skin, bones and other attached meshes.
  // Normalise to the shoulder line instead of using a hairstyle as a ruler.
  const scale = rig.arm.y / 1.428;
  const shoulder = rig.arm.x / scale, elbow = rig.elbow.x / scale;
  const wrist = rig.wrist.x / scale, axis = rig.hip.x / scale;
  const male = gender === "Male";
  const shape = sculptSettings(gender, settings).values;
  const v = k => (shape[k] ?? 0) / 100;
  const wide = (values.bodyWidth ?? 0) / 100;
  const belly = (values.midsection ?? 0) / 100;
  const long = (values.legLength ?? 0) / 100;
  const reach = (values.armLength ?? 0) / 100;
  const palm = (values.handSize ?? 0) / 100;
  const shoe = (values.footSize ?? 0) / 100;
  const mix = (a, b, t) => a + (b - a) * t;
  // Limit combined controls, retaining useful travel at both ends.
  const limit = x => Math.tanh(x);
  const fullness = limit(.94 * belly + .34 * v("waist"));
  const girth = fullness < 0 ? fullness * .53 : fullness;
  const mass = limit(.85 * wide + .18 * v("ribs") + .16 * v("back"));
  const build = mass < 0 ? mass * .74 : mass;
  const pelvis = limit(.60 * v("hips") + .43 * wide + .42 * girth + .15 * v("thighs"));
  const thigh = limit(.68 * v("thighs") + .33 * pelvis + .22 * wide);
  const calf = limit(.67 * v("calves") + .24 * thigh + .20 * wide);
  const legWidth = .55 * thigh + .45 * calf;
  // Carry the weight of the trunk across the iliac crest, thigh and knee.
  const load = Math.max(0, .45 * build + .36 * girth + .19 * pelvis);
  const root = (values.upperThigh ?? 0) / 100;
  const support = .12 * load + .10 * root;
  const slope = .026 + .018 * (values.shoulderSlope ?? 0) / 100;
  const stance = 1.02 + .185 * pelvis + .075 * thigh + .04 * calf;
  const spread = limit(.69 * v("frame") + .64 * wide + .18 * v("delts"));
  const armShift = (male ? .003 : .019) + .051 * spread + .021 * build + .014 * load;
  const upper = limit(.74 * v("arms") + .36 * wide + .15 * v("delts"));
  const lower = limit(.7 * v("forearms") + .25 * upper + .25 * wide);
  const delts = limit(.58 * v("delts") + .36 * upper + .22 * wide);
  const handScale = 1.16 + .22 * palm + .085 * lower;
  const armScale = (male ? 1.04 : 1.115) + .155 * reach;
  const pelvisDrop = (male ? .083 : .063) - .076 * long - .018 * load;
  const hipWidth = (male ? 1.065 : .856) + .185 * pelvis + .065 * thigh + (male ? .095 : .02) * girth;
  const waistWidth = (male ? 1.06 : 1.20) + .24 * build + (male ? .58 : .39) * girth + .095 * v("waist");
  const ribWidth = (male ? 1.005 : 1.13) + .22 * build + (male ? .20 : .11) * girth +
    .07 * v("ribs") + .044 * v("back") + .04 * v("chest");
  const neckWidth = 1.04 + .24 * v("neck") + .095 * build;

  function body(x, y, z, skin = false) {
    const h = y / scale, a = Math.abs(x) / scale, d = z / scale;
    const sign = Math.sign(x);
    // Spread the change in inseam across both long bones. Keep the sole
    // fixed and translate the whole shoulder line, including the wrist.
    const hip = smooth(h, .05, .922) * (1 - smooth(h, 1.01, 1.408));
    const ankle = 1 - smooth(h, .105, .33);
    let Y = h - pelvisDrop * hip - .027 * smooth(h, 1.03, 1.385) +
      (.075 + .095 * shoe) * ankle * h;
    let X, Z;
    if (h < 1.04) {
      // The knee follows both adjacent segments. Expand each calf about
      // its own centre rather than inflating the gap between the legs.
      const knee = 1.074 + .236 * legWidth + .084 * load;
      const shin = (male ? 1.04 : 1.14) + .235 * calf + .095 * load;
      const boot = 1.18 + .16 * shoe;
      const cuff = 1.105 + .18 * legWidth + .09 * shoe + .09 * load;
      const quad = (male ? 1.085 : .978) + .215 * thigh + .085 * load;
      const leg = mix(mix(mix(boot, cuff, smooth(h,.075,.22)), shin, smooth(h,.19,.41)),
        knee, smooth(h,.43,.603));
      const radius = mix(leg, quad, smooth(h,.58,.815));
      const joint = axis * smooth(a, 0, axis * .74);
      const thighX = a * radius + joint * (stance - radius);
      const hipBlend = smooth(h, .68, .99);
      X = mix(thighX, a * hipWidth, hipBlend);
      const depth = mix(1.02 + .22 * shoe, radius, smooth(h,.10,.27));
      const center = -.036 * (1 - smooth(h, .365, .725));
      Z = mix(center + (d - center) * depth,
        d * (1.10 + .175 * pelvis + .09 * girth), hipBlend);
    }
    if (h > .89) {
      // Smoothly transfer the waistband into the rib cage and clavicles.
      const lumbar = smooth(h, male ? .925 : .958, male ? 1.18 : 1.17);
      const chest = smooth(h, 1.19, 1.37);
      const collar = smooth(h, 1.41, 1.515);
      let trunk = mix(mix(hipWidth, waistWidth, lumbar), ribWidth, chest);
      if (h < 1.32) {
        const pelvisWidth = (male ? .154 : .184) * hipWidth;
        const abdomen = (male ? .116 : .105) * waistWidth;
        const ribs = (male ? .160 : .137) * ribWidth;
        const target = mix(mix(pelvisWidth, abdomen, smooth(h,.914,1.185)), ribs,
          smooth(h,1.169,1.367)) + .027 * Math.max(0, girth) * bell(h,1.123,.164);
        const weight = smooth(h,.9,.98) * (1 - smooth(h,1.263,1.32));
        trunk = mix(trunk, target / restWidth(torsoWidths[gender], h), weight);
      }
      // Blend the rib cage into the deltoid before the armpit, so that
      // lowering the arm leaves space between the inner arm and the chest.
      const axilla = smooth(h, 1.215, 1.375);
      const shoulderBand = smooth(a, shoulder * .27, shoulder + .032);
      const sleeve = smooth(a, shoulder - .012, shoulder + .085) * axilla;
      const taper = mix(trunk, neckWidth, collar);
      const ribX = a * taper;
      const clavicleX = a + armShift * shoulderBand + a * (taper - 1) * (1 - shoulderBand);
      const length = Math.max(0, a - shoulder);
      const fingers = Math.max(0, a - wrist);
      const armX = a + armShift + (length - fingers) * (armScale - 1) + fingers * (handScale - 1);
      const underarm = bell(a, shoulder - .012, .051) * bell(h, 1.323, .071);
      const tx = mix(mix(ribX, clavicleX, axilla), armX, sleeve) -
        ((male ? .007 : .010) + .007 * load) * underarm;
      // Translate the socket and the distal arm together. A small crown
      // spans both sides of the shoulder joint in the rest pose.
      const socket = smooth(a, .035, shoulder + .045);
      const crown = bell(a, shoulder + .008, .076) * smooth(h, 1.398, 1.469);
      Y += .011 * bell(a, .055, .065) * smooth(h,1.35,1.49)
        - slope * socket * axilla + (.009 + .005 * delts) * crown;
      const stomach = bell(h, 1.131, .184);
      // Scale depth around a rear pivot. A negative waist setting must
      // never pull the abdominal surface through the lumbar curve.
      const back = smooth(-d, -.058, .092);
      const volume = (male ? .45 : .28) * girth + .083 * v("waist");
      let tz = d * (1.055 + .135 * build + .052 * v("ribs") + stomach * volume) +
        stomach * ((male ? .036 : .011) * girth - (male ? .005 : .024)) -
        back * (.019 * v("back") * bell(h,1.31,.135) + (male ? 0 : .014) * stomach);
      if (!male) {
        // Reduce the stock lumbar arch without moving the thigh sockets.
        tz += back * (.022 * bell(h,1.019,.063) - .025 * bell(h,1.158,.085));
      }
      const pec = bell(h, 1.315, .093) * smooth(d, -.035, .126);
      if (male) {
        tz += pec * (.029 * v("chest") + .005 * v("definition") * smooth(a, .01, .052));
      } else {
        const dome = pec * bell(a, .061, .07);
        tz += dome * (.032 * v("bust") + .008 * v("separation") * (a - .055) / .05);
        Y += dome * .015 * v("lift");
      }
      tz = mix(tz, -.032 + (d + .032) * neckWidth, collar);
      const blend = smooth(h, .89, 1.04);
      X = h >= 1.04 ? tx : mix(X, tx, blend);
      Z = h >= 1.04 ? tz : mix(Z, tz, blend);
      if (a > shoulder - .042 && h > 1.225) {
        const b = (a - shoulder) / (elbow - shoulder);
        const f = (a - elbow) / (wrist - elbow);
        const biceps = 1.15 + .40 * upper;
        const forearm = 1.135 + .30 * lower;
        const joint = 1.19 + .19 * upper + .16 * lower;
        const muscle = mix(mix(1.13 + .36 * delts, biceps, smooth(b,.11,.5)), joint, smooth(b,.56,1));
        const radius = mix(mix(muscle, forearm, smooth(f,0,.33)), handScale, smooth(f,.52,1.01));
        const amount = smooth(a, shoulder - .042, shoulder + .048) * axilla;
        // Leave clearance under the deltoid at the arm's rotation centre.
        const inner = (1 - smooth(h, 1.367, 1.425)) * bell(b,.23,.39);
        Y += amount * ((h - 1.422) * (radius - 1) + .006 * delts * bell(b,.078,.28)
          + ((male ? .009 : .012) + .006 * load) * inner);
        Z = mix(Z, -.029 + (d + .029) * radius, amount);
      }
    }
    if (h > .48 && h < 1.24) {
      // The upper thigh shares its outer and rear arcs with the pelvis.
      // Ease into the inside seam and leave the foot and waist free.
      const band = smooth(h,.50,.935) * (1 - smooth(h,.935,1.18));
      const outer = smooth(a, .02, male ? .148 : .168);
      const rear = smooth(-d, -.015, .078);
      const adductor = smooth(a,0,.037) * bell(a,.038,.045) * bell(h,.787,.148);
      X += outer * (.155 * support * band + load *
        (.005 * bell(h,1.0,.102) - .009 * bell(h,.807,.108))) - .014 * load * adductor;
      Z += support * band * (.42 * d - .023 * rear);
      // Fill the top of the hamstring below the gluteal fold rather
      // than concentrating all of the extra depth at the hip joint.
      Z -= rear * smooth(h,.54,.79) * (1 - smooth(h,1.05,1.24)) *
        (.025 * v("seat") * bell(h,male ? 1.008 : .957,.15)
          + load * (male
            ? .035 * bell(h,1.027,.126) + .018 * bell(h,.89,.086)
            : .016 * bell(h,.919,.137) + .014 * bell(h,.872,.069)));
    }
    const point = [sign * X * scale, Y * scale, Z * scale];
    const blend = skin ? smooth(h, 1.48, 1.535) : 0;
    if (!blend) return point;
    const skull = head(x, y, z);
    return point.map((n, k) => mix(n, skull[k], blend));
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
  // The socket on the narrower rest rig sits medial to the centre of
  // the deltoid weights. Align its pivot without moving the entire arm.
  function upperArm(point) {
    point[0] += Math.sign(point[0]) * scale * ((male ? .003 : .022) + .005 * load);
    point[1] -= scale * ((male ? .006 : .014) + .006 * load);
  }
  return { head, body, upperArm, headScale, bodyScale: 1.05 + .14 * build, normal };
}
