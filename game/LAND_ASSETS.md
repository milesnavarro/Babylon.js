# Locally packaged art

All surface maps are [Poly Haven CC0](https://polyhaven.com/license), no attribution required, 1024×1024, no geometry. Sizes in bytes. See scripts/surfaces.py for source file paths and conversion.

| Map | Author | JPEG | WebP |
|---|---|---:|---:|
| [leafy_grass_diff.webp](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni | 1195394 | 343210 |
| [leafy_grass_nor_gl.webp](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni | 1466049 | 475986 |
| [brown_mud_diff.webp](https://polyhaven.com/a/brown_mud) | Rob Tuytel | 501955 | 231622 |
| [brown_mud_nor_gl.webp](https://polyhaven.com/a/brown_mud) | Rob Tuytel | 1011780 | 299504 |
| [rock_face_03_diff.webp](https://polyhaven.com/a/rock_face_03) | Dario Barresi and Rico Cilliers | 927082 | 251976 |
| [rock_face_03_nor_gl.webp](https://polyhaven.com/a/rock_face_03) | Dario Barresi and Rico Cilliers | 1146788 | 300288 |
| [forrest_ground_01_diff.webp](https://polyhaven.com/a/forrest_ground_01) | Rob Tuytel | 833711 | 311608 |
| [forrest_ground_01_nor_gl.webp](https://polyhaven.com/a/forrest_ground_01) | Rob Tuytel | 1428763 | 454722 |
| [brown_planks_04_diff.webp](https://polyhaven.com/a/brown_planks_04) | Rob Tuytel | 190645 | 123946 |
| [brown_planks_04_nor_gl.webp](https://polyhaven.com/a/brown_planks_04) | Rob Tuytel | 241072 | 184108 |
| [medieval_blocks_05_diff.webp](https://polyhaven.com/a/medieval_blocks_05) | Rob Tuytel | 653290 | 235224 |
| [medieval_blocks_05_nor_gl.webp](https://polyhaven.com/a/medieval_blocks_05) | Rob Tuytel | 1167772 | 345966 |

## Original art

| Asset | Author and source | Raw | Shipped | Triangles | Texture |
|---|---|---:|---:|---:|---|
| Travelling forester | Sunhold project · [Blender model script](scripts/ranger.py) | 168548 B trial export with 28 material primitives | 198032 B | 2908 | Vertex colours |
| Leaf and needle sprays | Sunhold project · [atlas script](scripts/leaves.py) | 2097152 B RGBA | 55566 B | 2 per card | 1024 × 512 |
| Cottage, bridge, ruins and towers | Sunhold project · [building meshes](src/render/places.ts) | Generated | Included in JS | Varies | Planks and blocks above |
| Trees, grass, flowers and outcrops | Sunhold project · [plant meshes](src/render/foliage.ts) | Generated | Included in JS | LOD dependent | Sprays and rock above |

Original project assets have no third-party attribution requirement. The forester trades 29.5 KB for five independently moving primitives. Rebuild from the game directory with Blender 4.3 via `blender -b -t 2 -P scripts/ranger.py`. Run `python scripts/leaves.py` with Pillow. Run `CACHE=/path/to/downloads python scripts/surfaces.py` with numpy and Pillow to refresh CC0 maps. The three unused ground normals are retained as source options. No paid assets. See [ASSETS.md](ASSETS.md) for the separate legacy village.
