"""Run from game with Python 3, Pillow and numpy. CACHE can point to original downloads."""
import os, urllib.request, pathlib
import numpy as np
from PIL import Image
cache = pathlib.Path(os.environ.get('CACHE','.cache'))
cache.mkdir(exist_ok=True)
out = pathlib.Path('public/land')
rows=[]
for name,author in zip(['leafy_grass','brown_mud','rock_face_03','forrest_ground_01','brown_planks_04','medieval_blocks_05'],
 ['Charlotte Baglioni','Rob Tuytel','Dario Barresi and Rico Cilliers','Rob Tuytel','Rob Tuytel','Rob Tuytel']):
    for kind in ['diff','nor_gl']:
        filename=f'{name}_{kind}_1k.jpg'
        source=cache/filename
        if not source.exists():
            urllib.request.urlretrieve(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{name}/{filename}',source)
        image=Image.open(source).convert('RGB')
        target=out/f'{name}_{kind}.webp'
        if kind=='diff' and name not in ['brown_planks_04','medieval_blocks_05']:
            # Keep fine detail while letting climate and slope set the palette.
            grey=np.array(image.convert('L'),float)
            grey=np.clip(186+(grey-grey.mean())*1.22,45,255).astype('uint8')
            image=Image.fromarray(grey).convert('RGB')
        image.save(target,quality=82)
        rows.append(f'| [{target.name}](https://polyhaven.com/a/{name}) | {author} | {source.stat().st_size} | {target.stat().st_size} |')
dest=pathlib.Path('LAND_ASSETS.md')
extra=dest.read_text().partition("\n## Original art")[2] if dest.exists() else ""
dest.write_text('# Locally packaged art\n\nAll surface maps are [Poly Haven CC0](https://polyhaven.com/license), no attribution required, 1024×1024, no geometry. Sizes in bytes. See scripts/surfaces.py for source file paths and conversion.\n\n| Map | Author | JPEG | WebP |\n|---|---|---:|---:|\n'+'\n'.join(rows)+'\n'+("\n## Original art"+extra if extra else ""))
