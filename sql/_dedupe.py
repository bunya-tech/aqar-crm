import json,urllib.request
K=open('/tmp/srk.txt').read().strip()
U='https://ofavrnfxiuawdjwitfzw.supabase.co/rest/v1'
H={'apikey':K,'Authorization':'Bearer '+K,'Content-Type':'application/json'}
def get(p):
    return json.load(urllib.request.urlopen(urllib.request.Request(U+p,headers=H)))
def dele(t,i):
    req=urllib.request.Request(U+f'/{t}?id=eq.{i}',headers=H,method='DELETE')
    return urllib.request.urlopen(req).status
for t,key in [('crm_properties','title'),('crm_agents','name'),('crm_owners','name'),('crm_tenants','name')]:
    rows=get(f'/{t}?select=id,{key},created_at&order=created_at.desc')
    seen={}
    for r in rows:
        seen.setdefault(r[key],[]).append(r['id'])
    for k,ids in seen.items():
        for extra in ids[1:]:
            print('del',t,k,dele(t,extra))
for t in ['crm_properties','crm_agents','crm_owners','crm_tenants','crm_deals','crm_contracts','crm_payments','crm_commissions','crm_clients','crm_followups','crm_activity']:
    r=urllib.request.urlopen(urllib.request.Request(U+f'/{t}?select=id',headers={**H,'Prefer':'count=exact','Range':'0-0'}))
    print(t, r.headers.get('Content-Range','').split('/')[-1])
