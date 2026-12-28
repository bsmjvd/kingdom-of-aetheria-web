import json,glob
catalog=json.load(open(glob.glob('C:/ProgramData/Microsoft/VisualStudio/Packages/_Instances/*/catalog.json')[0], encoding='utf-8-sig'))
import subprocess,hashlib,pathlib,shutil
local=pathlib.Path('Local').resolve()
pkg=next(p for p in catalog['packages'] if p['id']=='Microsoft.Net.4.6.2.SDK')
for item in pkg['payloads']:
    path=local/item['fileName']
    subprocess.run(['curl.exe','-fsSL','--retry','2',item['url'],'-o',path],check=True)
    assert hashlib.sha256(path.read_bytes()).hexdigest().lower()==item['sha256'].lower()
subprocess.run(['msiexec.exe','/a',str(local/'sdk_tools462.msi'),'/qn','TARGETDIR='+str(local/'net')],check=True)
header=next((local/'net').rglob('mscoree.h'))
shutil.copytree(header.parents[2],local/'SDK/HostWin64/Win64/Windows Kits/NETFXSDK/4.6.2',dirs_exist_ok=True)
