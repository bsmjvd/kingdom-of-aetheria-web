# Scope of this build

Kingdom of Aetheria is a playable procedural interpretation. The current image has a visibly faceted silhouette, repeated masonry, simpler vegetation and narrower cloud banks than the supplied artwork. The most detailed locations are the south-facing sea cliffs, ascent, central keep and throne room.

## Environment

- The ground mesh spans a 2.4 by 2.2 km rectangle including the seabed. The continuous dry land and detailed areas occupy a smaller footprint. The outer forest and distant shore have sparse coverage. Decorative trim, small foliage, spray and some distant surfaces have simplified or disabled collision. Some intersections, abrupt terrain changes and floating plants may remain.
- The castle includes open towers, galleries, a helical climb, a hall, reading room, sleeping quarters and sea prison. Secondary tower floors, rooftops and peripheral walls have uneven access and detail. The current sea vault and cell corridor cover only part of the envisioned underground network. There is no complete network of hidden passages, interior doors or vertical climbing mechanic.
- The Unreal scene is assembled at play time in the Entry level. Edit the generator to change the layout. The Blender file contains the mesh geometry and vertex pigments. Unreal supplies runtime lighting, shaders, moving objects and interaction.
- The project uses a tiled procedural mesh stream loaded at startup, traditional shadows, atmospheric scattering and temporal AA. It has no World Partition streaming, HLOD build, Nanite conversion, Lumen, virtual shadow maps, 8K hero maps, neural upscaler or adaptive resolution controller.

## Simulation

- The weather menu exposes 22 parameter presets and ten adjustable rows. The cyclone, sandstorm, hail, heat, rainbow and aurora are approximations. Wind, fog, light, precipitation, surface wetness, snow cover and water animation use global controls. Roof tests protect the player from precipitation. The build lacks fluid transport, persistent surface puddles, individually tracked snow, footprints, falling leaves, localized flood and debris simulation, and a full shelter model.
- The water uses animated wave displacement, depth fade and foam. Swimming uses a mean sea level threshold. The falls, upper pools, spray and caustics are visual effects. Tides, fully simulated refraction, local buoyancy, reactive spray and an underwater bubble system remain unfinished.
- The day cycle has an approximate moving light, stars and a phase-scaled moon disc. The lighting in the hall uses fixed point lights with responsive emissive material. Wildlife follows procedural paths. The traveller and flying creatures have simple mesh animation. Insects and marine diversity are limited.
- Sound effects are synthesized. The build uses distance falloff at selected sources, volume changes and low-pass filters. It lacks recorded species calls, detailed per-surface footfalls, room impulse responses and full occlusion.
- The pause menu stops input and environment updates. Material time, audio playback and some engine simulation can continue. Photo mode provides free movement, zoom and capture. The game has no persistent world save.

## Verification limits

The automated walk covers one route. The performance captures are short scene samples on the local laptop with the other editor open. They do not establish long-session thermal stability, 1440p or 4K performance, all controller combinations or collision in every room. The automated captures used an unfocused game window, so sound quality and physical mouse feel require a listening and play session.
