"""Encode contiguous Cycles frames through Blender's sequence editor."""
from pathlib import Path
import bpy, os
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.frame_end=int(os.getenv('COUNT','192'))
r=s.render
r.resolution_x=1440
r.resolution_y=648
r.resolution_percentage=100
r.fps=24
s.view_settings.view_transform='Standard'
s.view_settings.look='None'
seq=s.sequence_editor_create()
files=[Path('frames',f'{i:04}.png').resolve() for i in range(1,s.frame_end+1)]
for path in files:
 assert path.stat().st_size>10000,path
strip=seq.strips.new_image('The Drowned Crown',str(files[0]),1,1)
for path in files[1:]:strip.elements.append(path.name)
strip.frame_final_duration=s.frame_end
r.image_settings.media_type='VIDEO'
r.image_settings.file_format='FFMPEG'
r.ffmpeg.format='MPEG4'
r.ffmpeg.codec='H264'
r.ffmpeg.constant_rate_factor='PERC_LOSSLESS'
r.ffmpeg.ffmpeg_preset='GOOD'
r.ffmpeg.gopsize=24
r.filepath=str(Path(os.getenv('OUT','Umbra.mp4')).resolve())
r.use_file_extension=False
bpy.ops.render.render(animation=True)
