from pathlib import Path
import unreal as u
root=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
dest='/Game/Aetheria'
lib=u.EditorAssetLibrary
for path in (root/'Art').glob('*.jpg'):
    name=dest+'/'+path.stem
    if not lib.does_asset_exist(name):
        job=u.AssetImportTask()
        job.set_editor_property('filename',str(path))
        job.set_editor_property('destination_path',dest)
        job.set_editor_property('automated',True)
        job.set_editor_property('save',True)
        u.AssetToolsHelpers.get_asset_tools().import_asset_tasks([job])
    tex=lib.load_asset(name)
    assert tex, name
    if '_nor_dx' in name:
        tex.set_editor_property('srgb',False)
        tex.set_editor_property('compression_settings',u.TextureCompressionSettings.TC_NORMALMAP)
    elif '_rough_' in name:
        tex.set_editor_property('srgb',False)
        tex.set_editor_property('compression_settings',u.TextureCompressionSettings.TC_MASKS)
    lib.save_loaded_asset(tex)
