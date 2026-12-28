# Kingdom of Aetheria | Windows performance

The packaged game cleared 60 FPS on average at all eleven locations on the GTX 1660 Ti. Both tested profiles had one frame above 16.67 ms. These short runs establish a baseline for the present scene. Longer thermal and traversal testing remains open.

| Profile | Scene averages | Lowest 1% low | Lowest 0.1% low | Worst frame | Over budget | Peak game RAM |
|---|---:|---:|---:|---:|---:|---:|
| Auto, 84% internal | 142.2–189.6 | 81.5 | 31.5 | 50.51 ms at reef | 1 of 15,045 | 1,522 MiB |
| Ultra, 90% internal | 121.6–179.0 | 69.1 | 47.0 | 26.77 ms in hall | 1 of 13,657 | 1,553 MiB |

Both runs used the same Development executable, 1920 × 1080 output, D3D11, TAA, VSync off and frame generation off. Each scene had three seconds of setup and eight seconds of measurement. The app was unfocused. The other editor remained open for Auto and closed during Ultra startup. Different background loads, weather events and short capture windows limit comparisons.

Auto is the default. Ultra was the highest quality tested. Select it under Escape → Quality. The storm had the highest average GPU frame time for each profile. The Auto reef outlier coincided with a game-thread spike and later GPU delay. Its cause remains unresolved.

NVIDIA's half-second device-wide samples peaked at 3,788 MiB for Auto and 2,971 MiB for Ultra including launch. The latter peak came before the editor exited. Samples starting six seconds into the Ultra process peaked at 1,051 MiB. These figures include desktop and other running programs.

- [Auto scene results, CPU and GPU times, frame counts and lows](Final/Benchmark.md)
- [Ultra scene results, CPU and GPU times, frame counts and lows](Ultra/Benchmark.md)
- [Walk verification](Walk.txt)
- [Location and menu gallery](Gallery/index.html)

Raw scene CSVs, GPU samples and images sit alongside each report. Baseline contains the earlier diagnostic build with missing clouds and an obstructed hall camera. Use Final and Ultra for the delivered executable.
