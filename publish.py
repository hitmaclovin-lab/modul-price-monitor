"""Generate production only from the same XML delivered to the monitor."""
from pathlib import Path
import os,json,hashlib,shutil,subprocess,tempfile,zipfile,re
import xml.etree.ElementTree as ET
root=Path(__file__).resolve().parent
os.chdir(root)
def require(cond,ctx):
    if not cond: raise ValueError(ctx)
def digest(b):return hashlib.sha256(b).hexdigest()
xml=Path('lenkarkas.xml').read_bytes()
require(xml==Path('_site/feeds/lenkarkas/lenkarkas.xml').read_bytes(),'Feed mismatch')
feed=ET.fromstring(xml)
require(feed.get('supplier')=='lenkarkas' and feed.get('currency')=='RUB','Supplier')
items=[]
def value(e,k):
    n=e.findtext(k)
    if n is None:
        require(e.find('priceOnRequest') is not None,'No price status')
        return None
    require(0<int(n)<=1000000000,n)
    return int(n)
for e in feed.findall('offer'):
    uid=e.attrib['id']
    require(re.fullmatch('lk-[a-z0-9-]+',uid),uid)
    v=[[q.attrib['code'],q.attrib['name'],value(q,'price')] for q in e.findall('variant')]
    note=e.findtext('packageNote','')
    kits={}
    for q,(code,label,amount) in zip(e.findall('variant'),v):
        lines=[x.text for x in q.findall('included')]
        extra=q.findtext('excluded','')
        require(note or (len(lines)>=3 and all(lines)),uid+' '+label)
        entry=kits.setdefault(label,dict(label=label,included=lines,excluded=extra,options=[]))
        require(entry['included']==lines and entry['excluded']==extra,uid+' inconsistent package')
        require(all(o['code']!=code for o in entry['options']),uid+' duplicate variant')
        entry['options'].append(dict(code=code,price=amount))
    require(kits or note,uid+' missing packages')
    p=value(e,'priceFrom')
    require(min((t[2] for t in v if t[2]),default=None)==p,uid)
    tags=[q.text for q in e.findall('tag')]
    plans=[q.text for q in e.findall('plan')]
    row=dict(id=uid,title=e.findtext('name'),description=e.findtext('description'),group=e.attrib['category'],
        source=e.findtext('sourceName'),url=e.findtext('url'),photo=e.findtext('picture'),area=int(e.findtext('area','0')),
        tags=tags,plans=plans,variants=v,packages=list(kits.values()),packageNote=note,price=p,listingOnly=e.find('listingOnly') is not None)
    require(row['group'] in ('house','guest','stationary','mobile','barrel'),uid)
    require(row['url'].startswith('https://lenkarkas.ru/catalog/'),uid)
    require(all(re.fullmatch(r'https://lenkarkas\.ru/img/[a-zA-Z0-9_./-]+',pic) for pic in plans+[row['photo']]),uid)
    require(not any(c in json.dumps(row,ensure_ascii=False) for c in '<>') and '"' not in row['url'],uid)
    items.append(row)
require(len(items)>=56 and len({m['id'] for m in items})==len(items),'Incomplete feed')
revision=os.getenv('GITHUB_SHA','local')
os.environ['DREVO_VERSION']=revision[:10]+digest(xml)[:8]
serial=int(os.getenv('GITHUB_RUN_NUMBER','0'))
legacy={'doma/karkasnye': ['catalog/doma/s-dvumya-spalnyami', 'catalog/doma/letnie-karkasnye', 'catalog/doma/fahverk', 'catalog/doma/karkasnye-6x6', 'catalog/doma/karkasnye-s-montazhom', 'catalog/doma/karkasnye-na-svayah', 'project/pik', 'project/olhta', 'project/fjord', 'project/les', 'project/holm', 'project/shalash', 'project/lipki', 'project/ryabina', 'project/klen', 'project/rosa2'], 'bani': ['catalog/bani/modulnye-pod-klyuch', 'catalog/bani/karkasnye-pod-klyuch', 'catalog/bani/modulnye-6x3', 'catalog/bani/modulnye-s-terrasoy', 'catalog/bani/6x3', 'catalog/bani/6x4', 'catalog/bani/na-svayah', 'catalog/bani/modulnye-na-svayah', 'catalog/bani/karkasnye-na-svayah', 'catalog/bani/pod-klyuch', 'project/volna', 'project/liman', 'project/nord', 'project/lipa', 'project/bereg', 'project/veter', 'project/bliz', 'project/gavan', 'project/voda'], 'doma/dachnye-domiki': ['project/luga', 'project/may', 'project/leto', 'project/dune']}
with tempfile.TemporaryDirectory() as temp:
    work=Path(temp)
    (work/'src').mkdir()
    with zipfile.ZipFile('drevo-assets.zip') as ar:
        for f in ar.namelist():
            require(f.startswith('assets/') and '..' not in f,f)
        ar.extractall(work)
    for f in ['build.mjs','site.config.json']:shutil.copy(f,work)
    for f in ['audit-seo.mjs','catalog.css','client.js','collections.mjs','facets.mjs','footer.mjs','listing.js','models.mjs','parameters.mjs','style.css','tree.mjs','view.mjs']:
        shutil.copy(f,work/'src')
    (work/'src/lenkarkas.json').write_text(json.dumps({'items':items},ensure_ascii=False))
    def node(*args):subprocess.run(['node',*args],cwd=work,check=True)
    node('build.mjs')
    node('src/audit-seo.mjs')
    node('build.mjs','--url','https://drevo.spb.ru')
    out=next((work/'release').iterdir())
    for f in ('.htaccess','_redirects','_headers'): (out/f).unlink()
    for m in items:
        page=(out/'project'/m['id']/'index.html').read_text()
        require(m['title'] in page and 'https://drevo.spb.ru/project/'+m['id']+'/' in page,m['id'])
        require(page.count('<details class="packageRow"')==len(m['packages']),m['id'])
        for kit in m['packages']:
            require(all(line in page for line in kit['included']),m['id']+' missing content')
            if kit['excluded']:require(kit['excluded'] in page,m['id'])
        if m['packageNote']:require(m['packageNote'] in page,m['id'])
        if m['price'] is None:require('Цена по запросу' in page and '"price":null' not in page,m['id'])
    # Retire replaced demo cards and old selections without deleting host files.
    for category,paths in legacy.items():
        dest='/catalog/'+category+'/'
        require((out/dest[1:]/'index.html').is_file(),dest)
        for old in paths:
            path=out/old/'index.html'
            if not path.exists():
                path.parent.mkdir(parents=True,exist_ok=True)
                path.write_text(f'<!doctype html><html lang="ru"><meta charset="utf-8"><title>Каталог ДРЕВО</title><meta name="robots" content="noindex"><link rel="canonical" href="https://drevo.spb.ru{dest}"><meta http-equiv="refresh" content="0;url={dest}"><a href="{dest}">Открыть каталог</a></html>')
    for f in out.rglob('*.html'):
        s=f.read_text()
        require('chatgpt.site' not in s and 'от 0 ₽' not in s and 'NaN' not in s and 'undefined' not in s, f)
    (out/'drevo-release.json').write_text(json.dumps(dict(run=serial,commit=revision,feed=digest(xml),offers=len(items))))
    dest=Path('_site/production')
    dest.mkdir(exist_ok=True)
    with zipfile.ZipFile(dest/'site.zip','w',zipfile.ZIP_DEFLATED) as z:
        for f in sorted(out.rglob('*')):
            if f.is_file():z.writestr(zipfile.ZipInfo(f.relative_to(out).as_posix()),f.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
    (dest/'release.json').write_text(json.dumps(dict(run=serial,sha256=digest((dest/'site.zip').read_bytes()),commit=revision,offers=len(items),feed=digest(xml))))
    print('Release:',(dest/'release.json').read_text())
