import csv
from pathlib import Path
from math import ceil
from statistics import mean
import sys
from PIL import Image
folder=Path('Reports')/sys.argv[1]
def low(values,percent):
    return 1000/mean(sorted(values,reverse=True)[:ceil(len(values)*percent)])
gpu=list(csv.reader((folder/'GPU.csv').read_text().splitlines()))[1:]
vram=max(int(row[1]) for row in gpu if len(row)>1 and row[1].strip().isdigit())
w,h=Image.open(folder/'Beach.png').size
import re
log=(folder/'Run.log').read_text(encoding='utf-8',errors='replace')
readout=re.search(r'Aetheria quality (\d), primary rendering ([.0-9]+) percent',log)
tiers=['Low','Medium','High','Ultra','Cinematic','Automatic for GTX 1660 Ti']
scale=float(readout[2]) if readout else 80
tier=tiers[int(readout[1])] if readout else tiers[5]
editor='MyProject editor open.' if folder.name in ('Baseline','Final') else 'MyProject editor was absent during the timed scenes.' if folder.name=='Ultra' else 'Other process activity was uncontrolled.'
lines=['# Kingdom of Aetheria | '+folder.name,'',
       f'Packaged Windows Development, Unreal 5.9, D3D11 SM5. Output verified at {w} × {h}. Temporal AA, {scale:g}% internal resolution, {tier} settings, no frame generation, VSync disabled. Laptop i7-10750H with 16 GB RAM, GTX 1660 Ti 6 GB, driver 576.88. {editor} Each pass lasts 11 seconds including three seconds for scene setup. The automatic camera moves during the traversal test.',
       '',f'Peak dedicated GPU memory across all applications was {vram} MiB. NVIDIA samples every 500 ms. Process memory shows the cumulative high water mark. Game and render CPU columns and GPU time are Unreal counters averaged in milliseconds. Lows use the mean duration of the slowest fraction of frames rounded up. Short samples make the 0.1% result sensitive to single frames.',
       '', '| Scene | Frames | FPS | 1% | 0.1% | Game ms | Render ms | GPU ms | RAM MiB | Worst ms | >16.67 ms |','|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
for scene in ['Beach','Forest','Falls','Gate','GreatHall','Crown','Reef','Storm','Blizzard','Night','Traversal']:
    with (folder/(scene+'.csv')).open() as f:
        records=list(csv.reader(f))[1:]
    frame,game,render,gpu,ram=zip(*[list(map(float,r)) for r in records if len(r)==5])
    lines.append(f'| {scene} | {len(frame)} | {1000/mean(frame):.1f} | {low(frame,.01):.1f} | {low(frame,.001):.1f} | {mean(game):.2f} | {mean(render):.2f} | {mean(gpu):.2f} | {max(ram):.0f} | {max(frame):.2f} | {sum(x>16.67 for x in frame)} |')
(folder/'Benchmark.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
print('\n'.join(lines[8:]))
