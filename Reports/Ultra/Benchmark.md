# Kingdom of Aetheria | Ultra

Packaged Windows Development, Unreal 5.9, D3D11 SM5. Output verified at 1920 × 1080. Temporal AA, 90% internal resolution, Ultra settings, no frame generation, VSync disabled. Laptop i7-10750H with 16 GB RAM, GTX 1660 Ti 6 GB, driver 576.88. MyProject editor was absent during the timed scenes. Each pass lasts 11 seconds including three seconds for scene setup. The automatic camera moves during the traversal test.

Peak dedicated GPU memory across all applications was 2971 MiB. NVIDIA samples every 500 ms. Process memory shows the cumulative high water mark. Game and render CPU columns and GPU time are Unreal counters averaged in milliseconds. Lows use the mean duration of the slowest fraction of frames rounded up. Short samples make the 0.1% result sensitive to single frames.

| Scene | Frames | FPS | 1% | 0.1% | Game ms | Render ms | GPU ms | RAM MiB | Worst ms | >16.67 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Beach | 1119 | 139.7 | 109.1 | 105.5 | 1.27 | 6.95 | 7.16 | 1553 | 9.50 | 0 |
| Forest | 1393 | 174.0 | 127.1 | 110.6 | 1.30 | 5.64 | 5.75 | 1553 | 9.43 | 0 |
| Falls | 1324 | 165.4 | 127.1 | 121.0 | 1.25 | 5.91 | 6.05 | 1553 | 8.34 | 0 |
| Gate | 1161 | 145.0 | 106.7 | 93.7 | 1.32 | 6.73 | 6.90 | 1553 | 11.29 | 0 |
| GreatHall | 1140 | 142.4 | 69.1 | 47.0 | 1.79 | 6.98 | 7.03 | 1553 | 26.77 | 1 |
| Crown | 1248 | 155.9 | 96.4 | 88.9 | 1.29 | 6.32 | 6.41 | 1553 | 11.51 | 0 |
| Reef | 1243 | 155.3 | 114.5 | 104.8 | 1.26 | 6.33 | 6.44 | 1553 | 9.55 | 0 |
| Storm | 974 | 121.6 | 97.2 | 95.3 | 1.30 | 8.01 | 8.22 | 1553 | 10.49 | 0 |
| Blizzard | 1434 | 179.0 | 123.6 | 112.4 | 1.27 | 5.51 | 5.58 | 1553 | 8.99 | 0 |
| Night | 1393 | 174.0 | 129.5 | 123.0 | 1.24 | 5.67 | 5.75 | 1553 | 8.16 | 0 |
| Traversal | 1228 | 153.4 | 111.5 | 104.4 | 1.36 | 6.43 | 6.52 | 1553 | 9.68 | 0 |
