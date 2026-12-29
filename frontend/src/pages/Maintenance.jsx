import React, { useEffect, useState } from 'react';
import { Plus, Wrench } from 'lucide-react';
import { addDoc, collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../AuthContext';

const Maintenance = () => {
  const { user } = useAuth();
  const [services, setServices] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0, 10), service: '', provider: '', odometer: '', cost: '' });
  const load = async () => {
    const snap = await getDocs(query(collection(db, 'users', user.uid, 'maintenanceLogs'), orderBy('date', 'desc')));
    setServices(snap.docs.map((item) => ({ id: item.id, ...item.data() })));
  };
  useEffect(() => { if (user) load(); }, [user]);
  const submit = async (event) => {
    event.preventDefault();
    await addDoc(collection(db, 'users', user.uid, 'maintenanceLogs'), { ...form, odometer: Number(form.odometer), cost: Number(form.cost), status: 'Completed', createdAt: new Date() });
    setForm({ date: new Date().toISOString().slice(0, 10), service: '', provider: '', odometer: '', cost: '' });
    setShowForm(false);
    load();
  };
  return <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div><h1 className="text-2xl font-bold text-slate-900">Maintenance Logs</h1><p className="text-sm text-slate-500">Review service history and expenses.</p></div>
      <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg"><Plus className="w-4 h-4" />Log Service</button>
    </div>
    {showForm && <form onSubmit={submit} className="grid grid-cols-2 lg:grid-cols-6 gap-3 bg-white p-4 border rounded-xl">
      {[
        ['date', 'Date', 'date'], ['service', 'Service', 'text'], ['provider', 'Provider', 'text'], ['odometer', 'Odometer', 'number'], ['cost', 'Cost', 'number'],
      ].map(([key, placeholder, type]) => <input key={key} type={type} required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={placeholder} className="border rounded-lg px-3 py-2 text-sm" />)}
      <div className="flex gap-2"><button type="button" onClick={() => setShowForm(false)} className="border rounded-lg px-3 text-sm">Cancel</button><button className="bg-blue-600 text-white rounded-lg px-3 text-sm">Save</button></div>
    </form>}
    <div className="space-y-3">
      {services.map((item) => (
        <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-5 flex items-center gap-4">
          <div className="p-3 bg-amber-100 text-amber-700 rounded-lg"><Wrench className="w-5 h-5" /></div>
          <div className="flex-1">
            <div className="flex items-center gap-2"><h2 className="font-bold text-slate-900">{item.service}</h2><span className="text-xs px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full">{item.status}</span></div>
            <p className="text-sm text-slate-500 mt-1">{item.provider} • {item.date} • {Number(item.odometer).toLocaleString()} km</p>
          </div>
          <p className="font-bold text-slate-900">Rs. {Number(item.cost).toLocaleString()}</p>
        </div>
      ))}
    </div>
  </div>
};

export default Maintenance;
