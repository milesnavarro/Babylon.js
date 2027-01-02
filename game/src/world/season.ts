// A seasonal seat is never a local POI. Seat order is stable even after conquest.
export const continents = {
  Hrimholt: ["Whitecairn", "Sealrook", "Frostgate"],
  Kaelthorn: ["Ironhearth", "Greybarrow", "Pinewatch"],
  Eldermere: ["Sunhold", "Rivercrown", "Oakmere"],
  Nerathis: ["Tidehelm", "Gullspire", "Lanternquay"],
  Solvane: ["Dunecrown", "Saltwell", "Amberglass"],
  Varkuun: ["Cinderthrone", "Obsidian Gate", "Emberrook"],
} as const;
type Land = keyof typeof continents;
type Barrier = [Land, Land, "mountains" | "ocean" | "desert" | "snowfields", string];
const borders: Barrier[] = [
  ["Hrimholt", "Kaelthorn", "mountains", "Ironspine Range"],
  ["Hrimholt", "Eldermere", "snowfields", "White March"],
  ["Hrimholt", "Nerathis", "ocean", "Frostwake Sea"],
  ["Kaelthorn", "Eldermere", "mountains", "Greywall"],
  ["Kaelthorn", "Solvane", "desert", "Glassdunes"],
  ["Eldermere", "Solvane", "desert", "Sunscar Waste"],
  ["Eldermere", "Nerathis", "ocean", "Glassmere Sea"],
  ["Eldermere", "Varkuun", "ocean", "Ember Strait"],
  ["Solvane", "Varkuun", "mountains", "Cinderwall"],
  ["Nerathis", "Varkuun", "ocean", "Saltroad Sea"],
];
export function season(count: 4 | 5 | 6) {
  const lands = (Object.keys(continents) as Land[]).filter(
    (n) => count === 6 || (count === 5 ? n !== "Varkuun" : n !== "Kaelthorn" && n !== "Nerathis")
  );
  const edges = borders.filter(([a, b]) => lands.includes(a) && lands.includes(b));
  const seats = lands.flatMap((n) => [...continents[n]]);
  type Holdings = Record<string, string>;
  return {
    lands,
    seats,
    edges,
    rivals: Object.fromEntries(seats.map((s) => [s, s])),
    eligible(day: number, from: Land, to: Land, kingdom: string, held: Holdings) {
      return (
        day >= 15 &&
        edges.some(([a, b]) => (a === from && b === to) || (a === to && b === from)) &&
        !!kingdom &&
        continents[from].every((s) => held[s] === kingdom)
      );
    },
    ended(monthOver: boolean, held: Holdings) {
      return monthOver || (!!held[seats[0]] && seats.every((s) => held[s] === held[seats[0]]));
    },
  };
}
