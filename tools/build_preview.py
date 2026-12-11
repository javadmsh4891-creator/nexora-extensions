"""Build an offline interactive preview from the shipped popup HTML, styles and modules."""
from pathlib import Path
from base64 import b64encode
from lxml import html
import json,re

root=Path(__file__).resolve().parents[1]
def data(mime,content):
    return 'data:'+mime+';base64,'+b64encode(content).decode()
def module(path):
    code=path.read_text()
    def rewrite(match):
        child=(path.parent/match.group(2)).resolve()
        return match.group(1)+data('text/javascript',module(child).encode())+match.group(3)
    return re.sub(r"""(from\s+['"])(\./[^'"]+)(['"])""",rewrite,code)
views={}
for name in ['Calc','QR','Password','Units']:
    app=root/('NEXORA_'+name);locales={}
    for lang in ['fa','en']:
        locales[lang]=json.loads((app/'_locales'/lang/'messages.json').read_text())
    doc=html.fromstring((app/'popup.html').read_text())
    for link in doc.xpath('//link[@rel="stylesheet"]'):
        style=html.Element('style');style.text=(app/link.get('href')).read_text();link.getparent().replace(link,style)
    for img in doc.xpath('//img[@src]'):img.set('src',data('image/svg+xml',(app/img.get('src')).read_bytes()))
    stub=html.Element('script')
    stub.text='''const locale = "__PREVIEW_LANG__";
const messages = '''+json.dumps(locales,ensure_ascii=False)+''';
const values = {};
globalThis.chrome ??= {};
chrome.i18n = {getUILanguage: () => locale, getMessage: key => messages[locale][key]?.message || ''};
chrome.storage = {local: {
  get: async defaults => ({...defaults,...values}),
  set: async fields => { Object.assign(values,fields); }
}};
'''
    doc.xpath('//head')[0].append(stub)
    for script in doc.xpath('//script[@src]'):
        path=app/script.attrib.pop('src')
        script.text=module(path) if script.get('type')=='module' else path.read_text()
    for el in doc.xpath('//*[@id="page" or @id="copy"]'):
        el.set('disabled','');el.set('data-preview-control','')
    # The preview can only exercise on-device calculations. Disable native clipboard and tab actions.
    style=html.Element('style');style.text='[data-preview-control]{display:none!important}';doc.xpath('//head')[0].append(style)
    views[name]=html.tostring(doc,method='html',encoding='unicode',doctype='<!doctype html>')
out='''<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>پیش‌نمایش تعاملی نکسورا</title>
<style>*{box-sizing:border-box}body{margin:0;background:#f2f5f8;color:#142d40;font:16px/1.6 system-ui,sans-serif}main{max-width:780px;padding:24px;margin:auto}h1{font-size:1.55rem;margin:0}p{margin:.45rem 0 1rem}select{font:inherit;padding:5px;border-radius:8px}label{margin-inline-end:15px}iframe{display:block;width:432px;max-width:100%;height:600px;background:white;border:1px solid #879baa;border-radius:14px;margin:16px 0}</style>
<main><h1>پیش‌نمایش تعاملی نکسورا ۱.۸</h1><p>محاسبه، تبدیل واحد، ساخت QR و تولید گذرواژه را امتحان کنید. این پیش‌نمایش به زبانه‌ها و کلیپ‌بورد مرورگر دسترسی ندارد. تاریخچهٔ ماشین‌حساب تا زمان تعویض نما باقی می‌ماند.</p>
<label>ابزار <select id="app"><option>Calc</option><option>QR</option><option>Password</option><option>Units</option></select></label><label>زبان <select id="language"><option value="fa">فارسی</option><option value="en">English</option></select></label>
<iframe sandbox="allow-scripts allow-downloads allow-modals" title="پیش‌نمایش پنجرهٔ افزونه"></iframe></main><script>
const views=PAYLOAD;
const app=document.getElementById('app'),lang=document.getElementById('language');
function render(){document.querySelector('iframe').srcdoc=views[app.value].replace('__PREVIEW_LANG__',lang.value)}
app.onchange=lang.onchange=render;render();
</script></html>'''
(root/'PREVIEW.html').write_text(out.replace('PAYLOAD',json.dumps(views,ensure_ascii=False).replace('<','\\u003c')))
