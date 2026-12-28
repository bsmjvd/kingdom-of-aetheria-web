import unreal as u
from pathlib import Path
registry=u.AssetRegistryHelpers.get_asset_registry()
registry.scan_paths_synchronous(['/Game/Aetheria'], True)
for kind in ('Land','Stone','Leaves','Ocean','Falls','Glow','Mist','Wing','Sky','Precipitation','Surf'):
    asset=u.load_asset('/Game/Aetheria/M_'+kind)
    assert isinstance(asset,u.Material),kind
for name in ['Explorer','AetheriaMode','CoastHUD']:
    assert u.load_class(None,'/Script/Aetheria.'+name),name
root=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
assert (root/'Content/World/Coast.bin').stat().st_size>50000000
u.log('Aetheria editor module, materials and world file verified')
