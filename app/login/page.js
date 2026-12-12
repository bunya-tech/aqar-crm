'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabase';
import Icon from '../components/Icon';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace('/dashboard');
    });
  }, [router]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pass });
    if (error) {
      setErr('الإيميل أو كلمة المرور غير صحيحة');
      setBusy(false);
      return;
    }
    router.replace('/dashboard');
  };

  return (
    <div className="login">
      <div className="art">
        <div className="lines" />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 11 }}>
          <div className="brand" style={{ padding: 0 }}>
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
        </div>
        <div>
          <h2>كل عميل وكل وحدة في مكان واحد، ومن غير ما يفوتك متابعة.</h2>
          <p>نظام بسيط لإدارة عملاء العقارات: مراحل البيع، المتابعات اليومية، الوحدات المتاحة، وقيمة الشغل المفتوح.</p>
          <div className="pts">
            <div className="pt">
              <span className="d"><Icon name="users" size={14} /></span> عملاء ومصادر وميزانيات ومراحل
            </div>
            <div className="pt">
              <span className="d"><Icon name="calendar" size={14} /></span> متابعات النهاردة والمتأخرة أول ما تفتح
            </div>
            <div className="pt">
              <span className="d"><Icon name="building" size={14} /></span> وحدات مرتبطة بالعملاء
            </div>
          </div>
        </div>
        <div style={{ position: 'relative', fontSize: 12, color: 'rgba(255,255,255,.42)' }}>© 2026 عقار — كل الحقوق محفوظة</div>
      </div>

      <div className="form">
        <form className="box" onSubmit={submit}>
          <h1>تسجيل الدخول</h1>
          <p>ادخل ببيانات حسابك للوصول لمساحة العمل.</p>
          <div className="field" style={{ marginBottom: 12 }}>
            <label htmlFor="em">البريد الإلكتروني</label>
            <input id="em" className="inp" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" placeholder="name@example.com" />
          </div>
          <div className="field" style={{ marginBottom: 16 }}>
            <label htmlFor="pw">كلمة المرور</label>
            <input id="pw" className="inp" type="password" value={pass} onChange={(e) => setPass(e.target.value)} required autoComplete="current-password" placeholder="••••••••" />
          </div>
          {err && <div className="err" style={{ marginBottom: 12 }}>{err}</div>}
          <button className="btn pri" style={{ width: '100%', height: 44 }} disabled={busy}>
            {busy ? 'جاري الدخول…' : 'دخول'}
          </button>
          <div style={{ marginTop: 16, fontSize: 12, color: 'var(--muted)' }}>الحساب بيتعمل من مسؤول النظام. مفيش تسجيل حساب جديد من هنا.</div>
        </form>
      </div>
    </div>
  );
}
