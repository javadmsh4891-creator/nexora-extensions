"""Decode the pixels from the bundled JavaScript encoder using system libzbar."""
from ctypes import CDLL, c_void_p, c_uint, c_int, c_ulong, c_char_p, string_at, create_string_buffer
from ctypes.util import find_library
from pathlib import Path
import subprocess

lib = CDLL(find_library('zbar'))
def api(name, result, *args):
    fn = getattr(lib, 'zbar_'+name)
    fn.restype, fn.argtypes = result, list(args)
    return fn
scanner = api('image_scanner_create', c_void_p)()
new_image = api('image_create',c_void_p)
image_format = api('image_set_format',None,c_void_p,c_ulong)
image_size = api('image_set_size',None,c_void_p,c_uint,c_uint)
image_data = api('image_set_data',None,c_void_p,c_void_p,c_ulong,c_void_p)
scan = api('scan_image',c_int,c_void_p,c_void_p)
first = api('image_first_symbol',c_void_p,c_void_p)
payload = api('symbol_get_data',c_void_p,c_void_p)
length = api('symbol_get_data_length',c_uint,c_void_p)
release = api('image_destroy',None,c_void_p)
cases = [(s,level,size) for s in ('https://example.test/a','سلام نکسورا 🌍') for level in 'LMQH' for size in (256,512,1024)]
cases += [('A'*210,'H',512),('A'*1273,'H',1024),('A'*1500,'M',1024)]
for text,level,size in cases:
    pixels = subprocess.check_output(['node',Path(__file__).with_name('qr_fixture.mjs'),text,level,str(size)])
    data = create_string_buffer(pixels)
    image = new_image()
    try:
        image_format(image,int.from_bytes(b'Y800','little'));image_size(image,size,size)
        image_data(image,data,len(pixels),None)
        assert scan(scanner,image)==1,(level,size,len(text))
        symbol=first(image)
        assert string_at(payload(symbol),length(symbol)) == text.encode(),(level,size,text[:12])
    finally: release(image)
api('image_scanner_destroy',None,c_void_p)(scanner)
print(f'{len(cases)} QR raster round trips passed using libzbar')
