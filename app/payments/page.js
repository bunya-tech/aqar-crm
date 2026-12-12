'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Shell from '../components/Shell';
import Icon from '../components/Icon';
import { Pill, Empty, Modal } from '../components/ui';
import { supabase } from '../lib/supabase';
import { PAY_STATUS, money, dShort, savePayment, logActivity, payStatusOf, todayISO, monthCollection } from '../lib/crm';

export default function Payments() {
  const [rows, setRows] = useState(null);
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [collect, setCollect] = useState(null);
  const [amount, setAmount] = useState('');
  const [collectErr, setCollectErr] = useState('');

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('crm_payments')
      .select('*, crm_contracts(id,kind,value,client_id,property_id,crm_clients(name),crm_properties(title))')
      .order('due_date', { ascending: true });
    setRows(data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const withStatus = useMemo(
    () => (rows || []).map((p) => ({ ...p, _st: payStatusOf(p) })),
    [rows]
  );

  const stats = useMemo(() => monthCollection(withStatus), [withStatus]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return withStatus.filter((p) => {
      if (tab !== 'all' && p._st !== tab) return false;
      if (!term) return true;
      const name = p.crm_contracts?.crm_clients?.name || '';
      const prop = p.crm_contracts?.crm_properties?.title || '';
      return (name + ' ' + prop).toLowerCase().includes(term);
    });
  }, [withStatus, tab, q]);

  const doCollect = async () => {
    if (!collect) return;
    const val = Number(amount);
    if (!amount || isNaN(val) || val <= 0) {
      setCollectErr('اكتب مبلغ أكبر من صفر');
      return;
    }
    setCollectErr('');
    const paid = (Number(collect.paid_amount) || 0) + val;
    const full = paid >= (Number(collect.amount) || 0);
    await savePayment(
      { paid_amount: paid, paid_at: todayISO(), status: full ? 'paid' : 'partial' },
      collect.id
    );
    await logActivity('payment_collected', 'تحصيل ' + money(val) + ' من ' + (collect.crm_contracts?.crm_clients?.name || 'عقد'), collect.crm_contracts?.client_id || null);
    setCollect(null);
    setAmount('');
    load();
  };

  return (
    <Shell
      active="/payments"
      title="التحصيل والأقساط"
      sub={rows ? withStatus.length + ' قسط مسجل' : 'جاري التحميل…'}
    >
      <div className="grid g4" style={{ marginBottom: 18 }}>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div className="k-l"><Icon name="alertCircle" size={14} /> متأخرات</div>
          <div className="k-v sm-num">{money(stats.lateValue)}</div>
          <div className="k-sub">{stats.lateCount} قسط فات ميعاده ومتحصلش</div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div className="k-l"><Icon name="calendarClock" size={14} /> مستحق الشهر</div>
          <div className="k-v sm-num">{money(stats.dueValue)}</div>
          <div className="k-sub">الأقساط اللي استحقاقها الشهر ده</div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div className="k-l"><Icon name="wallet" size={14} /> محصّل الشهر</div>
          <div className="k-v sm-num">{money(stats.cashIn)}</div>
          <div className="k-sub">كل اللي اتدفع خلال الشهر (أقساط أي شهر)</div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div className="k-l"><Icon name="gauge" size={14} /> نسبة التحصيل</div>
          <div className="k-v">{stats.pct}%</div>
          <div className="k-sub">مدفوع من أقساط الشهر ÷ مستحق الشهر{stats.pct === 0 ? ' — لسه محصلش من أقساط الشهر ده' : ''}</div>
          <div className="pbar" style={{ marginTop: 20 }}><i style={{ width: Math.min(100, stats.pct) + '%' }} /></div>
        </div>
      </div>

      <div className="xs mut" style={{ marginBottom: 18, lineHeight: 1.9 }}>
        نسبة التحصيل الكلية من كل الأقساط المسجلة:{' '}
        <b>{stats.portfolioPct}%</b>.
      </div>

      <div className="card pad" style={{ marginBottom: 18, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="tabs">
          <button className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>الكل</button>
          {PAY_STATUS.map((s) => (
            <button key={s.k} className={tab === s.k ? 'on' : ''} onClick={() => setTab(s.k)}>{s.ar}</button>
          ))}
        </div>
        <div className="search" style={{ width: 260, marginInlineStart: 'auto' }}>
          <Icon name="search" size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم العميل أو الوحدة…" aria-label="بحث في الأقساط" />
        </div>
      </div>

      {rows === null && <div className="card pad mut">جاري التحميل…</div>}
      {rows !== null && filtered.length === 0 && (
        <div className="card"><Empty title="مفيش أقساط في القسم ده" sub="الأقساط بتتضاف من كارت العقد." /></div>
      )}

      {rows !== null && filtered.length > 0 && (
        <div className="card" style={{ padding: '18px 6px 6px' }}>
          <table className="utable">
            <thead>
              <tr>
                <th style={{ paddingInlineStart: 18 }}>العميل / العقد</th>
                <th>الاستحقاق</th>
                <th>المبلغ</th>
                <th>المدفوع</th>
                <th>المتبقي</th>
                <th>الحالة</th>
                <th style={{ paddingInlineEnd: 18 }}>تحصيل</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const st = PAY_STATUS.find((s) => s.k === p._st) || PAY_STATUS[0];
                const remaining = (Number(p.amount) || 0) - (Number(p.paid_amount) || 0);
                return (
                  <tr key={p.id}>
                    <td style={{ paddingInlineStart: 18 }}>
                      <div className="ut">
                        <span className="ic"><Icon name="receipt" size={15} /></span>
                        <span>
                          {p.crm_contracts?.crm_clients?.name || 'بدون عميل'}
                          <div className="usub">{p.crm_contracts?.crm_properties?.title || 'بدون وحدة'}{p.note ? ' · ' + p.note : ''}</div>
                        </span>
                      </div>
                    </td>
                    <td className="mut">{dShort(p.due_date)}</td>
                    <td className="uprice">{money(p.amount)}</td>
                    <td className="num">{money(p.paid_amount)}</td>
                    <td className="num" style={{ fontWeight: 700 }}>{money(remaining > 0 ? remaining : 0)}</td>
                    <td><Pill tone={st.tone}>{st.ar}</Pill></td>
                    <td style={{ paddingInlineEnd: 18 }}>
                      {p._st !== 'paid' ? (
                        <button
                          className="btn sm pri"
                          onClick={() => { setCollect(p); setAmount(String(remaining > 0 ? remaining : '')); }}
                        >
                          <Icon name="check" size={13} /> تحصيل
                        </button>
                      ) : (
                        <span className="xs mut">{p.paid_at ? dShort(p.paid_at) : '—'}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="ucards" style={{ padding: '0 12px 12px' }}>
            {filtered.map((p) => {
              const st = PAY_STATUS.find((s) => s.k === p._st) || PAY_STATUS[0];
              const remaining = (Number(p.amount) || 0) - (Number(p.paid_amount) || 0);
              return (
                <div className="ucard" key={p.id}>
                  <div className="uh">
                    <span className="ic"><Icon name="receipt" size={16} /></span>
                    <span style={{ minWidth: 0 }}>
                      <div className="ut">{p.crm_contracts?.crm_clients?.name || 'بدون عميل'}</div>
                      <div className="usub">{dShort(p.due_date)} · {p.crm_contracts?.crm_properties?.title || 'بدون وحدة'}</div>
                    </span>
                    <span style={{ marginInlineStart: 'auto' }}><Pill tone={st.tone}>{st.ar}</Pill></span>
                  </div>
                  <div className="ufoot">
                    <span className="uprice">{money(p.amount)}</span>
                    {p._st !== 'paid' ? (
                      <button className="btn sm pri" onClick={() => { setCollect(p); setAmount(String(remaining > 0 ? remaining : '')); }}>
                        <Icon name="check" size={13} /> تحصيل
                      </button>
                    ) : (
                      <span className="xs mut">اتحصّل {dShort(p.paid_at)}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {collect && (
        <Modal
          title="تحصيل قسط"
          onClose={() => setCollect(null)}
          footer={
            <>
              <button className="btn pri" onClick={doCollect}><Icon name="check" size={15} /> تأكيد التحصيل</button>
              <button className="btn ghost" onClick={() => setCollect(null)}>إلغاء</button>
            </>
          }
        >
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="sm mut">
              {collect.crm_contracts?.crm_clients?.name || 'بدون عميل'} · مستحق {dShort(collect.due_date)} · إجمالي القسط {money(collect.amount)}
            </div>
            <div className="field">
              <label>المبلغ المحصّل</label>
              <input className="inp" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" autoFocus />
            </div>
            {collectErr && <div className="err">{collectErr}</div>}
          </div>
        </Modal>
      )}
    </Shell>
  );
}
