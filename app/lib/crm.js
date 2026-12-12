import { supabase } from './supabase';

/* ---------- vocabulary ---------- */
export const STAGES = [
  { k: 'new', ar: 'جديد', tone: 'blue' },
  { k: 'following', ar: 'بيتابع', tone: 'violet' },
  { k: 'viewing', ar: 'معاينة', tone: 'cyan' },
  { k: 'negotiation', ar: 'تفاوض', tone: 'amber' },
  { k: 'closed', ar: 'اتقفل', tone: 'green' },
  { k: 'lost', ar: 'ضاع', tone: 'gray' },
];
export const OPEN_STAGES = ['new', 'following', 'viewing', 'negotiation'];
export const SOURCES = [
  { k: 'whatsapp', ar: 'واتساب' },
  { k: 'facebook', ar: 'فيسبوك' },
  { k: 'call', ar: 'مكالمة' },
  { k: 'exhibition', ar: 'معرض' },
];
export const PURPOSES = [
  { k: 'sale', ar: 'بيع' },
  { k: 'rent', ar: 'إيجار' },
];
export const PTYPES = [
  { k: 'apartment', ar: 'شقة' },
  { k: 'villa', ar: 'فيلا' },
  { k: 'shop', ar: 'محل' },
  { k: 'land', ar: 'أرض' },
  { k: 'office', ar: 'مكتب' },
  { k: 'chalet', ar: 'شاليه' },
];
export const PSTATUS = [
  { k: 'available', ar: 'متاحة', tone: 'green' },
  { k: 'reserved', ar: 'محجوزة', tone: 'amber' },
  { k: 'sold', ar: 'اتباعت', tone: 'blue' },
  { k: 'rented', ar: 'اتأجرت', tone: 'violet' },
];

export const label = (arr, k) => (arr.find((x) => x.k === k) || {}).ar || '—';
export const stageOf = (k) => STAGES.find((s) => s.k === k) || STAGES[0];

/* ---------- formatting ---------- */
const nf = new Intl.NumberFormat('en-US');
export const money = (n) => (n === null || n === undefined || n === '' ? '—' : nf.format(Number(n)) + ' ج.م');
export const num = (n) => (n === null || n === undefined || n === '' ? '—' : nf.format(Number(n)));
export const moneyShort = (n) => {
  if (n === null || n === undefined || n === '') return '—';
  const v = Number(n);
  if (v >= 1000000) return (Math.round(v / 100000) / 10).toString().replace('.0', '') + ' مليون';
  if (v >= 1000) return Math.round(v / 1000) + ' ألف';
  return nf.format(v);
};
const dF = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' });
const dtF = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const tF = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
export const dShort = (v) => (v ? dF.format(new Date(v)) : '—');
export const dtShort = (v) => (v ? dtF.format(new Date(v)) : '—');
export const tShort = (v) => (v ? tF.format(new Date(v)) : '—');
export const startOfDay = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const relDay = (v) => {
  if (!v) return '—';
  const d = startOfDay(new Date(v));
  const t = startOfDay();
  const diff = Math.round((d - t) / 86400000);
  if (diff === 0) return 'النهاردة';
  if (diff === 1) return 'بكرة';
  if (diff === -1) return 'امبارح';
  if (diff < -1) return 'متأخر ' + Math.abs(diff) + ' يوم';
  return 'بعد ' + diff + ' يوم';
};
export const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('');

export const waNumber = (phone) => {
  let p = String(phone || '').replace(/[^\d]/g, '');
  if (!p) return '';
  if (p.startsWith('00')) p = p.slice(2);
  if (p.startsWith('0')) p = '20' + p.slice(1);
  return p;
};
export const waLink = (phone, text = '') => {
  const p = waNumber(phone);
  if (!p) return '';
  return 'https://wa.me/' + p + (text ? '?text=' + encodeURIComponent(text) : '');
};
export const telLink = (phone) => {
  const p = String(phone || '').replace(/[^\d+]/g, '');
  return p ? 'tel:' + p : '';
};
export const todayISO = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + day;
};


/* ---------- phase 2 vocabulary ---------- */
export const DEAL_STAGES = [
  { k: 'new', ar: 'جديدة', tone: 'gray' },
  { k: 'viewing', ar: 'معاينة', tone: 'cyan' },
  { k: 'negotiation', ar: 'تفاوض', tone: 'amber' },
  { k: 'reserved', ar: 'محجوزة', tone: 'violet' },
  { k: 'won', ar: 'اتقفلت', tone: 'green' },
  { k: 'lost', ar: 'ضاعت', tone: 'red' },
];
export const CONTRACT_KINDS = [
  { k: 'sale', ar: 'بيع' },
  { k: 'rent', ar: 'إيجار' },
];
export const CONTRACT_STATUS = [
  { k: 'draft', ar: 'مسودة', tone: 'gray' },
  { k: 'active', ar: 'ساري', tone: 'green' },
  { k: 'closed', ar: 'منتهي', tone: 'blue' },
  { k: 'cancelled', ar: 'ملغي', tone: 'red' },
];
export const PAY_STATUS = [
  { k: 'due', ar: 'مستحق', tone: 'gray' },
  { k: 'paid', ar: 'مدفوع', tone: 'green' },
  { k: 'late', ar: 'متأخر', tone: 'red' },
  { k: 'partial', ar: 'مدفوع جزئي', tone: 'amber' },
];
export const AGENT_ROLES = [
  { k: 'agent', ar: 'مندوب' },
  { k: 'manager', ar: 'مدير مبيعات' },
];
export const monthKey = (d) => {
  const x = new Date(d);
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0');
};
const mF = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' });
export const monthLabel = (d) => mF.format(new Date(d));
export const csvDownload = (filename, rows) => {
  const body = rows
    .map((r) => r.map((c) => '"' + String(c === null || c === undefined ? '' : c).replace(/"/g, '""') + '"').join(','))
    .join('\r\n');
  const blob = new Blob(['\uFEFF' + body], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
};
export const payStatusOf = (p) => {
  const paid = Number(p.paid_amount) || 0;
  const amount = Number(p.amount) || 0;
  if (paid >= amount && amount > 0) return 'paid';
  const due = p.due_date ? new Date(p.due_date + 'T23:59:59') : null;
  if (paid > 0 && paid < amount) return due && due < new Date() ? 'late' : 'partial';
  if (due && due < new Date()) return 'late';
  return 'due';
};

// تعريف واحد للتحصيل الشهري — بتستخدمه صفحة التحصيل وصفحة التقارير
export function monthCollection(payments) {
  const now = new Date();
  const mStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const mEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const list = payments || [];
  const due = list.filter((p) => {
    const d = new Date(p.due_date);
    return d >= mStart && d < mEnd;
  });
  const dueValue = due.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const paidOfDue = due.reduce((s, p) => s + (Number(p.paid_amount) || 0), 0);
  const cashIn = list
    .filter((p) => p.paid_at && new Date(p.paid_at) >= mStart && new Date(p.paid_at) < mEnd)
    .reduce((s, p) => s + (Number(p.paid_amount) || 0), 0);
  const late = list.filter((p) => payStatusOf(p) === 'late');
  const totalDue = list.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalPaid = list.reduce((s, p) => s + (Number(p.paid_amount) || 0), 0);
  return {
    dueValue,
    paidOfDue,
    cashIn,
    pct: dueValue ? Math.round((paidOfDue / dueValue) * 100) : 0,
    lateValue: late.reduce((s, p) => s + ((Number(p.amount) || 0) - (Number(p.paid_amount) || 0)), 0),
    lateCount: late.length,
    totalDue,
    totalPaid,
    portfolioPct: totalDue ? Math.round((totalPaid / totalDue) * 100) : 0,
  };
}

/* ---------- validation ---------- */
export const badNum = (v) => {
  if (v === '' || v === null || v === undefined) return false;
  const n = Number(v);
  return isNaN(n) || n < 0;
};
export const badPhone = (v) => !!v && !/^0?1[0-9]{9}$/.test(String(v).replace(/[^0-9]/g, ''));

/* ---------- writes ---------- */
export async function logActivity(kind, text, clientId = null) {
  await supabase.from('crm_activity').insert({ kind, text, client_id: clientId });
}

export async function saveClient(payload, id) {
  const clean = { ...payload, updated_at: new Date().toISOString() };
  Object.keys(clean).forEach((k) => {
    if (clean[k] === '') clean[k] = null;
  });
  if (id) {
    const { data, error } = await supabase.from('crm_clients').update(clean).eq('id', id).select().single();
    if (error) throw error;
    return data;
  }
  const { data, error } = await supabase.from('crm_clients').insert(clean).select().single();
  if (error) throw error;
  return data;
}

export async function saveProperty(payload, id) {
  const clean = { ...payload };
  Object.keys(clean).forEach((k) => {
    if (clean[k] === '') clean[k] = null;
  });
  if (id) {
    const { data, error } = await supabase.from('crm_properties').update(clean).eq('id', id).select().single();
    if (error) throw error;
    return data;
  }
  const { data, error } = await supabase.from('crm_properties').insert(clean).select().single();
  if (error) throw error;
  return data;
}


export async function saveRow(table, payload, id) {
  const clean = { ...payload };
  Object.keys(clean).forEach((k) => { if (clean[k] === '') clean[k] = null; });
  if (id) {
    const { data, error } = await supabase.from(table).update(clean).eq('id', id).select().single();
    if (error) throw error;
    return data;
  }
  const { data, error } = await supabase.from(table).insert(clean).select().single();
  if (error) throw error;
  return data;
}
export const saveDeal = (p, id) => saveRow('crm_deals', p, id);
export const saveContract = (p, id) => saveRow('crm_contracts', p, id);
export const savePayment = (p, id) => saveRow('crm_payments', p, id);
export const saveAgent = (p, id) => saveRow('crm_agents', p, id);
export const saveOwner = (p, id) => saveRow('crm_owners', p, id);
export const saveTenant = (p, id) => saveRow('crm_tenants', p, id);
export const saveCommission = (p, id) => saveRow('crm_commissions', p, id);

/* ---------- dashboard data ---------- */
export async function loadDashboard() {
  const [c, f, a, p, dl] = await Promise.all([
    supabase
      .from('crm_clients')
      .select('id,name,phone,stage,budget,district,need_type,need_purpose,source,created_at,last_contact,property_id')
      .order('created_at', { ascending: false }),
    supabase
      .from('crm_followups')
      .select('id,client_id,due_at,note,done,created_at,crm_clients(name,phone,stage)')
      .eq('done', false)
      .order('due_at', { ascending: true })
      .limit(300),
    supabase.from('crm_activity').select('id,kind,text,created_at').order('created_at', { ascending: false }).limit(8),
    supabase.from('crm_properties').select('id,title,price,district,type,purpose,status,area_sqm,rooms,image_url,created_at'),
    supabase.from('crm_deals').select('id,value,stage'),
  ]);
  const clients = c.data || [];
  const fups = f.data || [];
  const acts = a.data || [];
  const props = p.data || [];
  const deals = dl.data || [];

  const now = new Date();
  const t0 = startOfDay(now);
  const t1 = addDays(t0, 1);
  const m0 = new Date(now.getFullYear(), now.getMonth(), 1);

  const overdue = fups.filter((x) => new Date(x.due_at) < t0);
  const today = fups.filter((x) => new Date(x.due_at) >= t0 && new Date(x.due_at) < t1);
  const upcoming = fups.filter((x) => new Date(x.due_at) >= t1 && new Date(x.due_at) < addDays(t1, 7));

  const open = clients.filter((x) => OPEN_STAGES.includes(x.stage));
  const openValue = open.reduce((s, x) => s + (Number(x.budget) || 0), 0);
  const newThisMonth = clients.filter((x) => new Date(x.created_at) >= m0);

  const series = [];
  for (let i = 13; i >= 0; i--) {
    const d = addDays(t0, -i);
    const e = addDays(d, 1);
    series.push({
      day: d,
      n: clients.filter((x) => {
        const t = new Date(x.created_at);
        return t >= d && t < e;
      }).length,
    });
  }

  const OPEN_DEAL_STAGES = ['new', 'viewing', 'negotiation', 'reserved'];
  const openDeals = deals.filter((x) => OPEN_DEAL_STAGES.includes(x.stage));
  const openDealsValue = openDeals.reduce((s, x) => s + (Number(x.value) || 0), 0);

  const stageCounts = STAGES.map((s) => ({ ...s, n: clients.filter((c2) => c2.stage === s.k).length }));

  return {
    clients,
    fups,
    acts,
    props,
    overdue,
    today,
    upcoming,
    open,
    openValue,
    newThisMonth,
    series,
    stageCounts,
    deals,
    openDeals,
    openDealsValue,
    maxSeries: Math.max(1, ...series.map((s) => s.n)),
    propsValue: props.reduce((s, x) => s + (Number(x.price) || 0), 0),
  };
}

// ترتيب الحذف: الأبناء الأول
export const DEMO_TABLES = [
  'crm_payments',
  'crm_commissions',
  'crm_contracts',
  'crm_deals',
  'crm_followups',
  'crm_activity',
  'crm_clients',
  'crm_properties',
  'crm_agents',
  'crm_owners',
  'crm_tenants',
];

export async function wipeDemo(sb) {
  const out = {};
  for (const t of DEMO_TABLES) {
    const { error, count } = await sb.from(t).delete({ count: 'exact' }).eq('demo', true);
    if (error) throw new Error(t + ': ' + error.message);
    out[t] = count || 0;
  }
  return out;
}
