# Assets and source credits

The project uses the supplied coastal fantasy WebP as a composition and lighting reference. The reference file is neither shipped nor sampled by the game.

## Roamwright

[Roamwright 0.322.0](https://github.com/enestaylan/roamwright/tree/0b5f96cf5456a32834e27b37b382209a59949c6e), copyright 2026 Enes TAYLAN, [MIT license](public/licenses/roamwright.txt).

- [Cleft Harbour](https://github.com/enestaylan/roamwright/blob/0b5f96cf5456a32834e27b37b382209a59949c6e/examples/cleft-harbour.js) supplies the headland and sea-cliff recipe. The adaptation in `src/coast.js` uses the cleft sampler, a 160 × 160 heightfield and a westbound cliff face. `src/sea.js` extends `createSimpleWater` with animated surf and small waves.
- [Fortification](https://github.com/enestaylan/roamwright/blob/0b5f96cf5456a32834e27b37b382209a59949c6e/examples/fortification.js) supplies the open portal recipe. `src/gate.js` calls `buildPortalGateway` with the house kit’s arch ring. The high castle uses `buildKeepTowers`. The additional lancets, pinnacles, stair assembly and sun banners are local geometry.
- [Player](https://github.com/enestaylan/roamwright/blob/0b5f96cf5456a32834e27b37b382209a59949c6e/motion/player.js) and the spaces registry handle locomotion and collision. The automatic route supplies movement and look inputs to that same controller.
- The generators also use Roamwright’s daylight setup, geometry builder, primitives, palms, broadleaf trees, acacias, leaf atlas, instanced rain streaks, seeded random and noise functions.

## Other dependencies

- [Three.js 0.187.0](https://github.com/mrdoob/three.js/tree/r187), copyright 2010–2026 three.js authors, [MIT license](public/licenses/three.txt).
- [Cinzel](https://github.com/NDISCOVER/Cinzel), copyright 2020 The Cinzel Project Authors, supplied by `@fontsource/cinzel` 5.3.1. [SIL Open Font License 1.1](public/licenses/cinzel.txt).
- [Vite 8.4.5](https://github.com/vitejs/vite) serves and bundles the project. See the [Vite license](public/licenses/vite.md).

## Local artwork

The compass mark, coastal layout, gliders, cloud bake, waterfall ribbons, blade geometry and procedural surface maps were made for this project. There are no imported GLBs, external asset services, paid assets or runtime texture downloads.

The baked sky is included in `public/sky.jpg`. To regenerate it optionally, create a local `.local` folder and run the two commands below with Node and a Python environment that already has Pillow. Only the first command computes the sky. The second encodes its RGB array as JPEG.

```sh
node art/sky.mjs 8192
python -c "from PIL import Image; Image.open('.local/sky.ppm').save('public/sky.jpg',quality=94,subsampling=0)"
```
