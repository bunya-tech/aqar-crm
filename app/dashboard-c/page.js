'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Shell from '../components/Shell';
import Icon from '../components/Icon';
import { StagePill, Empty, Ring } from '../components/ui';
import { supabase } from '../lib/supabase';
import { loadDashboard, moneyShort, num, dShort, dtShort, initials, relDay, tShort, label, PTYPES } from '../lib/crm';

export default function DashboardC() {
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
    return <Shell active="/dashboard" title="لوحة التحكم"><div className="card pad mut">جاري التحميل…</div></Shell>;
  }

  const total = Math.max(1, d.clients.length);

  return (
    <Shell
      active="/dashboard"
      title="لوحة التحكم — العرض البديل (٢)"
      sub="توزيع بالدوائر وثلاث أعمدة على شكل لوحة"
      actions={<a className="btn" href="/dashboard">العرض الأساسي</a>}
    >
      <div className="band" style={{ marginBottom: 16 }}>
        <div className="b">
          <div className="lb">عملاء جدد</div>
          <div className="vl">{num(d.newThisMonth.length)}</div>
        </div>
        <div className="b">
          <div className="lb">متابعات متأخرة</div>
          <div className="vl" style={{ color: d.overdue.length ? 'var(--red)' : 'var(--green)' }}>{num(d.overdue.length)}</div>
        </div>
        <div className="b">
          <div className="lb">قيمة الصفقات المفتوحة</div>
          <div className="vl">{moneyShort(d.openValue)} <span className="sm mut">ج.م</span></div>
        </div>
      </div>

      <div className="board">
        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-h"><h3>توزيع المراحل</h3><span className="more num">{d.clients.length}</span></div>
            {d.stageCounts.map((s) => (
              <div className="ring" key={s.k}>
                <Ring pct={(s.n / total) * 100} tone={'var(--' + s.tone + ')'} />
                <div>
                  <div className="rl">{s.ar}</div>
                  <div className="rv">{Math.round((s.n / total) * 100)}% من العملاء</div>
                </div>
                <div className="rr num">{s.n}</div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-h"><h3>آخر النشاط</h3></div>
            <div className="tl">
              {d.acts.length === 0 && <div className="empty">مفيش نشاط</div>}
              {d.acts.map((a) => (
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
        </div>

        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-h"><h3>متابعات النهاردة</h3><span className="cnt">{d.today.length}</span></div>
            <div className="rows">
              {d.today.length === 0 && <Empty title="مفيش متابعات النهاردة" />}
              {d.today.map((f) => (
                <div className="row" key={f.id} style={{ cursor: 'default' }}>
                  <div className="av br">{initials((f.crm_clients && f.crm_clients.name) || '؟')}</div>
                  <div className="t">
                    <div className="n">{(f.crm_clients && f.crm_clients.name) || '—'}</div>
                    <div className="m"><span><Icon name="clock" size={12} /> {tShort(f.due_at)}</span>{f.note && <span>{f.note}</span>}</div>
                  </div>
                  <div className="end">
                    <button className="iconbtn" onClick={() => done(f)} style={{ color: 'var(--green)' }}><Icon name="check" size={16} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-h">
              <h3 style={{ color: 'var(--red)' }}>متأخرة</h3>
              <span className="cnt" style={{ background: 'var(--red-soft)', color: 'var(--red)' }}>{d.overdue.length}</span>
            </div>
            <div className="rows">
              {d.overdue.length === 0 && <Empty title="مفيش متأخرات" />}
              {d.overdue.slice(0, 4).map((f) => (
                <button className="row" key={f.id} onClick={() => router.push('/clients?id=' + f.client_id)}>
                  <div className="av" style={{ background: 'var(--red-soft)', color: 'var(--red)' }}>{initials((f.crm_clients && f.crm_clients.name) || '؟')}</div>
                  <div className="t">
                    <div className="n">{(f.crm_clients && f.crm_clients.name) || '—'}</div>
                    <div className="m"><span>{relDay(f.due_at)}</span></div>
                  </div>
                  <div className="end"><Icon name="arrowBack" size={15} style={{ color: 'var(--faint)' }} /></div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-h"><h3>أحدث العملاء</h3><a className="more" href="/clients">الكل</a></div>
            <div className="rows">
              {d.clients.slice(0, 6).map((c) => (
                <button className="row" key={c.id} onClick={() => router.push('/clients?id=' + c.id)}>
                  <div className="av br">{initials(c.name)}</div>
                  <div className="t">
                    <div className="n">{c.name}</div>
                    <div className="m"><span>{c.district || 'بدون منطقة'}</span></div>
                  </div>
                  <div className="end"><StagePill stage={c.stage} /></div>
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-h"><h3>وحدات متاحة</h3><a className="more" href="/properties">الكل</a></div>
            <div className="rows">
              {d.props.filter((p) => p.status === 'available').slice(0, 4).map((p) => (
                <div className="row" key={p.id} style={{ cursor: 'default' }}>
                  <div className="av"><Icon name="building" size={17} /></div>
                  <div className="t">
                    <div className="n" style={{ fontSize: 13.5 }}>{p.title}</div>
                    <div className="m"><span>{label(PTYPES, p.type)} · {p.district || '—'}</span></div>
                  </div>
                  <div className="end"><span className="price">{moneyShort(p.price)}</span></div>
                </div>
              ))}
              {d.props.filter((p) => p.status === 'available').length === 0 && <Empty title="مفيش وحدات متاحة" />}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
