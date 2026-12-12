'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Shell from '../components/Shell';
import Icon from '../components/Icon';
import { askConfirm } from '../components/Confirm';
import { Pill, Empty, Modal } from '../components/ui';
import { supabase } from '../lib/supabase';
import { DEAL_STAGES, label, money, dShort, saveDeal, logActivity, todayISO, badNum } from '../lib/crm';

const blank = () => ({
  client_id: '',
  property_id: '',
  agent_id: '',
  title: '',
  value: '',
  stage: 'new',
  expected_close: '',
  notes: '',
});

function DealForm({ initial, clients, properties, agents, onClose, onSaved }) {
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async () => {
    if (!f.client_id && !f.title.trim()) {
      setErr('اختار عميل أو اكتب عنوان للصفقة');
      return;
    }
    if (badNum(f.value)) {
      setErr('قيمة الصفقة لازم تكون رقم موجب');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const client = clients.find((c) => c.id === f.client_id);
      const prop = properties.find((p) => p.id === f.property_id);
      const title = f.title.trim() || (client ? client.name : '') + (prop ? ' — ' + prop.title : '');
      const saved = await saveDeal(
        {
          client_id: f.client_id || null,
          property_id: f.property_id || null,
          agent_id: f.agent_id || null,
          title,
          value: f.value === '' ? null : Number(f.value),
          stage: f.stage,
          expected_close: f.expected_close || null,
          notes: f.notes || null,
          updated_at: new Date().toISOString(),
        },
        f.id
      );
      await logActivity(f.id ? 'deal_updated' : 'deal_added', (f.id ? 'تعديل صفقة: ' : 'صفقة جديدة: ') + saved.title, f.client_id || null);
      onSaved(saved);
    } catch {
      setErr('مش قادر أحفظ الصفقة. راجع البيانات وجرب تاني.');
      setBusy(false);
    }
  };

  return (
    <Modal
      title={f.id ? 'تعديل الصفقة' : 'صفقة جديدة'}
      onClose={onClose}
      footer={
        <>
          <button className="btn pri" onClick={submit} disabled={busy}>
            <Icon name="check" size={15} /> {busy ? 'جاري الحفظ…' : 'حفظ'}
          </button>
          <button className="btn ghost" onClick={onClose}>إلغاء</button>
        </>
      }
    >
      <div className="formgrid">
        <div className="field">
          <label>العميل</label>
          <select className="inp" value={f.client_id} onChange={set('client_id')}>
            <option value="">بدون عميل</option>
            {clients.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
        </div>
        <div className="field">
          <label>الوحدة</label>
          <select className="inp" value={f.property_id} onChange={set('property_id')}>
            <option value="">بدون وحدة</option>
            {properties.map((p) => (<option key={p.id} value={p.id}>{p.title}</option>))}
          </select>
        </div>
        <div className="field">
          <label>المندوب</label>
          <select className="inp" value={f.agent_id} onChange={set('agent_id')}>
            <option value="">بدون مندوب</option>
            {agents.map((a) => (<option key={a.id} value={a.id}>{a.name}</option>))}
          </select>
        </div>
        <div className="field">
          <label>المرحلة</label>
          <select className="inp" value={f.stage} onChange={set('stage')}>
            {DEAL_STAGES.map((s) => (<option key={s.k} value={s.k}>{s.ar}</option>))}
          </select>
        </div>
        <div className="field">
          <label>قيمة الصفقة (ج.م)</label>
          <input className="inp" value={f.value} onChange={set('value')} inputMode="numeric" placeholder="2500000" />
        </div>
        <div className="field">
          <label>تاريخ الإغلاق المتوقع</label>
          <input className="inp" type="date" value={f.expected_close} onChange={set('expected_close')} />
        </div>
        <div className="field full">
          <label>عنوان الصفقة (اختياري)</label>
          <input className="inp" value={f.title} onChange={set('title')} placeholder="مثال: شقة الحي الأول — كاش" />
        </div>
        <div className="field full">
          <label>ملاحظات</label>
          <textarea className="inp" value={f.notes || ''} onChange={set('notes')} placeholder="تفاصيل التفاوض، الدفعة المقدمة…" />
        </div>
        {err && <div className="err full">{err}</div>}
      </div>
    </Modal>
  );
}

export default function Deals() {
  const [rows, setRows] = useState(null);
  const [clients, setClients] = useState([]);
  const [properties, setProperties] = useState([]);
  const [agents, setAgents] = useState([]);
  const [form, setForm] = useState(null);
  const [stage, setStage] = useState('all');
  const [agent, setAgent] = useState('all');
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    const [d, c, p, a] = await Promise.all([
      supabase.from('crm_deals').select('*').order('created_at', { ascending: false }),
      supabase.from('crm_clients').select('id,name').order('name'),
      supabase.from('crm_properties').select('id,title,price').order('title'),
      supabase.from('crm_agents').select('id,name').order('name'),
    ]);
    setRows(d.data || []);
    setClients(c.data || []);
    setProperties(p.data || []);
    setAgents(a.data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const nameOf = (arr, id) => (arr.find((x) => x.id === id) || {}).name || '—';
  const propOf = (id) => (properties.find((x) => x.id === id) || {}).title || '—';

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (rows || []).filter((d) => {
      if (stage !== 'all' && d.stage !== stage) return false;
      if (agent !== 'all' && d.agent_id !== agent) return false;
      if (!term) return true;
      return [d.title, nameOf(clients, d.client_id), propOf(d.property_id)].join(' ').toLowerCase().includes(term);
    });
  }, [rows, stage, agent, q, clients, properties]);

  const totals = useMemo(() => {
    const open = filtered.filter((d) => !['won', 'lost'].includes(d.stage));
    return {
      count: filtered.length,
      open: open.length,
      value: open.reduce((s, d) => s + (Number(d.value) || 0), 0),
      won: filtered.filter((d) => d.stage === 'won').reduce((s, d) => s + (Number(d.value) || 0), 0),
    };
  }, [filtered]);

  const remove = async (d) => {
    const okDel = await askConfirm({ title: 'حذف الصفقة؟', body: 'هيتم حذف صفقة «' + (d.title || '') + '». الخطوة دي مفيش رجوع فيها.', ok: 'احذف الصفقة' });
    if (!okDel) return;
    await supabase.from('crm_deals').delete().eq('id', d.id);
    await logActivity('deal_deleted', 'حذف صفقة: ' + (d.title || ''), d.client_id || null);
    load();
  };

  return (
    <Shell
      active="/deals"
      title="الصفقات"
      sub={rows ? filtered.length + ' صفقة' : 'جاري التحميل…'}
      actions={
        <button className="btn pri" onClick={() => setForm(blank())}>
          <Icon name="plus" size={16} /> صفقة جديدة
        </button>
      }
    >
      <div className="card pad" style={{ marginBottom: 18 }}>
        <div className="ufilter ufilter-3">
          <div className="field">
            <label>بحث</label>
            <div className="search" style={{ width: '100%' }}>
              <Icon name="search" size={16} />
              <input style={{ width: '100%' }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="عنوان الصفقة أو العميل…" aria-label="بحث في الصفقات" />
            </div>
          </div>
          <div className="field">
            <label>المرحلة</label>
            <select className="inp" value={stage} onChange={(e) => setStage(e.target.value)}>
              <option value="all">كل المراحل</option>
              {DEAL_STAGES.map((s) => (<option key={s.k} value={s.k}>{s.ar}</option>))}
            </select>
          </div>
          <div className="field">
            <label>المندوب</label>
            <select className="inp" value={agent} onChange={(e) => setAgent(e.target.value)}>
              <option value="all">كل المندوبين</option>
              {agents.map((a) => (<option key={a.id} value={a.id}>{a.name}</option>))}
            </select>
          </div>
          <button className="btn" style={{ height: 38 }} onClick={() => { setQ(''); setStage('all'); setAgent('all'); }}>
            <Icon name="filter" size={15} /> تصفير
          </button>
        </div>
      </div>

      <div className="grid g4" style={{ marginBottom: 18 }}>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div className="k-l"><Icon name="handshake" size={14} /> عدد الصفقات</div>
          <div className="k-v">{totals.count}</div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div className="k-l"><Icon name="target" size={14} /> صفقات مفتوحة</div>
          <div className="k-v">{totals.open}</div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div className="k-l"><Icon name="money" size={14} /> قيمة المفتوح</div>
          <div className="k-v sm-num">{money(totals.value)}</div>
        </div>
        <div className="card" style={{ padding: '16px 18px' }}>
          <div className="k-l"><Icon name="checkCircle" size={14} /> قيمة المقفول</div>
          <div className="k-v sm-num">{money(totals.won)}</div>
        </div>
      </div>

      {rows === null && <div className="card pad mut">جاري التحميل…</div>}
      {rows !== null && filtered.length === 0 && (
        <div className="card"><Empty title="مفيش صفقات" sub="أضف أول صفقة من زرار «صفقة جديدة»." /></div>
      )}

      {rows !== null && filtered.length > 0 && (
        <div className="card" style={{ padding: '18px 6px 6px' }}>
          <table className="utable">
            <thead>
              <tr>
                <th style={{ paddingInlineStart: 18 }}>الصفقة</th>
                <th>العميل</th>
                <th>الوحدة</th>
                <th>المندوب</th>
                <th>القيمة</th>
                <th>المرحلة</th>
                <th>إغلاق متوقع</th>
                <th style={{ paddingInlineEnd: 18 }}>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => {
                const st = DEAL_STAGES.find((s) => s.k === d.stage) || DEAL_STAGES[0];
                return (
                  <tr key={d.id}>
                    <td style={{ paddingInlineStart: 18 }}>
                      <div className="ut">
                        <span className="ic"><Icon name="handshake" size={15} /></span>
                        <span>
                          {d.title || 'بدون عنوان'}
                          <div className="usub">{d.notes ? String(d.notes).slice(0, 42) : '—'}</div>
                        </span>
                      </div>
                    </td>
                    <td className="mut">{nameOf(clients, d.client_id)}</td>
                    <td className="mut">{propOf(d.property_id)}</td>
                    <td className="mut">{nameOf(agents, d.agent_id)}</td>
                    <td className="uprice">{money(d.value)}</td>
                    <td><Pill tone={st.tone}>{st.ar}</Pill></td>
                    <td className="mut">{d.expected_close ? dShort(d.expected_close) : '—'}</td>
                    <td style={{ paddingInlineEnd: 18 }}>
                      <div className="uact">
                        <button className="iconbtn" title="تعديل" onClick={() => setForm({ ...d, value: d.value ?? '', client_id: d.client_id || '', property_id: d.property_id || '', agent_id: d.agent_id || '', expected_close: d.expected_close || '', notes: d.notes || '' })}>
                          <Icon name="edit" size={15} />
                        </button>
                        <button className="iconbtn" title="حذف" onClick={() => remove(d)}>
                          <Icon name="trash" size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="ucards" style={{ padding: '0 12px 12px' }}>
            {filtered.map((d) => {
              const st = DEAL_STAGES.find((s) => s.k === d.stage) || DEAL_STAGES[0];
              return (
                <div className="ucard" key={d.id}>
                  <div className="uh">
                    <span className="ic"><Icon name="handshake" size={16} /></span>
                    <span style={{ minWidth: 0 }}>
                      <div className="ut">{d.title || 'بدون عنوان'}</div>
                      <div className="usub">{nameOf(clients, d.client_id)} · {nameOf(agents, d.agent_id)}</div>
                    </span>
                    <span style={{ marginInlineStart: 'auto' }}><Pill tone={st.tone}>{st.ar}</Pill></span>
                  </div>
                  <div className="umeta">
                    <span><Icon name="building" size={13} /> {propOf(d.property_id)}</span>
                    <span><Icon name="calendar" size={13} /> {d.expected_close ? dShort(d.expected_close) : '—'}</span>
                  </div>
                  <div className="ufoot">
                    <span className="uprice">{money(d.value)}</span>
                    <button className="btn sm" onClick={() => setForm({ ...d, value: d.value ?? '', client_id: d.client_id || '', property_id: d.property_id || '', agent_id: d.agent_id || '', expected_close: d.expected_close || '', notes: d.notes || '' })}>
                      <Icon name="edit" size={14} /> تعديل
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {form && (
        <DealForm
          initial={form}
          clients={clients}
          properties={properties}
          agents={agents}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); load(); }}
        />
      )}
    </Shell>
  );
}
