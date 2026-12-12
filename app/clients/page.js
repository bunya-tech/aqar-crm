'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Shell from '../components/Shell';
import Icon from '../components/Icon';
import { askConfirm } from '../components/Confirm';
import { Pill, StagePill, Empty, Modal } from '../components/ui';
import { supabase } from '../lib/supabase';
import { STAGES, SOURCES, PURPOSES, PTYPES, label, stageOf, money, moneyShort, dShort, relDay, initials, waLink, telLink, todayISO, saveClient, logActivity, dtShort, badNum, badPhone } from '../lib/crm';

const blank = () => ({
  name: '', phone: '', source: 'whatsapp', stage: 'new', budget: '', district: '',
  need_purpose: 'sale', need_type: 'apartment', property_id: '', last_contact: todayISO(), notes: '',
});

function ClientForm({ initial, properties, onClose, onSaved }) {
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!f.name.trim()) {
      setErr('اسم العميل مطلوب');
      return;
    }
    if (badNum(f.budget)) {
      setErr('الميزانية لازم تكون رقم موجب (من غير حروف أو سالب)');
      return;
    }
    if (badPhone(f.phone)) {
      setErr('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const isNew = !f.id;
      const saved = await saveClient(
        {
          name: f.name.trim(),
          phone: f.phone || null,
          source: f.source,
          stage: f.stage,
          budget: f.budget === '' ? null : Number(f.budget),
          district: f.district || null,
          need_purpose: f.need_purpose,
          need_type: f.need_type,
          property_id: f.property_id || null,
          last_contact: f.last_contact || null,
          notes: f.notes || null,
        },
        f.id
      );
      await logActivity(
        isNew ? 'client_created' : 'client_updated',
        (isNew ? 'عميل جديد: ' : 'تحديث بيانات: ') + saved.name,
        saved.id
      );
      onSaved(saved);
    } catch (ex) {
      setErr('مش قادر أحفظ. راجع البيانات وجرب تاني.');
      setBusy(false);
    }
  };

  return (
    <Modal
      title={f.id ? 'تعديل بيانات العميل' : 'عميل جديد'}
      onClose={onClose}
      footer={
        <>
          <button className="btn pri" onClick={submit} disabled={busy}>
            {busy ? 'جاري الحفظ…' : 'حفظ'}
          </button>
          <button className="btn ghost" onClick={onClose}>
            إلغاء
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="formgrid">
        <div className="field full">
          <label>اسم العميل *</label>
          <input className="inp" value={f.name} onChange={set('name')} placeholder="مثال: أحمد محمود" autoFocus />
        </div>
        <div className="field">
          <label>رقم الموبايل</label>
          <input className="inp" value={f.phone} onChange={set('phone')} placeholder="01xxxxxxxxx" inputMode="tel" />
        </div>
        <div className="field">
          <label>مصدر العميل</label>
          <select className="inp" value={f.source} onChange={set('source')}>
            {SOURCES.map((s) => (
              <option key={s.k} value={s.k}>{s.ar}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>المرحلة</label>
          <select className="inp" value={f.stage} onChange={set('stage')}>
            {STAGES.map((s) => (
              <option key={s.k} value={s.k}>{s.ar}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>الميزانية (ج.م)</label>
          <input className="inp" value={f.budget} onChange={set('budget')} inputMode="numeric" placeholder="1500000" />
        </div>
        <div className="field">
          <label>المنطقة</label>
          <input className="inp" value={f.district} onChange={set('district')} placeholder="الحي الأول — دمياط الجديدة" />
        </div>
        <div className="field">
          <label>الغرض</label>
          <select className="inp" value={f.need_purpose} onChange={set('need_purpose')}>
            {PURPOSES.map((s) => (
              <option key={s.k} value={s.k}>{s.ar}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>نوع الوحدة المطلوبة</label>
          <select className="inp" value={f.need_type} onChange={set('need_type')}>
            {PTYPES.map((s) => (
              <option key={s.k} value={s.k}>{s.ar}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>تاريخ آخر تواصل</label>
          <input className="inp" type="date" value={f.last_contact || ''} onChange={set('last_contact')} />
        </div>
        <div className="field">
          <label>وحدة مرتبطة</label>
          <select className="inp" value={f.property_id || ''} onChange={set('property_id')}>
            <option value="">بدون</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
        </div>
        <div className="field full">
          <label>ملاحظات</label>
          <textarea className="inp" value={f.notes || ''} onChange={set('notes')} placeholder="احتياجاته، ملاحظات المعاينة، أي اتفاق…" />
        </div>
        {err && <div className="err full">{err}</div>}
      </form>
    </Modal>
  );
}

function ClientDrawer({ id, properties, onClose, onChanged }) {
  const [c, setC] = useState(null);
  const [fups, setFups] = useState([]);
  const [prop, setProp] = useState(null);
  const [edit, setEdit] = useState(false);
  const [fu, setFu] = useState({ when: '', note: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from('crm_clients').select('*').eq('id', id).single();
    setC(data);
    if (data && data.property_id) {
      const { data: p } = await supabase.from('crm_properties').select('*').eq('id', data.property_id).single();
      setProp(p);
    } else setProp(null);
    const { data: fs } = await supabase.from('crm_followups').select('*').eq('client_id', id).order('due_at', { ascending: true });
    setFups(fs || []);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const addFollow = async (e) => {
    e.preventDefault();
    if (!fu.when) return;
    setBusy(true);
    await supabase.from('crm_followups').insert({
      client_id: id,
      due_at: new Date(fu.when).toISOString(),
      note: fu.note || null,
    });
    await logActivity('followup_added', 'متابعة جديدة مع ' + (c?.name || ''), id);
    setFu({ when: '', note: '' });
    setBusy(false);
    load();
    onChanged();
  };

  const toggleFollow = async (f) => {
    await supabase.from('crm_followups').update({ done: !f.done, done_at: !f.done ? new Date().toISOString() : null }).eq('id', f.id);
    if (!f.done) await logActivity('followup_done', 'تم التواصل مع ' + (c?.name || ''), id);
    load();
    onChanged();
  };

  const remove = async () => {
    const okDel = await askConfirm({ title: 'حذف العميل؟', body: 'هيتم حذف «' + c.name + '» وكل متابعاته. الخطوة دي مفيش رجوع فيها.', ok: 'احذف العميل' });
    if (!okDel) return;
    await supabase.from('crm_followups').delete().eq('client_id', id);
    await supabase.from('crm_clients').delete().eq('id', id);
    await logActivity('client_deleted', 'حذف عميل: ' + c.name, null);
    onChanged();
    onClose();
  };

  const changeStage = async (stage) => {
    await supabase.from('crm_clients').update({ stage, updated_at: new Date().toISOString() }).eq('id', id);
    await logActivity('stage_changed', 'مرحلة ' + c.name + ' بقت «' + stageOf(stage).ar + '»', id);
    load();
    onChanged();
  };

  if (!c) {
    return (
      <>
        <div className="scrim" onClick={onClose} />
        <div className="drawer">
          <div className="dh">
            <div className="mut">جاري التحميل…</div>
          </div>
        </div>
      </>
    );
  }

  const wa = waLink(c.phone, 'أهلاً ' + c.name + '، بخصوص الوحدة اللي بتدور عليها…');

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="drawer">
        <div className="dh">
          <div className="av br" style={{ width: 46, height: 46, flexBasis: 46, fontSize: 15 }}>{initials(c.name)}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 16.5, fontWeight: 800 }}>{c.name}</div>
            <div className="sm mut num">{c.phone || 'بدون رقم'} · {dShort(c.created_at)}</div>
            <div style={{ marginTop: 6 }}><StagePill stage={c.stage} /></div>
          </div>
          <button className="iconbtn" onClick={onClose} style={{ marginInlineStart: 'auto' }} aria-label="إغلاق">
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="db">
          <div className="qa">
            {wa && (
              <a className="btn wa" href={wa} target="_blank" rel="noreferrer">
                <Icon name="whatsapp" size={16} /> واتساب
              </a>
            )}
            {c.phone && (
              <a className="btn call" href={telLink(c.phone)}>
                <Icon name="phone" size={16} /> اتصال
              </a>
            )}
            <button className="btn" onClick={() => setEdit(true)}>
              <Icon name="edit" size={16} /> تعديل
            </button>
          </div>

          <div className="card pad">
            <div className="sect" style={{ fontSize: 11.5, letterSpacing: 1.4, color: 'var(--faint)', fontWeight: 700, marginBottom: 10 }}>بيانات الطلب</div>
            <dl className="kv">
              <dt>المصدر</dt><dd>{label(SOURCES, c.source)}</dd>
              <dt>الميزانية</dt><dd className="num">{money(c.budget)}</dd>
              <dt>المنطقة</dt><dd>{c.district || '—'}</dd>
              <dt>الغرض</dt><dd>{label(PURPOSES, c.need_purpose)}</dd>
              <dt>نوع الوحدة</dt><dd>{label(PTYPES, c.need_type)}</dd>
              <dt>آخر تواصل</dt><dd>{c.last_contact ? dShort(c.last_contact) : '—'}</dd>
              {prop && (<><dt>الوحدة</dt><dd>{prop.title} — {moneyShort(prop.price)}</dd></>)}
            </dl>
            {c.notes && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--line-2)', fontSize: 13, lineHeight: 1.65 }}>
                {c.notes}
              </div>
            )}
          </div>

          <div className="card pad">
            <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>تغيير المرحلة</div>
            <div className="seg">
              {STAGES.map((s) => (
                <button key={s.k} className={c.stage === s.k ? 'on' : ''} onClick={() => changeStage(s.k)}>
                  {s.ar}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-h">
              <h3>المتابعات</h3>
              <span className="cnt">{fups.filter((x) => !x.done).length}</span>
            </div>
            <div className="rows">
              {fups.length === 0 && <div className="empty">مفيش متابعات</div>}
              {fups.map((f) => (
                <div className="row" key={f.id} style={{ cursor: 'default' }}>
                  <div className="t">
                    <div className="n" style={{ fontSize: 13.5 }}>
                      {relDay(f.due_at)} · {dtShort(f.due_at)}
                    </div>
                    {f.note && <div className="m">{f.note}</div>}
                  </div>
                  <div className="end">
                    <button className="iconbtn" onClick={() => toggleFollow(f)} title={f.done ? 'إرجاع' : 'تم'}>
                      <Icon name="check" size={17} style={{ color: f.done ? 'var(--green)' : 'var(--faint)' }} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={addFollow} style={{ padding: 14, borderTop: '1px solid var(--line-2)', display: 'grid', gap: 8 }}>
              <input className="inp" type="datetime-local" value={fu.when} onChange={(e) => setFu({ ...fu, when: e.target.value })} />
              <input className="inp" placeholder="ملاحظة المتابعة" value={fu.note} onChange={(e) => setFu({ ...fu, note: e.target.value })} />
              <button className="btn pri sm" disabled={busy || !fu.when}>
                <Icon name="plus" size={15} /> إضافة متابعة
              </button>
            </form>
          </div>

          <button className="btn danger" onClick={remove}>
            <Icon name="trash" size={16} /> حذف العميل
          </button>
        </div>
      </div>
      {edit && (
        <ClientForm
          initial={{ ...c, budget: c.budget ?? '', last_contact: c.last_contact || '', property_id: c.property_id || '' }}
          properties={properties}
          onClose={() => setEdit(false)}
          onSaved={() => {
            setEdit(false);
            load();
            onChanged();
          }}
        />
      )}
    </>
  );
}

function ClientsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [rows, setRows] = useState(null);
  const [props, setProps] = useState([]);
  const [q, setQ] = useState(params.get('q') || '');
  const [stage, setStage] = useState('all');
  const [src, setSrc] = useState('all');
  const [purpose, setPurpose] = useState('all');
  const [openId, setOpenId] = useState(params.get('id') || null);
  const [form, setForm] = useState(params.get('new') ? blank() : null);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('crm_clients').select('*').order('created_at', { ascending: false });
    if (error) setErr('تعذر تحميل العملاء');
    setRows(data || []);
    const { data: ps } = await supabase.from('crm_properties').select('id,title,district,price').order('created_at', { ascending: false });
    setProps(ps || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (params.get('new')) setForm(blank());
    if (params.get('id')) setOpenId(params.get('id'));
  }, [params]);

  const filtered = useMemo(() => {
    const list = rows || [];
    const needle = q.trim();
    return list.filter((c) => {
      if (stage !== 'all' && c.stage !== stage) return false;
      if (src !== 'all' && c.source !== src) return false;
      if (purpose !== 'all' && c.need_purpose !== purpose) return false;
      if (!needle) return true;
      const hay = [c.name, c.phone, c.district, c.notes].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(needle.toLowerCase());
    });
  }, [rows, q, stage, src, purpose]);

  const counts = useMemo(() => {
    const base = rows || [];
    return {
      all: base.length,
      ...Object.fromEntries(STAGES.map((s) => [s.k, base.filter((c) => c.stage === s.k).length])),
    };
  }, [rows]);

  return (
    <Shell
      active="/clients"
      title="العملاء"
      sub={rows ? filtered.length + ' من ' + rows.length + ' عميل' : 'جاري التحميل…'}
      actions={
        <button className="btn pri" onClick={() => setForm(blank())}>
          <Icon name="plus" size={16} stroke={2} /> عميل جديد
        </button>
      }
    >
      <div className="card pad" style={{ marginBottom: 14, display: 'grid', gap: 12 }}>
        <div className="search" style={{ maxWidth: 420 }}>
          <Icon name="search" size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالاسم أو الرقم أو المنطقة…" aria-label="بحث في العملاء" />
        </div>
        <div className="seg">
          <button className={stage === 'all' ? 'on' : ''} onClick={() => setStage('all')}>الكل ({counts.all})</button>
          {STAGES.map((s) => (
            <button key={s.k} className={stage === s.k ? 'on' : ''} onClick={() => setStage(s.k)}>
              {s.ar} ({counts[s.k]})
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <select className="inp" style={{ width: 170 }} value={src} onChange={(e) => setSrc(e.target.value)} aria-label="المصدر">
            <option value="all">كل المصادر</option>
            {SOURCES.map((s) => (<option key={s.k} value={s.k}>{s.ar}</option>))}
          </select>
          <select className="inp" style={{ width: 150 }} value={purpose} onChange={(e) => setPurpose(e.target.value)} aria-label="الغرض">
            <option value="all">بيع وإيجار</option>
            {PURPOSES.map((s) => (<option key={s.k} value={s.k}>{s.ar}</option>))}
          </select>
        </div>
      </div>

      {err && <div className="err" style={{ marginBottom: 12 }}>{err}</div>}

      <div className="card">
        <div className="rows">
          {rows === null && <div className="empty">جاري التحميل…</div>}
          {rows !== null && filtered.length === 0 && (
            <Empty title="مفيش نتائج" sub={rows.length ? 'جرب تغيّر الفلاتر أو كلمة البحث.' : 'أضف أول عميل من زرار «عميل جديد».'} />
          )}
          {filtered.map((c) => (
            <button className="row" key={c.id} onClick={() => setOpenId(c.id)}>
              <div className="av br">{initials(c.name)}</div>
              <div className="t">
                <div className="n">{c.name}</div>
                <div className="m">
                  <span><Icon name="pin" size={12} /> {c.district || 'بدون منطقة'}</span>
                  <span className="num">{c.phone || 'بدون رقم'}</span>
                  <span className="hide-mob">{label(SOURCES, c.source)}</span>
                  <span className="hide-mob">آخر تواصل {c.last_contact ? dShort(c.last_contact) : '—'}</span>
                </div>
              </div>
              <div className="end">
                <span className="price">{c.budget ? moneyShort(c.budget) : '—'}</span>
                <StagePill stage={c.stage} />
                <Icon name="arrowBack" size={16} style={{ color: 'var(--faint)' }} />
              </div>
            </button>
          ))}
        </div>
      </div>

      {openId && (
        <ClientDrawer
          id={openId}
          properties={props}
          onClose={() => {
            setOpenId(null);
            router.replace('/clients');
          }}
          onChanged={load}
        />
      )}

      {form && (
        <ClientForm
          initial={form}
          properties={props}
          onClose={() => {
            setForm(null);
            router.replace('/clients');
          }}
          onSaved={() => {
            setForm(null);
            router.replace('/clients');
            load();
          }}
        />
      )}
    </Shell>
  );
}

export default function ClientsPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, color: 'var(--muted)', fontSize: 13 }}>جاري التحميل…</div>}>
      <ClientsInner />
    </Suspense>
  );
}
