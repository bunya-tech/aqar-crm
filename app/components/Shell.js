'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabase';
import Icon from './Icon';
import ConfirmHost from './Confirm';

const MORE_LINKS = ['/deals', '/contracts', '/payments', '/contacts', '/reports'];
const NAV = [
  { href: '/dashboard', label: 'لوحة التحكم', icon: 'grid' },
  { href: '/clients', label: 'العملاء', icon: 'users' },
  { href: '/properties', label: 'العقارات', icon: 'building' },
  { href: '/deals', label: 'الصفقات', icon: 'handshake' },
  { href: '/contracts', label: 'العقود', icon: 'file' },
  { href: '/payments', label: 'التحصيل', icon: 'receipt' },
  { href: '/contacts', label: 'الأطراف', icon: 'user' },
  { href: '/reports', label: 'التقارير', icon: 'chart' },
  { href: '/followups', label: 'المتابعات', icon: 'calendar' },
];

export default function Shell({ active, title, sub, actions, children, search = false, dark = false }) {
  const router = useRouter();
  const [more, setMore] = useState(false);
  const MORE = NAV.filter((n) => MORE_LINKS.includes(n.href));
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      if (!data.session) {
        router.replace('/login');
        return;
      }
      setEmail(data.session.user.email || '');
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (!s) router.replace('/login');
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [router]);

  const logout = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  const submitSearch = (e) => {
    e.preventDefault();
    router.push('/clients' + (q ? '?q=' + encodeURIComponent(q) : ''));
  };

  if (!ready) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--muted)', fontSize: 13 }}>
        جاري التحميل…
      </div>
    );
  }

  return (
    <div className={'shell' + (dark ? ' dark' : '')}>
      <aside className="side">
        <div className="brand">
          <div className="mark">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 20V9.4L12 4l8 5.4V20" />
              <path d="M9.2 20v-5.6h5.6V20" />
              <path d="M4 20h16" />
            </svg>
          </div>
          <div>
            <div className="bt">عقار</div>
            <div className="bs">إدارة العملاء والوحدات</div>
          </div>
        </div>

        <div className="sect">مساحة العمل</div>
        <nav className="nav">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={active === n.href ? 'on' : ''}>
              <Icon name={n.icon} size={18} />
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="spacer" />
        <div className="who">
          <div className="av">خ</div>
          <div style={{ minWidth: 0 }} title={email}>
            <div className="nm">خالد سعد</div>
            <div className="rl">مساحة العمل</div>
          </div>
          <button onClick={logout} title="خروج" aria-label="خروج">
            <Icon name="logout" size={17} />
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="top">
          <div>
            <h1>{title}</h1>
            {sub && <div className="sub">{sub}</div>}
          </div>
          <div className="grow" />
          {search && (
            <form className="search" onSubmit={submitSearch}>
              <Icon name="search" size={16} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث باسم العميل أو الرقم…" aria-label="بحث" />
            </form>
          )}
          {actions}
        </header>
        <div className="wrap">{children}</div>
      </div>

      <nav className="mnav">
        {[NAV[0], NAV[1]].map((n) => (
          <Link key={n.href} href={n.href} className={active === n.href ? 'on' : ''}>
            <Icon name={n.icon} size={19} />
            {n.label}
          </Link>
        ))}
        <Link href="/clients?new=1" className="add">
          <span className="plus">
            <Icon name="plus" size={18} stroke={2.1} />
          </span>
        </Link>
        {[NAV[2], NAV[NAV.length - 1]].map((n) => (
          <Link key={n.href} href={n.href} className={active === n.href ? 'on' : ''}>
            <Icon name={n.icon} size={19} />
            {n.label}
          </Link>
        ))}
        <button type="button" className={MORE.some((m) => m.href === active) ? 'on' : ''} onClick={() => setMore(true)} aria-label="المزيد">
          <Icon name="menu" size={19} />
          المزيد
        </button>
      </nav>

      {more && (
        <>
          <div className="mscrim" onClick={() => setMore(false)} />
          <div className="msheet" role="dialog" aria-modal="true">
            <div className="msheet-h">
              <b>كل الصفحات</b>
              <button className="iconbtn" onClick={() => setMore(false)} aria-label="إغلاق"><Icon name="close" size={17} /></button>
            </div>
            <div className="msheet-g">
              {MORE.map((n) => (
                <Link key={n.href} href={n.href} className={active === n.href ? 'on' : ''} onClick={() => setMore(false)}>
                  <Icon name={n.icon} size={18} />
                  {n.label}
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
      <ConfirmHost />
    </div>
  );
}
