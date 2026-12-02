import json,re,sys,collections
rules=json.load(open('data/catalog-category-rules.json'))['rules']
src=json.load(open('data/catalog-3k.json'))
def clean(n,supplier):
    if '|' in n and ('EMAJ' in supplier):
        parts=[p.strip() for p in n.split('|')]
        parts=[p for p in parts if p and not re.fullmatch(r'(EMAJ|EGN|VITAL|IMESA)',p)]
        # take the longest part that has a letter and is not a lone modifier
        if len(parts)>=2: 
            # modifiers like '6 with','electric','Table','fruit','Boy','2' precede the real name; real name is last
            return parts[-1]
        return parts[0] if parts else n
    return n
out=[];chg=[];names=[]
for i in src['items']:
    n0=i['name'];n=clean(n0,i['supplier'])
    j=dict(i)
    if n!=n0 and n!=n0.strip(): names.append((i['catalogId'],n0,n))
    if n0=='Coffee Farppe': n='Coffee Frappe'
    j['name']=n
    for r in rules:
        if re.search(r['rx'],n,re.I) and (not r.get('onlyFrom') or i['group'] in r['onlyFrom']):
            if (r['group'],r['sub'])!=(i['group'],i['subcategory']):
                j['group'],j['subcategory']=r['group'],r['sub']
                chg.append((i['catalogId'],i['supplier'],n0,n,i['group'],i['subcategory'],j['group'],j['subcategory'],r['id']))
            break
    out.append(j)
json.dump({**src,'items':out},open('data/catalog-3k.json','w'),indent=1,ensure_ascii=False)
json.dump(chg,open('/tmp/catalog-chg.json','w'))
print('moves',len(chg),'renames',len([1 for a,b in zip(src['items'],out) if a['name']!=b['name']]))
for c in chg: print(c[3],'|',c[4],'/',c[5],'->',c[6],'/',c[7])
for a,b in zip(src['items'],out):
    if a['name']!=b['name'] and a['name']!='Coffee Farppe': print('REN',repr(a['name']),'=>',repr(b['name']))
