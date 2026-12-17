export const traits = {
  ears: {
    deer: "Deer",
    rabbit: "Rabbit",
    dog: "Dog",
    cat: "Cat",
    horse: "Horse",
  },
  facePaint: {
    fawn: "Fawn",
    cat: "Cat whiskers",
    scar: "Cheek scar",
    brow: "Eyebrow scar",
    kiss: "Kiss print",
    bandage: "Bandage",
    war: "Crimson stripe",
    bindi: "Bindi",
    stars: "Star dust",
    freckles: "Freckles",
  },
  facialHair: {
    thin: "Pencil mustache",
    thick: "Thick mustache",
    handlebar: "Handlebar",
    stubble: "Stubble",
    medium: "Trimmed beard",
    full: "Full beard",
  },
  earrings: {
    stud: "Gold studs",
    hoop: "Small gold hoops",
    large: "Large gold hoops",
  },
};
export const enabled = (v) => !!v && v !== "none";
export function validateTraits(p) {
  for (const [k, choices] of Object.entries(traits))
    if (
      p[k] !== undefined &&
      p[k] !== "none" &&
      (typeof p[k] !== "string" || !Object.hasOwn(choices, p[k]))
    )
      throw Error("Unknown " + k);
  if (
    p.toenails !== undefined &&
    p.toenails !== "none" &&
    (typeof p.toenails !== "string" || !/^#[\da-f]{6}$/i.test(p.toenails))
  )
    throw Error("Invalid nail color");
}
