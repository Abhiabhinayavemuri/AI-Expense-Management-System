import React, { useEffect, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js';
import api from './api';
ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const categories = ['Food','Travel','Shopping','Bills','Healthcare','Education','Entertainment','Rent','Other'];
const today = new Date().toISOString().slice(0,10);
const monthNow = today.slice(0,7);

export default function App() {
  const [token,setToken] = useState(localStorage.getItem('token'));
  const [name,setName] = useState(localStorage.getItem('name') || '');
  const [mode,setMode] = useState('login');
  const [auth,setAuth] = useState({name:'',email:'',password:''});
  const [error,setError] = useState('');
  const [expenses,setExpenses] = useState([]);
  const [activePage,setActivePage] = useState('overview');
  const [dashboard,setDashboard] = useState(null);
  const [forecast,setForecast] = useState(null);
  const [anomalies,setAnomalies] = useState([]);
  const [form,setForm] = useState({amount:'',category:'Food',description:'',expense_date:today});
  const [budget,setBudget] = useState('');
  const [budgetInfo,setBudgetInfo] = useState(null);
  const [busy,setBusy] = useState(false);

  async function loadData() {
    try {
      const [e,d,f,a,b] = await Promise.all([
        api.get('/expenses'), api.get('/dashboard'), api.get('/ai/forecast'),
        api.get('/ai/anomalies'), api.get(`/budgets/${monthNow}`)
      ]);
      setExpenses(e.data); setDashboard(d.data); setForecast(f.data);
      setAnomalies(a.data.anomalies); setBudgetInfo(b.data);
    } catch (err) { setError(err.response?.data?.detail || 'Could not load data.'); }
  }
  useEffect(()=>{ if(token) loadData(); },[token]);

  async function submitAuth(ev) {
    ev.preventDefault(); setError(''); setBusy(true);
    try {
      const url = mode === 'register' ? '/auth/register' : '/auth/login';
      const payload = mode === 'register' ? auth : {email:auth.email,password:auth.password};
      const {data} = await api.post(url,payload);
      localStorage.setItem('token',data.access_token); localStorage.setItem('name',data.name);
      setName(data.name); setToken(data.access_token);
    } catch(err) { setError(err.response?.data?.detail || 'Authentication failed.'); }
    finally { setBusy(false); }
  }
  async function addExpense(ev) {
    ev.preventDefault(); setError('');
    try {
      await api.post('/expenses',{...form,amount:Number(form.amount)});
      setForm({amount:'',category:'Food',description:'',expense_date:today});
      await loadData();
    } catch(err) { setError(err.response?.data?.detail || 'Could not save expense.'); }
  }
  async function removeExpense(id) {
    if(!confirm('Delete this expense?')) return;
    try { await api.delete(`/expenses/${id}`); await loadData(); }
    catch(err) { setError(err.response?.data?.detail || 'Delete failed.'); }
  }
  async function saveBudget(ev) {
    ev.preventDefault();
    try { await api.post('/budgets',{month:monthNow,amount:Number(budget)}); 
      const {data}=await api.get(`/budgets/${monthNow}`); setBudgetInfo(data); setBudget('');
    } catch(err) { setError(err.response?.data?.detail || 'Could not save budget.'); }
  }
  function logout() { localStorage.removeItem('token'); localStorage.removeItem('name'); setToken(null); setName(''); }

  if(!token) return <main className="auth-wrap"><form className="auth card" onSubmit={submitAuth}>
    <div className="brand">◈ Expense<span>AI</span></div><h1>{mode==='login'?'Welcome back':'Create your account'}</h1>
    <p className="muted">Manage spending with simple AI-powered insights.</p>
    {mode==='register' && <label>Full name<input required minLength="2" value={auth.name} onChange={e=>setAuth({...auth,name:e.target.value})}/></label>}
    <label>Email<input type="email" required value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})}/></label>
    <label>Password<input type="password" required minLength="8" value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})}/></label>
    {error && <div className="error">{error}</div>}
    <button disabled={busy}>{busy?'Please wait...':mode==='login'?'Sign in':'Register'}</button>
    <p className="switch" onClick={()=>{setMode(mode==='login'?'register':'login');setError('')}}>{mode==='login'?"New here? Create an account":"Already registered? Sign in"}</p>
  </form></main>;

  const chartData = {labels:dashboard?.category_breakdown?.map(x=>x.category)||[],datasets:[{label:'This month (₹)',data:dashboard?.category_breakdown?.map(x=>x.amount)||[]}]};
  return <div className="app-shell">
    <aside className="sidebar"><div className="brand">◈ Expense<span>AI</span></div><div className="side-label">WORKSPACE</div><div className={`nav ${activePage==='overview'?'active':''}`} onClick={()=>setActivePage('overview')}>▦ Overview</div>
<div className={`nav ${activePage==='expenses'?'active':''}`} onClick={()=>setActivePage('expenses')}>↗ Expenses</div><div className="side-bottom"><div className="avatar">{name?.[0]?.toUpperCase()||'U'}</div><div><b>{name}</b><small>Personal account</small></div><button className="logout" onClick={logout}>↪</button></div></aside>
    <main className="main">
      <header><div><p className="eyebrow">FINANCIAL OVERVIEW</p><h1>Good day, {name.split(' ')[0]} 👋</h1><p className="muted">Here is your spending summary for {monthNow}.</p></div><button className="secondary" onClick={async()=>{
  try {
    const response = await api.get('/expenses/export.csv', {responseType:'blob'});
    const url = window.URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'expenses.csv';
    link.click();
    window.URL.revokeObjectURL(url);
  } catch(err) {
    setError('CSV export failed.');
  }
}}>↓ Export CSV</button></header>
      {error && <div className="error">{error}</div>}
      {activePage === 'overview' && <section className="stats">
        <div className="stat card"><span>Total spent this month</span><strong>₹{(dashboard?.total_expenses||0).toLocaleString('en-IN')}</strong><small>{dashboard?.transaction_count||0} transactions</small></div>
        <div className="stat card"><span>Monthly budget</span><strong>₹{(budgetInfo?.budget||0).toLocaleString('en-IN')}</strong><small>{budgetInfo?.budget ? `₹${budgetInfo.remaining.toLocaleString('en-IN')} remaining`:'No budget set yet'}</small></div>
        <div className="stat card"><span>AI next-month estimate</span><strong>₹{(forecast?.predicted_amount||0).toLocaleString('en-IN')}</strong><small>{forecast?.method||'Waiting for data'}</small></div>
      </section>}
      {activePage === 'overview' && <section className="content-grid">
        <div className="card panel"><div className="panel-head"><div><h2>Spending by category</h2><p className="muted">Current month breakdown</p></div></div>
          {chartData.labels.length ? <Bar data={chartData} options={{responsive:true,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}}/>:<div className="empty">Add expenses to see your chart.</div>}
        </div>
        <div className="card panel" id="expense-form"><h2>Add an expense</h2><p className="muted">Record a new transaction.</p>
          <form className="expense-form" onSubmit={addExpense}>
            <label>Amount (₹)<input type="number" min="0.01" step="0.01" required value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="e.g. 450"/></label>
            <label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
            <label>Description<input value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="e.g. Lunch"/></label>
            <label>Date<input type="date" required value={form.expense_date} onChange={e=>setForm({...form,expense_date:e.target.value})}/></label>
            <button>+ Save expense</button>
          </form>
        </div>
      </section>}
      {activePage === 'expenses' && <section className="content-grid lower">
        <div className="card panel"><h2>Recent expenses</h2><div className="table-wrap"><table><thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Amount</th><th></th></tr></thead><tbody>
          {expenses.slice(0,8).map(e=><tr key={e.id}><td>{e.expense_date}</td><td>{e.description||'—'}</td><td><span className="pill">{e.category}</span></td><td>₹{Number(e.amount).toLocaleString('en-IN')}</td><td><button className="delete" onClick={()=>removeExpense(e.id)}>Delete</button></td></tr>)}
          {!expenses.length&&<tr><td colSpan="5" className="empty">No expenses recorded yet.</td></tr>}
        </tbody></table></div></div>
        <div className="card panel"><h2>AI insights</h2><div className="insight"><span className="insight-icon">✦</span><div><b>Monthly forecast</b><p>{forecast?.message||'Add expenses to generate a forecast.'}</p></div></div>
          <div className="insight"><span className="insight-icon">◎</span><div><b>Unusual spending</b><p>{anomalies.length?`${anomalies.length} transaction(s) look unusually high. Review below.`:'No unusual expenses detected with the current data.'}</p></div></div>
          {anomalies.slice(0,3).map(a=><p className="anomaly" key={a.expense_id}>₹{a.amount} · {a.category} · {a.date}</p>)}
          <form className="budget-form" onSubmit={saveBudget}><label>Set budget for {monthNow}<div className="inline"><input type="number" min="1" required value={budget} onChange={e=>setBudget(e.target.value)} placeholder="Monthly amount"/><button type="submit">Save</button></div></label></form>
          {budgetInfo?.budget>0&&<div className="budget-track"><div style={{width:`${Math.min(100,(budgetInfo.spent/budgetInfo.budget)*100)}%`}}/></div>}
        </div>
      </section>}
      <footer>ExpenseAI · Educational project · Forecasts are estimates, not financial advice.</footer>
    </main>
  </div>;
}
