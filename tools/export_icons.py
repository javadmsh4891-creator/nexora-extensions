"""Generate missing distribution sizes from the original three-color SVGs."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import tempfile
import subprocess
from PIL import Image

root = Path(__file__).resolve().parents[1]
def export(folder):
    icons = folder / 'icons'
    prefix = 'icon' if folder.name == 'NEXORA_RTL' else ''
    with tempfile.TemporaryDirectory() as work:
        source = Path(work)/'master.png'
        subprocess.run(['inkscape',str(icons/'app.svg'),'-w','1024','-h','1024','-o',str(source)],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        with Image.open(source) as image:
            sizes = (16, 32, 48, 64, 128, 256, 512, 1024) if folder.name == "NEXORA_URL" else (64, 256, 512, 1024)
            for size in sizes:
                image.resize((size,size),Image.Resampling.LANCZOS).save(icons/f'{prefix}{size}.png',optimize=True)

if __name__ == '__main__':
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(export, sorted(root.glob('NEXORA_*'))))
