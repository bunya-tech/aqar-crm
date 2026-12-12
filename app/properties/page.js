'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Shell from '../components/Shell';
import Icon from '../components/Icon';
import { askConfirm } from '../components/Confirm';
import { Pill, Empty, Modal } from '../components/ui';
import { supabase } from '../lib/supabase';
import { PTYPES, PURPOSES, PSTATUS, label, money, num, saveProperty, logActivity, waLink, telLink, badNum, badPhone } from '../lib/crm';

const blank = () => ({
  title: '',
  type: 'apartment',
  purpose: 'sale',
  area_sqm: '',
  price: '',
  district: '',
  rooms: '',
  floor: '',
  status: 'available',
  owner_name: '',
  owner_phone: '',
  images: '',
  location_url: '',
  image_url: '',
  notes: '',
});

const PRICE_BANDS = [
  { k: 'all', ar: 'أي سعر' },
  { k: 'lt1', ar: 'أقل من مليون' },
  { k: '1to3', ar: 'مليون – 3 مليون' },
  { k: '3to5', ar: '3 – 5 مليون' },
  { k: 'gt5', ar: 'أكثر من 5 مليون' },
];

const inBand = (price, band) => {
  if (band === 'all') return true;
  const v = Number(price) || 0;
  if (band === 'lt1') return v < 1000000;
  if (band === '1to3') return v >= 1000000 && v < 3000000;
  if (band === '3to5') return v >= 3000000 && v < 5000000;
  return v >= 5000000;
};

const imgsOf = (p) =>
  String(p.images || '')
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .concat(p.image_url ? [p.image_url] : []);

function PropForm({ initial, onClose, onSaved }) {
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e && e.preventDefault();
    if (!f.title.trim()) {
      setErr('اسم/عنوان الوحدة مطلوب');
      return;
    }
    if (badNum(f.price)) {
      setErr('السعر لازم يكون رقم موجب');
      return;
    }
    if (badNum(f.area_sqm)) {
      setErr('المساحة لازم تكون رقم موجب');
      return;
    }
    if (badNum(f.rooms)) {
      setErr('عدد الغرف لازم يكون رقم موجب');
      return;
    }
    if (badNum(f.floor)) {
      setErr('الدور لازم يكون رقم موجب');
      return;
    }
    if (badPhone(f.owner_phone)) {
      setErr('رقم موبايل المالك لازم يكون 11 رقم ويبدأ بـ 01');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const saved = await saveProperty(
        {
          title: f.title.trim(),
          type: f.type,
          purpose: f.purpose,
          area_sqm: f.area_sqm === '' ? null : Number(f.area_sqm),
          price: f.price === '' ? null : Number(f.price),
          district: f.district || null,
          rooms: f.rooms === '' ? null : Number(f.rooms),
          floor: f.floor === '' ? null : Number(f.floor),
          status: f.status,
          owner_name: f.owner_name || null,
          owner_phone: f.owner_phone || null,
          images: f.images || null,
          location_url: f.location_url || null,
          image_url: f.image_url || null,
          notes: f.notes || null,
          updated_at: new Date().toISOString(),
        },
        f.id
      );
      await logActivity(f.id ? 'property_updated' : 'property_added', (f.id ? 'تعديل وحدة: ' : 'وحدة جديدة: ') + saved.title, null);
      onSaved(saved);
    } catch {
      setErr('مش قادر أحفظ الوحدة. راجع البيانات وجرب تاني.');
      setBusy(false);
    }
  };

  return (
    <Modal
      title={f.id ? 'تعديل الوحدة' : 'وحدة جديدة'}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn pri" onClick={submit} disabled={busy}>
            <Icon name="check" size={15} /> {busy ? 'جاري الحفظ…' : 'حفظ'}
          </button>
          <button className="btn ghost" onClick={onClose}>إلغاء</button>
        </>
      }
    >
      <form onSubmit={submit} className="formgrid">
        <div className="field full">
          <label>عنوان الوحدة *</label>
          <input className="inp" value={f.title} onChange={set('title')} placeholder="مثال: شقة 140م — الحي الأول" autoFocus />
        </div>
        <div className="field">
          <label>النوع</label>
          <select className="inp" value={f.type} onChange={set('type')}>
            {PTYPES.map((s) => (<option key={s.k} value={s.k}>{s.ar}</option>))}
          </select>
        </div>
        <div className="field">
          <label>الغرض</label>
          <select className="inp" value={f.purpose} onChange={set('purpose')}>
            {PURPOSES.map((s) => (<option key={s.k} value={s.k}>{s.ar}</option>))}
          </select>
        </div>
        <div className="field">
          <label>الحالة</label>
          <select className="inp" value={f.status} onChange={set('status')}>
            {PSTATUS.map((s) => (<option key={s.k} value={s.k}>{s.ar}</option>))}
          </select>
        </div>
        <div className="field">
          <label>المنطقة / الحي</label>
          <input className="inp" value={f.district} onChange={set('district')} placeholder="الحي الأول — دمياط الجديدة" />
        </div>
        <div className="field">
          <label>المساحة (م²)</label>
          <input className="inp" value={f.area_sqm} onChange={set('area_sqm')} inputMode="numeric" placeholder="140" />
        </div>
        <div className="field">
          <label>عدد الغرف</label>
          <input className="inp" value={f.rooms} onChange={set('rooms')} inputMode="numeric" placeholder="3" />
        </div>
        <div className="field">
          <label>الدور</label>
          <input className="inp" value={f.floor} onChange={set('floor')} inputMode="numeric" placeholder="3" />
        </div>
        <div className="field">
          <label>السعر (ج.م)</label>
          <input className="inp" value={f.price} onChange={set('price')} inputMode="numeric" placeholder="2500000" />
        </div>
        <div className="field">
          <label>اسم المالك</label>
          <input className="inp" value={f.owner_name} onChange={set('owner_name')} placeholder="اسم صاحب الوحدة" />
        </div>
        <div className="field">
          <label>تليفون المالك</label>
          <input className="inp" value={f.owner_phone} onChange={set('owner_phone')} inputMode="tel" placeholder="01xxxxxxxxx" />
        </div>
        <div className="field full">
          <label>لينكات الصور (لينك في كل سطر)</label>
          <textarea className="inp" value={f.images} onChange={set('images')} rows={3} placeholder={'https://…\nhttps://…'} />
        </div>
        <div className="field full">
          <label>لينك الموقع (خرايط)</label>
          <input className="inp" value={f.location_url} onChange={set('location_url')} placeholder="https://maps.google.com/…" inputMode="url" />
        </div>
        <div className="field full">
          <label>ملاحظات</label>
          <textarea className="inp" value={f.notes || ''} onChange={set('notes')} placeholder="التشطيب، اتجاه الوحدة، أي اتفاق…" />
        </div>
        {err && <div className="err full">{err}</div>}
      </form>
    </Modal>
  );
}

function UnitCard({ p, clients, onClose, onEdit, onDelete }) {
  const imgs = imgsOf(p);
  const st = PSTATUS.find((s) => s.k === p.status) || PSTATUS[0];
  return (
    <Modal
      title={p.title}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn pri" onClick={onEdit}><Icon name="edit" size={15} /> تعديل</button>
          <button className="btn danger" onClick={onDelete}><Icon name="trash" size={15} /> حذف الوحدة</button>
          <button className="btn ghost" onClick={onClose}>إغلاق</button>
        </>
      }
    >
      {imgs.length > 0 && (
        <div className="ugal">
          {imgs.map((src, i) => (
            <a key={i} href={src} target="_blank" rel="noreferrer" title="فتح الصورة">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={p.title + ' — صورة ' + (i + 1)}
                onError={(e) => {
                  const box = e.currentTarget.closest('a');
                  if (box) box.style.display = 'none';
                }}
              />
            </a>
          ))}
        </div>
      )}

      <div className="uspecs">
        <div className="s"><div className="k"><Icon name="building" size={13} /> النوع</div><div className="v">{label(PTYPES, p.type)} · {label(PURPOSES, p.purpose)}</div></div>
        <div className="s"><div className="k"><Icon name="ruler" size={13} /> المساحة</div><div className="v">{p.area_sqm ? num(p.area_sqm) + ' م²' : '—'}</div></div>
        <div className="s"><div className="k"><Icon name="bed" size={13} /> الغرف</div><div className="v">{p.rooms ? num(p.rooms) : '—'}</div></div>
        <div className="s"><div className="k"><Icon name="layers" size={13} /> الدور</div><div className="v">{p.floor === null || p.floor === undefined ? '—' : num(p.floor)}</div></div>
        <div className="s"><div className="k"><Icon name="money" size={13} /> السعر</div><div className="v">{money(p.price)}</div></div>
        <div className="s"><div className="k"><Icon name="shield" size={13} /> الحالة</div><div className="v" style={{ marginTop: 5 }}><Pill tone={st.tone}>{st.ar}</Pill></div></div>
      </div>

      <div className="ublock">
        <h4><Icon name="pin" size={13} /> الموقع</h4>
        <div className="v">{p.district || 'بدون منطقة'}</div>
        {p.location_url && (
          <a className="btn sm" style={{ marginTop: 9 }} href={p.location_url} target="_blank" rel="noreferrer">
            <Icon name="pin" size={14} /> فتح الموقع على الخريطة
          </a>
        )}
      </div>

      <div className="ublock">
        <h4><Icon name="user" size={13} /> المالك</h4>
        <div className="v">{p.owner_name || 'مش متسجل'}</div>
        {p.owner_phone && <div className="v mut num" style={{ marginTop: 3 }}>{p.owner_phone}</div>}
        {p.owner_phone && (
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <a className="btn sm wa" href={waLink(p.owner_phone, 'بخصوص وحدة ' + p.title)} target="_blank" rel="noreferrer">
              <Icon name="whatsapp" size={14} /> واتساب
            </a>
            <a className="btn sm call" href={telLink(p.owner_phone)}>
              <Icon name="phone" size={14} /> اتصال
            </a>
          </div>
        )}
      </div>

      {p.notes && (
        <div className="ublock">
          <h4><Icon name="file" size={13} /> ملاحظات</h4>
          <div className="v" style={{ lineHeight: 1.7 }}>{p.notes}</div>
        </div>
      )}

      <div className="ublock">
        <h4><Icon name="users" size={13} /> عملاء مرتبطين</h4>
        <div className="v">{clients && clients.length ? clients.join('، ') : 'مفيش عملاء مرتبطين بالوحدة'}</div>
      </div>
    </Modal>
  );
}

export default function Properties() {
  const [rows, setRows] = useState(null);
  const [links, setLinks] = useState({});
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('all');
  const [district, setDistrict] = useState('all');
  const [band, setBand] = useState('all');
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    const { data } = await supabase.from('crm_properties').select('*').order('created_at', { ascending: false });
    setRows(data || []);
    const { data: cls } = await supabase.from('crm_clients').select('id,name,property_id').not('property_id', 'is', null);
    const map = {};
    (cls || []).forEach((c) => {
      map[c.property_id] = map[c.property_id] || [];
      map[c.property_id].push(c.name);
    });
    setLinks(map);
  }, []);

  useEffect(() => { load(); }, [load]);

  const districts = useMemo(() => {
    const s = new Set();
    (rows || []).forEach((p) => p.district && s.add(p.district));
    return Array.from(s).sort();
  }, [rows]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (rows || []).filter((p) => {
      if (status !== 'all' && p.status !== status) return false;
      if (type !== 'all' && p.type !== type) return false;
      if (district !== 'all' && p.district !== district) return false;
      if (!inBand(p.price, band)) return false;
      if (!term) return true;
      return [p.title, p.district, p.owner_name].filter(Boolean).join(' ').toLowerCase().includes(term);
    });
  }, [rows, status, type, district, band, q]);

  const allCounts = useMemo(() => {
    const c = { available: 0, reserved: 0, sold: 0, rented: 0 };
    (rows || []).forEach((p) => { if (c[p.status] !== undefined) c[p.status] += 1; });
    return c;
  }, [rows]);

  const totals = useMemo(() => {
    const t = { available: 0, reserved: 0, sold: 0, rented: 0, value: 0 };
    filtered.forEach((p) => {
      if (t[p.status] !== undefined) t[p.status] += 1;
      t.value += Number(p.price) || 0;
    });
    return t;
  }, [filtered]);

  const remove = async (p) => {
    const okDel = await askConfirm({ title: 'حذف الوحدة؟', body: 'هيتم حذف «' + p.title + '» من الوحدات. الخطوة دي مفيش رجوع فيها.', ok: 'احذف الوحدة' });
    if (!okDel) return;
    await supabase.from('crm_properties').delete().eq('id', p.id);
    await logActivity('property_deleted', 'حذف وحدة: ' + p.title, null);
    setView(null);
    load();
  };

  const editOf = (p) => ({
    ...p,
    area_sqm: p.area_sqm ?? '',
    price: p.price ?? '',
    rooms: p.rooms ?? '',
    floor: p.floor ?? '',
    image_url: p.image_url || '',
    images: p.images || '',
    owner_name: p.owner_name || '',
    owner_phone: p.owner_phone || '',
    location_url: p.location_url || '',
    notes: p.notes || '',
  });

  const resetFilters = () => {
    setStatus('all'); setType('all'); setDistrict('all'); setBand('all'); setQ('');
  };

  return (
    <Shell
      active="/properties"
      title="العقارات والوحدات"
      sub={rows ? filtered.length + ' وحدة معروضة من ' + rows.length : 'جاري التحميل…'}
      actions={
        <button className="btn pri" onClick={() => setForm(blank())}>
          <Icon name="plus" size={16} /> وحدة جديدة
        </button>
      }
    >
      <div className="card pad" style={{ marginBottom: 18 }}>
        <div className="ufilter">
          <div className="field">
            <label>بحث</label>
            <div className="search" style={{ width: '100%' }}>
              <Icon name="search" size={16} />
              <input
                style={{ width: '100%' }}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="عنوان الوحدة أو المنطقة أو المالك…"
                aria-label="بحث في الوحدات"
              />
            </div>
          </div>
          <div className="field">
            <label>النوع</label>
            <select className="inp" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="all">كل الأنواع</option>
              {PTYPES.map((t) => (<option key={t.k} value={t.k}>{t.ar}</option>))}
            </select>
          </div>
          <div className="field">
            <label>المنطقة</label>
            <select className="inp" value={district} onChange={(e) => setDistrict(e.target.value)}>
              <option value="all">كل المناطق</option>
              {districts.map((d) => (<option key={d} value={d}>{d}</option>))}
            </select>
          </div>
          <div className="field">
            <label>السعر</label>
            <select className="inp" value={band} onChange={(e) => setBand(e.target.value)}>
              {PRICE_BANDS.map((b) => (<option key={b.k} value={b.k}>{b.ar}</option>))}
            </select>
          </div>
          <button className="btn" onClick={resetFilters} style={{ height: 38 }}>
            <Icon name="filter" size={15} /> تصفير
          </button>
        </div>

        <div className="ustatus">
          <span className="ustatus-l">حالة الوحدة</span>
          <div className="seg">
            <button className={status === 'all' ? 'on' : ''} onClick={() => setStatus('all')}>الكل</button>
            {PSTATUS.map((s) => (
              <button key={s.k} className={status === s.k ? 'on' : ''} onClick={() => setStatus(s.k)}>
                {s.ar} <span className="segcnt">{allCounts[s.k]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid g4 ustats" style={{ marginBottom: 18 }}>
        {PSTATUS.map((s) => (
          <div className="card" key={s.k} style={{ padding: '16px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--muted)', fontWeight: 600 }}>
              <Icon name="building" size={14} /> {s.ar}
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>{totals[s.k]}</div>
          </div>
        ))}
      </div>

      {rows === null && <div className="card pad mut">جاري التحميل…</div>}

      {rows !== null && filtered.length === 0 && (
        <div className="card"><Empty title="مفيش وحدات مطابقة" sub="غيّر الفلاتر أو أضف وحدة جديدة." /></div>
      )}

      {rows !== null && filtered.length > 0 && (
        <div className="card" style={{ padding: '18px 6px 6px' }}>
          <table className="utable">
            <thead>
              <tr>
                <th style={{ paddingInlineStart: 18 }}>الوحدة</th>
                <th>النوع</th>
                <th>المساحة</th>
                <th>الغرف</th>
                <th>الدور</th>
                <th>السعر</th>
                <th>الحالة</th>
                <th>المالك</th>
                <th style={{ paddingInlineEnd: 18 }}>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const st = PSTATUS.find((s) => s.k === p.status) || PSTATUS[0];
                return (
                  <tr key={p.id} onClick={() => setView(p)}>
                    <td style={{ paddingInlineStart: 18 }}>
                      <div className="ut">
                        <span className="ic"><Icon name={p.type === 'villa' ? 'home' : p.type === 'shop' ? 'briefcase' : 'building'} size={15} /></span>
                        <span>
                          {p.title}
                          <div className="usub">{p.district || 'بدون منطقة'} · {label(PURPOSES, p.purpose)}</div>
                        </span>
                      </div>
                    </td>
                    <td className="mut">{label(PTYPES, p.type)}</td>
                    <td className="num">{p.area_sqm ? num(p.area_sqm) + ' م²' : '—'}</td>
                    <td className="num">{p.rooms ?? '—'}</td>
                    <td className="num">{p.floor ?? '—'}</td>
                    <td className="uprice">{money(p.price)}</td>
                    <td><Pill tone={st.tone}>{st.ar}</Pill></td>
                    <td className="mut">{p.owner_name || '—'}</td>
                    <td style={{ paddingInlineEnd: 18 }}>
                      <div className="uact">
                        <button
                          className="iconbtn"
                          title="تعديل"
                          onClick={(e) => { e.stopPropagation(); setForm(editOf(p)); }}
                        >
                          <Icon name="edit" size={15} />
                        </button>
                        <button
                          className="iconbtn"
                          title="حذف"
                          onClick={(e) => { e.stopPropagation(); remove(p); }}
                        >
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
            {filtered.map((p) => {
              const st = PSTATUS.find((s) => s.k === p.status) || PSTATUS[0];
              return (
                <div className="ucard" key={p.id} onClick={() => setView(p)}>
                  <div className="uh">
                    <span className="ic"><Icon name={p.type === 'villa' ? 'home' : p.type === 'shop' ? 'briefcase' : 'building'} size={16} /></span>
                    <span style={{ minWidth: 0 }}>
                      <div className="ut">{p.title}</div>
                      <div className="usub">{p.district || 'بدون منطقة'} · {label(PTYPES, p.type)} · {label(PURPOSES, p.purpose)}</div>
                    </span>
                    <span style={{ marginInlineStart: 'auto' }}><Pill tone={st.tone}>{st.ar}</Pill></span>
                  </div>
                  <div className="umeta">
                    <span><Icon name="ruler" size={13} /> {p.area_sqm ? num(p.area_sqm) + ' م²' : '—'}</span>
                    <span><Icon name="bed" size={13} /> {p.rooms ?? '—'} غرف</span>
                    <span><Icon name="layers" size={13} /> الدور {p.floor ?? '—'}</span>
                  </div>
                  <div className="ufoot">
                    <span className="uprice">{money(p.price)}</span>
                    <button className="btn sm" onClick={(e) => { e.stopPropagation(); setView(p); }}>
                      <Icon name="eye" size={14} /> التفاصيل
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {form && (
        <PropForm
          initial={form}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); load(); }}
        />
      )}

      {view && (
        <UnitCard
          p={view}
          clients={links[view.id]}
          onClose={() => setView(null)}
          onEdit={() => { const p = view; setView(null); setForm(editOf(p)); }}
          onDelete={() => remove(view)}
        />
      )}
    </Shell>
  );
}
