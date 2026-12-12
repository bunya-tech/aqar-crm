'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Shell from '../components/Shell';
import Icon from '../components/Icon';
import { Empty } from '../components/ui';
import { supabase } from '../lib/supabase';
import {
  monthCollection,
  SOURCES,
  PSTATUS,
  label,
  money,
  moneyShort,
  num,
  csvDownload,
  monthLabel,
  todayISO,
  payStatusOf,
} from '../lib/crm';

const TONES = ['#B0802C', '#8A6A2A', '#C9A227', '#6B7686', '#0E7A57', '#1E48C4', '#7A4BC9', '#C0453A'];

const monthStart = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);

function Bars({ data, height = 190 }) {
  const max = Math.max(1, ...data.map((d) => d.v));
  const w = 620;
  const bw = w / data.length;
  return (
    <svg viewBox={'0 0 ' + w + ' ' + height} width="100%" height={height} role="img">
      {[0.25, 0.5, 0.75, 1].map((t, i) => (
        <line key={i} x1="0" x2={w} y1={height - 26 - t * (height - 46)} y2={height - 26 - t * (height - 46)} stroke="#EFEDE6" strokeWidth="1" />
      ))}
      {data.map((d, i) => {
        const h = (d.v / max) * (height - 46);
        const x = i * bw + bw * 0.18;
        return (
          <g key={i}>
            <rect x={x} y={height - 26 - h} width={bw * 0.64} height={Math.max(2, h)} rx="4" fill="#C39238" opacity={d.v ? 0.95 : 0.25} />
            <text x={x + bw * 0.32} y={height - 8} textAnchor="middle" fontSize="10" fill="#7A8493">{d.l}</text>
          </g>
        );
      })}
    </svg>
  );
}

function HBars({ data }) {
  const max = Math.max(1, ...data.map((d) => d.v));
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {data.map((d, i) => (
        <div key={i}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 5 }}>
            <span>{d.l}</span>
            <span className="num" style={{ color: '#4C5866', fontWeight: 700 }}>{d.txt || num(d.v)}</span>
          </div>
          <div className="pbar"><i style={{ width: (d.v / max) * 100 + '%', background: TONES[i % TONES.length] }} /></div>
        </div>
      ))}
    </div>
  );
}

function Donut({ data, size = 168 }) {
  const total = data.reduce((s, d) => s + d.v, 0) || 1;
  const r = (size - 26) / 2;
  const c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
      <svg width={size} height={size} viewBox={'0 0 ' + size + ' ' + size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EFEDE6" strokeWidth="18" />
        {data.map((d, i) => {
          const len = (d.v / total) * c;
          const el = (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={TONES[i % TONES.length]}
              strokeWidth="18"
              strokeDasharray={len + ' ' + (c - len)}
              strokeDashoffset={-acc}
            />
          );
          acc += len;
          return el;
        })}
      </svg>
      <div className="legend" style={{ flexDirection: 'column', gap: 8 }}>
        {data.map((d, i) => (
          <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <i style={{ background: TONES[i % TONES.length], width: 9, height: 9, borderRadius: 2 }} />
            {d.l}
            <b className="num" style={{ marginInlineStart: 6 }}>{d.v}</b>
            <span className="xs mut">({Math.round((d.v / total) * 100)}%)</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function Reports() {
  const [contracts, setContracts] = useState(null);
  const [clients, setClients] = useState([]);
  const [properties, setProperties] = useState([]);
  const [payments, setPayments] = useState([]);
  const [deals, setDeals] = useState([]);
  const [agents, setAgents] = useState([]);
  const isoLocal = (d) =>
    d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const [from, setFrom] = useState(() => {
    const d = new Date();
    return isoLocal(new Date(d.getFullYear(), d.getMonth() - 11, 1));
  });
  const [to, setTo] = useState(todayISO());
  const [target, setTarget] = useState('');

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('crm_month_target') : '';
    if (saved) setTarget(saved);
  }, []);

  const saveTarget = (v) => {
    setTarget(v);
    if (typeof window !== 'undefined') window.localStorage.setItem('crm_month_target', v);
  };

  const load = useCallback(async () => {
    const [c, cl, pr, pay, dl, ag] = await Promise.all([
      supabase.from('crm_contracts').select('*').order('start_date'),
      supabase.from('crm_clients').select('id,name,source,created_at,stage,budget'),
      supabase.from('crm_properties').select('id,title,status,price'),
      supabase.from('crm_payments').select('*'),
      supabase.from('crm_deals').select('id,title,value,stage,agent_id,created_at'),
      supabase.from('crm_agents').select('id,name'),
    ]);
    setContracts(c.data || []);
    setClients(cl.data || []);
    setProperties(pr.data || []);
    setPayments(pay.data || []);
    setDeals(dl.data || []);
    setAgents(ag.data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const inRange = (d) => {
    if (!d) return false;
    const t = new Date(d).getTime();
    return t >= new Date(from + 'T00:00:00').getTime() && t <= new Date(to + 'T23:59:59').getTime();
  };

  const sales = useMemo(() => (contracts || []).filter((c) => c.kind === 'sale' && inRange(c.start_date)), [contracts, from, to]);
  const rents = useMemo(() => (contracts || []).filter((c) => c.kind === 'rent' && inRange(c.start_date)), [contracts, from, to]);

  const monthly = useMemo(() => {
    const now = new Date();
    const out = [];
    for (let i = 11; i >= 0; i--) {
      const m = addMonths(monthStart(now), -i);
      const next = addMonths(m, 1);
      const v = sales
        .filter((c) => {
          const d = new Date(c.start_date);
          return d >= m && d < next;
        })
        .reduce((s, c) => s + (Number(c.value) || 0), 0);
      out.push({ l: monthLabel(m).split(' ')[0], v, full: monthLabel(m) });
    }
    return out;
  }, [sales]);

  const sources = useMemo(
    () =>
      SOURCES.map((s) => ({
        l: s.ar,
        v: clients.filter((c) => c.source === s.k).length,
      })).filter((x) => x.v > 0),
    [clients]
  );

  const statuses = useMemo(
    () => PSTATUS.map((s) => ({ l: s.ar, v: properties.filter((p) => p.status === s.k).length })),
    [properties]
  );

  const thisMonth = useMemo(() => monthCollection(payments), [payments]);

  const topAgents = useMemo(() => {
    const map = {};
    (deals || []).forEach((d) => {
      if (!d.agent_id) return;
      if (!inRange(d.created_at)) return;
      map[d.agent_id] = (map[d.agent_id] || 0) + (Number(d.value) || 0);
    });
    return Object.keys(map)
      .map((id) => ({
        l: (agents.find((a) => a.id === id) || {}).name || 'بدون اسم',
        v: map[id],
        txt: moneyShort(map[id]),
      }))
      .sort((a, b) => b.v - a.v)
      .slice(0, 6);
  }, [deals, agents, from, to]);

  const totals = useMemo(
    () => ({
      salesValue: sales.reduce((s, c) => s + (Number(c.value) || 0), 0),
      salesCount: sales.length,
      rentValue: rents.reduce((s, c) => s + (Number(c.value) || 0), 0),
      avg: sales.length ? sales.reduce((s, c) => s + (Number(c.value) || 0), 0) / sales.length : 0,
      periodPaid: payments.filter((p) => inRange(p.due_date)).reduce((s, p) => s + (Number(p.paid_amount) || 0), 0),
    }),
    [sales, rents, payments, from, to]
  );

  const exportMonthly = () =>
    csvDownload('monthly-sales.csv', [['الشهر', 'قيمة المبيعات'], ...monthly.map((m) => [m.full, m.v])]);

  const exportSources = () => csvDownload('client-sources.csv', [['المصدر', 'عدد العملاء'], ...sources.map((s) => [s.l, s.v])]);

  const exportStatuses = () => csvDownload('unit-status.csv', [['الحالة', 'عدد الوحدات'], ...statuses.map((s) => [s.l, s.v])]);

  const exportAgents = () => csvDownload('top-agents.csv', [['المندوب', 'قيمة الصفقات'], ...topAgents.map((a) => [a.l, a.v])]);

  return (
    <Shell active="/reports" title="التقارير" sub="أرقام الشغل الحقيقية من الداتا">
      <div className="card pad" style={{ marginBottom: 18, display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'end' }}>
        <div className="field">
          <label>من تاريخ</label>
          <input className="inp" type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={{ height: 38 }} />
        </div>
        <div className="field">
          <label>إلى تاريخ</label>
          <input className="inp" type="date" value={to} onChange={(e) => setTo(e.target.value)} style={{ height: 38 }} />
        </div>
        <div className="field">
          <label>مستهدف تحصيل الشهر (ج.م)</label>
          <input className="inp" value={target} onChange={(e) => saveTarget(e.target.value)} inputMode="numeric" placeholder="2000000" style={{ height: 38 }} />
        </div>
        <div className="xs mut" style={{ marginInlineStart: 'auto' }}>الفلاتر بتأثر على المبيعات والمصادر والوحدات والمندوبين</div>
      </div>

      <div className="grid g4" style={{ marginBottom: 8 }}>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div className="k-l"><Icon name="trend" size={14} /> مبيعات الفترة</div>
          <div className="k-v sm-num">{money(totals.salesValue)}</div>
          <div className="k-sub">قيمة عقود البيع اللي بدأت في الفترة ({totals.salesCount} عقد)</div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div className="k-l"><Icon name="wallet" size={14} /> محصّل الفترة</div>
          <div className="k-v sm-num">{money(totals.periodPaid)}</div>
          <div className="k-sub">المدفوع فعلًا من الأقساط المستحقة في الفترة</div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div className="k-l"><Icon name="alert" size={14} /> متأخرات</div>
          <div className="k-v sm-num">{money(thisMonth.lateValue)}</div>
          <div className="k-sub">أقساط متأخرة لحد النهاردة ({thisMonth.lateCount}) — مش مربوطة بالفترة</div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div className="k-l"><Icon name="money" size={14} /> متوسط العقد</div>
          <div className="k-v sm-num">{money(totals.avg)}</div>
          <div className="k-sub">متوسط قيمة عقد البيع الواحد في الفترة</div>
        </div>
      </div>
      <div className="xs mut" style={{ marginBottom: 20 }}>
        إيجارات الفترة: {money(totals.rentValue)} — بتتحسب لوحدها ومش داخلة في «مبيعات الفترة».
      </div>

      <div className="grid g23" style={{ marginBottom: 20 }}>
        <div className="chart-card">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <div>
              <h3>المبيعات شهريًا — آخر 12 شهر</h3>
              <div className="csub">قيمة عقود البيع المسجلة في كل شهر</div>
            </div>
            <button className="btn sm" style={{ marginInlineStart: 'auto' }} onClick={exportMonthly}><Icon name="download" size={14} /> CSV</button>
          </div>
          <Bars data={monthly} />
        </div>

        <div className="chart-card">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <div>
              <h3>حالات الوحدات</h3>
              <div className="csub">توزيع الوحدات على الحالة الحالية</div>
            </div>
            <button className="btn sm" style={{ marginInlineStart: 'auto' }} onClick={exportStatuses}><Icon name="download" size={14} /> CSV</button>
          </div>
          <Donut data={statuses} />
        </div>
      </div>

      <div className="grid g23" style={{ marginBottom: 20 }}>
        <div className="chart-card">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <div>
              <h3>مصادر العملاء</h3>
              <div className="csub">من فين العملاء بيجوا</div>
            </div>
            <button className="btn sm" style={{ marginInlineStart: 'auto' }} onClick={exportSources}><Icon name="download" size={14} /> CSV</button>
          </div>
          {sources.length ? <HBars data={sources} /> : <div className="mut sm">مفيش بيانات</div>}
        </div>

        <div className="chart-card">
          <h3>تحصيل الشهر مقابل المستهدف</h3>
          <div className="csub">المستهدف رقم بتكتبه بنفسك (بيتحفظ على الجهاز ده) — مش من الداتا</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <div style={{ fontSize: 26, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{money(thisMonth.cashIn)}</div>
            <div className="sm mut">من {money(thisMonth.dueValue)} مستحق الشهر</div>
          </div>
          <div className="pbar" style={{ marginTop: 12, height: 10 }}><i style={{ width: Math.min(100, thisMonth.pct) + '%' }} /></div>
          <div style={{ marginTop: 10, fontSize: 12, lineHeight: 1.8 }}>
            <div className="mut">نسبة تحصيل أقساط الشهر {thisMonth.pct}%{thisMonth.pct === 0 ? ' — لسه محصلش من أقساط الشهر ده' : ''}</div>
            <div className="mut" style={{ marginTop: 2 }}>المستهدف {target ? money(Number(target)) : '—'}</div>
          </div>
          <div className="xs mut" style={{ marginTop: 10, lineHeight: 1.8 }}>
            الرقم الكبير فوق هو كل اللي اتدفع خلال الشهر (أقساط أي شهر)، والنسبة اللي جنبه لأقساط الشهر ده بس.
            نسبة التحصيل الكلية من كل الأقساط المسجلة: <b>{thisMonth.portfolioPct}%</b>.
          </div>
          {Number(target) > 0 && (
            <div style={{ marginTop: 12 }}>
              <div className="xs mut" style={{ marginBottom: 6 }}>الوصول للمستهدف</div>
              <div className="pbar"><i style={{ width: Math.min(100, (thisMonth.cashIn / Number(target)) * 100) + '%' }} /></div>
              <div className="xs mut" style={{ marginTop: 6 }}>
                {Math.round((thisMonth.cashIn / Number(target)) * 100)}% من المستهدف
              </div>
            </div>
          )}
          <div className="ublock" style={{ marginTop: 14 }}>
            <h4><Icon name="alertCircle" size={13} /> متأخرات</h4>
            <div className="v">{money(thisMonth.lateValue)} · {thisMonth.lateCount} قسط</div>
          </div>
        </div>
      </div>

      <div className="chart-card">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <h3>أعلى المندوبين</h3>
            <div className="csub">قيمة الصفقات المسجلة لكل مندوب في الفترة</div>
          </div>
          <button className="btn sm" style={{ marginInlineStart: 'auto' }} onClick={exportAgents}><Icon name="download" size={14} /> CSV</button>
        </div>
        {topAgents.length ? <HBars data={topAgents} /> : <div className="mut sm">مفيش صفقات مسجلة على مندوبين في الفترة دي.</div>}
      </div>

      {contracts === null && <div className="card pad mut" style={{ marginTop: 18 }}>جاري التحميل…</div>}
      {contracts !== null && sales.length === 0 && (
        <div className="card" style={{ marginTop: 18 }}>
          <Empty title="مفيش عقود بيع في الفترة دي" sub="سجّل عقد بيع أو غيّر المدى الزمني." />
        </div>
      )}
    </Shell>
  );
}
