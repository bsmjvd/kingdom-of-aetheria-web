from pathlib import Path
import subprocess
for asset in ('rock_face_03','stone_wall_02','coast_sand_rocks_02','aerial_grass_rock'):
    for kind in ('diff','nor_dx','rough'):
        res='4k' if kind=='diff' else '2k'
        filename=f'{asset}_{kind}_{res}.jpg'
        url=f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/{res}/{asset}/{filename}'
        dest=Path('Art')/filename
        if not dest.exists():
            subprocess.run(['curl.exe','-fsSL','--retry','2','-o',str(dest),url],check=True)
        print(filename,dest.stat().st_size,flush=True)
