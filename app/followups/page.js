'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Shell from '../components/Shell';
import Icon from '../components/Icon';
import { StagePill, Empty, Modal } from '../components/ui';
import { supabase } from '../lib/supabase';
import { loadDashboard, dShort, relDay, tShort, dtShort, initials, logActivity } from '../lib/crm';

export default function Followups() {
  const router = useRouter();
  const [d, setD] = useState(null);
  const [tab, setTab] = useState('today');
  const [tabSet, setTabSet] = useState(false);
  const [form, setForm] = useState(null);
  const [clients, setClients] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const data = await loadDashboard();
    setD(data);
    setTab((t) => (tabSet ? t : data.overdue.length && !data.today.length ? 'overdue' : t));
    setTabSet(true);
    const { data: cs } = await supabase.from('crm_clients').select('id,name,stage').order('name');
    setClients(cs || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const lists = useMemo(() => {
    if (!d) return { today: [], overdue: [], upcoming: [], done: [] };
    return { today: d.today, overdue: d.overdue, upcoming: d.upcoming, done: [] };
  }, [d]);

  const complete = async (f) => {
    await supabase.from('crm_followups').update({ done: true, done_at: new Date().toISOString() }).eq('id', f.id);
    const nm = (f.crm_clients && f.crm_clients.name) || '';
    await logActivity('followup_done', 'تم التواصل مع ' + nm, f.client_id);
    load();
  };

  const add = async (e) => {
    e.preventDefault();
    if (!form.client_id || !form.when) return;
    setBusy(true);
    await supabase.from('crm_followups').insert({
      client_id: form.client_id,
      due_at: new Date(form.when).toISOString(),
      note: form.note || null,
    });
    const c = clients.find((x) => x.id === form.client_id);
    await logActivity('followup_added', 'متابعة جديدة مع ' + (c ? c.name : 'عميل'), form.client_id);
    setBusy(false);
    setForm(null);
    load();
  };

  const rows = lists[tab] || [];

  return (
    <Shell
      active="/followups"
      title="المتابعات"
      sub="كل اللي محتاج تواصل، مرتب بالوقت"
      actions={
        <button className="btn pri" onClick={() => setForm({ client_id: '', when: '', note: '' })}>
          <Icon name="plus" size={16} stroke={2} /> متابعة جديدة
        </button>
      }
    >
      <div className="grid g4" style={{ marginBottom: 14 }}>
        <div className="card kpi" style={{ '--k': 'var(--red)' }}>
          <div className="lb"><span className="dot" /> متأخرة</div>
          <div className="vl">{d ? d.overdue.length : '—'}</div>
        </div>
        <div className="card kpi" style={{ '--k': 'var(--brass)' }}>
          <div className="lb"><span className="dot" /> النهاردة</div>
          <div className="vl">{d ? d.today.length : '—'}</div>
        </div>
        <div className="card kpi" style={{ '--k': 'var(--blue)' }}>
          <div className="lb"><span className="dot" /> الأسبوع الجاي</div>
          <div className="vl">{d ? d.upcoming.length : '—'}</div>
        </div>
        <div className="card kpi" style={{ '--k': 'var(--green)' }}>
          <div className="lb"><span className="dot" /> إجمالي المفتوح</div>
          <div className="vl">{d ? d.fups.length : '—'}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-h" style={{ gap: 12 }}>
          <div className="seg">
            <button className={tab === 'today' ? 'on' : ''} onClick={() => setTab('today')}>النهاردة ({d ? d.today.length : 0})</button>
            <button className={tab === 'overdue' ? 'on' : ''} onClick={() => setTab('overdue')}>متأخرة ({d ? d.overdue.length : 0})</button>
            <button className={tab === 'upcoming' ? 'on' : ''} onClick={() => setTab('upcoming')}>القادمة ({d ? d.upcoming.length : 0})</button>
          </div>
        </div>
        <div className="rows">
          {!d && <div className="empty">جاري التحميل…</div>}
          {d && rows.length === 0 && (
            <Empty
              title={tab === 'today' ? 'مفيش متابعات النهاردة' : tab === 'overdue' ? 'مفيش متأخرات' : 'مفيش متابعات قادمة'}
              sub="ضيف متابعة من هنا أو من كارت العميل."
            />
          )}
          {rows.map((f) => {
            const late = tab === 'overdue';
            return (
              <div className="row" key={f.id} style={{ cursor: 'default' }}>
                <div className="av" style={late ? { background: 'var(--red-soft)', color: 'var(--red)' } : undefined}>
                  {initials((f.crm_clients && f.crm_clients.name) || '؟')}
                </div>
                <div className="t">
                  <div className="n">
                    {(f.crm_clients && f.crm_clients.name) || 'عميل محذوف'}
                    {f.crm_clients && <StagePill stage={f.crm_clients.stage} />}
                  </div>
                  <div className="m">
                    <span><Icon name="clock" size={13} /> {relDay(f.due_at)} · {tShort(f.due_at)}</span>
                    {f.note && <span>{f.note}</span>}
                  </div>
                </div>
                <div className="end">
                  <a className="btn sm" href={'/clients?id=' + f.client_id}>فتح</a>
                  <button className="btn sm" onClick={() => complete(f)} style={{ color: 'var(--green)', borderColor: '#CFE7DD' }}>
                    <Icon name="check" size={15} /> تم
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {form && (
        <Modal
          title="متابعة جديدة"
          onClose={() => setForm(null)}
          footer={
            <>
              <button className="btn pri" onClick={add} disabled={busy || !form.client_id || !form.when}>إضافة</button>
              <button className="btn ghost" onClick={() => setForm(null)}>إلغاء</button>
            </>
          }
        >
          <div className="formgrid">
            <div className="field full">
              <label>العميل</label>
              <select className="inp" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
                <option value="">اختر العميل…</option>
                {clients.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
              </select>
            </div>
            <div className="field full">
              <label>موعد التواصل</label>
              <input className="inp" type="datetime-local" value={form.when} onChange={(e) => setForm({ ...form, when: e.target.value })} />
            </div>
            <div className="field full">
              <label>ملاحظة</label>
              <input className="inp" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="مثال: أرن عليه بعد المعاينة" />
            </div>
          </div>
        </Modal>
      )}
    </Shell>
  );
}
