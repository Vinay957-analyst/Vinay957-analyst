import { useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { BarChart3, Bell, FolderGit as Github, LayoutDashboard, Menu, Moon, Search, Settings, ShieldCheck, Sun } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import './App.css'

const nav = [
  ['Dashboard', '/dashboard', LayoutDashboard], ['Repositories', '/repositories', Github],
  ['Analysis', '/analysis', BarChart3], ['Security', '/security', ShieldCheck],
  ['Quality', '/quality', BarChart3], ['Dependencies', '/dependencies', BarChart3],
  ['Pull requests', '/pull-requests', Github], ['History', '/history', BarChart3],
  ['Settings', '/settings', Settings]
]

function Shell({ children }: { children: React.ReactNode }) {
  const [dark, setDark] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => { document.documentElement.classList.toggle('dark', dark) }, [dark])
  return <div className={dark ? 'app dark' : 'app'}>
    <aside className={open ? 'sidebar open' : 'sidebar'}>
      <NavLink className="brand" to="/dashboard"><ShieldCheck /> CodeGuardian</NavLink>
      <nav>{nav.map(([label, to, Icon]) => <NavLink key={String(to)} to={String(to)} className={({isActive}) => isActive ? 'nav active' : 'nav'}><Icon size={18}/>{String(label)}</NavLink>)}</nav>
    </aside>
    <div className="main">
      <header><button className="icon" onClick={() => setOpen(!open)}><Menu /></button><div className="search"><Search size={17}/><input placeholder="Search repositories or findings…" /></div>
        <button className="icon" aria-label="Notifications"><Bell /></button>
        <button className="icon" onClick={() => setDark(!dark)}>{dark ? <Sun/> : <Moon/>}</button><div className="avatar">VA</div>
      </header>
      <main>{children}</main>
    </div>
  </div>
}

function Card({ title, value, tone='blue' }: {title:string,value:string|number,tone?:string}) {
  return <section className={`metric ${tone}`}><span>{title}</span><strong>{value}</strong></section>
}

function Dashboard() {
  const data = [{name:'Mon',critical:2,high:5},{name:'Tue',critical:1,high:4},{name:'Wed',critical:3,high:6},{name:'Thu',critical:1,high:3},{name:'Fri',critical:2,high:4}]
  return <>
    <div className="page-head"><div><p>Overview</p><h1>Security dashboard</h1></div><button className="primary"><Github/> Connect repository</button></div>
    <div className="metrics"><Card title="Repositories" value="—" /><Card title="Total scans" value="—" tone="purple"/><Card title="Critical" value="—" tone="red"/><Card title="Code quality" value="—" tone="green"/></div>
    <div className="grid"><section className="panel"><h2>Security trends</h2><div className="chart"><ResponsiveContainer><BarChart data={data}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="critical" fill="#ef4444"/><Bar dataKey="high" fill="#f59e0b"/></BarChart></ResponsiveContainer></div></section><section className="panel"><h2>Recent activity</h2><p className="muted">No scans yet. Connect a repository to begin.</p></section></div>
  </>
}

function Page({ title, text }: {title:string,text:string}) {
  return <><div className="page-head"><div><p>CodeGuardian</p><h1>{title}</h1></div></div><section className="panel"><h2>{title}</h2><p className="muted">{text}</p><div className="empty">No data available. Run or connect an analysis to populate this page.</div></section></>
}

function Auth({ mode }: {mode:'login'|'register'}) {
  const navigate = useNavigate()
  const [name,setName]=useState('')
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [error,setError]=useState('')
  async function submit(e:React.FormEvent){ e.preventDefault(); setError(''); try {
    const r=await fetch(`/api/auth/${mode}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(mode==='register'?{name,email,password}:{email,password})})
    const d=await r.json(); if(!r.ok) throw new Error(d.error||'Request failed')
    if(mode==='login'){localStorage.setItem('token',d.token);navigate('/dashboard')} else navigate('/login')
  } catch(e){setError((e as Error).message)}}
  return <div className="auth"><form onSubmit={submit}><ShieldCheck/><h1>{mode==='login'?'Welcome back':'Create account'}</h1><p>CodeGuardian AI security intelligence</p>{mode==='register'&&<input value={name} onChange={e=>setName(e.target.value)} placeholder="Full name" required />}<input value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" type="email" required/><input value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" type="password" required/><button className="primary" type="submit">{mode==='login'?'Sign in':'Create account'}</button>{error&&<div className="error">{error}</div>}</form></div>
}

function Landing(){const navigate=useNavigate();return <div className="landing"><nav><div className="brand"><ShieldCheck/>CodeGuardian</div><button onClick={()=>navigate('/login')} className="primary">Get started</button></nav><header><span>AI-powered code intelligence</span><h1>Ship secure, high-quality code with confidence.</h1><p>One platform for repository analysis, verified security findings, AI-assisted reviews, and dependency intelligence.</p><button className="primary" onClick={()=>navigate('/register')}>Start analyzing</button></header></div>}

export default function App(){
  return <BrowserRouter><Routes>
    <Route path="/" element={<Landing/>}/><Route path="/login" element={<Auth mode="login"/>}/><Route path="/register" element={<Auth mode="register"/>}/>
    <Route path="/dashboard" element={<Shell><Dashboard/></Shell>}/>
    <Route path="/repositories" element={<Shell><Page title="Repositories" text="Connect and manage authorized GitHub repositories."/></Shell>}/>
    <Route path="/analysis" element={<Shell><Page title="Repository analysis" text="Run static and AI-assisted analysis for an authorized repository."/></Shell>}/>
    <Route path="/security" element={<Shell><Page title="Security findings" text="Verified scanner findings are distinguished from AI suggestions."/></Shell>}/>
    <Route path="/quality" element={<Shell><Page title="Code quality" text="Review maintainability, complexity, and improvement recommendations."/></Shell>}/>
    <Route path="/dependencies" element={<Shell><Page title="Dependency analysis" text="OSV-based dependency vulnerability reports appear here."/></Shell>}/>
    <Route path="/pull-requests" element={<Shell><Page title="Pull request analysis" text="Review pull request metadata and changed source safely."/></Shell>}/>
    <Route path="/history" element={<Shell><Page title="Scan history" text="Browse previous scans and their outcomes."/></Shell>}/>
    <Route path="/settings" element={<Shell><Page title="Profile & settings" text="Manage profile, theme, notifications, and account preferences."/></Shell>}/>
    <Route path="/admin" element={<Shell><Page title="Admin dashboard" text="Manage users and platform activity."/></Shell>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes></BrowserRouter>
}
