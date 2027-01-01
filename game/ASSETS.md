# Sunhold Keep asset attribution

All third-party assets below were checked against their published licenses before being added to `game/public/assets`.

## Quaternius (CC0 1.0)

Source packs, converted from FBX to GLB with Blender:

- Medieval Village Pack (December 2020): houses, inn, blacksmith, mill, stable, sawmill, bell tower, market stands, well, fences, and props.
- Ultimate Nature Pack (June 2019): trees, bushes, grass, flowers, plants, and rocks.
- RPG Characters (November 2020): Warrior, Ranger, Monk, and Cleric, including their textures and animation clips.

License: [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).  
Author: Quaternius, https://quaternius.com and https://www.patreon.com/quaternius.

These packs are stylized game models. They replace the earlier primitive character and buildings. They are not photogrammetry scans.

## Poly Haven (CC0)

- `leafy_grass`, `forrest_ground_01`, `brown_mud`, `medieval_blocks_05`, `brown_planks_04`, `clay_roof_tiles`, `cobblestone_floor_001`: 2K diffuse, OpenGL normal, roughness, and ambient occlusion maps where the library provides them. The cobblestone set has no AO map.
- HDRI: `kloppenheim_06`, stored as `sky_2k.hdr`.

License: [CC0](https://polyhaven.com/license).  
Source: https://polyhaven.com

## Original work

- `SunholdCastle.glb` was modeled in Blender for this prototype: keep, gate, curtain walls, towers, battlements, and a hall interior.
- Runtime terrain, roads, lighting, camera, and gameplay code are original to this repository.

## Not used

- Kenney Castle Kit was evaluated and not included. The official download URL did not return a usable archive during this pass, and the kit is a low-poly set.
- Poly Haven tree scans were not used. Those assets are too heavy for the browser target.
