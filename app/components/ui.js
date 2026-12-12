'use client';

import { useEffect } from 'react';
import Icon from './Icon';
import { STAGES, stageOf, money, moneyShort, dShort, relDay, tShort, initials } from '../lib/crm';

export function Pill({ tone = 'gray', children, dot = true }) {
  return (
    <span className={'pill ' + tone}>
      {dot && <i />}
      {children}
    </span>
  );
}

export function StagePill({ stage }) {
  const s = stageOf(stage);
  return <Pill tone={s.tone}>{s.ar}</Pill>;
}

export function Empty({ title = 'مفيش بيانات', sub = '', action }) {
  return (
    <div className="empty">
      <b>{title}</b>
      {sub}
      {action}
    </div>
  );
}

export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="modal" style={wide ? { width: 'min(760px, calc(100% - 24px))' } : undefined} role="dialog" aria-modal="true">
        <div className="mh">
          <h3 style={{ fontSize: 15.5, fontWeight: 800 }}>{title}</h3>
          <button className="iconbtn" onClick={onClose} style={{ marginInlineStart: 'auto' }} aria-label="إغلاق">
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="mb">{children}</div>
        {footer && <div className="mf">{footer}</div>}
      </div>
    </>
  );
}

export function Spark({ data, max, tone = 'var(--brass)' }) {
  return (
    <div className="spark">
      {data.map((d, i) => (
        <i key={i} style={{ height: Math.max(3, (d.n / max) * 30) + 'px', background: tone }} title={dShort(d.day) + ' — ' + d.n} />
      ))}
    </div>
  );
}

export function Ring({ pct, size = 46, tone = '#B0802C' }) {
  const r = (size - 7) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={'0 0 ' + size + ' ' + size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EDEAE2" strokeWidth="5" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={tone}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c - (Math.min(100, pct) / 100) * c}
      />
    </svg>
  );
}

export function FollowRow({ f, onOpen, onDone, dark }) {
  const late = new Date(f.due_at) < new Date(new Date().setHours(0, 0, 0, 0));
  return (
    <div className="row" onClick={() => onOpen && onOpen(f.client_id)} style={{ cursor: 'pointer' }}>
      <div className="av" style={late ? { background: 'var(--red-soft)', color: 'var(--red)' } : undefined}>
        {initials((f.crm_clients && f.crm_clients.name) || '؟')}
      </div>
      <div className="t">
        <div className="n">
          {(f.crm_clients && f.crm_clients.name) || 'عميل محذوف'}
          {f.crm_clients && f.crm_clients.stage && <StagePill stage={f.crm_clients.stage} />}
        </div>
        <div className="m">
          <span>
            <Icon name="clock" size={13} /> {relDay(f.due_at)} · {tShort(f.due_at)}
          </span>
          {f.note && <span style={{ opacity: 0.85 }}>{f.note}</span>}
        </div>
      </div>
      <div className="end">
        <button
          className="iconbtn"
          title="تم التواصل"
          onClick={(e) => {
            e.stopPropagation();
            onDone && onDone(f);
          }}
          style={{ color: 'var(--green)' }}
        >
          <Icon name="check" size={17} />
        </button>
      </div>
    </div>
  );
}

export function ClientRow({ c, onOpen, right }) {
  return (
    <button className="row" onClick={() => onOpen(c)}>
      <div className="av br">{initials(c.name)}</div>
      <div className="t">
        <div className="n">{c.name}</div>
        <div className="m">
          <span>
            <Icon name="pin" size={12} /> {c.district || 'بدون منطقة'}
          </span>
          <span>{c.phone || 'بدون رقم'}</span>
        </div>
      </div>
      <div className="end">
        {right || (
          <>
            <span className="price">{c.budget ? moneyShort(c.budget) : '—'}</span>
            <StagePill stage={c.stage} />
          </>
        )}
      </div>
    </button>
  );
}
