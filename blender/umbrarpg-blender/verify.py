"""Reopen the export, verify timing, and decode a selection of frames."""
import bpy,os
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
r=s.render
r.resolution_x=1440;r.resolution_y=648;r.resolution_percentage=100;r.fps=24
s.view_settings.view_transform='Standard'
path=Path(os.getenv('OUT','Umbra.mp4')).resolve()
clip=s.sequence_editor_create().strips.new_movie('Master',str(path),1,1)
print('duration, fps, size',clip.frame_duration,clip.fps,clip.elements[0].orig_width,clip.elements[0].orig_height)
assert clip.frame_duration==int(os.getenv('COUNT','192')) and abs(clip.fps-24)<.001
for i in [1,(clip.frame_duration+1)//2,clip.frame_duration]:
 s.frame_set(i)
 r.filepath=str(path.parent/f'Check-{i:03}.png')
 bpy.ops.render.render(write_still=True)
