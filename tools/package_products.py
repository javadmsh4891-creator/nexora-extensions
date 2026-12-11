"""Write installable product ZIPs, preserving all files in each product directory."""
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root=Path(__file__).resolve().parents[1]
output=root/'packages'
output.mkdir(exist_ok=True)
lines=[]
for folder in sorted(root.glob('NEXORA_*')):
    manifest=json.loads((folder/'manifest.json').read_text())
    target=output/(folder.name+'_'+manifest['version']+'.zip')
    files=sorted(p for p in folder.rglob('*') if p.is_file())
    with ZipFile(target,'w') as archive:
        for path in files:
            entry=ZipInfo(path.relative_to(folder).as_posix(),(2026,12,9,0,0,0))
            entry.external_attr=0o100644<<16
            archive.writestr(entry,path.read_bytes(),compress_type=ZIP_DEFLATED,compresslevel=9)
    with ZipFile(target) as archive:
        assert archive.testzip() is None
        assert 'manifest.json' in archive.namelist() and len(archive.namelist())==len(files)
        assert all(archive.read(p.relative_to(folder).as_posix())==p.read_bytes() for p in files)
    lines.append(hashlib.sha256(target.read_bytes()).hexdigest()+'  '+target.name)
(output/'SHA256SUMS.txt').write_text('\n'.join(lines)+'\n')
print(f'{len(lines)} product ZIPs verified')
