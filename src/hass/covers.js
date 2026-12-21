// Kinds of cover, from the device class Home Assistant reports (or your own choice per tile: tile.coverType).
export const COVER_KINDS = [
  { id: "shutter", label: "Rolluik" },
  { id: "awning", label: "Luifel" },
  { id: "curtain", label: "Gordijn" },
  { id: "garage", label: "Garagedeur" },
  { id: "gate", label: "Poort" },
  { id: "door", label: "Deur" },
  { id: "window", label: "Raam" },
];
const IDS = new Set(COVER_KINDS.map((k) => k.id));
const FROM_DEVICE_CLASS = { awning: "awning", curtain: "curtain", garage: "garage", gate: "gate", door: "door", window: "window" };

// The kind of a cover. Your own choice first, then the device class; everything else (blind, shade, shutter, damper, none) is a shutter.
export const coverKindOf = (e, coverType) =>
  (IDS.has(coverType) ? coverType : null) ?? FROM_DEVICE_CLASS[e?.attributes?.device_class] ?? "shutter";

