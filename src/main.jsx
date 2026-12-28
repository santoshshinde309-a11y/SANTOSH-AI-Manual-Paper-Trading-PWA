import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import './registerSW.js';

const SYMBOLS = [
  { id: 'NIFTY', name: 'NIFTY 50', group: 'NSE INDEX' },
  { id: 'BANKNIFTY', name: 'BANK NIFTY', group: 'NSE INDEX' },
  { id: 'BTCUSD', name: 'Bitcoin', group: 'CRYPTO' },
  { id: 'SOLUSD', name: 'Solana', group: 'CRYPTO' },
  { id: 'XAUTUSD', name: 'Gold (XAUT)', group: 'CRYPTO' },
];
const STORE = 'santosh-ai-paper-v1';
const fmt = (n) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (n) => `${n < 0 ? '−' : ''}₹${fmt(Math.abs(n))}`;
const stamp = (v) => new Date(v).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const blank = { symbol: 'NIFTY', side: 'BUY', quantity: '1', entry: '', stop: '', target: '', note: '' };
function readStore() {
  try { const x = JSON.parse(localStorage.getItem(STORE)); if (x && Array.isArray(x.trades)) return x; } catch {}
  return { trades: [], capital: 100000 };
}
function App() {
  const [db, setDb] = useState(readStore);
  const [form, setForm] = useState(blank);
  const [exitPrices, setExitPrices] = useState({});
  const [tab, setTab] = useState('dashboard');
  const [toast, setToast] = useState('');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [search, setSearch] = useState('');
  useEffect(() => { localStorage.setItem(STORE, JSON.stringify(db)); }, [db]);
  useEffect(() => {
    const fn = (e) => { e.preventDefault(); setInstallPrompt(e); };
    window.addEventListener('beforeinstallprompt', fn);
    return () => window.removeEventListener('beforeinstallprompt', fn);
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 2600); return () => clearTimeout(t); } }, [toast]);

  const open = db.trades.filter(t => t.status === 'OPEN');
  const closed = db.trades.filter(t => t.status === 'CLOSED').sort((a,b) => b.closedAt-a.closedAt);
  const realized = closed.reduce((s,t) => s + t.pnl, 0);
  const wins = closed.filter(t => t.pnl > 0).length;
  const winRate = closed.length ? wins / closed.length * 100 : 0;
  const totalOpenCost = open.reduce((s,t) => s + t.entry*t.quantity, 0);
  const filtered = useMemo(() => (tab === 'history' ? closed : open).filter(t => `${t.symbol} ${t.side} ${t.note}`.toLowerCase().includes(search.toLowerCase())), [tab, closed, open, search]);

  function notify(s) { setToast(s); }
  function addTrade(e) {
    e.preventDefault();
    const q = Number(form.quantity), entry = Number(form.entry), sl = Number(form.stop), target = Number(form.target);
    if (!(q > 0 && entry > 0)) return notify('Quantity आणि Entry भाव योग्य भरा.');
    if (form.side === 'BUY' && ((sl && sl >= entry) || (target && target <= entry))) return notify('BUY साठी SL कमी आणि Target जास्त असावा.');
    if (form.side === 'SELL' && ((sl && sl <= entry) || (target && target >= entry))) return notify('SELL साठी SL जास्त आणि Target कमी असावा.');
    const trade = { id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), ...form, quantity:q, entry, stop:sl||null, target:target||null, status:'OPEN', createdAt:Date.now() };
    setDb(d => ({...d, trades:[trade, ...d.trades]})); setForm(blank); setTab('positions'); notify('पेपर ट्रेड नोंदवला.');
  }
  function closeTrade(t) {
    const exit = Number(exitPrices[t.id]);
    if (!(exit > 0)) return notify('Exit भाव भरा.');
    const pnl = (t.side === 'BUY' ? exit-t.entry : t.entry-exit) * t.quantity;
    setDb(d => ({...d, trades:d.trades.map(x => x.id === t.id ? {...x, status:'CLOSED', exit, pnl, closedAt:Date.now()} : x)}));
    setExitPrices(p => ({...p,[t.id]:''})); notify(`ट्रेड बंद. P&L ${money(pnl)}`);
  }
  function removeTrade(t) {
    if (!confirm('हा पेपर ट्रेड कायमचा हटवायचा?')) return;
    setDb(d => ({...d, trades:d.trades.filter(x=>x.id!==t.id)})); notify('ट्रेड हटवला.');
  }
  function exportCsv() {
    const rows = [['Symbol','Side','Quantity','Entry','Stop Loss','Target','Status','Exit','P&L','Opened','Closed'], ...db.trades.map(t=>[t.symbol,t.side,t.quantity,t.entry,t.stop||'',t.target||'',t.status,t.exit||'',t.pnl??'',new Date(t.createdAt).toISOString(),t.closedAt?new Date(t.closedAt).toISOString():''])];
    const csv = rows.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\n');
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'})); a.download='santosh-ai-paper-trades.csv'; a.click(); URL.revokeObjectURL(a.href);
  }
  async function install() { if (!installPrompt) return; await installPrompt.prompt(); setInstallPrompt(null); }
  const symbolName = id => SYMBOLS.find(s=>s.id===id)?.name || id;
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">SA</div><div><b>SANTOSH AI</b><small>PAPER TRADING PRO</small></div></div>
      <div className="side-label">WORKSPACE</div>
      <nav>
        <button className={tab==='dashboard'?'active':''} onClick={()=>setTab('dashboard')}><span>▦</span> डॅशबोर्ड</button>
        <button className={tab==='new'?'active':''} onClick={()=>setTab('new')}><span>＋</span> नवीन ट्रेड</button>
        <button className={tab==='positions'?'active':''} onClick={()=>setTab('positions')}><span>◫</span> Open Positions <em>{open.length}</em></button>
        <button className={tab==='history'?'active':''} onClick={()=>setTab('history')}><span>◷</span> ट्रेड हिस्टरी</button>
      </nav>
      <div className="sidebar-bottom"><div className="paper-pill"><i/> PAPER MODE ACTIVE</div><p>फक्त सरावासाठी. कोणतेही live orders नाहीत.</p><button className="export-side" onClick={exportCsv}>⇩ Export CSV</button></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><div className="eyebrow">TRADING JOURNAL / MANUAL MODE</div><h1>{tab==='dashboard'?'डॅशबोर्ड':tab==='new'?'नवीन पेपर ट्रेड':tab==='positions'?'Open Positions':'ट्रेड हिस्टरी'}</h1></div><div className="top-actions"><span className="market-status"><i/> MANUAL MODE</span>{installPrompt && <button className="install-btn" onClick={install}>⇩ Install App</button>}</div></header>
      <div className="content">
        {tab==='dashboard' && <>
          <section className="welcome"><div><div className="eyebrow light">YOUR DISCIPLINE. YOUR DATA.</div><h2>आजची ट्रेडिंग तयारी कशी आहे?</h2><p>भाव स्वतः भरा, ट्रेड नोंदवा आणि प्रत्येक निर्णयाचा हिशोब ठेवा.</p></div><button onClick={()=>setTab('new')} className="primary">＋ नवीन ट्रेड नोंदवा</button><div className="welcome-orb"/></section>
          <div className="stats-grid">
            <Stat label="एकूण पेपर P&L" value={money(realized)} positive={realized>=0} sub="बंद केलेले ट्रेड"/>
            <Stat label="Open Positions" value={open.length} sub={`एकूण exposure ${money(totalOpenCost)}`}/>
            <Stat label="Win Rate" value={`${winRate.toFixed(1)}%`} sub={`${wins} जिंकले / ${closed.length} बंद`}/>
            <Stat label="Paper Capital" value={money(db.capital)} sub="स्थानिक सेटिंग"/>
          </div>
          <section className="section-head"><div><div className="eyebrow">MARKET WATCHLIST</div><h3>ट्रॅक केलेले मार्केट</h3></div><span className="muted">Manual price entry</span></section>
          <div className="market-grid">{SYMBOLS.map(s=><div className="market-card" key={s.id}><div className="market-top"><span className="symbol-icon">{s.group==='CRYPTO'?'₿':'⌁'}</span><span className="tag">{s.group}</span></div><b>{s.name}</b><small>{s.id}</small><div className="market-bottom"><span>पेपर ट्रेड उपलब्ध</span><button onClick={()=>{setForm({...blank,symbol:s.id});setTab('new')}}>Trade ↗</button></div></div>)}</div>
          <section className="section-head"><div><div className="eyebrow">RECENT ACTIVITY</div><h3>अलीकडील व्यवहार</h3></div><button className="text-btn" onClick={()=>setTab('history')}>सर्व पहा →</button></section>
          <TradeTable trades={db.trades.slice(0,5)} symbolName={symbolName}/>
          <section className="capital-panel"><div><div className="eyebrow">PAPER CAPITAL</div><h3>Virtual capital सेट करा</h3><p>हा आकडा केवळ तुमच्या पेपर ट्रेडिंग जर्नलसाठी आहे.</p></div><div className="capital-edit"><span>₹</span><input type="number" value={db.capital} onChange={e=>setDb(d=>({...d,capital:Number(e.target.value)}))}/></div></section>
        </>}
        {tab==='new' && <section className="form-card"><div className="form-intro"><div className="eyebrow">MANUAL ENTRY</div><h2>नवीन पेपर ट्रेड</h2><p>बाजारातील प्रत्यक्ष ऑर्डर न देता तुमचा ट्रेड जर्नलमध्ये नोंदवा.</p></div><form onSubmit={addTrade}>
          <div className="field"><label>मार्केट / SYMBOL</label><select value={form.symbol} onChange={e=>setForm({...form,symbol:e.target.value})}>{SYMBOLS.map(s=><option value={s.id} key={s.id}>{s.name} · {s.id}</option>)}</select></div>
          <div className="field"><label>TRADE SIDE</label><div className="side-toggle"><button type="button" className={form.side==='BUY'?'buy selected':''} onClick={()=>setForm({...form,side:'BUY'})}>↗ BUY / LONG</button><button type="button" className={form.side==='SELL'?'sell selected':''} onClick={()=>setForm({...form,side:'SELL'})}>↘ SELL / SHORT</button></div></div>
          <div className="form-row"><NumberField label="Quantity" value={form.quantity} onChange={v=>setForm({...form,quantity:v})} step="any"/><NumberField label="Entry Price (₹ / $)" value={form.entry} onChange={v=>setForm({...form,entry:v})}/></div>
          <div className="form-row"><NumberField label="Stop Loss (ऐच्छिक)" value={form.stop} onChange={v=>setForm({...form,stop:v})}/><NumberField label="Target (ऐच्छिक)" value={form.target} onChange={v=>setForm({...form,target:v})}/></div>
          <div className="field"><label>TRADE NOTE (ऐच्छिक)</label><textarea rows="3" placeholder="Entry चे कारण, setup, निरीक्षण..." value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/></div>
          <div className="notice">ⓘ हा व्यवहार फक्त या डिव्हाइसवरील पेपर ट्रेडिंग जर्नलमध्ये सेव्ह होईल. Broker कडे कोणतीही ऑर्डर जाणार नाही.</div>
          <div className="form-actions"><button type="button" className="secondary" onClick={()=>setTab('dashboard')}>रद्द करा</button><button className="primary" type="submit">पेपर ट्रेड सेव्ह करा →</button></div>
        </form></section>}
        {tab==='positions' && <><div className="list-toolbar"><p>तुमचे सध्या सुरू असलेले simulated trades.</p><button className="primary" onClick={()=>setTab('new')}>＋ नवीन ट्रेड</button></div>{open.length===0?<Empty title="सध्या Open Position नाही" text="नवीन पेपर ट्रेड नोंदवून सुरुवात करा." action={()=>setTab('new')}/>:<div className="position-list">{open.map(t=><div className="position-card" key={t.id}><div className="position-heading"><div><span className={`direction ${t.side.toLowerCase()}`}>{t.side}</span><b>{symbolName(t.symbol)}</b><small>{t.symbol} · {stamp(t.createdAt)}</small></div><button className="danger-link" onClick={()=>removeTrade(t)}>हटवा</button></div><div className="position-metrics"><Metric label="Quantity" value={t.quantity}/><Metric label="Entry" value={fmt(t.entry)}/><Metric label="Stop Loss" value={t.stop?fmt(t.stop):'—'}/><Metric label="Target" value={t.target?fmt(t.target):'—'}/></div><div className="close-row"><label>Exit Price</label><input type="number" min="0" step="any" placeholder="Exit भाव भरा" value={exitPrices[t.id]||''} onChange={e=>setExitPrices(p=>({...p,[t.id]:e.target.value}))}/><button className="primary" onClick={()=>closeTrade(t)}>Close Trade</button></div></div>)}</div>}</>}
        {tab==='history' && <><div className="list-toolbar"><p>बंद केलेले व्यवहार आणि त्यांचा निकाल.</p><div className="toolbar-actions"><input className="search" placeholder="Symbol शोधा..." value={search} onChange={e=>setSearch(e.target.value)}/><button className="secondary" onClick={exportCsv}>⇩ CSV</button></div></div><TradeTable trades={filtered} symbolName={symbolName} detailed/></>}
      </div>
      <footer>© {new Date().getFullYear()} SANTOSH AI · PAPER TRADING ONLY <span>डेटा या डिव्हाइसवर सेव्ह होतो</span></footer>
    </main>
    {toast && <div className="toast">✓ {toast}</div>}
  </div>;
}
function Stat({label,value,sub,positive}) { return <div className="stat-card"><div className="stat-label">{label}</div><div className={`stat-value ${positive===undefined?'':positive?'positive':'negative'}`}>{value}</div><div className="stat-sub">{sub}</div></div>; }
function NumberField({label,value,onChange,step='any'}) { return <div className="field"><label>{label}</label><input type="number" min="0" step={step} value={value} onChange={e=>onChange(e.target.value)} required={label.startsWith('Quantity')||label.startsWith('Entry')}/></div>; }
function Metric({label,value}) { return <div><small>{label}</small><b>{value}</b></div>; }
function Empty({title,text,action}) { return <div className="empty"><div>◫</div><h3>{title}</h3><p>{text}</p><button className="primary" onClick={action}>ट्रेड नोंदवा</button></div>; }
function TradeTable({trades,symbolName,detailed=false}) { if(!trades.length) return <div className="empty compact"><div>◷</div><h3>अजून व्यवहार नाहीत</h3><p>तुमचे पेपर ट्रेड येथे दिसतील.</p></div>; return <div className="table-wrap"><table><thead><tr><th>SYMBOL</th><th>SIDE</th><th>QTY</th><th>ENTRY</th>{detailed&&<th>EXIT</th>}<th>STATUS</th><th>P&L</th><th>DATE</th></tr></thead><tbody>{trades.map(t=><tr key={t.id}><td><b>{symbolName(t.symbol)}</b><small>{t.symbol}</small></td><td><span className={`direction ${t.side.toLowerCase()}`}>{t.side}</span></td><td>{t.quantity}</td><td>{fmt(t.entry)}</td>{detailed&&<td>{t.exit?fmt(t.exit):'—'}</td>}<td><span className={`status ${t.status.toLowerCase()}`}>{t.status==='OPEN'?'OPEN':'CLOSED'}</span></td><td className={t.pnl===undefined?'muted':t.pnl>=0?'positive':'negative'}>{t.pnl===undefined?'—':money(t.pnl)}</td><td>{new Date(t.closedAt||t.createdAt).toLocaleDateString('en-IN')}</td></tr>)}</tbody></table></div>; }

createRoot(document.getElementById('root')).render(<App/>);
