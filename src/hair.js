import groups from "./hairstyles.json" with { type: "json" };

// IDs stay valid for projects and agents. Collapse only verified copies.
const index = new Map();
for (const [slot, styles] of Object.entries(groups)) {
  for (const [group, entries] of Object.entries(styles)) {
    for (const [label, ids] of Object.entries(entries)) {
      const item = { slot, group, label, ids, order: index.size };
      for (const id of ids) index.set(id, item);
    }
  }
}
export function hairStyle(row) {
  return (
    index.get(row.id) ?? {
      slot: row.slot,
      label: row.label,
      group: "Other",
      ids: [row.id],
      order: Infinity,
    }
  );
}
export function hairRack(rows, selected) {
  const found = new Map();
  for (const row of rows) {
    const info = hairStyle(row);
    const key = info.ids[0];
    if (!found.has(key) || row.id === selected)
      found.set(key, { ...row, ...info });
  }
  return [...found.values()].sort((a, b) => a.order - b.order);
}
const palette = [
  "Black",
  "Cool Gray",
  "Neutral Gray",
  "Warm Gray",
  "White",
  "Dark Brown",
  "Medium Brown",
  "Light Brown",
  "Blond",
  "Light Orange",
  "Berry",
  "Cool Red",
  "Red",
  "Peach",
  "Pink",
  "Orange",
  "Bright Yellow",
  "Yellow",
  "Yellow Green",
  "Lime",
  "Green",
  "Aqua",
  "Light Blue",
  "Blue",
  "Royal Blue",
  "Bluish Purple",
  "Purple",
  "Dark Purple",
  "Magenta",
];
export function hairColors(colors) {
  const rank = (x) =>
    palette.indexOf(x.label) === -1 ? Infinity : palette.indexOf(x.label);
  return [...colors].sort((a, b) => rank(a) - rank(b));
}
