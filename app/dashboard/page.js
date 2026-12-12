'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Shell from '../components/Shell';
import Icon from '../components/Icon';
import { StagePill, Empty, FollowRow } from '../components/ui';
import { supabase } from '../lib/supabase';
import { loadDashboard, dShort, dtShort, initials, money, moneyShort, label, SOURCES, wipeDemo } from '../lib/crm';

function Kpi({ label: lb, value, unit, note }) {
  return (
    <div className="kpi2">
      <div className="kl">{lb}</div>
      <div className="kv">
        {value}
        {unit && <span className="ku">{unit}</span>}
      </div>
      {note && <div className="kn">{note}</div>}
    </div>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const [d, setD] = useState(null);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [wiping, setWiping] = useState(false);
  const [wipeMsg, setWipeMsg] = useState('');

  const doWipe = async () => {
    setWiping(true);
    setWipeMsg('');
    try {
      const res = await wipeDemo(supabase);
      const n = Object.values(res).reduce((a, b) => a + (Number(b) || 0), 0);
      setWipeMsg('اتمسح ' + n + ' سجل تجريبي.');
      setWipeOpen(false);
      await load();
    } catch (e) {
      setWipeMsg('حصل خطأ: ' + (e.message || e));
    }
    setWiping(false);
  };

  const load = useCallback(async () => setD(await loadDashboard()), []);
  useEffect(() => { load(); }, [load]);

  const done = async (f) => {
    await supabase.from('crm_followups').update({ done: true, done_at: new Date().toISOString() }).eq('id', f.id);
    await supabase.from('crm_activity').insert({ kind: 'followup_done', client_id: f.client_id, text: 'تم التواصل مع ' + ((f.crm_clients && f.crm_clients.name) || 'عميل') });
    load();
  };

  if (!d) {
    return (
      <Shell active="/dashboard" title="لوحة التحكم">
        <div className="card pad mut">جاري تحميل البيانات…</div>
      </Shell>
    );
  }

  const total = d.clients.length;

  return (
    <Shell
      active="/dashboard"
      title="لوحة التحكم"
      sub={dShort(new Date()) + ' — نظرة سريعة على الشغل'}
      actions={
        <button className="btn pri" onClick={() => router.push('/clients?new=1')}>
          <Icon name="plus" size={16} stroke={2} /> عميل جديد
        </button>
      }
    >
      <div className="grid g4">
        <Kpi label="عملاء جدد" value={d.newThisMonth.length} note={'من إجمالي ' + total + ' عميل'} />
        <Kpi label="متابعات متأخرة" value={d.overdue.length} note={d.today.length + ' متابعة النهاردة'} />
        <Kpi label="صفقات مفتوحة" value={d.openDeals.length} note={'من ' + d.deals.length + ' صفقة مسجلة'} />
        <Kpi label="قيمة الصفقات المفتوحة" value={moneyShort(d.openDealsValue)} note="مجموع قيم الصفقات اللي لسه مفتوحة (بالجنيه)" />
      </div>

      <div className="grid g2" style={{ marginTop: 26 }}>
        <div className="card">
          <div className="card-h">
            <h3>متابعات النهاردة</h3>
            <span className="cnt">{d.today.length}</span>
            <a className="more" href="/followups">الكل</a>
          </div>
          <div className="rows">
            {d.today.length === 0 && <Empty title="مفيش متابعات النهاردة" sub="أضف متابعة من كارت العميل." />}
            {d.today.map((f) => <FollowRow key={f.id} f={f} onOpen={(id) => router.push('/clients?id=' + id)} onDone={done} />)}
          </div>
        </div>

        <div className="card">
          <div className="card-h">
            <h3>متأخرة</h3>
            <span className="cnt" style={{ background: 'var(--red-soft)', color: 'var(--red)' }}>{d.overdue.length}</span>
            <a className="more" href="/followups">الكل</a>
          </div>
          <div className="rows">
            {d.overdue.length === 0 && <Empty title="مفيش متأخرات" sub="تمام، كله متابع في وقته." />}
            {d.overdue.slice(0, 5).map((f) => <FollowRow key={f.id} f={f} onOpen={(id) => router.push('/clients?id=' + id)} onDone={done} />)}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 26 }}>
        <div className="card-h">
          <h3>أحدث العملاء</h3>
          <a className="more" href="/clients">كل العملاء ({total})</a>
        </div>
        <div className="rows">
          {d.clients.length === 0 && <Empty title="لسه مفيش عملاء" sub="ابدأ بإضافة أول عميل." />}
          {d.clients.slice(0, 7).map((c) => (
            <button className="row" key={c.id} onClick={() => router.push('/clients?id=' + c.id)}>
              <div className="av br">{initials(c.name)}</div>
              <div className="t">
                <div className="n">{c.name}</div>
                <div className="m">
                  <span>{c.district || 'بدون منطقة'}</span>
                  <span>{label(SOURCES, c.source)}</span>
                  <span className="num">{c.phone || 'بدون رقم'}</span>
                </div>
              </div>
              <div className="end">
                <span className="price num">{c.budget ? money(c.budget) : '—'}</span>
                <StagePill stage={c.stage} />
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginTop: 26 }}>
        <div className="card-h"><h3>آخر النشاط</h3></div>
        <div className="tl">
          {d.acts.length === 0 && <div className="empty">مفيش نشاط لسه</div>}
          {d.acts.slice(0, 5).map((a) => (
            <div className="it" key={a.id}>
              <div className="d" />
              <div>
                <div className="c">{a.text}</div>
                <div className="w">{dtShort(a.created_at)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="card pad" style={{ marginTop: 26, display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ minWidth: 240 }}>
          <h3 style={{ margin: 0, fontSize: 14 }}>إعدادات البيانات</h3>
          <div className="xs mut" style={{ marginTop: 5, lineHeight: 1.7 }}>
            اللي في النظام دلوقتي داتا تجريبية عشان تشوف الشكل مليان. لما تخلص، امسحها من هنا وابدأ بداتك الحقيقية.
          </div>
        </div>
        <div style={{ marginInlineStart: 'auto', display: 'flex', gap: 10, alignItems: 'center' }}>
          {wipeMsg && <span className="xs mut">{wipeMsg}</span>}
          <button className="btn danger" onClick={() => setWipeOpen(true)}>
            <Icon name="trash" size={15} /> مسح البيانات التجريبية
          </button>
        </div>
      </div>

      {wipeOpen && <div className="mscrim" style={{ zIndex: 80 }} onClick={() => (wiping ? null : setWipeOpen(false))} />}
      {wipeOpen && (
        <div className="wmodal" role="dialog" aria-modal="true">
          <h3>متأكد إنك عايز تمسح البيانات التجريبية؟</h3>
          <p>
            هيتم مسح كل العملاء والوحدات والصفقات والعقود والأقساط والأطراف والعمولات اللي متسجلة كداتا تجريبية. أي حاجة تضيفها بنفسك بعد كده مش هتتأثر.
            الخطوة دي مفيش رجوع فيها.
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 18, justifyContent: 'flex-end' }}>
            <button className="btn" onClick={() => setWipeOpen(false)} disabled={wiping}>إلغاء</button>
            <button className="btn danger" onClick={doWipe} disabled={wiping}>{wiping ? 'بيتمسح…' : 'أيوه، امسح'}</button>
          </div>
        </div>
      )}

    </Shell>
  );
}
