'use client';

import { useEffect, useState } from 'react';
import Icon from './Icon';

const subs = new Set();
let current = null;

export function askConfirm(opts) {
  return new Promise((resolve) => {
    current = { ...opts, resolve };
    subs.forEach((fn) => fn(current));
  });
}

export default function ConfirmHost() {
  const [req, setReq] = useState(null);

  useEffect(() => {
    const fn = (r) => setReq(r);
    subs.add(fn);
    if (current) setReq(current);
    return () => subs.delete(fn);
  }, []);

  if (!req) return null;
  const done = (v) => {
    const r = req;
    setReq(null);
    current = null;
    r.resolve(v);
  };

  return (
    <>
      <div className="mscrim" style={{ zIndex: 95 }} onClick={() => done(false)} />
      <div className="wmodal" style={{ zIndex: 96 }} role="dialog" aria-modal="true">
        <h3>{req.title}</h3>
        {req.body && <p>{req.body}</p>}
        <div style={{ display: 'flex', gap: 10, marginTop: 18, justifyContent: 'flex-end' }}>
          <button className="btn" onClick={() => done(false)}>إلغاء</button>
          <button className="btn danger" onClick={() => done(true)}>
            <Icon name="trash" size={15} /> {req.ok || 'احذف'}
          </button>
        </div>
      </div>
    </>
  );
}
