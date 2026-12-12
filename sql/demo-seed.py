import json,urllib.request,urllib.error
K=open('/tmp/srk.txt').read().strip()
U='https://ofavrnfxiuawdjwitfzw.supabase.co/rest/v1'
H={'apikey':K,'Authorization':'Bearer '+K,'Content-Type':'application/json'}
def call(method,path,body=None):
    if isinstance(body,list) and body:
        keys=set()
        for r in body: keys.update(r.keys())
        body=[{k:r.get(k) for k in keys} for r in body]
    data=json.dumps(body).encode() if body is not None else None
    h=dict(H); h['Prefer']='return=representation'
    req=urllib.request.Request(U+path,data=data,headers=h,method=method)
    try:
        r=urllib.request.urlopen(req); raw=r.read().decode()
        return json.loads(raw) if raw.strip() else None
    except urllib.error.HTTPError as e:
        print('ERR',method,path,e.code,e.read().decode()[:300]); raise SystemExit(1)

if call('GET','/crm_clients?select=id&limit=1'):
    print('clients exist — abort'); raise SystemExit(0)

clients=call('POST','/crm_clients',[
 {'name':'أحمد سامي','phone':'01000000001','source':'whatsapp','stage':'viewing','budget':2500000,'district':'الحي الأول','need_purpose':'sale','need_type':'apartment','last_contact':'2026-12-09','notes':'مستعجل، عايز يستلم قبل الصيف','demo':True},
 {'name':'منى عبد الرحمن','phone':'01000000002','source':'facebook','stage':'following','budget':1800000,'district':'الحي الثاني','need_purpose':'sale','need_type':'apartment','last_contact':'2026-12-08','demo':True},
 {'name':'محمود الشريف','phone':'01000000003','source':'call','stage':'negotiation','budget':6500000,'district':'المنطقة السابعة','need_purpose':'sale','need_type':'villa','last_contact':'2026-12-09','notes':'بيفاوض على السعر','demo':True},
 {'name':'سارة إبراهيم','phone':'01000000004','source':'exhibition','stage':'new','budget':900000,'district':'حي الزهور','need_purpose':'sale','need_type':'apartment','last_contact':'2026-12-09','demo':True},
 {'name':'كريم فؤاد','phone':'01000000005','source':'whatsapp','stage':'closed','budget':1750000,'district':'الحي الثاني','need_purpose':'sale','need_type':'apartment','last_contact':'2026-12-09','notes':'اتقفلت — دفع كاش','demo':True},
 {'name':'هبة الله محمد','phone':'01000000006','source':'facebook','stage':'lost','budget':700000,'district':'دمياط','need_purpose':'sale','need_type':'apartment','last_contact':'2026-11-30','notes':'فضل يشتري في مكان تاني','demo':True},
 {'name':'عمرو حسن','phone':'01000000007','source':'call','stage':'following','budget':12000,'district':'شارع الجيش','need_purpose':'rent','need_type':'shop','last_contact':'2026-12-09','demo':True},
 {'name':'نور الدين','phone':'01000000008','source':'whatsapp','stage':'new','budget':8500,'district':'حي الزهور','need_purpose':'rent','need_type':'apartment','last_contact':'2026-12-09','demo':True},
])
C={c['name']:c['id'] for c in clients}

props=call('POST','/crm_properties',[
 {'title':'شقة 140م — الحي الأول','type':'apartment','purpose':'sale','area_sqm':140,'price':2450000,'district':'الحي الأول','rooms':3,'floor':2,'status':'available','notes':'تشطيب حديث، قريبة من الخدمات','demo':True},
 {'title':'شقة 110م — الحي الثاني','type':'apartment','purpose':'sale','area_sqm':110,'price':1750000,'district':'الحي الثاني','rooms':2,'floor':3,'status':'sold','notes':'اتحجزت واتباعت','demo':True},
 {'title':'فيلا 300م — المنطقة السابعة','type':'villa','purpose':'sale','area_sqm':300,'price':6800000,'district':'المنطقة السابعة','rooms':5,'floor':0,'status':'sold','notes':'فيلا مستقلة بحديقة','demo':True},
 {'title':'محل 45م — شارع الجيش','type':'shop','purpose':'rent','area_sqm':45,'price':12000,'district':'شارع الجيش','rooms':0,'floor':0,'status':'available','notes':'إيجار شهري','demo':True},
 {'title':'شقة 95م — حي الزهور','type':'apartment','purpose':'rent','area_sqm':95,'price':8500,'district':'حي الزهور','rooms':2,'floor':1,'status':'rented','notes':'إيجار شهري','demo':True},
])
P={p['district']:p['id'] for p in props}

call('POST','/crm_followups',[
 {'client_id':C['عمرو حسن'],'due_at':'2026-12-10T11:00:00+02:00','note':'متابعة عقد الإيجار','done':False,'demo':True},
 {'client_id':C['أحمد سامي'],'due_at':'2026-12-10T13:00:00+02:00','note':'تأكيد المعاينة','done':False,'demo':True},
 {'client_id':C['محمود الشريف'],'due_at':'2026-12-09T14:00:00+02:00','note':'رد على عرض السعر','done':False,'demo':True},
 {'client_id':C['منى عبد الرحمن'],'due_at':'2026-12-09T11:00:00+02:00','note':'بعث صور الشقة','done':False,'demo':True},
 {'client_id':C['سارة إبراهيم'],'due_at':'2026-12-12T12:00:00+02:00','note':'ترشيح وحدات في ميزانيتها','done':False,'demo':True},
 {'client_id':C['نور الدين'],'due_at':'2026-12-14T10:00:00+02:00','note':'معاينة شقة الزهور','done':False,'demo':True},
])
call('POST','/crm_activity',[
 {'client_id':C['أحمد سامي'],'kind':'client_new','text':'عميل جديد: أحمد سامي','created_at':'2026-12-09T17:22:45+00:00','demo':True},
 {'client_id':C['منى عبد الرحمن'],'kind':'followup_done','text':'تم التواصل مع منى عبد الرحمن','created_at':'2026-12-09T14:22:45+00:00','demo':True},
 {'client_id':C['محمود الشريف'],'kind':'stage','text':'مرحلة محمود الشريف بقت «تفاوض»','created_at':'2026-12-08T22:22:45+00:00','demo':True},
 {'client_id':C['نور الدين'],'kind':'client_new','text':'عميل جديد: نور الدين','created_at':'2026-12-08T22:22:45+00:00','demo':True},
 {'client_id':None,'kind':'property_new','text':'وحدة جديدة: فيلا 300م — المنطقة السابعة','created_at':'2026-12-07T22:22:45+00:00','demo':True},
])
print('seed base ok', len(C), len(P))

A={}
for a in call('POST','/crm_agents',[
  {'name':'أحمد فتحي','phone':'01001234567','role':'agent','commission_pct':2.5,'active':True,'demo':True},
  {'name':'محمود الدسوقي','phone':'01109876543','role':'manager','commission_pct':3,'active':True,'demo':True},
  {'name':'سارة الشربيني','phone':'01207654321','role':'agent','commission_pct':2,'active':True,'demo':True}]):
    A[a['name']]=a['id']
call('POST','/crm_owners',[
 {'name':'عبد الرحمن الشامي','phone':'01005551234','notes':'مالك ٣ وحدات في دمياط الجديدة','demo':True},
 {'name':'مرفت عبد الله حسن','phone':'01223334455','notes':'مالكة فيلا رأس البر','demo':True},
 {'name':'شركة النيل للتطوير العقاري','phone':'0572223344','notes':'مطور — مشاريع الأعصر','demo':True}])
call('POST','/crm_tenants',[
 {'name':'هشام عبد العال','phone':'01098765432','notes':'مستأجر شقة المطار — عقد سنوي','demo':True},
 {'name':'نهى مصطفى كامل','phone':'01288776655','notes':'مستأجرة محل شارع الجيش','demo':True}])

units=call('POST','/crm_properties',[
 {'title':'شقة 135م — الحي الثالث','type':'apartment','purpose':'sale','area_sqm':135,'price':1950000,'district':'دمياط الجديدة - الحي الثالث','rooms':3,'floor':2,'status':'sold','notes':'تشطيب سوبر لوكس، فيو مفتوح','owner_name':'عبد الرحمن الشامي','owner_phone':'01005551234','demo':True},
 {'title':'شقة 160م — شط الملح','type':'apartment','purpose':'sale','area_sqm':160,'price':2400000,'district':'شط الملح','rooms':3,'floor':4,'status':'reserved','notes':'دور رابع، أسانسير، جيرة هادية','owner_name':'عبد الرحمن الشامي','owner_phone':'01005551234','demo':True},
 {'title':'فيلا 320م — رأس البر','type':'villa','purpose':'sale','area_sqm':320,'price':5200000,'district':'رأس البر - الشارع البحري','rooms':5,'floor':0,'status':'available','notes':'فيلا مستقلة بحديقة صغيرة','owner_name':'مرفت عبد الله حسن','owner_phone':'01223334455','demo':True},
 {'title':'محل 45م — شارع الجيش','type':'shop','purpose':'sale','area_sqm':45,'price':1300000,'district':'الأعصر - شارع الجيش','rooms':0,'floor':0,'status':'sold','notes':'محل على الشارع الرئيسي','owner_name':'شركة النيل للتطوير العقاري','owner_phone':'0572223344','demo':True},
 {'title':'شقة 110م — المطار','type':'apartment','purpose':'rent','area_sqm':110,'price':7500,'district':'المطار','rooms':2,'floor':1,'status':'rented','notes':'إيجار شهري ٧٥٠٠ ج.م','owner_name':'عبد الرحمن الشامي','owner_phone':'01005551234','demo':True},
 {'title':'مكتب 90م — المنطقة المركزية','type':'office','purpose':'sale','area_sqm':90,'price':1800000,'district':'دمياط الجديدة - المنطقة المركزية','rooms':2,'floor':3,'status':'available','notes':'مكتب إداري جاهز','owner_name':'شركة النيل للتطوير العقاري','owner_phone':'0572223344','demo':True},
])
UN={u['district']:u['id'] for u in units}
U1=UN['دمياط الجديدة - الحي الثالث']; U2=UN['شط الملح']; U4=UN['الأعصر - شارع الجيش']; U5=UN['المطار']; U6=UN['دمياط الجديدة - المنطقة المركزية']

deals=call('POST','/crm_deals',[
 {'title':'بيع شقة 110م — كريم فؤاد','client_id':C['كريم فؤاد'],'property_id':P['الحي الثاني'],'agent_id':A['أحمد فتحي'],'value':1750000,'stage':'won','expected_close':'2026-02-15','notes':'اتقفلت — دفع كاش','demo':True},
 {'title':'بيع فيلا المنطقة السابعة — محمود الشريف','client_id':C['محمود الشريف'],'property_id':P['المنطقة السابعة'],'agent_id':A['محمود الدسوقي'],'value':6500000,'stage':'won','expected_close':'2026-06-18','notes':'فيلا المنطقة السابعة','demo':True},
 {'title':'بيع محل الأعصر — عمرو حسن','client_id':C['عمرو حسن'],'property_id':U4,'agent_id':A['سارة الشربيني'],'value':1300000,'stage':'won','expected_close':'2026-09-20','notes':'محل الأعصر','demo':True},
 {'title':'بيع شقة الحي الثالث — منى عبد الرحمن','client_id':C['منى عبد الرحمن'],'property_id':U1,'agent_id':A['أحمد فتحي'],'value':1950000,'stage':'won','expected_close':'2026-11-10','notes':'شقة الحي الثالث','demo':True},
 {'title':'شقة الحي الأول — أحمد سامي','client_id':C['أحمد سامي'],'property_id':P['الحي الأول'],'agent_id':A['أحمد فتحي'],'value':2450000,'stage':'negotiation','expected_close':'2027-01-20','notes':'مستني موافقة المالك على التقسيط','demo':True},
 {'title':'شقة شط الملح — سارة إبراهيم','client_id':C['سارة إبراهيم'],'property_id':U2,'agent_id':A['محمود الدسوقي'],'value':2400000,'stage':'reserved','expected_close':'2027-02-01','notes':'دفعت حجز ٥٠ ألف','demo':True},
 {'title':'مكتب المنطقة المركزية — نور الدين','client_id':C['نور الدين'],'property_id':U6,'agent_id':A['سارة الشربيني'],'value':1800000,'stage':'new','expected_close':None,'notes':'عايز مكتب قريب من المركز','demo':True},
 {'title':'محل شارع الجيش — هبة الله محمد','client_id':C['هبة الله محمد'],'property_id':P['شارع الجيش'],'agent_id':A['أحمد فتحي'],'value':12000,'stage':'lost','expected_close':None,'notes':'فضل يشتري في مكان تاني','demo':True},
])
D={d['title']:d['id'] for d in deals}
K1,K2,K3,K4=D['بيع شقة 110م — كريم فؤاد'],D['بيع فيلا المنطقة السابعة — محمود الشريف'],D['بيع محل الأعصر — عمرو حسن'],D['بيع شقة الحي الثالث — منى عبد الرحمن']

contracts=call('POST','/crm_contracts',[
 {'deal_id':K1,'client_id':C['كريم فؤاد'],'property_id':P['الحي الثاني'],'kind':'sale','start_date':'2026-02-15','end_date':'2027-02-15','value':1750000,'status':'active','notes':'عقد بيع — ٣ أقساط','demo':True},
 {'deal_id':K2,'client_id':C['محمود الشريف'],'property_id':P['المنطقة السابعة'],'kind':'sale','start_date':'2026-06-18','end_date':'2027-06-18','value':6500000,'status':'active','notes':'عقد بيع — فيلا','demo':True},
 {'deal_id':K3,'client_id':C['عمرو حسن'],'property_id':U4,'kind':'sale','start_date':'2026-09-20','end_date':'2027-09-20','value':1300000,'status':'active','notes':'عقد بيع — محل','demo':True},
 {'deal_id':K4,'client_id':C['منى عبد الرحمن'],'property_id':U1,'kind':'sale','start_date':'2026-11-10','end_date':'2027-11-10','value':1950000,'status':'active','notes':'عقد بيع — شقة','demo':True},
 {'deal_id':None,'client_id':C['نور الدين'],'property_id':P['حي الزهور'],'kind':'rent','start_date':'2026-10-01','end_date':'2027-10-01','value':102000,'status':'active','notes':'إيجار سنوي ٨٥٠٠ شهريًا','demo':True},
 {'deal_id':None,'client_id':C['عمرو حسن'],'property_id':U5,'kind':'rent','start_date':'2026-07-01','end_date':'2027-07-01','value':90000,'status':'active','notes':'إيجار سنوي ٧٥٠٠ شهريًا','demo':True},
])
CT={c['value']:c['id'] for c in contracts}
pays=[]
def add(v,due,amount,paid,paid_at=None,note=None):
    pays.append({'contract_id':CT[v],'due_date':due,'amount':amount,'paid_amount':paid,'paid_at':paid_at,'status':'paid' if paid>=amount else ('partial' if paid>0 else 'due'),'note':note,'demo':True})
add(1750000,'2026-02-15',525000,525000,'2026-02-15','دفعة أولى ٣٠٪')
add(1750000,'2026-06-15',700000,700000,'2026-06-14','القسط التاني ٤٠٪')
add(1750000,'2026-10-15',525000,0,None,'القسط الأخير — متأخر')
add(6500000,'2026-06-18',1950000,1950000,'2026-06-18','دفعة أولى')
add(6500000,'2026-10-18',2600000,1500000,'2026-10-20','دفع جزء من القسط')
add(6500000,'2027-02-18',1950000,0,None,'القسط الأخير')
add(1300000,'2026-09-20',390000,390000,'2026-09-20','دفعة أولى')
add(1300000,'2026-11-20',520000,0,None,'متأخر')
add(1300000,'2027-01-20',390000,0,None,None)
add(1950000,'2026-11-10',585000,585000,'2026-12-05','اتأخر شوية واتحصل')
add(1950000,'2026-12-20',780000,0,None,'مستحق الشهر ده')
add(1950000,'2027-03-10',585000,0,None,None)
add(102000,'2026-10-01',25500,25500,'2026-10-01','إيجار ربع سنة')
add(102000,'2027-01-01',25500,0,None,None)
add(102000,'2027-04-01',25500,0,None,None)
add(102000,'2027-07-01',25500,0,None,None)
add(90000,'2026-07-01',22500,22500,'2026-07-01',None)
add(90000,'2026-10-01',22500,0,None,'متأخر')
add(90000,'2027-01-01',22500,0,None,None)
add(90000,'2027-04-01',22500,0,None,None)
call('POST','/crm_payments',pays)
call('POST','/crm_commissions',[
 {'deal_id':K1,'agent_id':A['أحمد فتحي'],'amount':43750,'pct':2.5,'status':'paid','demo':True},
 {'deal_id':K2,'agent_id':A['محمود الدسوقي'],'amount':195000,'pct':3,'status':'due','demo':True},
 {'deal_id':K3,'agent_id':A['سارة الشربيني'],'amount':26000,'pct':2,'status':'due','demo':True},
])
call('POST','/crm_activity',[
 {'client_id':C['كريم فؤاد'],'kind':'deal_won','text':'صفقة اتقفلت: كريم فؤاد — 1,750,000 ج.م','demo':True},
 {'client_id':C['منى عبد الرحمن'],'kind':'payment','text':'تحصيل 585,000 ج.م — عقد بيع منى عبد الرحمن','demo':True},
 {'client_id':C['سارة إبراهيم'],'kind':'deal_reserved','text':'حجز وحدة: شقة 160م شط الملح','demo':True},
 {'client_id':C['أحمد سامي'],'kind':'deal_note','text':'تفاوض على تقسيط 2,450,000 ج.م','demo':True},
])
def count(t):
    req=urllib.request.Request(U+f'/{t}?select=id',headers={**H,'Prefer':'count=exact','Range':'0-0'},method='GET')
    return int(urllib.request.urlopen(req).headers.get('Content-Range','*/0').split('/')[-1])
for t in ['crm_clients','crm_properties','crm_followups','crm_activity','crm_agents','crm_owners','crm_tenants','crm_deals','crm_contracts','crm_payments','crm_commissions']:
    print(t, count(t))
