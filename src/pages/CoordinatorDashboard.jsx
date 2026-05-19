import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { ToastContainer, useToast } from '../components/Toast';
import { Plus, Users, Package, Building2, GraduationCap, LayoutDashboard, Loader2, CheckCircle } from 'lucide-react';

const INIT_BATCHES = [];

const INIT_ALL_STUDENTS = [];

const INIT_ROOMS = [];

const INIT_INVENTORY = [];

const TABS = ['dashboard', 'programs', 'mapping', 'hostel', 'inventory'];
const TAB_LABELS = { dashboard:'Overview', programs:'Programs & Batches', mapping:'Student Mapping', hostel:'Hostel Mgmt', inventory:'Inventory' };

const Badge = ({ children }) => {
  const map = { Assigned:['#dcfce7','#16a34a'], Unassigned:['#fee2e2','#dc2626'], Full:['#fee2e2','#dc2626'], Available:['#dcfce7','#16a34a'] };
  const [bg,color] = map[children] || ['#f1f5f9','#475569'];
  return <span style={{ padding:'2px 10px', borderRadius:20, fontSize:'0.75rem', fontWeight:600, background:bg, color }}>{children}</span>;
};

const thStyle = { padding:'0.75rem 1rem', textAlign:'left', fontSize:'0.75rem', fontWeight:700, color:'#64748b', textTransform:'uppercase', letterSpacing:'0.05em' };
const tdStyle = { padding:'0.75rem 1rem', fontSize:'0.875rem', color:'#475569', borderTop:'1px solid #f1f5f9' };

const CoordinatorDashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toasts, addToast, removeToast } = useToast();
  const getTab = () => new URLSearchParams(location.search).get('tab') || 'dashboard';
  const [activeTab, setActiveTab] = useState(getTab);
  const [batches, setBatches] = useState(INIT_BATCHES);
  const [students, setStudents] = useState(INIT_ALL_STUDENTS);
  const [rooms, setRooms] = useState(INIT_ROOMS);
  const [inventory, setInventory] = useState(INIT_INVENTORY);
  const [loadingKey, setLoadingKey] = useState(null);
  const [showBatchForm, setShowBatchForm] = useState(false);
  const [batchForm, setBatchForm] = useState({ name:'', program:'', year: new Date().getFullYear() });
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedBatch, setSelectedBatch] = useState('');
  const [selectedAllotStudent, setSelectedAllotStudent] = useState('');
  const [showItemForm, setShowItemForm] = useState(false);
  const [itemForm, setItemForm] = useState({ item:'', qty:'', category:'' });

  useEffect(() => { setActiveTab(getTab()); }, [location.search]);

  const goTab = (t) => navigate(`/coordinator/dashboard${t==='dashboard' ? '' : `?tab=${t}`}`);
  const delay = (key, fn) => { setLoadingKey(key); setTimeout(() => { fn(); setLoadingKey(null); }, 600); };

  const addBatch = (e) => {
    e.preventDefault();
    delay('batch', () => {
      setBatches(p => [...p, { id: Date.now(), ...batchForm, students: 0 }]);
      addToast(`Batch "${batchForm.name}" created successfully`);
      setShowBatchForm(false);
      setBatchForm({ name:'', program:'', year: new Date().getFullYear() });
    });
  };

  const assignStudent = () => {
    if (!selectedStudent || !selectedBatch) return;
    const s = students.find(x => x.rollNo === selectedStudent);
    delay('assign', () => {
      setStudents(p => p.map(x => x.rollNo === selectedStudent ? { ...x, batch: selectedBatch } : x));
      addToast(`${s.name} assigned to ${selectedBatch}`);
      setSelectedStudent(''); setSelectedBatch('');
    });
  };

  const allotRoom = (roomId) => {
    if (!selectedAllotStudent) { addToast('Please select a student first', 'error'); return; }
    const room = rooms.find(r => r.id === roomId);
    const s = students.find(x => x.rollNo === selectedAllotStudent);
    if (!s) return;
    delay(`room${roomId}`, () => {
      setRooms(p => p.map(r => r.id === roomId ? { ...r, occupants: [...r.occupants, s.name] } : r));
      addToast(`${s.name} allotted to Room ${room.number}`);
      setSelectedAllotStudent('');
    });
  };

  const addItem = (e) => {
    e.preventDefault();
    delay('item', () => {
      setInventory(p => [...p, { id: Date.now(), ...itemForm, qty: Number(itemForm.qty), lastUpdated: new Date().toISOString().split('T')[0] }]);
      addToast(`"${itemForm.item}" added to inventory`);
      setShowItemForm(false);
      setItemForm({ item:'', qty:'', category:'' });
    });
  };

  const inputStyle = { width:'100%', padding:'0.65rem 0.85rem', borderRadius:8, border:'1px solid #e2e8f0', fontSize:'0.875rem', boxSizing:'border-box', outline:'none' };
  const btnPrimary = { padding:'0.6rem 1.2rem', background:'linear-gradient(135deg,#0ea5e9,#6366f1)', color:'#fff', border:'none', borderRadius:9, cursor:'pointer', fontWeight:600, fontSize:'0.875rem', display:'flex', alignItems:'center', gap:6 };
  const btnGreen = { padding:'0.6rem 1.2rem', background:'#dcfce7', color:'#16a34a', border:'none', borderRadius:9, cursor:'pointer', fontWeight:600, fontSize:'0.875rem', display:'flex', alignItems:'center', gap:6 };

  return (
    <DashboardLayout role="coordinator" activeTab={activeTab}>
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {/* Tab Bar */}
      <div style={{ display:'flex', gap:4, marginBottom:'1.75rem', background:'#fff', padding:'0.4rem', borderRadius:12, boxShadow:'0 2px 8px rgba(0,0,0,0.06)', width:'fit-content', flexWrap:'wrap' }}>
        {TABS.map(t => (
          <button key={t} onClick={() => goTab(t)} style={{ padding:'0.5rem 1rem', borderRadius:9, border:'none', cursor:'pointer', fontSize:'0.82rem', fontWeight:600, transition:'all 0.2s', background:activeTab===t?'linear-gradient(135deg,#0ea5e9,#6366f1)':'transparent', color:activeTab===t?'#fff':'#64748b', boxShadow:activeTab===t?'0 2px 8px rgba(14,165,233,0.4)':'none' }}>
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW ── */}
      {activeTab === 'dashboard' && <>
        <div style={{ marginBottom:'1.5rem' }}>
          <h2 style={{ margin:0, fontSize:'1.3rem', fontWeight:700, color:'#1e293b' }}>Coordinator Dashboard</h2>
          <p style={{ margin:'4px 0 0', color:'#64748b', fontSize:'0.875rem' }}>Welcome, {user?.name || 'Coordinator'}</p>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))', gap:'1rem', marginBottom:'2rem' }}>
          {[
            { icon:GraduationCap, label:'Total Batches', value:batches.length, color:'#6366f1', bg:'#eef2ff' },
            { icon:Users, label:'Total Students', value:students.length, color:'#10b981', bg:'#ecfdf5' },
            { icon:Building2, label:'Hostel Rooms', value:rooms.length, color:'#0ea5e9', bg:'#e0f2fe' },
            { icon:Package, label:'Inventory Items', value:inventory.length, color:'#f59e0b', bg:'#fffbeb' },
          ].map(s => (
            <div key={s.label} style={{ background:'#fff', borderRadius:14, padding:'1.4rem', boxShadow:'0 2px 12px rgba(0,0,0,0.06)', display:'flex', alignItems:'center', gap:'1rem' }}>
              <div style={{ width:46, height:46, borderRadius:12, background:s.bg, display:'flex', alignItems:'center', justifyContent:'center' }}><s.icon size={22} color={s.color}/></div>
              <div>
                <div style={{ fontSize:'1.6rem', fontWeight:800, color:'#1e293b', lineHeight:1 }}>{s.value}</div>
                <div style={{ fontSize:'0.8rem', color:'#64748b', marginTop:3 }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
          <div style={{ background:'#fff', borderRadius:14, padding:'1.25rem', boxShadow:'0 2px 12px rgba(0,0,0,0.06)' }}>
            <h3 style={{ margin:'0 0 1rem', fontSize:'0.95rem', fontWeight:700 }}>Recent Batches</h3>
            {batches.slice(-3).map(b => <div key={b.id} style={{ display:'flex', justifyContent:'space-between', padding:'0.45rem 0', borderBottom:'1px solid #f1f5f9', fontSize:'0.875rem' }}><span style={{ fontWeight:600 }}>{b.name}</span><span style={{ color:'#64748b' }}>{b.students} students</span></div>)}
          </div>
          <div style={{ background:'#fff', borderRadius:14, padding:'1.25rem', boxShadow:'0 2px 12px rgba(0,0,0,0.06)' }}>
            <h3 style={{ margin:'0 0 1rem', fontSize:'0.95rem', fontWeight:700 }}>Unassigned Students</h3>
            {students.filter(s => !s.batch).map(s => <div key={s.id} style={{ display:'flex', justifyContent:'space-between', padding:'0.45rem 0', borderBottom:'1px solid #f1f5f9', fontSize:'0.875rem' }}><span style={{ fontWeight:600 }}>{s.name}</span><Badge>Unassigned</Badge></div>)}
          </div>
        </div>
      </>}

      {/* ── PROGRAMS & BATCHES ── */}
      {activeTab === 'programs' && <>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1.5rem' }}>
          <h2 style={{ margin:0, fontSize:'1.25rem', fontWeight:700, color:'#1e293b' }}>Programs & Batches</h2>
          <button onClick={() => setShowBatchForm(v => !v)} style={btnPrimary}><Plus size={16}/> Create Batch</button>
        </div>
        {showBatchForm && (
          <div style={{ background:'#fff', borderRadius:14, padding:'1.5rem', marginBottom:'1.5rem', boxShadow:'0 2px 12px rgba(0,0,0,0.06)', border:'1px solid #e0f2fe' }}>
            <h3 style={{ margin:'0 0 1rem', fontSize:'1rem', fontWeight:700 }}>New Batch</h3>
            <form onSubmit={addBatch}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'1rem', marginBottom:'1rem' }}>
                <div><label style={{ display:'block', fontSize:'0.8rem', fontWeight:600, color:'#64748b', marginBottom:5 }}>Batch Name</label><input required style={inputStyle} value={batchForm.name} onChange={e => setBatchForm(p=>({...p,name:e.target.value}))} placeholder="2025-29 CSE A"/></div>
                <div><label style={{ display:'block', fontSize:'0.8rem', fontWeight:600, color:'#64748b', marginBottom:5 }}>Program</label><input required style={inputStyle} value={batchForm.program} onChange={e => setBatchForm(p=>({...p,program:e.target.value}))} placeholder="B.Tech CSE"/></div>
                <div><label style={{ display:'block', fontSize:'0.8rem', fontWeight:600, color:'#64748b', marginBottom:5 }}>Year</label><input required type="number" style={inputStyle} value={batchForm.year} onChange={e => setBatchForm(p=>({...p,year:e.target.value}))}/></div>
              </div>
              <button type="submit" style={btnGreen} disabled={loadingKey==='batch'}>
                {loadingKey==='batch' ? <Loader2 size={14} style={{ animation:'spin 1s linear infinite' }}/> : <CheckCircle size={14}/>} Save Batch
              </button>
            </form>
          </div>
        )}
        <div style={{ background:'#fff', borderRadius:14, boxShadow:'0 2px 12px rgba(0,0,0,0.06)', overflow:'hidden' }}>
          <table style={{ width:'100%', borderCollapse:'collapse' }}>
            <thead><tr style={{ background:'#f8fafc' }}>{['Batch Name','Program','Year','Students'].map(h=><th key={h} style={thStyle}>{h}</th>)}</tr></thead>
            <tbody>{batches.map(b=>(
              <tr key={b.id}>
                <td style={{ ...tdStyle, fontWeight:700, color:'#1e293b' }}>{b.name}</td>
                <td style={tdStyle}>{b.program}</td>
                <td style={tdStyle}>{b.year}</td>
                <td style={{ ...tdStyle, fontWeight:600, color:'#6366f1' }}>{b.students}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </>}

      {/* ── STUDENT MAPPING ── */}
      {activeTab === 'mapping' && <>
        <h2 style={{ margin:'0 0 1.5rem', fontSize:'1.25rem', fontWeight:700, color:'#1e293b' }}>Student Mapping</h2>
        <div style={{ background:'#fff', borderRadius:14, padding:'1.5rem', marginBottom:'1.5rem', boxShadow:'0 2px 12px rgba(0,0,0,0.06)' }}>
          <h3 style={{ margin:'0 0 1rem', fontSize:'1rem', fontWeight:700 }}>Assign Student to Batch</h3>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr auto', gap:'1rem', alignItems:'flex-end' }}>
            <div><label style={{ display:'block', fontSize:'0.8rem', fontWeight:600, color:'#64748b', marginBottom:5 }}>Select Student</label>
              <select style={inputStyle} value={selectedStudent} onChange={e=>setSelectedStudent(e.target.value)}>
                <option value="">-- Select --</option>
                {students.map(s=><option key={s.rollNo} value={s.rollNo}>{s.name} ({s.rollNo}){s.batch ? ` · ${s.batch}`:' · Unassigned'}</option>)}
              </select>
            </div>
            <div><label style={{ display:'block', fontSize:'0.8rem', fontWeight:600, color:'#64748b', marginBottom:5 }}>Select Batch</label>
              <select style={inputStyle} value={selectedBatch} onChange={e=>setSelectedBatch(e.target.value)}>
                <option value="">-- Select --</option>
                {batches.map(b=><option key={b.id} value={b.name}>{b.name}</option>)}
              </select>
            </div>
            <button onClick={assignStudent} disabled={!!loadingKey||!selectedStudent||!selectedBatch} style={{ ...btnPrimary, opacity:(!selectedStudent||!selectedBatch)?0.5:1 }}>
              {loadingKey==='assign'?<Loader2 size={14} style={{ animation:'spin 1s linear infinite' }}/>:<CheckCircle size={14}/>} Assign
            </button>
          </div>
        </div>
        <div style={{ background:'#fff', borderRadius:14, boxShadow:'0 2px 12px rgba(0,0,0,0.06)', overflow:'hidden' }}>
          <table style={{ width:'100%', borderCollapse:'collapse' }}>
            <thead><tr style={{ background:'#f8fafc' }}>{['Name','Roll No','Batch','Status'].map(h=><th key={h} style={thStyle}>{h}</th>)}</tr></thead>
            <tbody>{students.map(s=>(
              <tr key={s.id}>
                <td style={{ ...tdStyle, fontWeight:600, color:'#1e293b' }}>{s.name}</td>
                <td style={{ ...tdStyle, fontFamily:'monospace', color:'#6366f1' }}>{s.rollNo}</td>
                <td style={tdStyle}>{s.batch || <span style={{ color:'#94a3b8' }}>—</span>}</td>
                <td style={tdStyle}><Badge>{s.batch ? 'Assigned':'Unassigned'}</Badge></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </>}

      {/* ── HOSTEL MANAGEMENT ── */}
      {activeTab === 'hostel' && <>
        <h2 style={{ margin:'0 0 1.5rem', fontSize:'1.25rem', fontWeight:700, color:'#1e293b' }}>Hostel Management</h2>
        <div style={{ background:'#fff', borderRadius:14, padding:'1.25rem', marginBottom:'1.5rem', boxShadow:'0 2px 12px rgba(0,0,0,0.06)' }}>
          <label style={{ display:'block', fontSize:'0.8rem', fontWeight:600, color:'#64748b', marginBottom:5 }}>Select Student to Allot</label>
          <select style={{ ...inputStyle, maxWidth:320 }} value={selectedAllotStudent} onChange={e=>setSelectedAllotStudent(e.target.value)}>
            <option value="">-- Select Student --</option>
            {students.map(s=><option key={s.rollNo} value={s.rollNo}>{s.name} ({s.rollNo})</option>)}
          </select>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))', gap:'1rem' }}>
          {rooms.map(r => {
            const isFull = r.occupants.length >= r.capacity;
            return (
              <div key={r.id} style={{ background:'#fff', borderRadius:14, padding:'1.25rem', boxShadow:'0 2px 12px rgba(0,0,0,0.06)', border:`1px solid ${isFull?'#fca5a5':'#bbf7d0'}` }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'0.75rem' }}>
                  <strong style={{ color:'#1e293b', fontSize:'1rem' }}>Room {r.number}</strong>
                  <Badge>{isFull ? 'Full':'Available'}</Badge>
                </div>
                <div style={{ fontSize:'0.8rem', color:'#64748b', marginBottom:'0.75rem' }}>Capacity: {r.occupants.length}/{r.capacity}</div>
                {r.occupants.length > 0 && <div style={{ fontSize:'0.8rem', color:'#475569', marginBottom:'0.75rem' }}>{r.occupants.join(', ')}</div>}
                <button onClick={() => allotRoom(r.id)} disabled={isFull||!!loadingKey}
                  style={{ width:'100%', padding:'0.6rem', borderRadius:8, border:'none', cursor:isFull?'not-allowed':'pointer', fontSize:'0.82rem', fontWeight:600, background:isFull?'#f1f5f9':'#dcfce7', color:isFull?'#94a3b8':'#16a34a', display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}>
                  {loadingKey===`room${r.id}`?<Loader2 size={13} style={{ animation:'spin 1s linear infinite' }}/>:null}
                  {isFull ? 'Room Full':'Allot Student'}
                </button>
              </div>
            );
          })}
        </div>
      </>}

      {/* ── INVENTORY ── */}
      {activeTab === 'inventory' && <>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1.5rem' }}>
          <h2 style={{ margin:0, fontSize:'1.25rem', fontWeight:700, color:'#1e293b' }}>Inventory</h2>
          <button onClick={() => setShowItemForm(v=>!v)} style={btnPrimary}><Plus size={16}/> Add Item</button>
        </div>
        {showItemForm && (
          <div style={{ background:'#fff', borderRadius:14, padding:'1.5rem', marginBottom:'1.5rem', boxShadow:'0 2px 12px rgba(0,0,0,0.06)', border:'1px solid #fef9c3' }}>
            <h3 style={{ margin:'0 0 1rem', fontSize:'1rem', fontWeight:700 }}>New Inventory Item</h3>
            <form onSubmit={addItem}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'1rem', marginBottom:'1rem' }}>
                <div><label style={{ display:'block', fontSize:'0.8rem', fontWeight:600, color:'#64748b', marginBottom:5 }}>Item Name</label><input required style={inputStyle} value={itemForm.item} onChange={e=>setItemForm(p=>({...p,item:e.target.value}))} placeholder="e.g. Projector"/></div>
                <div><label style={{ display:'block', fontSize:'0.8rem', fontWeight:600, color:'#64748b', marginBottom:5 }}>Quantity</label><input required type="number" style={inputStyle} value={itemForm.qty} onChange={e=>setItemForm(p=>({...p,qty:e.target.value}))}/></div>
                <div><label style={{ display:'block', fontSize:'0.8rem', fontWeight:600, color:'#64748b', marginBottom:5 }}>Category</label><input required style={inputStyle} value={itemForm.category} onChange={e=>setItemForm(p=>({...p,category:e.target.value}))} placeholder="Electronics"/></div>
              </div>
              <button type="submit" style={btnGreen} disabled={loadingKey==='item'}>
                {loadingKey==='item'?<Loader2 size={14} style={{ animation:'spin 1s linear infinite' }}/>:<CheckCircle size={14}/>} Add to Inventory
              </button>
            </form>
          </div>
        )}
        <div style={{ background:'#fff', borderRadius:14, boxShadow:'0 2px 12px rgba(0,0,0,0.06)', overflow:'hidden' }}>
          <table style={{ width:'100%', borderCollapse:'collapse' }}>
            <thead><tr style={{ background:'#f8fafc' }}>{['Item','Category','Quantity','Last Updated'].map(h=><th key={h} style={thStyle}>{h}</th>)}</tr></thead>
            <tbody>{inventory.map(i=>(
              <tr key={i.id}>
                <td style={{ ...tdStyle, fontWeight:600, color:'#1e293b' }}>{i.item}</td>
                <td style={tdStyle}>{i.category}</td>
                <td style={{ ...tdStyle, fontWeight:700, color:'#6366f1' }}>{i.qty}</td>
                <td style={{ ...tdStyle, color:'#94a3b8', fontSize:'0.8rem' }}>{i.lastUpdated}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </>}

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </DashboardLayout>
  );
};

export default CoordinatorDashboard;
