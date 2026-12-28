# Kingdom of Aetheria | Final

Packaged Windows Development, Unreal 5.9, D3D11 SM5. Output verified at 1920 × 1080. Temporal AA, 84% internal resolution, Automatic for GTX 1660 Ti settings, no frame generation, VSync disabled. Laptop i7-10750H with 16 GB RAM, GTX 1660 Ti 6 GB, driver 576.88. MyProject editor open. Each pass lasts 11 seconds including three seconds for scene setup. The automatic camera moves during the traversal test.

Peak dedicated GPU memory across all applications was 3788 MiB. NVIDIA samples every 500 ms. Process memory shows the cumulative high water mark. Game and render CPU columns and GPU time are Unreal counters averaged in milliseconds. Lows use the mean duration of the slowest fraction of frames rounded up. Short samples make the 0.1% result sensitive to single frames.

| Scene | Frames | FPS | 1% | 0.1% | Game ms | Render ms | GPU ms | RAM MiB | Worst ms | >16.67 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Beach | 1292 | 161.3 | 97.1 | 84.7 | 1.39 | 6.10 | 6.20 | 1522 | 12.03 | 0 |
| Forest | 1518 | 189.6 | 128.5 | 121.3 | 1.44 | 5.22 | 5.27 | 1522 | 8.26 | 0 |
| Falls | 1219 | 152.4 | 89.9 | 81.4 | 1.96 | 6.54 | 6.56 | 1522 | 12.53 | 0 |
| Gate | 1350 | 168.6 | 116.4 | 108.5 | 1.30 | 5.81 | 5.93 | 1522 | 9.33 | 0 |
| GreatHall | 1515 | 189.2 | 133.7 | 126.3 | 1.41 | 5.24 | 5.29 | 1522 | 7.95 | 0 |
| Crown | 1401 | 175.1 | 124.8 | 115.5 | 1.33 | 5.64 | 5.71 | 1522 | 8.72 | 0 |
| Reef | 1422 | 177.6 | 81.5 | 31.5 | 1.40 | 5.54 | 5.63 | 1522 | 50.51 | 1 |
| Storm | 1139 | 142.2 | 90.2 | 85.3 | 1.42 | 6.84 | 7.03 | 1522 | 12.00 | 0 |
| Blizzard | 1417 | 177.0 | 99.0 | 82.3 | 1.75 | 5.63 | 5.65 | 1522 | 12.29 | 0 |
| Night | 1451 | 181.3 | 102.1 | 78.5 | 1.53 | 5.49 | 5.52 | 1522 | 13.92 | 0 |
| Traversal | 1321 | 165.0 | 102.4 | 94.0 | 1.56 | 6.00 | 6.06 | 1522 | 10.66 | 0 |
