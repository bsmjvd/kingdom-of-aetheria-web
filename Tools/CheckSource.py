from pathlib import Path
import bpy
source=Path(__file__).resolve().parents[1]/'Art/Kingdom.blend'
bpy.ops.wm.open_mainfile(filepath=str(source))
meshes=[obj for obj in bpy.context.scene.objects if obj.type=='MESH']
for name in ('Citadel','Canopy','Lagoon','Wayfarer','Tern','Reef fish','Foam'):
    assert bpy.data.collections[name].objects, name
assert all('Pigment' in obj.data.color_attributes for obj in meshes)
print(f'Aetheria source verified: {len(meshes)} meshes, {sum(len(obj.data.polygons) for obj in meshes)} triangles')
