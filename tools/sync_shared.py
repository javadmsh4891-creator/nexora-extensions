"""Synchronize vendored popup components into independent extension folders."""
from pathlib import Path
from shutil import copyfile
import argparse

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--check', action='store_true')
args = parser.parse_args()
for folder in sorted(root.glob('NEXORA_*')):
    names = ['accessibility.css']
    if folder.name != 'NEXORA_RTL':
        names += ['nexora-ui.js', 'localize.js']
    if folder.name in {'NEXORA_Notes', 'NEXORA_Tasks', 'NEXORA_Sessions'}:
        names += ['backup.js']
    for name in names:
        source, target = root/'shared'/name, folder/name
        if args.check:
            if source.read_bytes() != target.read_bytes():
                raise SystemExit(f'Stale shared file: {target}')
        else:
            copyfile(source, target)

    if folder.name != 'NEXORA_RTL':
        css = (root/'shared/popup.template.css').read_text()
        for slot in ('components', 'overrides'):
            local = root/'shared'/f'styles-{folder.name[7:].lower()}-{slot}.css'
            css = css.replace(f'/* APP_{slot.upper()} */', local.read_text() if local.exists() else '')
        target = folder/'popup.css'
        if args.check:
            if target.read_text() != css:
                raise SystemExit(f'Stale stylesheet: {target}')
        else:
            target.write_text(css)
