import { continents, season } from "../world/season";
import { random } from "../render/geometry";
const anchors = {
  Hrimholt: [500, 125],
  Kaelthorn: [172, 234],
  Eldermere: [500, 367],
  Nerathis: [828, 234],
  Solvane: [234, 590],
  Varkuun: [766, 590],
};
const color = { mountains: "#efb887", snowfields: "#d1f5ff", ocean: "#5dcce2", desert: "#e8cf67" };
type Land = keyof typeof continents;
const climates = {
  Hrimholt: "Frost coasts · Pine tundra · Seal skerries",
  Kaelthorn: "Iron highlands · Pine ridges · Quarries",
  Eldermere: "Riverlands · Oak forest · Horse meadows",
  Nerathis: "Harbor islands · Tide flats · Flax shores",
  Solvane: "Sun mesas · Salt pans · Oasis wells",
  Varkuun: "Ash plains · Obsidian ridges · Sulfur vents",
};

function coast(n: Land) {
  const [x, y] = anchors[n],
    rng = random(x * y);
  let d = "";
  for (let j = 0; j < 144; j++) {
    const a = (j * Math.PI) / 72;
    const rad = 0.98 + 0.077 * Math.sin(a * 5 + x) + 0.05 * Math.cos(a * 11 + y) + 0.13 * rng();
    d += (j ? " L" : "M") + (Math.cos(a) * 137 * rad).toFixed(1) + " " + (Math.sin(a) * 98 * rad).toFixed(1);
  }
  let crags = "";
  for (let i = 0; i < 15; i++) {
    const a = rng() * 6.28,
      xx = 115 * Math.cos(a),
      yy = 82 * Math.sin(a);
    crags += '<path d="M' + (xx - 7) + " " + yy + 'l7 -11 8 11 -9 -4Z" fill="#573e1f" opacity=".26"/>';
  }
  return (
    '<g transform="translate(' +
    x +
    " " +
    y +
    ')" class="' +
    n +
    '"><path d="' +
    d +
    'Z" fill="var(--land)" stroke="#f0d49c" stroke-width="2"/><path d="' +
    d +
    'Z" fill="url(#wash)" stroke="#382f1f" stroke-width="1.5" transform="scale(.97)"/>' +
    crags +
    "</g>"
  );
}
export function coastlines(model: ReturnType<typeof season>) {
  const routes = model.edges
    .map(([a, b, t, n], i) => {
      const [x, y] = anchors[a],
        [u, v] = anchors[b];
      return (
        '<g stroke="' +
        color[t] +
        '" stroke-width="3" stroke-dasharray="6 5"><path d="M' +
        x +
        " " +
        y +
        "L" +
        u +
        " " +
        v +
        '"/><circle cx="' +
        (u + x) / 2 +
        '" cy="' +
        (v + y) / 2 +
        '" r="14" fill="#102f36" stroke-dasharray="none"/><text x="' +
        (u + x) / 2 +
        '" y="' +
        ((v + y) / 2 + 5) +
        '" fill="#fff0cd" stroke="none" font-size="16" text-anchor="middle">' +
        (i + 1) +
        "</text><title>" +
        n +
        "</title></g>"
      );
    })
    .join("");
  return (
    '<svg aria-hidden="true" viewBox="0 0 1000 720" preserveAspectRatio="none"><defs><radialGradient id="wash"><stop stop-color="#ffe8bc" stop-opacity=".28"/><stop offset=".77" stop-color="#ffe8bc" stop-opacity=".12"/><stop offset="1" stop-color="#5b4323" stop-opacity=".47"/></radialGradient><pattern id="waves" width="52" height="29" patternUnits="userSpaceOnUse"><path d="M2 6q6 -5 12 0t12 0" fill="none" stroke="#c2dae1" opacity=".14"/></pattern></defs><rect width="100%" height="100%" fill="url(#waves)"/>' +
    routes +
    model.lands.map(coast).join("") +
    "</svg>" +
    model.lands
      .map(
        (n) =>
          '<article title="' +
          climates[n] +
          '" style="left:' +
          anchors[n][0] / 10 +
          "%;top:" +
          anchors[n][1] / 7.2 +
          '%"><h3>' +
          n +
          "</h3>" +
          continents[n].map((seat) => "<span>♜ " + seat + "</span>").join("") +
          "</article>"
      )
      .join("")
  );
}
