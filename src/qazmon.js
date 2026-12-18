import { agedBody } from "./body-age.js";
import { frame } from "./sculpt.js";
import { sculptSettings } from "./physiques.js";
import { Matrix3, Vector3 } from "three";
import { bounds, bell } from "./fit.js";

function smooth(x, start, end) {
  const t = Math.max(0, Math.min(1, (x - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// Rest half-widths of the two library meshes, in shoulder-normalised mm.
// Samples run from 0.84 to 1.36 in 0.02 steps. Cubic interpolation avoids
// reproducing an exaggerated waist when multiplying the original taper.
const torsoWidths = {
  Female: [179,182,183,184,184,182,179,175,169,163,157,151,141,131,123,114,106,102,102,104,110,115,121,129,131,133,140],
  Male: [153,154,155,155,154,154,152,150,148,144,140,136,132,128,124,122,118,113,113,116,121,128,136,145,155,164,179],
};

// Posterior silhouette in the same frame, every 20 mm from 0.56 to 1.26.
// Compensate for the short, steep fold in the two source meshes.
const rearDepth = {
  Male: [78,73,69,67,63,61,63,65,68,70,72,74,77,79,80,82,82,81,80,82,87,90,92,93,90,85,80,72,66,62,60,57,58,60,64,69],
  Female: [73,70,69,68,67,69,72,75,77,79,82,85,87,89,91,91,91,90,91,98,103,107,109,107,102,91,75,59,49,40,32,29,31,35,41,49],
};

function restRadius(samples, height, start) {
  const x = Math.max(1, Math.min(samples.length - 2.00001, (height - start) / .02));
  const i = Math.floor(x), t = x - i;
  const a = samples[i - 1], b = samples[i], c = samples[i + 1], d = samples[i + 2];
  return .001 * (b + .5 * t * (c - a + t * (2*a - 5*b + 4*c - d + t * (3*(b-c) + d-a))));
}

// Uniform cubic B-spline, with control points every 10 cm starting at .5.
// Shared derivatives keep the seat and thigh tangent as either one grows.
function contour(points, h) {
  const u = h * 10 - 5, i = Math.floor(u), t = u - i;
  const s = 1 - t;
  return (s**3 * points[i-1] + (4 - 6*t*t + 3*t**3) * points[i]
    + (4 - 6*s*s + 3*s**3) * points[i+1] + t**3 * points[i+2]) / 6;
}

// A soft lower bound keeps both controls responsive at the crossover.
function atLeast(value, floor, ease) {
  return (value + floor + Math.hypot(value - floor, ease)) * .5;
}

// Limb anchors come from the bind pose, independent of hair and head size.
export function qazmonProportions(model, values = {}, gender = "Male", settings) {
  const rig = frame(model);
  const cap = bounds(model, /_HairBack_/);
  const iris = bounds(model, /_EyeIris_/);
  return qazmonField({ rig, cap, iris }, values, gender, settings);
}

// A preview can reuse its rest landmarks while dragging a slider.
export function qazmonField({ rig, cap, iris }, saved, gender, settings) {
  const { values, sculpt: shape } = agedBody(saved, sculptSettings(gender, settings).values);
  const shoulderRoundness = (values.shoulderRoundness ?? 0) / 100;
  const pectoralFlow = (values.pectoralFlow ?? 0) / 100;
  const shoulderFlow = (values.shoulderFlow ?? 0) / 100;
  const thighFlow = (values.thighFlow ?? 0) / 100;
  const balance = (values.profileBalance ?? 0) / 100;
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
  const heavy = Math.max(0, girth);
  const bearing = Math.max(0, heavy - pelvis) * heavy;
  const chestHeight = (values.chestHeight ?? 0) / 100;
  const hipContour = (values.hipContour ?? 0) / 100;
  const chestMask = (a,h,d) => smooth(d,.001,.077) * (1 - smooth(a,.096,.18)) *
    smooth(h,1.10,1.253) * (1 - smooth(h,1.277,1.466));
  const thorax = (values.thoraxDepth ?? 0) / 100;
  const lumbarFill = (values.lumbarFill ?? 0) / 100;
  const seatHeight = (values.seatHeight ?? 0) / 100;
  const incline = (values.shoulderSlope ?? 0) / 100;
  const slope = .026 + .018 * incline;
  const stance = 1.02 + .185 * pelvis + .075 * thigh + .04 * calf + .134 * bearing;
  const spread = limit(.69 * v("frame") + .64 * wide + .18 * v("delts"));
  const upper = limit(.74 * v("arms") + .36 * wide + .15 * v("delts"));
  const lower = limit(.58 * v("forearms") + .43 * upper + .25 * wide);
  const width = .051 * spread + .021 * build + .014 * load;
  // Opposing frame and abdomen settings still need room for the arm.
  const clearance = atLeast(.032 * build + .028 * girth + .022 * upper - .012,
    .056 * heavy + .009 * upper - .020, .011);
  const armShift = (male ? .003 : .019) + atLeast(width, clearance, .014);
  const delts = limit(.58 * v("delts") + .36 * upper + .22 * wide);
  const handScale = 1.16 + .22 * palm + .085 * lower;
  const armScale = (male ? 1.04 : 1.115) + .155 * reach;
  const pelvisDrop = (male ? .083 : .063) - .076 * long - .018 * load;
  const frameWidth = (male ? 1.065 : .856) + .185 * pelvis + .065 * thigh + (male ? .095 : .02) * girth;
  const core = (male ? 1.06 : 1.20) + .24 * build + (male ? .58 : .39) * girth + .095 * v("waist");
  const waistWidth = atLeast(core, (male ? .79 : .99) * frameWidth, .065);
  const hipWidth = atLeast(frameWidth,
    (.955 * ((male ? .116 : .105) * waistWidth + .024 * heavy) - .078 * support) /
      (male ? .154 : .184), .046);
  const ribWidth = (male ? 1.005 : 1.13) + .22 * build + (male ? .20 : .11) * girth +
    .07 * v("ribs") + .044 * v("back") + .04 * v("chest");
  const neckWidth = 1.04 + .24 * v("neck") + .095 * build;

  // Depth from the knee through the hamstrings, seat and lower back.
  // Limit flattening when a large thigh meets a low seat setting.
  const quad = (male ? 1.085 : .978) + .215 * thigh + .085 * load + .142 * bearing;
  const ham = .077 * quad + .012 * support;
  const seat = atLeast((male ? .111 : .121) + .016 * pelvis + .034 * load +
    .065 * support + .026 * v("seat"), ham + .026, .012);
  const lumbar = (male ? .061 : .072) + .013 * build + .012 * heavy + .011 * v("back");
  const profile = [
    .088, .069 * quad, ham * .84, ham * 1.17,
    .69 * ham + .465 * seat, 1.087 * seat,
    .54 * seat + .51 * lumbar, lumbar * .89, .089, .11,
  ];

  function shoulderRelief(a,h,depth,span) {
    const cap = bell(a, shoulder, .058) - .38 * bell(a, shoulder * .55, .045);
    return depth * smooth(h,1.31,1.415) * .022 * cap +
      .011 * thorax * bell(a, shoulder, .069) * bell(h, 1.355, .064)
      * smooth(h,1.14,1.28) * (1 - smooth(h,1.40,1.48)) * span;
  }
  const socketSpan = 1 - smooth(shoulder, shoulder - .065, shoulder + .145);
  const socketRise = shoulderRelief(shoulder,1.428,thorax * socketSpan,socketSpan);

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
      const knee = 1.074 + .236 * legWidth + .084 * load + .060 * bearing;
      const shin = (male ? 1.04 : 1.14) + .235 * calf + .095 * load + .043 * bearing;
      const boot = 1.18 + .16 * shoe;
      const cuff = 1.105 + .18 * legWidth + .09 * shoe + .09 * load;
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
      const waistBlend = smooth(h, male ? .925 : .958, male ? 1.18 : 1.17);
      const chest = smooth(h, 1.19, 1.37);
      const collar = smooth(h, 1.41, 1.515);
      let trunk = mix(mix(hipWidth, waistWidth, waistBlend), ribWidth, chest);
      if (h < 1.32) {
        const pelvisWidth = (male ? .154 : .184) * hipWidth;
        const abdomen = (male ? .116 : .105) * waistWidth;
        const ribs = (male ? .160 : .137) * ribWidth;
        const target = mix(mix(pelvisWidth, abdomen, smooth(h,.914,1.185)), ribs,
          smooth(h,1.169,1.367)) + .027 * heavy * bell(h,1.123,.164);
        const weight = smooth(h,.9,.98) * (1 - smooth(h,1.263,1.32));
        trunk = mix(trunk, target / restRadius(torsoWidths[gender], h, .84), weight);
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
      const underarm = smooth(a,0,.068) * bell(a, shoulder - .012, .051) * bell(h, 1.323, .071);
      const tx = mix(mix(ribX, clavicleX, axilla), armX, sleeve) -
        ((male ? .007 : .010) + .007 * load) * underarm;
      // Translate the socket and the distal arm together. A small crown
      // spans both sides of the shoulder joint in the rest pose.
      const socket = smooth(a, .035, shoulder + .045);
      const crown = bell(a, shoulder + .030, .102) * smooth(h, 1.394, 1.467);
      Y += .012 * bell(a, .057, .078) * smooth(h,1.35,1.49)
        - slope * socket * axilla + (.020 + .004 * delts) * crown;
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
        const biceps = 1.18 + .33 * upper;
        const forearm = 1.105 + .265 * lower;
        const joint = 1.18 + .19 * upper + .13 * lower;
        const muscle = mix(mix(1.115 + .265 * delts, biceps, smooth(b,.11,.5)), joint, smooth(b,.56,1));
        const radius = mix(mix(muscle, forearm, smooth(f,0,.33)), handScale, smooth(f,.52,1.01));
        const amount = smooth(a, shoulder - .042, shoulder + .048) * axilla;
        // Leave clearance under the deltoid at the arm's rotation centre.
        const inner = (1 - smooth(h, 1.367, 1.425)) * bell(b,.23,.39);
        Y += amount * ((h - 1.422) * (radius - 1) + .003 * delts * bell(b,.105,.32)
          - .003 * bell(b,.315,.099) * smooth(h,1.42,1.46)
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
      if (rear && h > .60) {
        // The minimum at the fold falls between the 20 mm samples.
        const depth = restRadius(rearDepth[gender], h, .56)
          - .0016 * bell(h, male ? .929 : .914, .009);
        const blend = smooth(h,.60,.78) * (1 - smooth(h,1.10,1.24));
        Z = mix(Z, d * contour(profile,h) / depth, .91 * rear * blend);
      }
    }
    // In profile the shoulder blades sit behind the ribs. Distribute
    // depth asymmetrically and let it taper into the neck and deltoid.
    if (thorax && h > 1.14 && h < 1.51 && a < shoulder + .145) {
      const chest = smooth(h,1.17,1.415) * (1 - smooth(h,1.465,1.51));
      const span = 1 - smooth(a, shoulder - .065, shoulder + .145);
      const depth = thorax * chest * span;
      Z += depth * (.016 * smooth(d,-.04,.075) - .045 * smooth(-d,-.022,.095));
      // Round the cap while retaining the hollow beside the clavicle.
      Y += shoulderRelief(a,h,depth,span);
    }
    // Carry the lower chest and its crease together, fading out before
    // the arm socket. The opposite side of the rib cage stays fixed.
    if (chestHeight && h > 1.10 && h < 1.466) {
      const rise = chestHeight * chestMask(a,h,d);
      Y += (.048 + .010 * smooth(a,.06,.12)) * rise;
      Z += rise * (.003 * bell(h,1.295,.055) - .003 * bell(h,1.231,.04));
    }
    // Move the rear contour independently of the abdominal wall.
    // Scale around the midline so narrow builds retain positive depth.
    if (lumbarFill && h > .96 && h < 1.40) {
      const waist = smooth(h,.96,1.195) * (1 - smooth(h,1.195,1.40));
      Z += Z * .31 * lumbarFill * waist * smooth(-Z,0,.048);
    }
    if (seatHeight && h > .58 && h < 1.23) {
      const band = smooth(h,.58,.77) * (1 - smooth(h,1.09,1.23));
      const shift = .125 * bell(h,1.052,.058) - .27 * bell(h,.914,.072)
        - .163 * bell(h,.79,.095);
      Z += Z * seatHeight * band * shift * smooth(-Z,0,.055);
    }
    if (hipContour && h > .60 && h < 1.21) {
      // Carry width up to the iliac crest and soften the flare at the
      // top of the leg. The inner leg follows a separate, shorter arc.
      const band = hipContour * smooth(h,.60,.77) * (1 - smooth(h,1.10,1.21));
      const outer = smooth(a,.049,.147);
      // A narrow thigh has less room to expand the gap before the
      // lateral falloff folds back. Reduce only the outward travel.
      const inner = a * (1 - smooth(a,.019,.066)) * (hipContour < 0 ? .50 : 1);
      X += band * (outer * (.009 * bell(h,1.067,.07) - .009 * bell(h,.911,.10))
        - .52 * inner * bell(h,.877,.122));
      // Round the posterior plane above the hamstring and relax it
      // below. Stagger the transition between the middle and outer leg.
      const arc = h - .025 * outer;
      const rear = smooth(-d,.005,.075) * bell(a,.067,.067);
      Z += band * rear * (.008 * bell(arc,.917,.036) - .007 * bell(arc,.991,.048));
      Y -= band * .014 * (1 - smooth(a,.02,.114)) * bell(h,.943,.088);
    }
    if (balance && h > 1.22 && h < 1.535) {
      // Round the inner edge of the shoulder and carry the lower arc
      // of the arm across the elbow, without moving the wrist.
      const band = balance * smooth(h,1.22,1.31) * (1 - smooth(h,1.49,1.535));
      const cap = bell(a,shoulder + .088,.064) * smooth(h,1.42,1.482);
      const crease = bell(a,shoulder - .018,.037) * bell(h,1.343,.043);
      const joint = bell(a,elbow - .033,.036) * (1 - smooth(h,1.38,1.428));
      Y += band * (.017 * crease - .011 * cap - .011 * joint);
    }
    // Balance the trunk over the ankle. Fill behind the knee, carry
    // the calf higher and bring the upper thigh back underneath the hip.
    // Translation along Z leaves the frontal widths unchanged.
    if (balance && h > .12 && h < 1.48) {
      const calf = smooth(h,.12,.25) * (1 - smooth(h,.60,.74));
      const rear = smooth(-d,.005,.075);
      const shin = .006 * bell(h,.37,.13) - .003 * bell(h,.53,.056);
      const hollow = .015 * rear * bell(h,.533,.061);
      const hip = smooth(h,.68,.82) * (1 - smooth(h,1.25,1.48));
      const thigh = .007 * bell(h,.852,.072) * (1 - .58 * rear);
      const trunk = .007 * bell(h,1.057,.115) + .003 * bell(h,1.299,.105);
      const fold = .010 * rear * bell(h,.957,.033);
      X += balance * a * (.028 * bell(h,1.090,.068) - .014 * bell(h,1.22,.045)) *
        smooth(h,.85,1.0) * (1 - smooth(h,1.24,1.31));
      Z += balance * (calf * (shin - hollow) + hip * (trunk + fold - thigh));
    }
    // Ease the upper deltoid into the arm. Keep the sleeve tangent
    // continuous over the socket, including when the arm rotates down.
    if (shoulderRoundness && h > 1.394 && h < 1.515 && a < shoulder + .19) {
      const u = a - shoulder;
      const band = shoulderRoundness * smooth(a,.03,.056) * (1 - smooth(u,.143,.19))
        * (1 - smooth(h,1.50,1.515));
      const cap = -.004 * bell(a,.062,.015) - .0016 * bell(u,-.056,.027)
        + .0015 * bell(u,-.01,.024) - .0014 * bell(u,.028,.026)
        + .0007 * bell(u,.06,.016) - .0009 * bell(u,.09,.023) + .002 * bell(u,.13,.027);
      Y += band * cap * smooth(h,1.428,1.456);
      const shell = band * bell(u,.031,.064) * bell(h,1.432,.032);
      Z += shell * .007 * smooth(d,-.019,.022) * smooth(h,1.394,1.414);
    }
    // Carry the upper chest out to the anterior deltoid. The lower
    // edge turns up at the axilla before the shoulder cap takes over.
    // Work in depth across the chest to leave the scapula in place.
    if (pectoralFlow && h > 1.18 && h < 1.49 && a < .27 && d > -.015) {
      const band = pectoralFlow * smooth(h,1.18,1.26) * (1 - smooth(h,1.435,1.49))
        * smooth(a,.014,.078) * (1 - smooth(a,.212,.27)) * smooth(d,-.015,.035);
      const arch = h - .66 * (a - .13);
      const bridge = bell(arch,1.365,.044) * bell(a,.142,.054);
      const fold = bell(arch,1.322,.024) * bell(a,.131,.044);
      const shoulder = bell(h,1.414,.036) * bell(a,.19,.045);
      Z += band * (.009 * bridge - .0025 * fold + .004 * shoulder);
    }
    if (pectoralFlow && h > 1.26 && h < 1.415 && a < .27) {
      // The short inner seam turns into the underside of the arm.
      // Ease its two corners without translating the joint centre.
      const band = pectoralFlow * smooth(h,1.26,1.315) * (1 - smooth(h,1.39,1.415))
        * smooth(a,.14,.157) * (1 - smooth(a,.233,.27)) * smooth(d,-.055,-.025);
      const inner = bell(a,.161,.015) * bell(h,1.339,.02);
      const rim = bell(a,.188,.009) * bell(h,1.365,.018);
      const tip = bell(a,.203,.012) * bell(h,1.375,.017);
      const arm = bell(a,.239,.023) * bell(h,1.377,.022);
      Y += band * (.0007 * inner + .0015 * rim - .0012 * tip + .00065 * arm);
      X -= band * .00028 * inner;
    }
    if (shoulderFlow && h > 1.17 && h < 1.52 && a < elbow) {
      // Bridge the trapezius, scapula and rear deltoid. Relieve the
      // central ridge without pushing the entire rib cage backwards.
      const band = shoulderFlow * smooth(h,1.17,1.29) * (1 - smooth(h,1.47,1.52))
        * (1 - smooth(a,shoulder + .14,elbow));
      const rear = smooth(-d,.018,.069);
      const blade = bell(a,.084 + .35 * (h - 1.345),.047) * bell(h,1.36,.091);
      const spine = bell(a,0,.052) * bell(h,1.34,.138);
      const cap = bell(a,shoulder + .031,.062) * bell(h,1.422,.063);
      Z += band * rear * (.006 * spine - .011 * blade - .009 * cap);
      const ridge = .0034 * bell(a,.117,.045) - .0015 * bell(a,shoulder + .05,.026)
        + .004 * bell(a,shoulder + .108,.037);
      const under = .005 * bell(a,shoulder + .083,.056)
        + .0028 * bell(a,shoulder - .012,.022) - .0039 * bell(a,shoulder + .021,.016);
      Y += band * (ridge * smooth(h,1.425,1.46)
        + under * bell(h,1.371,.04) * smooth(a,.082,.14));
    }
    if (thighFlow && h > .66 && h < 1.12) {
      // A longer, offset arc across the hamstrings softens the rapid
      // change of depth at the lower end of the pelvis. Keep the front
      // and the leg pivots clear of the adjustment.
      const band = thighFlow * smooth(h,.66,.77) * (1 - smooth(h,1.035,1.12));
      const rear = smooth(-d,.015,.07);
      const arc = h - .016 * smooth(a,.04,.14);
      Z += band * rear * (-.002 * bell(arc,1.032,.04) + .008 * bell(arc,.978,.032)
        - .011 * bell(arc,.914,.046) + .004 * bell(arc,.812,.082));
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
    if (warp === body && detail && chestHeight > 0) {
      // Relax the stock hard crease in the lifted portion of the chest.
      const w = chestHeight * chestMask(Math.abs(x)/scale,y/scale,z/scale);
      const soft = w * (1 - smooth(Math.abs(x)/scale,.112,.154));
      const side = smooth(Math.abs(x)/scale,.07,.155);
      n.x = mix(n.x, (2 + 3 * side) * x/scale, .86 * soft);
      n.y = mix(n.y, .16 * (y/scale - 1.295) / .062, .90 * soft);
      n.z = mix(n.z, 1 - .26 * side, .86 * soft);
    }
    if (warp === body && detail && pectoralFlow > 0) {
      // Fade the stock rectangular highlight into a swept plane. Leave
      // normals on the back of the arm and at the shoulder ridge intact.
      const a = Math.abs(x) / scale, h = y / scale, d = z / scale;
      const w = smooth(pectoralFlow,0,.92) * smooth(d,-.012,.024) * smooth(h,1.15,1.215)
        * (1 - smooth(h,1.395,1.46)) * (1 - smooth(a,.165,.22));
      const edge = h - 1.279 - .076 * smooth(a,.075,.165);
      const lateral = smooth(a,.062,.157);
      n.x = mix(n.x, Math.sign(x) * (.17 * smooth(a,0,.068) + .43 * lateral), w);
      n.y = mix(n.y, .16 * Math.tanh((edge - .023) / .037), w);
      n.z = mix(n.z, 1 - .22 * lateral, w);
    }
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
    point[0] += Math.sign(point[0]) * scale * ((male ? .009 : .029) + .008 * load + .006 * Math.max(0, incline));
    point[1] -= scale * ((male ? .014 : .023) + .009 * load + .008 * Math.max(0, incline)
      + socketRise);
  }
  return { head, body, upperArm, headScale, bodyScale: 1.05 + .14 * build, normal };
}
