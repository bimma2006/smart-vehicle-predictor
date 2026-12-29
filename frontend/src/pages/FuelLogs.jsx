import React, { useEffect, useState } from 'react';
import { Plus, Fuel } from 'lucide-react';
import { addDoc, collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../AuthContext';

const FuelLogs = () => {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0, 10), liters: '', cost: '', odometer: '' });

  const load = async () => {
    const snap = await getDocs(query(collection(db, 'users', user.uid, 'fuelLogs'), orderBy('date', 'desc')));
    setLogs(snap.docs.map((item) => ({ id: item.id, ...item.data() })));
  };
  useEffect(() => { if (user) load(); }, [user]);

  const submit = async (event) => {
    event.preventDefault();
    await addDoc(collection(db, 'users', user.uid, 'fuelLogs'), {
      date: form.date,
      liters: Number(form.liters),
      cost: Number(form.cost),
      odometer: Number(form.odometer),
      createdAt: new Date(),
    });
    setForm({ date: new Date().toISOString().slice(0, 10), liters: '', cost: '', odometer: '' });
    setShowForm(false);
    load();
  };

  return <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div><h1 className="text-2xl font-bold text-slate-900">Fuel &amp; Mileage Logs</h1><p className="text-sm text-slate-500">Track refills and fuel efficiency.</p></div>
      <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg"><Plus className="w-4 h-4" />Add Fuel Log</button>
    </div>
    {showForm && <form onSubmit={submit} className="grid grid-cols-2 lg:grid-cols-5 gap-3 bg-white p-4 border rounded-xl">
      <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
      <input type="number" step="0.1" required value={form.liters} onChange={(e) => setForm({ ...form, liters: e.target.value })} placeholder="Liters" className="border rounded-lg px-3 py-2 text-sm" />
      <input type="number" required value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} placeholder="Cost" className="border rounded-lg px-3 py-2 text-sm" />
      <input type="number" required value={form.odometer} onChange={(e) => setForm({ ...form, odometer: e.target.value })} placeholder="Odometer" className="border rounded-lg px-3 py-2 text-sm" />
      <div className="flex gap-2"><button type="button" onClick={() => setShowForm(false)} className="border rounded-lg px-3 text-sm">Cancel</button><button className="bg-blue-600 text-white rounded-lg px-3 text-sm">Save</button></div>
    </form>}
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {[['This Month', `Rs. ${logs.reduce((sum, log) => sum + Number(log.cost || 0), 0).toLocaleString()}`], ['Entries', String(logs.length)], ['Last Refill', logs[0] ? `${logs[0].liters} L` : 'No logs']].map(([label, value]) => (
        <div key={label} className="bg-white border border-slate-200 rounded-xl p-5"><p className="text-sm text-slate-500">{label}</p><p className="text-xl font-bold text-slate-900 mt-2">{value}</p></div>
      ))}
    </div>
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-500"><tr>{['Date', 'Volume', 'Cost', 'Odometer', 'Efficiency'].map((head) => <th key={head} className="text-left px-5 py-3 font-medium">{head}</th>)}</tr></thead>
        <tbody>{logs.map((log) => <tr key={log.id} className="border-t border-slate-100"><td className="px-5 py-4 font-medium">{log.date}</td><td className="px-5 py-4">{log.liters} L</td><td className="px-5 py-4">Rs. {Number(log.cost).toLocaleString()}</td><td className="px-5 py-4">{Number(log.odometer).toLocaleString()} km</td><td className="px-5 py-4"><span className="px-2 py-1 bg-slate-50 text-slate-700 rounded">-</span></td></tr>)}</tbody>
      </table>
    </div>
  </div>
};

export default FuelLogs;
