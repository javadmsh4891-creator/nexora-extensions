"""Static package, design-asset, permissions inventory and locale checks."""
from pathlib import Path
import json,re,subprocess
from lxml import html
from PIL import Image

root=Path(__file__).resolve().parents[1]
apps=sorted(root.glob('NEXORA_*'))
assert len(apps)==28
subprocess.run(['python3',root/'tools/sync_shared.py','--check'],check=True)
scripts=0
for app in apps:
    manifest=json.loads((app/'manifest.json').read_text())
    assert manifest['manifest_version']==3
    assert manifest['version']==('2.0.5' if app.name=='NEXORA_RTL' else '1.8.0')
    page=html.fromstring((app/manifest['action']['default_popup']).read_bytes(), parser=html.HTMLParser(encoding='utf-8'))
    ids=page.xpath('//@id')
    assert len(set(ids))==len(ids),app
    assert '430px' in (app/'popup.css').read_text()
    assert '600px' in (app/'popup.css').read_text()
    prefix='icon' if app.name=='NEXORA_RTL' else ''
    for size in (16,32,48,64,128,256,512,1024):
        with Image.open(app/'icons'/f'{prefix}{size}.png') as icon:
            assert icon.size==(size,size)
            icon.verify()
    svg=(app/'icons/app.svg').read_text().upper()
    assert all(color in svg for color in ('#0E7CC7','#FF8A00','#F2F5F8')),app
    strings={lang:json.loads((app/'_locales'/lang/'messages.json').read_text()) for lang in ('en','fa')}
    assert strings['en'].keys()==strings['fa'].keys()
    for lang in strings:
        assert len(strings[lang]['productDescription']['message'])<=132
        for el in page.iter():
            if not isinstance(el.tag,str):continue
            for key,val in el.attrib.items():
                if key=='data-msg' or key.startswith('data-msg-'):assert strings[lang][val]['message'].strip()
    assets=list(manifest['icons'].values())+list(manifest['action'].get('default_icon', {}).values())
    assets+=page.xpath('//script/@src|//link[@rel="stylesheet"]/@href|//img/@src')
    if 'background' in manifest:assets.append(manifest['background']['service_worker'])
    for item in manifest.get('content_scripts',[]):assets+=item.get('js',[])+item.get('css',[])
    for asset in assets:assert (app/asset).is_file() and (app/asset).resolve().is_relative_to(app)
    for js in app.rglob('*.js'):
        subprocess.run(['node','--check',str(js)],check=True,capture_output=True)
        for spec in re.findall(r"""\bfrom\s+['"](\.[^'"]+)['"]""",js.read_text()):
            assert (js.parent/spec).is_file(),(js,spec)
        scripts+=1
catalog=json.loads((root/'NEXORA_Hub/catalog.json').read_text())
assert len(catalog)==28 and {x['name'] for x in catalog}=={p.name.replace('_',' ') for p in apps}
for x in catalog:
    assert (root/'NEXORA_Hub'/x['icon']).exists()
    assert json.loads((root/x['name'].replace(' ','_')/'manifest.json').read_text())['version']==x['version']
print(f'{len(apps)} manifest and popup inventories, {len(apps)*8} PNGs, {len(apps)*2} locale catalogs, {scripts} scripts passed')
