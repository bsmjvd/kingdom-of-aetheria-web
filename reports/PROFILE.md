# Beach to Sun Gate · 21 December 2026

The final build stayed within the **16.7 ms** budget for every measured browser animation callback on this route. Physical display drops remain **unverified**. These measurements describe callback pacing in the foreground T3 browser and cannot establish sustained 60 FPS on other devices or during longer play.

| Production build | Clear | Rain |
| --- | ---: | ---: |
| Measured frame intervals | 9,618 | 9,618 |
| p95 / p99 | 7.1 / 7.2 ms | 7.1 / 7.2 ms |
| Longest interval | 7.3 ms | 7.3 ms |
| Intervals over 16.7 ms | 0 | 0 |
| Estimated dropped frames at 144 Hz | 0 | 0 |
| Estimated missed 60 Hz slots | 0 | 0 |
| Navigation to ready, including first draw | 860 ms | 847 ms |
| Peak draw calls during measurement | 48 | 49 |

**Device** — Intel Core i7-10750H, 16 GB RAM, NVIDIA GeForce GTX 1660 Ti 6 GB, Windows 10 Home build 19045, 1920 × 1080 display at 144 Hz. T3 Chromium 152.0.7977.169 used WebGL 2 on the NVIDIA adapter through ANGLE D3D11. Both tests used a 1600 × 900 viewport and drawing buffer, pixel ratio 1 and antialiasing.

**Method** — Each weather mode had a full warm-up walk followed by three 22.26-second walks. The same player climbed all 48 risers and finished beyond the doors on every pass. Nearest-rank percentiles pool the measured `requestAnimationFrame` intervals, rounded to 0.1 ms. Estimated drops sum `max(0, round(interval / refresh period) − 1)`. The API cannot count actual compositor or monitor drops.

**Reproduce** — Run `npm.cmd run build` then `npm.cmd run preview`. Open [clear](http://localhost:4173/?profile=clear) and [rain](http://localhost:4173/?profile=rain) separately in a visible foreground tab. Set the viewport to 1600 × 900, leave each run undisturbed for about 90 seconds and select **Save measurements**. Discard runs flagged as hidden.

The [original clear baseline](baseline.json), captured before adding rain, had eight intervals above budget. The first draw now finishes during loading. [Final clear data](clear.json) and [final rain data](rain.json) include loading, warm-up, per-pass histograms and route checks.
