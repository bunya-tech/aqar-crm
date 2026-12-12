'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Shell from '../components/Shell';
import Icon from '../components/Icon';
import { askConfirm } from '../components/Confirm';
import { Pill, Empty, Modal } from '../components/ui';
import { supabase } from '../lib/supabase';
import { AGENT_ROLES, label, money, saveAgent, saveOwner, saveTenant, saveCommission, logActivity, waLink, telLink, badPhone } from '../lib/crm';

const TABS = [
  { k: 'owners', ar: 'المالكين', icon: 'key' },
  { k: 'tenants', ar: 'المستأجرين', icon: 'home' },
  { k: 'agents', ar: 'المندوبين', icon: 'briefcase' },
  { k: 'commissions', ar: 'العمولات', icon: 'percent' },
];

function PartyForm({ kind, initial, onClose, onSaved }) {
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async () => {
    if (!f.name || !f.name.trim()) {
      setErr('الاسم مطلوب');
      return;
    }
    if (badPhone(f.phone)) {
      setErr('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01');
      return;
    }
    if (kind === 'agents' && f.commission_pct !== '' && (isNaN(Number(f.commission_pct)) || Number(f.commission_pct) < 0 || Number(f.commission_pct) > 100)) {
      setErr('نسبة العمولة لازم تكون رقم بين 0 و100');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const fn = kind === 'owners' ? saveOwner : kind === 'tenants' ? saveTenant : saveAgent;
      const payload =
        kind === 'agents'
          ? { name: f.name.trim(), phone: f.phone || null, role: f.role || 'agent', commission_pct: f.commission_pct === '' ? 0 : Number(f.commission_pct), active: true }
          : { name: f.name.trim(), phone: f.phone || null, notes: f.notes || null };
      const saved = await fn(payload, f.id);
      await logActivity(kind + '_saved', (f.id ? 'تعديل ' : 'إضافة ') + (kind === 'owners' ? 'مالك' : kind === 'tenants' ? 'مستأجر' : 'مندوب') + ': ' + saved.name, null);
      onSaved(saved);
    } catch {
      setErr('مش قادر أحفظ. جرب تاني.');
      setBusy(false);
    }
  };

  return (
    <Modal
      title={(f.id ? 'تعديل ' : 'إضافة ') + (kind === 'owners' ? 'مالك' : kind === 'tenants' ? 'مستأجر' : 'مندوب')}
      onClose={onClose}
      footer={
        <>
          <button className="btn pri" onClick={submit} disabled={busy}><Icon name="check" size={15} /> {busy ? 'جاري الحفظ…' : 'حفظ'}</button>
          <button className="btn ghost" onClick={onClose}>إلغاء</button>
        </>
      }
    >
      <div className="formgrid">
        <div className="field full">
          <label>الاسم *</label>
          <input className="inp" value={f.name || ''} onChange={set('name')} autoFocus />
        </div>
        <div className="field">
          <label>التليفون</label>
          <input className="inp" value={f.phone || ''} onChange={set('phone')} inputMode="tel" placeholder="01xxxxxxxxx" />
        </div>
        {kind === 'agents' && (
          <>
            <div className="field">
              <label>الدور</label>
              <select className="inp" value={f.role || 'agent'} onChange={set('role')}>
                {AGENT_ROLES.map((r) => (<option key={r.k} value={r.k}>{r.ar}</option>))}
              </select>
            </div>
            <div className="field">
              <label>نسبة العمولة %</label>
              <input className="inp" value={f.commission_pct ?? ''} onChange={set('commission_pct')} inputMode="decimal" placeholder="2.5" />
            </div>
          </>
        )}
        {kind !== 'agents' && (
          <div className="field full">
            <label>ملاحظات</label>
            <textarea className="inp" value={f.notes || ''} onChange={set('notes')} />
          </div>
        )}
        {err && <div className="err full">{err}</div>}
      </div>
    </Modal>
  );
}

function CommissionForm({ initial, deals, agents, onClose, onSaved }) {
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async () => {
    if (f.amount !== '' && (isNaN(Number(f.amount)) || Number(f.amount) < 0)) {
      setErr('قيمة العمولة لازم تكون رقم موجب');
      return;
    }
    setBusy(true);
    await saveCommission(
      {
        deal_id: f.deal_id || null,
        agent_id: f.agent_id || null,
        amount: f.amount === '' ? 0 : Number(f.amount),
        pct: f.pct === '' ? null : Number(f.pct),
        status: f.status || 'due',
      },
      f.id
    );
    setBusy(false);
    onSaved();
  };

  return (
    <Modal
      title={f.id ? 'تعديل عمولة' : 'عمولة جديدة'}
      onClose={onClose}
      footer={
        <>
          <button className="btn pri" onClick={submit} disabled={busy}><Icon name="check" size={15} /> حفظ</button>
          <button className="btn ghost" onClick={onClose}>إلغاء</button>
        </>
      }
    >
      <div className="formgrid">
        <div className="field">
          <label>الصفقة</label>
          <select className="inp" value={f.deal_id || ''} onChange={set('deal_id')}>
            <option value="">بدون صفقة</option>
            {deals.map((d) => (<option key={d.id} value={d.id}>{d.title || 'صفقة'}</option>))}
          </select>
        </div>
        <div className="field">
          <label>المندوب</label>
          <select className="inp" value={f.agent_id || ''} onChange={set('agent_id')}>
            <option value="">بدون مندوب</option>
            {agents.map((a) => (<option key={a.id} value={a.id}>{a.name}</option>))}
          </select>
        </div>
        <div className="field">
          <label>المبلغ (ج.م)</label>
          <input className="inp" value={f.amount ?? ''} onChange={set('amount')} inputMode="numeric" />
        </div>
        <div className="field">
          <label>النسبة %</label>
          <input className="inp" value={f.pct ?? ''} onChange={set('pct')} inputMode="decimal" />
        </div>
        <div className="field">
          <label>الحالة</label>
          <select className="inp" value={f.status || 'due'} onChange={set('status')}>
            <option value="due">مستحقة</option>
            <option value="paid">مدفوعة</option>
          </select>
        </div>
      </div>
    </Modal>
  );
}

export default function Contacts() {
  const [tab, setTab] = useState('owners');
  const [owners, setOwners] = useState(null);
  const [tenants, setTenants] = useState(null);
  const [agents, setAgents] = useState(null);
  const [commissions, setCommissions] = useState(null);
  const [deals, setDeals] = useState([]);
  const [form, setForm] = useState(null);
  const [cform, setCform] = useState(null);

  const load = useCallback(async () => {
    const [o, t, a, cm, dl] = await Promise.all([
      supabase.from('crm_owners').select('*').order('created_at', { ascending: false }),
      supabase.from('crm_tenants').select('*').order('created_at', { ascending: false }),
      supabase.from('crm_agents').select('*').order('created_at', { ascending: false }),
      supabase.from('crm_commissions').select('*').order('created_at', { ascending: false }),
      supabase.from('crm_deals').select('id,title').order('created_at', { ascending: false }),
    ]);
    setOwners(o.data || []);
    setTenants(t.data || []);
    setAgents(a.data || []);
    setCommissions(cm.data || []);
    setDeals(dl.data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const list = tab === 'owners' ? owners : tab === 'tenants' ? tenants : tab === 'agents' ? agents : commissions;

  const removeParty = async (kind, row) => {
    const okDel = await askConfirm({ title: 'تأكيد الحذف', body: 'هيتم حذف «' + (row.name || '') + '». الخطوة دي مفيش رجوع فيها.', ok: 'احذف' });
    if (!okDel) return;
    const table = kind === 'owners' ? 'crm_owners' : kind === 'tenants' ? 'crm_tenants' : 'crm_agents';
    await supabase.from(table).delete().eq('id', row.id);
    load();
  };

  const removeCommission = async (row) => {
    const okDel = await askConfirm({ title: 'حذف العمولة؟', body: 'هيتم حذف سجل العمولة ده. الخطوة دي مفيش رجوع فيها.', ok: 'احذف العمولة' });
    if (!okDel) return;
    await supabase.from('crm_commissions').delete().eq('id', row.id);
    load();
  };

  const agentName = (id) => (agents || []).find((a) => a.id === id)?.name || '—';
  const dealName = (id) => (deals || []).find((d) => d.id === id)?.title || '—';

  const commissionTotals = useMemo(() => {
    const all = commissions || [];
    return {
      due: all.filter((c) => c.status === 'due').reduce((s, c) => s + (Number(c.amount) || 0), 0),
      paid: all.filter((c) => c.status === 'paid').reduce((s, c) => s + (Number(c.amount) || 0), 0),
    };
  }, [commissions]);

  const addLabel = tab === 'owners' ? 'مالك جديد' : tab === 'tenants' ? 'مستأجر جديد' : tab === 'agents' ? 'مندوب جديد' : 'عمولة جديدة';

  return (
    <Shell
      active="/contacts"
      title="الأطراف"
      sub="مالكين ومستأجرين ومندوبين وعمولات"
      actions={
        <button
          className="btn pri"
          onClick={() => {
            if (tab === 'commissions') setCform({ deal_id: '', agent_id: '', amount: '', pct: '', status: 'due' });
            else setForm({ name: '', phone: '', notes: '', role: 'agent', commission_pct: '' });
          }}
        >
          <Icon name="plus" size={16} /> {addLabel}
        </button>
      }
    >
      <div className="card pad" style={{ marginBottom: 18, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="tabs">
          {TABS.map((t) => (
            <button key={t.k} className={tab === t.k ? 'on' : ''} onClick={() => setTab(t.k)}>{t.ar}</button>
          ))}
        </div>
        {tab === 'commissions' && (
          <div style={{ marginInlineStart: 'auto', display: 'flex', gap: 18, fontSize: 12.5, color: '#4C5866' }}>
            <span>مستحقة: <b>{money(commissionTotals.due)}</b></span>
            <span>مدفوعة: <b>{money(commissionTotals.paid)}</b></span>
          </div>
        )}
      </div>

      {list === null && <div className="card pad mut">جاري التحميل…</div>}
      {list !== null && list.length === 0 && (
        <div className="card"><Empty title="مفيش بيانات" sub={'أضف أول ' + addLabel.replace(' جديد', '') + ' من الزرار فوق.'} /></div>
      )}

      {list !== null && list.length > 0 && tab !== 'commissions' && (
        <div className="card" style={{ padding: '18px 6px 6px' }}>
          <table className="utable">
            <thead>
              <tr>
                <th style={{ paddingInlineStart: 18 }}>الاسم</th>
                <th>التليفون</th>
                {tab === 'agents' && <th>الدور</th>}
                {tab === 'agents' && <th>نسبة العمولة</th>}
                {tab !== 'agents' && <th>ملاحظات</th>}
                <th style={{ paddingInlineEnd: 18 }}>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id}>
                  <td style={{ paddingInlineStart: 18 }}>
                    <div className="ut">
                      <span className="ic"><Icon name={tab === 'owners' ? 'key' : tab === 'tenants' ? 'home' : 'briefcase'} size={15} /></span>
                      <span>{r.name}</span>
                    </div>
                  </td>
                  <td className="num mut">{r.phone || '—'}</td>
                  {tab === 'agents' && <td className="mut">{label(AGENT_ROLES, r.role)}</td>}
                  {tab === 'agents' && <td className="num">{r.commission_pct ? r.commission_pct + '%' : '—'}</td>}
                  {tab !== 'agents' && <td className="mut">{r.notes ? String(r.notes).slice(0, 40) : '—'}</td>}
                  <td style={{ paddingInlineEnd: 18 }}>
                    <div className="uact">
                      {r.phone && (
                        <>
                          <a className="iconbtn" title="واتساب" href={waLink(r.phone)} target="_blank" rel="noreferrer"><Icon name="whatsapp" size={15} /></a>
                          <a className="iconbtn" title="اتصال" href={telLink(r.phone)}><Icon name="phone" size={15} /></a>
                        </>
                      )}
                      <button className="iconbtn" title="تعديل" onClick={() => setForm(r)}><Icon name="edit" size={15} /></button>
                      <button className="iconbtn" title="حذف" onClick={() => removeParty(tab, r)}><Icon name="trash" size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ucards" style={{ padding: '0 12px 12px' }}>
            {list.map((r) => (
              <div className="ucard" key={r.id}>
                <div className="uh">
                  <span className="ic"><Icon name={tab === 'owners' ? 'key' : tab === 'tenants' ? 'home' : 'briefcase'} size={16} /></span>
                  <span style={{ minWidth: 0 }}>
                    <div className="ut">{r.name}</div>
                    <div className="usub">{r.phone || 'بدون رقم'}{tab === 'agents' && r.commission_pct ? ' · عمولة ' + r.commission_pct + '%' : ''}</div>
                  </span>
                </div>
                <div className="ufoot">
                  <button className="btn sm" onClick={() => setForm(r)}><Icon name="edit" size={14} /> تعديل</button>
                  {r.phone && <a className="btn sm" href={telLink(r.phone)}><Icon name="phone" size={14} /> اتصال</a>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {list !== null && list.length > 0 && tab === 'commissions' && (
        <div className="card" style={{ padding: '18px 6px 6px' }}>
          <table className="utable">
            <thead>
              <tr>
                <th style={{ paddingInlineStart: 18 }}>الصفقة</th>
                <th>المندوب</th>
                <th>المبلغ</th>
                <th>النسبة</th>
                <th>الحالة</th>
                <th style={{ paddingInlineEnd: 18 }}>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id}>
                  <td style={{ paddingInlineStart: 18 }}>{dealName(c.deal_id)}</td>
                  <td className="mut">{agentName(c.agent_id)}</td>
                  <td className="uprice">{money(c.amount)}</td>
                  <td className="num">{c.pct ? c.pct + '%' : '—'}</td>
                  <td><Pill tone={c.status === 'paid' ? 'green' : 'amber'}>{c.status === 'paid' ? 'مدفوعة' : 'مستحقة'}</Pill></td>
                  <td style={{ paddingInlineEnd: 18 }}>
                    <div className="uact">
                      <button className="iconbtn" title="تعديل" onClick={() => setCform(c)}><Icon name="edit" size={15} /></button>
                      <button className="iconbtn" title="حذف" onClick={() => removeCommission(c)}><Icon name="trash" size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="ucards" style={{ padding: '0 12px 12px' }}>
            {list.map((c) => (
              <div className="ucard" key={c.id}>
                <div className="uh">
                  <span className="ic"><Icon name="percent" size={16} /></span>
                  <span style={{ minWidth: 0 }}>
                    <div className="ut">{dealName(c.deal_id)}</div>
                    <div className="usub">{agentName(c.agent_id)}</div>
                  </span>
                  <span style={{ marginInlineStart: 'auto' }}><Pill tone={c.status === 'paid' ? 'green' : 'amber'}>{c.status === 'paid' ? 'مدفوعة' : 'مستحقة'}</Pill></span>
                </div>
                <div className="ufoot">
                  <span className="uprice">{money(c.amount)}</span>
                  <button className="btn sm" onClick={() => setCform(c)}><Icon name="edit" size={14} /> تعديل</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {form && (
        <PartyForm
          kind={tab}
          initial={form}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); load(); }}
        />
      )}
      {cform && (
        <CommissionForm
          initial={cform}
          deals={deals}
          agents={agents || []}
          onClose={() => setCform(null)}
          onSaved={() => { setCform(null); load(); }}
        />
      )}
    </Shell>
  );
}
