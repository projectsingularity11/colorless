import type { Scene } from "./state";
export interface Solid {
  x: number;
  z: number;
  w: number;
  d: number;
  kind?: string;
  top?: number;
}
// World models and navigation share these dimensions in metres.
export const bedroomSolids: Solid[] = [
  { kind: "bed", x: -4.5, z: 1.1, w: 2.35, d: 2.9 },
  { kind: "desk", x: -2, z: -4.5, w: 2.8, d: 1.2 },
  { kind: "chair", x: -2, z: -2.65, w: 0.73, d: 0.75 },
  { kind: "cabinet", x: 3.6, z: -3.15, w: 1.1, d: 0.7 },
  { kind: "plant", x: -4.8, z: -1.8, w: 0.65, d: 0.65 },
  { kind: "side table", x: -3.25, z: -1.45, w: 0.54, d: 0.48 },
];
export const gardenSolids: Solid[] = [
  { kind: "tree", x: -3.8, z: -4.3, w: 0.8, d: 0.8 },
  { kind: "table", x: 2.7, z: -1.9, w: 2.1, d: 0.9 },
  { kind: "bench", x: -0.4, z: -3.6, w: 2.7, d: 0.7 },
  { kind: "display", x: 4.7, z: -3.6, w: 1.75, d: 0.25 },
  { kind: "planter", x: -5.6, z: -0.4, w: 0.8, d: 1 },
  { kind: "planter", x: 5.7, z: 1, w: 0.8, d: 1 },
];
export function solidLayout(scene: Scene): Solid[] {
  if (scene === "morning" || scene === "evening") return bedroomSolids;
  if (scene === "hallway")
    return [
      { kind: "lockers", x: -5.85, z: -0.7, w: 0.9, d: 7.6 },
      { kind: "bench", x: 3.9, z: 1.6, w: 2.4, d: 0.65 },
      { kind: "fountain", x: -4.8, z: -1.8, w: 0.65, d: 0.6 },
      { kind: "Poppy", x: 5.7, z: 1.22, w: 1.1, d: 0.6 },
      { kind: "Mina", x: 0.6, z: -1.7, w: 1.3, d: 0.7 },
      { kind: "Blue", x: -3.8, z: 2.6, w: 1.1, d: 0.6 },
    ];
  return [
    ...gardenSolids,
    ...(scene === "tomorrow"
      ? [
          { kind: "Mina", x: -3.8, z: -1.2, w: 1.3, d: 0.7 },
          { kind: "Tory", x: 0.8, z: -2.3, w: 1.3, d: 0.7 },
          { kind: "Iris", x: 4, z: -2.3, w: 1.3, d: 0.7 },
        ]
      : [{ kind: "Tory", x: -0.6, z: -1.7, w: 1.3, d: 0.7 }]),
  ];
}
