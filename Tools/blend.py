"""Generate editable Blender collections directly from the Unreal build's triangle stream."""
import bpy,struct
import numpy as np
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
groups=[]
for name in ['Basalt and coast','Citadel','Canopy','Lagoon','Cataracts','Lanterns','Sea spray','Sunwing','Stair collision','Rain','Foam','Wayfarer','Reef fish','Tern']:
    group=bpy.data.collections.new(name)
    scene.collection.children.link(group)
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    attr=mat.node_tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name='Pigment'
    mat.node_tree.links.new(attr.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    groups.append((group,mat))
with (root/'Content/World/Coast.bin').open('rb') as f:
    while header:=f.read(20):
        x,y,kind,solid,count=struct.unpack('<iiiiI',header)
        group,mat=groups[kind]
        block=np.frombuffer(f.read(count*40),dtype=[('coords','<f4',(3,3)),('paint','<u4')])
        mesh=bpy.data.meshes.new(f'{group.name} {x} {y} {solid}')
        pos=block['coords'].reshape(-1,3).copy()
        pos[:,1]*=-1
        unique,indices=np.unique(pos,axis=0,return_inverse=True)
        mesh.vertices.add(len(unique))
        mesh.vertices.foreach_set('co',np.ascontiguousarray(unique).ravel())
        mesh.loops.add(count*3)
        mesh.loops.foreach_set('vertex_index',indices.reshape(-1,3)[:,::-1].copy().astype('i').ravel())
        mesh.polygons.add(count)
        mesh.polygons.foreach_set('loop_start',np.arange(count,dtype='i')*3)
        mesh.update(calc_edges=True)
        color=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='CORNER')
        rgba=np.ones((count,4),'f')
        for i,b in enumerate([16,8,0]):
            rgba[:,i]=((block['paint']>>b)&255)/255.
        color.data.foreach_set('color_srgb',rgba.repeat(3,axis=0).ravel())
        mesh.materials.append(mat)
        obj=bpy.data.objects.new(mesh.name,mesh)
        group.objects.link(obj)
        if kind==8: obj.hide_render=True
        if kind in [7,11,12,13]: obj.location={7:(50,15,20),11:(0,0,4.37),12:(107,13,-9),13:(80,-20,12)}[kind]
bpy.ops.object.camera_add(location=(0,0,5.1),rotation=(1.815,0,-1.5707963))
scene.camera=bpy.context.object
scene.camera.data.lens=22.23
scene.camera.data.clip_end=8000
scene.render.resolution_x=2000
scene.render.resolution_y=1121
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Art/Kingdom.blend'),compress=True)

