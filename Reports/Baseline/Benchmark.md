# Kingdom of Aetheria | Baseline

Packaged Windows Development, Unreal 5.9, D3D11 SM5. Output verified at 1920 × 1080. Temporal AA, automatic GTX 1660 Ti settings, no frame generation, VSync disabled. Laptop i7-10750H with 16 GB RAM, GTX 1660 Ti 6 GB, driver 576.88. MyProject editor open. Each pass lasts 11 seconds including three seconds for scene setup. The automatic camera moves during the traversal test.

Peak dedicated GPU memory across all applications was 3715 MiB. NVIDIA samples every 500 ms. Process memory shows the cumulative high water mark. Game and render CPU columns and GPU time are Unreal counters averaged in milliseconds. Lows use the mean duration of the slowest fraction of frames rounded up. Short samples make the 0.1% result sensitive to single frames.

| Scene | Frames | FPS | 1% | 0.1% | Game ms | Render ms | GPU ms | RAM MiB | Worst ms | >16.67 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Beach | 1329 | 166.0 | 104.8 | 90.2 | 1.93 | 6.01 | 6.02 | 1486 | 11.36 | 0 |
| Forest | 1488 | 185.9 | 122.1 | 114.7 | 1.90 | 5.37 | 5.38 | 1492 | 8.75 | 0 |
| Falls | 1570 | 196.1 | 134.4 | 124.2 | 1.75 | 5.09 | 5.10 | 1493 | 8.43 | 0 |
| Gate | 1560 | 194.8 | 118.8 | 97.4 | 1.79 | 5.12 | 5.13 | 1494 | 10.85 | 0 |
| GreatHall | 1546 | 193.0 | 133.0 | 127.3 | 1.87 | 5.17 | 5.18 | 1494 | 7.93 | 0 |
| Crown | 1537 | 192.0 | 124.7 | 101.5 | 1.92 | 5.20 | 5.21 | 1494 | 9.92 | 0 |
| Reef | 1643 | 205.3 | 138.1 | 128.6 | 1.58 | 4.86 | 4.87 | 1494 | 7.89 | 0 |
| Storm | 1484 | 185.4 | 121.0 | 117.5 | 1.57 | 5.37 | 5.39 | 1496 | 8.55 | 0 |
| Blizzard | 1450 | 181.1 | 122.5 | 114.5 | 1.94 | 5.52 | 5.52 | 1506 | 9.04 | 0 |
| Night | 1472 | 183.8 | 126.7 | 117.1 | 1.86 | 5.43 | 5.44 | 1506 | 8.75 | 0 |
| Traversal | 1519 | 189.7 | 136.0 | 128.2 | 2.10 | 5.26 | 5.27 | 1507 | 7.95 | 0 |
