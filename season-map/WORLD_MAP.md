# Sunhold Keep — Seasonal World Map

This document is the design map for a monthly Sunhold Keep server. It is separate from the playable village prototype. Names, shapes, and castle sites are original fantasy geography.

The main map uses **six continents**. Each continent holds **exactly three castle sites**, one per player. A full six-continent server therefore seats **18 players**.

See `world-map.svg` for the top-down drawing and `season-rules.md` for the short season loop.

## Continents

| Continent | Seat | Terrain | Starting resources implied by the land |
| --- | --- | --- | --- |
| **Hrimholt** | North | Frost coasts, pine tundra, seal skerries | Pine timber, fish, furs, ice-cut stone. Grain is scarce. |
| **Kaelthorn** | Northwest | Iron highlands, pine ridges, quarry shelves | Stone, iron, pine timber. Grain is modest. |
| **Eldermere** | Center | Riverlands, oak forest, horse meadows | Grain, oak timber, clay, horses, river fish. |
| **Nerathis** | Northeast | Harbor islands, tide flats, flax shores | Fish, ship-timber, flax and sailcloth, pearls. Inland grain is thin. |
| **Solvane** | Southwest | Sun mesas, salt pans, oasis wells | Cut stone, salt, gold dust, glass-sand. Water and timber are scarce. |
| **Varkuun** | Southeast | Ash plains, obsidian ridges, sulfur vents | Obsidian, iron, sulfur, ash-stone. Timber and water are scarce. |

Eldermere is the temperate heart of the map. **Sunhold** is one of its three castle sites; the keep that names the village prototype sits on this riverland, not as a seventh continent.

### Four- and five-continent maps

Smaller monthly servers drop whole continents. They keep the same three-castle rule.

**Five continents (15 players).** Drop **Varkuun**. The ash hold and its three ocean and mountain borders leave the map. Remaining neighbors still use all four barrier types: snowfields on the White March, mountains on the Ironspine and the Greywall, desert on the Glassdunes and the Sunscar Waste, and ocean on the Frostwake Sea and the Glassmere Sea.

**Four continents (12 players).** Drop **Kaelthorn** and **Nerathis**. Keep Hrimholt, Eldermere, Solvane, and Varkuun. The four remaining borders still use every barrier type:

- Hrimholt — Eldermere: snowfields (White March)
- Eldermere — Solvane: desert (Sunscar Waste)
- Eldermere — Varkuun: ocean (Ember Strait)
- Solvane — Varkuun: mountains (Cinderwall)

A four-continent map that dropped both ocean-facing eastern holds, or both desert-facing southern holds, would lose a barrier type. Those cuts are not used.

## Barrier graph

Continents meet only across a named barrier. Each neighboring pair uses **one primary barrier type**. The six-continent map uses all four types: snowfields, mountains, oceans, and deserts.

| Neighboring continents | Primary barrier | Named crossing |
| --- | --- | --- |
| Hrimholt — Kaelthorn | Mountains | Ironspine Range |
| Hrimholt — Eldermere | Snowfields | White March |
| Hrimholt — Nerathis | Ocean | Frostwake Sea |
| Kaelthorn — Eldermere | Mountains | Greywall |
| Kaelthorn — Solvane | Desert | Glassdunes |
| Eldermere — Solvane | Desert | Sunscar Waste |
| Eldermere — Nerathis | Ocean | Glassmere Sea |
| Eldermere — Varkuun | Ocean | Ember Strait |
| Solvane — Varkuun | Mountains | Cinderwall |
| Nerathis — Varkuun | Ocean | Saltroad Sea |

Continents that do not share a row above are not neighbors. A campaign reaches them by crossing the continents and barriers in between.

```
                         Hrimholt
                    /        |        \
            mountains    snowfields    ocean
                 /           |           \
          Kaelthorn ——mountains—— Eldermere ——ocean—— Nerathis
              |                    |    \                 |
           desert               desert   ocean          ocean
              |                    |        \             |
           Solvane ————————————————+         +—— Varkuun ——+
              \                               /
               \__________ mountains ________/
```

Solvane and Varkuun meet at the Cinderwall. Nerathis and Varkuun meet across the Saltroad Sea. Kaelthorn does not share a border with Varkuun. Hrimholt does not share a border with Solvane or Varkuun.

## Castle sites

Each site is a starting keep for one player. Sites on the same continent begin as rival seats. After conquest they become holdings of one kingdom.

### Hrimholt

| Site | Ground | Local start |
| --- | --- | --- |
| **Whitecairn** | Inland pine rise above the frost line | Timber and furs close at hand; fish a short haul south. |
| **Sealrook** | Skerry harbor on the Frostwake shore | Fish, seal-oil, and ship timber; stone must be hauled inland. |
| **Frostgate** | Pass mouth facing the White March | Stone and a cold road south; grain stores start thin. |

### Kaelthorn

| Site | Ground | Local start |
| --- | --- | --- |
| **Ironhearth** | Iron shelf under the Ironspine | Iron and stone; timber from the ridge pines. |
| **Greybarrow** | Barrow highland facing the Greywall | Stone and a mountain road east; iron a day's haul north. |
| **Pinewatch** | Southern pine watch toward the Glassdunes | Timber and a desert road; water grows scarce as the land falls south. |

### Eldermere

| Site | Ground | Local start |
| --- | --- | --- |
| **Sunhold** | River bend in the oak meadows | Grain, timber, clay, and horses. The namesake keep of the village lands. |
| **Rivercrown** | Twin-river crown north of the meadows | Grain and river fish; clay from the banks. |
| **Oakmere** | Oak mere on the eastern Glassmere shore | Timber and fish; a harbor site once ships are raised. |

### Nerathis

| Site | Ground | Local start |
| --- | --- | --- |
| **Tidehelm** | Western tide-helm facing the Glassmere | Harbor timber and fish; the first ocean yard on this continent. |
| **Gullspire** | Spire isle above the Saltroad | Fish and pearls; stone from the isle cliffs. |
| **Lanternquay** | Lantern quay on the inner harbor | Flax, sailcloth, and trade goods; grain must be bought or shipped. |

### Solvane

| Site | Ground | Local start |
| --- | --- | --- |
| **Dunecrown** | Mesa crown above the Glassdunes | Stone and a desert road north; water from a deep well. |
| **Saltwell** | Salt pan and well south of the Sunscar | Salt and gold dust; timber is imported or hauled from oasis groves. |
| **Amberglass** | Glass-sand waste facing the Cinderwall | Glass-sand and stone; heat training starts as a local craft. |

### Varkuun

| Site | Ground | Local start |
| --- | --- | --- |
| **Cinderthrone** | Ash throne under the Cinderwall | Ash-stone and iron; water from cisterns. |
| **Obsidian Gate** | Obsidian cut facing the Ember Strait | Obsidian and a strait harbor once ships exist. |
| **Emberrook** | Rookery cliff on the Saltroad shore | Iron and sulfur; fish from the black shore. |

## Travel requirements

A kingdom may march inside its own continent on ordinary roads. Crossing into a neighboring continent requires the barrier kit for that border. Armies that lack the kit cannot open the crossing.

**Ocean** (Frostwake Sea, Glassmere Sea, Ember Strait, Saltroad Sea). Ships, and the resources to build them: ship-timber, pitch, sailcloth, and a crew. A harbor site helps, and Nerathis starts closest to that craft. Crossing without ships is not allowed.

**Desert** (Glassdunes, Sunscar Waste). Water stores, mobility (camels or light horse), and soldiers trained to survive heat. Solvane seats learn heat training first; other continents must raise it before a desert march.

**Snowfields** (White March). Cold-travel resources and preparation: furs, sleds or cold-hardy horses, preserved food, and time spent fitting the host for frost. Hrimholt seats begin nearer that kit.

**Mountains** (Ironspine Range, Greywall, Cinderwall). Pack animals, pass gear, rested troops, and control of a named pass. A mountain crossing is slower than a continental road and punishes an unprepared host.

Barrier kits are gathered and trained during the season. They are not granted at the monthly start.

## Vassal rules

A castle that conquers another **merges it into one kingdom**. The conquered player joins as a **vassal state**.

- The fallen keep stays on the map as a vassal seat of the victor.
- The vassal player remains in the monthly server. Logout is allowed. Leaving the server before the monthly reset is not.
- A vassal keeps gathering local materials and may raise troops, and pays tribute in materials and money to the overlord.
- A vassal cannot declare independent war, cannot open a barrier crossing alone, and marches under the overlord's banner.
- A continent is unified when one kingdom holds all three of its castle sites, whether by direct rule or through vassals.
- If the overlord is later conquered, the whole kingdom, vassals included, transfers to the new overlord.
- Vassals of a unified continent join the overlord's cross-barrier campaign.
- Other kingdoms may offer a vassal a deal to betray their overlord. Offers, replies, and ordinary diplomacy travel only as letters carried by pigeon or horse across the map. A vassal switches allegiance only when the accepting reply arrives. Full courier, intercept, and betrayal rules are in `season-rules.md`.

## Monthly server lock

Every month a persistent server opens on this world. A player who joins is **locked to that server for the month**. The player may log out and return. The player cannot switch servers until the next monthly reset.

On join, the player is matched into a **randomized pool** on that world and starts from zero: castle, materials, troops, and money. Terrain still decides which resource nodes sit near the assigned castle site.

Eighteen seats fill a six-continent server. Empty seats, if a server opens short, stay unclaimed keeps until a late joiner takes them under the same lock and the same zero start. Late joiners still cannot leave for another server that month.

## Season clocks

The season uses both clocks the design asked for.

1. **One-month season.** The server opens, runs, and resets on the monthly boundary.
2. **First two weeks, then wider conquest.** Days 1–14 are the continental match. From day 15, a kingdom that has unified its continent may campaign across barriers.

Cross-barrier campaigns open after a continent is unified **and** the first half has ended. A continent that unifies on day 6 spends the rest of the first half stocking ships, water, cold kit, or pass gear. Continents still divided on day 15 keep fighting at home and cannot send a world campaign until they unify.

The season ends when **one kingdom holds every continent**, or when the month ends.

## Win condition

**One country conquers the whole world.**

That country holds every castle site on every continent in play, directly or through vassals. On the main map that is all six continents and all 18 sites. If the month ends before any kingdom holds the whole world, the season closes with no world conqueror. The next month opens a new server, a new random pool, and a fresh start from zero.
