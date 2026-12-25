# Umbra RPG · The Drowned Crown

[Play the film](Umbra.mp4) · [Open the Blender scene](Umbra.blend)

An eight-second, silent tracking shot through a village at sundown. The camera follows the quay past the Drowned Crown toward the mill and Pilgrim Bridge. The film is a 1440 × 648 H.264 export at 24 fps.

![Village at sunset](Check-001.png)

## Explore the scene

Open **Umbra.blend** in Blender 5.3. Scrub frames 1–192 to inspect the walkers, wind, chimney smoke, water and wheel. Orbit out of the camera view to examine the assets. Solid shading is faster for navigation. Rendered shading shows the materials and lighting. The final render adds depth mist and bloom.

The village is staged for this camera path. The terrain ends beyond the shot and the distant sets are simplified. The scene contains no gameplay or character controls. The river uses animated surface normals and the smoke uses procedural volume density. Neither requires a simulation cache.

## Rebuild

Run these commands from this directory on macOS with Blender 5.3 installed. The generator creates a fresh project and saves over Umbra.blend. Existing PNG frames are skipped, so move the frames directory aside before rendering a changed scene.

```sh
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
MODE=film "$BLENDER" -b --factory-startup --python-exit-code 1 -P umbra.py
"$BLENDER" -b --factory-startup --python-exit-code 1 -P encode.py
"$BLENDER" -b --factory-startup --python-exit-code 1 -P verify.py
```

For a single 1920 × 864 render, use `MODE=still FRAME=96` on the first command. For CPU rendering, set `CPU=1`. Running the first command without MODE makes a 960 × 432 preview.

- **umbra.py** builds the materials, architecture, terrain and river.
- **details.py** adds the foliage, props, characters and animation.
- **render.py** sets up the HDR sky, camera, Cycles and compositing.
- **encode.py** assembles the frames in Blender's sequence editor.
- **verify.py** checks the movie duration and frame rate and extracts three stills from the MP4.
