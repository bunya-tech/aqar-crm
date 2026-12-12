'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Shell from '../components/Shell';
import Icon from '../components/Icon';
import { StagePill, Empty, FollowRow } from '../components/ui';
import { supabase } from '../lib/supabase';
import { loadDashboard, moneyShort, money, num, dShort, dtShort, initials, relDay, tShort, label, SOURCES } from '../lib/crm';

export default function DashboardB() {
  const router = useRouter();
  const [d, setD] = useState(null);

  const load = useCallback(async () => setD(await loadDashboard()), []);
  useEffect(() => { load(); }, [load]);

  const done = async (f) => {
    await supabase.from('crm_followups').update({ done: true, done_at: new Date().toISOString() }).eq('id', f.id);
    await supabase.from('crm_activity').insert({ kind: 'followup_done', client_id: f.client_id, text: 'تم التواصل مع ' + ((f.crm_clients && f.crm_clients.name) || 'عميل') });
    load();
  };

  if (!d) {
    return (
      <Shell dark active="/dashboard" title="لوحة التحكم">
        <div className="card pad mut">جاري التحميل…</div>
      </Shell>
    );
  }

  const maxStage = Math.max(1, ...d.stageCounts.map((s) => s.n));

  return (
    <Shell
      dark
      active="/dashboard"
      title="لوحة التحكم — العرض البديل (١)"
      sub="غرفة قيادة: أرقام كبيرة وخط صفقات أفقي"
      actions={<a className="btn" href="/dashboard">العرض الأساسي</a>}
    >
      <div className="hero">
        <div className="it">
          <div className="lb">عملاء جدد هذا الشهر</div>
          <div className="vl">{num(d.newThisMonth.length)}</div>
        </div>
        <div className="it">
          <div className="lb">متابعات متأخرة</div>
          <div className="vl" style={{ color: d.overdue.length ? '#FF9B8F' : '#8BE0BC' }}>{num(d.overdue.length)}</div>
        </div>
        <div className="it">
          <div className="lb">صفقات مفتوحة</div>
          <div className="vl">{num(d.open.length)}</div>
        </div>
        <div className="it">
          <div className="lb">قيمة الشغل المفتوح</div>
          <div className="vl">{moneyShort(d.openValue)} <small>ج.م</small></div>
        </div>
      </div>

      <div className="grid g23" style={{ marginTop: 16 }}>
        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-h">
              <h3>خط الصفقات</h3>
              <span className="more">إجمالي {d.clients.length} عميل</span>
            </div>
            <div className="card-b" style={{ display: 'grid', gap: 14 }}>
              {d.stageCounts.map((s) => (
                <div key={s.k}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 5 }}>
                    <span style={{ fontWeight: 700 }}>{s.ar}</span>
                    <span className="num mut">{s.n}</span>
                  </div>
                  <div style={{ height: 8, background: 'rgba(255,255,255,.07)', borderRadius: 5, overflow: 'hidden' }}>
                    <div style={{ width: Math.max(2, (s.n / maxStage) * 100) + '%', height: '100%', borderRadius: 5, background: 'linear-gradient(90deg,#D6A64C,#B0802C)' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-h">
              <h3>متابعات النهاردة</h3>
              <span className="cnt">{d.today.length}</span>
            </div>
            <div className="rows">
              {d.today.length === 0 && <Empty title="مفيش متابعات النهاردة" />}
              {d.today.map((f) => <FollowRow key={f.id} f={f} onOpen={(id) => router.push('/clients?id=' + id)} onDone={done} />)}
            </div>
          </div>

          <div className="card">
            <div className="card-h">
              <h3>متأخرات محتاجة قرار</h3>
              <span className="cnt" style={{ background: 'rgba(176,42,32,.2)', color: '#FF9B8F' }}>{d.overdue.length}</span>
            </div>
            <div className="rows">
              {d.overdue.length === 0 && <Empty title="مفيش متأخرات — تمام" />}
              {d.overdue.slice(0, 5).map((f) => <FollowRow key={f.id} f={f} onOpen={(id) => router.push('/clients?id=' + id)} onDone={done} />)}
            </div>
          </div>
        </div>

        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-h">
              <h3>عملاء جدد — 14 يوم</h3>
              <span className="more num">{d.series.reduce((s, x) => s + x.n, 0)}</span>
            </div>
            <div className="card-b">
              <div className="dl">
                {d.series.map((s, i) => (
                  <i key={i} style={{ height: Math.max(4, (s.n / d.maxSeries) * 92) + 'px' }} title={dShort(s.day) + ' — ' + s.n} />
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'rgba(233,237,244,.45)', marginTop: 8 }}>
                <span>{dShort(d.series[0].day)}</span>
                <span>النهاردة</span>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-h">
              <h3>آخر العملاء</h3>
              <a className="more" href="/clients">الكل</a>
            </div>
            <div className="rows">
              {d.clients.slice(0, 5).map((c) => (
                <button className="row" key={c.id} onClick={() => router.push('/clients?id=' + c.id)}>
                  <div className="av">{initials(c.name)}</div>
                  <div className="t">
                    <div className="n">{c.name}</div>
                    <div className="m"><span>{c.district || 'بدون منطقة'}</span><span>{label(SOURCES, c.source)}</span></div>
                  </div>
                  <div className="end"><span className="price">{moneyShort(c.budget)}</span><StagePill stage={c.stage} /></div>
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-h"><h3>آخر النشاط</h3></div>
            <div className="tl">
              {d.acts.map((a) => (
                <div className="it" key={a.id}>
                  <div className="d" />
                  <div>
                    <div className="c" style={{ color: '#E9EDF4' }}>{a.text}</div>
                    <div className="w" style={{ color: 'rgba(233,237,244,.42)' }}>{dtShort(a.created_at)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
