// Art direction for adult silhouettes. Offsets are in sculpt slider units.
// Always evaluate from the saved physique, so returning to 35 is lossless.
export const bodyAge = { min: 20, reference: 35, max: 65 };

const offsets = {
  //             20   35   50   65
  frame:       [-36,   0,   3, -18],
  delts:       [-28,   0,  -6, -34],
  neck:        [-25,   0,  14,   9],
  arms:        [-22,   0,   3, -18],
  forearms:    [-15,   0,   5,  -8],
  chest:       [-15,   0,  -6, -24],
  ribs:        [-13,   0,  10,  13],
  waist:       [-22,   0,  36,  50],
  thighs:      [-12,   0,   6,  -8],
  calves:      [ -7,   0,   1, -12],
  seat:        [ -6,   0,   2,  -8],
  shoulderSlope: [12,   0,  23,  65],
  midsection:  [-16,   0,  14,  21],
};

export function agedBody(values, sculpt) {
  const age = values.age ?? bodyAge.reference;
  if (age === bodyAge.reference) return { values, sculpt };
  const step = (age - bodyAge.min) / (bodyAge.reference - bodyAge.min);
  const segment = Math.min(2, Math.floor(step));
  const t = step - segment;
  const result = { values: { ...values }, sculpt: { ...sculpt } };
  for (const [key, curve] of Object.entries(offsets)) {
    const target = key === "shoulderSlope" || key === "midsection"
      ? result.values : result.sculpt;
    const change = curve[segment] * (1 - t) + curve[segment + 1] * t;
    const start = target[key] ?? 0;
    // Taper near a slider limit while retaining the artist's edits.
    const room = 100 - Math.sign(change) * start;
    target[key] = start + change * Math.min(1, room / 65);
  }
  return result;
}
