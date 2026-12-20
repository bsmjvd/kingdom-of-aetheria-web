import pathlib, zipfile, subprocess
base = pathlib.Path('Local/SDK/HostWin64/Win64/Windows Kits/10')
for suffix in ['', '.x64']:
    name='microsoft.windows.sdk.cpp'+suffix
    version='10.0.26100.8249'
    dest='Local/'+name+'.zip'
    subprocess.run(['curl.exe','-fsSL','--retry','3','-o',dest,f'https://api.nuget.org/v3-flatcontainer/{name}/{version}/{name}.{version}.nupkg'],check=True)
    with zipfile.ZipFile(dest) as archive:
        for file in archive.namelist():
            if file.lower().startswith(('c/include/','c/lib/','c/bin/')) and not file.endswith('/'):
                path=base/file[2:]
                path.parent.mkdir(parents=True,exist_ok=True)
                path.write_bytes(archive.read(file))
    print(name,'extracted',flush=True)
