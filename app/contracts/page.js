'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Shell from '../components/Shell';
import Icon from '../components/Icon';
import { Pill, Empty, Modal } from '../components/ui';
import { supabase } from '../lib/supabase';
import { CONTRACT_KINDS, CONTRACT_STATUS, PAY_STATUS, label, money, dShort, saveContract, savePayment, logActivity, payStatusOf, todayISO, badNum } from '../lib/crm';

const blank = () => ({
  deal_id: '',
  client_id: '',
  property_id: '',
  kind: 'sale',
  start_date: todayISO(),
  end_date: '',
  value: '',
  attachment_url: '',
  status: 'active',
  notes: '',
});

function ContractForm({ initial, clients, properties, deals, onClose, onSaved }) {
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async () => {
    if (!f.start_date || !f.end_date) {
      setErr('تاريخ البداية وتاريخ النهاية مطلوبين');
      return;
    }
    if (f.end_date < f.start_date) {
      setErr('تاريخ النهاية لازم يكون بعد تاريخ البداية');
      return;
    }
    if (badNum(f.value)) {
      setErr('قيمة العقد لازم تكون رقم موجب');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const saved = await saveContract(
        {
          deal_id: f.deal_id || null,
          client_id: f.client_id || null,
          property_id: f.property_id || null,
          kind: f.kind,
          start_date: f.start_date || null,
          end_date: f.end_date || null,
          value: f.value === '' ? null : Number(f.value),
          attachment_url: f.attachment_url || null,
          status: f.status,
          notes: f.notes || null,
        },
        f.id
      );
      await logActivity(f.id ? 'contract_updated' : 'contract_added', (f.id ? 'تعديل عقد: ' : 'عقد جديد: ') + label(CONTRACT_KINDS, saved.kind), f.client_id || null);
      onSaved(saved);
    } catch {
      setErr('مش قادر أحفظ العقد. راجع البيانات وجرب تاني.');
      setBusy(false);
    }
  };

  return (
    <Modal
      title={f.id ? 'تعديل العقد' : 'عقد جديد'}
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
          <label>نوع العقد</label>
          <select className="inp" value={f.kind} onChange={set('kind')}>
            {CONTRACT_KINDS.map((k) => (<option key={k.k} value={k.k}>{k.ar}</option>))}
          </select>
        </div>
        <div className="field">
          <label>الحالة</label>
          <select className="inp" value={f.status} onChange={set('status')}>
            {CONTRACT_STATUS.map((s) => (<option key={s.k} value={s.k}>{s.ar}</option>))}
          </select>
        </div>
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
          <label>الصفقة المرتبطة</label>
          <select className="inp" value={f.deal_id} onChange={set('deal_id')}>
            <option value="">بدون صفقة</option>
            {deals.map((d) => (<option key={d.id} value={d.id}>{d.title || 'صفقة'}</option>))}
          </select>
        </div>
        <div className="field">
          <label>القيمة (ج.م)</label>
          <input className="inp" value={f.value} onChange={set('value')} inputMode="numeric" placeholder="2500000" />
        </div>
        <div className="field">
          <label>تاريخ البداية</label>
          <input className="inp" type="date" value={f.start_date || ''} onChange={set('start_date')} />
        </div>
        <div className="field">
          <label>تاريخ النهاية</label>
          <input className="inp" type="date" value={f.end_date || ''} onChange={set('end_date')} />
        </div>
        <div className="field full">
          <label>لينك المرفق (عقد ممسوح أو PDF)</label>
          <input className="inp" value={f.attachment_url || ''} onChange={set('attachment_url')} placeholder="https://…" inputMode="url" />
        </div>
        <div className="field full">
          <label>ملاحظات</label>
          <textarea className="inp" value={f.notes || ''} onChange={set('notes')} placeholder="شروط الدفع، الضمان…" />
        </div>
        {err && <div className="err full">{err}</div>}
      </div>
    </Modal>
  );
}

function ContractCard({ c, clientName, propName, onClose, onEdit, onChanged }) {
  const [pays, setPays] = useState(null);
  const [f, setF] = useState({ due_date: todayISO(), amount: '', note: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from('crm_payments').select('*').eq('contract_id', c.id).order('due_date');
    setPays(data || []);
  }, [c.id]);

  useEffect(() => { load(); }, [load]);

  const add = async () => {
    if (!f.amount) return;
    setBusy(true);
    await savePayment({ contract_id: c.id, due_date: f.due_date, amount: Number(f.amount), note: f.note || null, status: 'due' });
    setF({ due_date: todayISO(), amount: '', note: '' });
    setBusy(false);
    load();
    onChanged && onChanged();
  };

  const collect = async (p) => {
    await savePayment({ paid_amount: p.amount, paid_at: todayISO(), status: 'paid' }, p.id);
    load();
    onChanged && onChanged();
  };

  const del = async (p) => {
    await supabase.from('crm_payments').delete().eq('id', p.id);
    load();
    onChanged && onChanged();
  };

  const total = (pays || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const paid = (pays || []).reduce((s, p) => s + (Number(p.paid_amount) || 0), 0);

  return (
    <Modal
      title={'عقد ' + label(CONTRACT_KINDS, c.kind) + ' — ' + (clientName || 'بدون عميل')}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn pri" onClick={onEdit}><Icon name="edit" size={15} /> تعديل العقد</button>
          <button className="btn ghost" onClick={onClose}>إغلاق</button>
        </>
      }
    >
      <div className="uspecs">
        <div className="s"><div className="k"><Icon name="file" size={13} /> النوع</div><div className="v">{label(CONTRACT_KINDS, c.kind)}</div></div>
        <div className="s"><div className="k"><Icon name="money" size={13} /> القيمة</div><div className="v">{money(c.value)}</div></div>
        <div className="s"><div className="k"><Icon name="shield" size={13} /> الحالة</div><div className="v" style={{ marginTop: 5 }}><Pill tone={(CONTRACT_STATUS.find((s) => s.k === c.status) || {}).tone}>{label(CONTRACT_STATUS, c.status)}</Pill></div></div>
        <div className="s"><div className="k"><Icon name="calendar" size={13} /> البداية</div><div className="v">{c.start_date ? dShort(c.start_date) : '—'}</div></div>
        <div className="s"><div className="k"><Icon name="calendar" size={13} /> النهاية</div><div className="v">{c.end_date ? dShort(c.end_date) : '—'}</div></div>
        <div className="s"><div className="k"><Icon name="building" size={13} /> الوحدة</div><div className="v">{propName || '—'}</div></div>
      </div>

      {c.attachment_url && (
        <div className="ublock">
          <h4><Icon name="link" size={13} /> المرفق</h4>
          <a className="btn sm" href={c.attachment_url} target="_blank" rel="noreferrer"><Icon name="download" size={14} /> فتح المرفق</a>
        </div>
      )}

      <div className="ublock">
        <h4><Icon name="receipt" size={13} /> جدول الدفع</h4>
        <div style={{ display: 'flex', gap: 14, fontSize: 12.5, color: '#4C5866', marginBottom: 10 }}>
          <span>إجمالي الأقساط: <b>{money(total)}</b></span>
          <span>المحصّل: <b>{money(paid)}</b></span>
          <span>المتبقي: <b>{money(total - paid)}</b></span>
        </div>
        <div className="pbar" style={{ marginBottom: 12 }}><i style={{ width: (total ? Math.min(100, (paid / total) * 100) : 0) + '%' }} /></div>

        {pays === null && <div className="mut sm">جاري التحميل…</div>}
        {pays && pays.length === 0 && <div className="mut sm">مفيش أقساط لسه.</div>}
        {pays && pays.length > 0 && (
          <div style={{ display: 'grid', gap: 8 }}>
            {pays.map((p) => {
              const st = payStatusOf(p);
              const stInfo = PAY_STATUS.find((s) => s.k === st) || PAY_STATUS[0];
              return (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fff', border: '1px solid var(--line)', borderRadius: 10, padding: '9px 12px' }}>
                  <span className="num sm" style={{ minWidth: 78 }}>{dShort(p.due_date)}</span>
                  <span className="num sm" style={{ fontWeight: 700 }}>{money(p.amount)}</span>
                  <Pill tone={stInfo.tone}>{stInfo.ar}</Pill>
                  {p.note && <span className="xs mut">{p.note}</span>}
                  <span style={{ marginInlineStart: 'auto', display: 'flex', gap: 6 }}>
                    {st !== 'paid' && (
                      <button className="btn sm" onClick={() => collect(p)}><Icon name="check" size={13} /> تحصيل</button>
                    )}
                    <button className="iconbtn" title="حذف القسط" onClick={() => del(p)}><Icon name="trash" size={14} /></button>
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '150px 150px 1fr auto', gap: 10, marginTop: 14, alignItems: 'end' }}>
          <div className="field">
            <label>تاريخ الاستحقاق</label>
            <input className="inp" type="date" value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })} />
          </div>
          <div className="field">
            <label>المبلغ</label>
            <input className="inp" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} inputMode="numeric" placeholder="500000" />
          </div>
          <div className="field">
            <label>ملاحظة</label>
            <input className="inp" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="الدفعة الأولى…" />
          </div>
          <button className="btn pri" onClick={add} disabled={busy || !f.amount} style={{ height: 40 }}>
            <Icon name="plus" size={15} /> إضافة قسط
          </button>
        </div>
      </div>

      {c.notes && (
        <div className="ublock">
          <h4><Icon name="file" size={13} /> ملاحظات</h4>
          <div className="v" style={{ lineHeight: 1.7 }}>{c.notes}</div>
        </div>
      )}
    </Modal>
  );
}

export default function Contracts() {
  const [rows, setRows] = useState(null);
  const [clients, setClients] = useState([]);
  const [properties, setProperties] = useState([]);
  const [deals, setDeals] = useState([]);
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [kind, setKind] = useState('all');
  const [status, setStatus] = useState('all');

  const load = useCallback(async () => {
    const [c, cl, pr, dl] = await Promise.all([
      supabase.from('crm_contracts').select('*').order('created_at', { ascending: false }),
      supabase.from('crm_clients').select('id,name').order('name'),
      supabase.from('crm_properties').select('id,title').order('title'),
      supabase.from('crm_deals').select('id,title').order('created_at', { ascending: false }),
    ]);
    setRows(c.data || []);
    setClients(cl.data || []);
    setProperties(pr.data || []);
    setDeals(dl.data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const cName = (id) => (clients.find((x) => x.id === id) || {}).name || '—';
  const pName = (id) => (properties.find((x) => x.id === id) || {}).title || '—';

  const filtered = useMemo(
    () => (rows || []).filter((c) => (kind === 'all' || c.kind === kind) && (status === 'all' || c.status === status)),
    [rows, kind, status]
  );

  return (
    <Shell
      active="/contracts"
      title="العقود"
      sub={rows ? filtered.length + ' عقد' : 'جاري التحميل…'}
      actions={
        <button className="btn pri" onClick={() => setForm(blank())}>
          <Icon name="plus" size={16} /> عقد جديد
        </button>
      }
    >
      <div className="card pad" style={{ marginBottom: 18, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="tabs">
          <button className={kind === 'all' ? 'on' : ''} onClick={() => setKind('all')}>الكل</button>
          {CONTRACT_KINDS.map((k) => (
            <button key={k.k} className={kind === k.k ? 'on' : ''} onClick={() => setKind(k.k)}>{k.ar}</button>
          ))}
        </div>
        <div className="tabs">
          <button className={status === 'all' ? 'on' : ''} onClick={() => setStatus('all')}>كل الحالات</button>
          {CONTRACT_STATUS.map((s) => (
            <button key={s.k} className={status === s.k ? 'on' : ''} onClick={() => setStatus(s.k)}>{s.ar}</button>
          ))}
        </div>
      </div>

      {rows === null && <div className="card pad mut">جاري التحميل…</div>}
      {rows !== null && filtered.length === 0 && (
        <div className="card"><Empty title="مفيش عقود" sub="أضف أول عقد من زرار «عقد جديد»." /></div>
      )}

      {rows !== null && filtered.length > 0 && (
        <div className="card" style={{ padding: '18px 6px 6px' }}>
          <table className="utable">
            <thead>
              <tr>
                <th style={{ paddingInlineStart: 18 }}>العقد</th>
                <th>العميل</th>
                <th>الوحدة</th>
                <th>النوع</th>
                <th>البداية</th>
                <th>النهاية</th>
                <th>القيمة</th>
                <th>الحالة</th>
                <th style={{ paddingInlineEnd: 18 }}>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} onClick={() => setView(c)} style={{ cursor: 'pointer' }}>
                  <td style={{ paddingInlineStart: 18 }}>
                    <div className="ut">
                      <span className="ic"><Icon name="file" size={15} /></span>
                      <span>
                        عقد {label(CONTRACT_KINDS, c.kind)}
                        <div className="usub">{c.notes ? String(c.notes).slice(0, 40) : '—'}</div>
                      </span>
                    </div>
                  </td>
                  <td className="mut">{cName(c.client_id)}</td>
                  <td className="mut">{pName(c.property_id)}</td>
                  <td className="mut">{label(CONTRACT_KINDS, c.kind)}</td>
                  <td className="mut">{c.start_date ? dShort(c.start_date) : '—'}</td>
                  <td className="mut">{c.end_date ? dShort(c.end_date) : '—'}</td>
                  <td className="uprice">{money(c.value)}</td>
                  <td><Pill tone={(CONTRACT_STATUS.find((s) => s.k === c.status) || {}).tone}>{label(CONTRACT_STATUS, c.status)}</Pill></td>
                  <td style={{ paddingInlineEnd: 18 }}>
                    <div className="uact">
                      <button className="iconbtn" title="تعديل" onClick={(e) => { e.stopPropagation(); setForm({ ...c, deal_id: c.deal_id || '', client_id: c.client_id || '', property_id: c.property_id || '', value: c.value ?? '', start_date: c.start_date || '', end_date: c.end_date || '', attachment_url: c.attachment_url || '', notes: c.notes || '' }); }}>
                        <Icon name="edit" size={15} />
                      </button>
                      <button className="iconbtn" title="الأقساط" onClick={(e) => { e.stopPropagation(); setView(c); }}>
                        <Icon name="receipt" size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="ucards" style={{ padding: '0 12px 12px' }}>
            {filtered.map((c) => (
              <div className="ucard" key={c.id} onClick={() => setView(c)}>
                <div className="uh">
                  <span className="ic"><Icon name="file" size={16} /></span>
                  <span style={{ minWidth: 0 }}>
                    <div className="ut">عقد {label(CONTRACT_KINDS, c.kind)} — {cName(c.client_id)}</div>
                    <div className="usub">{pName(c.property_id)}</div>
                  </span>
                  <span style={{ marginInlineStart: 'auto' }}><Pill tone={(CONTRACT_STATUS.find((s) => s.k === c.status) || {}).tone}>{label(CONTRACT_STATUS, c.status)}</Pill></span>
                </div>
                <div className="umeta">
                  <span><Icon name="calendar" size={13} /> {c.start_date ? dShort(c.start_date) : '—'}</span>
                  <span><Icon name="money" size={13} /> {money(c.value)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {form && (
        <ContractForm
          initial={form}
          clients={clients}
          properties={properties}
          deals={deals}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); load(); }}
        />
      )}

      {view && (
        <ContractCard
          c={view}
          clientName={cName(view.client_id)}
          propName={pName(view.property_id)}
          onClose={() => setView(null)}
          onEdit={() => { const c = view; setView(null); setForm({ ...c, deal_id: c.deal_id || '', client_id: c.client_id || '', property_id: c.property_id || '', value: c.value ?? '', start_date: c.start_date || '', end_date: c.end_date || '', attachment_url: c.attachment_url || '', notes: c.notes || '' }); }}
          onChanged={load}
        />
      )}
    </Shell>
  );
}
