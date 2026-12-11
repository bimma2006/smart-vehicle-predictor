import React, { useEffect, useState } from 'react';
import { Gauge, Calendar, Fuel } from 'lucide-react';
import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../AuthContext';
import { getVehiclePhotoUrl, handleImageFallback } from '../utils/vehicleMedia';

const Vehicles = () => {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ make: '', model: '', year: '', currentMileage: '', fuelType: 'Petrol', plate: '' });

  const load = async () => {
    const snap = await getDocs(query(collection(db, 'users', user.uid, 'vehicles'), orderBy('createdAt', 'desc')));
    setVehicles(snap.docs.map((item) => ({ id: item.id, ...item.data() })));
  };

  useEffect(() => { if (user) load(); }, [user]);

  const submit = async (event) => {
    event.preventDefault();
    await addDoc(collection(db, 'users', user.uid, 'vehicles'), {
      ...form,
      year: Number(form.year),
      currentMileage: Number(form.currentMileage),
      createdAt: new Date(),
    });
    setForm({ make: '', model: '', year: '', currentMileage: '', fuelType: 'Petrol', plate: '' });
    setShowForm(false);
    load();
  };

  const remove = async (id) => deleteDoc(doc(db, 'users', user.uid, 'vehicles', id)).then(load);

  return <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Vehicles</h1>
        <p className="text-sm text-slate-500">Manage vehicles and their current status.</p>
      </div>
      <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg">+ Add Vehicle</button>
    </div>
    {showForm && <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 bg-white p-4 rounded-xl border">
      {[
        ['make', 'Make'], ['model', 'Model'], ['year', 'Year'], ['currentMileage', 'Odometer'], ['plate', 'Plate'],
      ].map(([key, label]) => <input key={key} required type={key === 'year' || key === 'currentMileage' ? 'number' : 'text'} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} placeholder={label} className="border rounded-lg px-3 py-2 text-sm" />)}
      <select value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })} className="border rounded-lg px-3 py-2 text-sm"><option>Petrol</option><option>Hybrid</option><option>Diesel</option><option>Electric</option></select>
      <div className="lg:col-span-6 flex justify-end gap-2"><button type="button" onClick={() => setShowForm(false)} className="px-3 py-2 border rounded-lg text-sm">Cancel</button><button className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm">Save</button></div>
    </form>}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {vehicles.map((vehicle) => (
        <div key={vehicle.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex gap-3">
              <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-blue-100">
                <img
                  src={getVehiclePhotoUrl(vehicle)}
                  onError={handleImageFallback}
                  alt={`${vehicle.make} ${vehicle.model}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">{vehicle.make} {vehicle.model}</h2>
                <p className="text-sm text-slate-500">{vehicle.year} • {vehicle.plate}</p>
              </div>
            </div>
            <button onClick={() => remove(vehicle.id)} className="text-xs text-red-600">Delete</button>
          </div>
          <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-slate-100">
            <div><Gauge className="w-4 h-4 text-slate-400 mb-1" /><span className="text-xs text-slate-500">Odometer</span><p className="text-sm font-semibold">{vehicle.currentMileage?.toLocaleString()} km</p></div>
            <div><Fuel className="w-4 h-4 text-slate-400 mb-1" /><span className="text-xs text-slate-500">Engine</span><p className="text-sm font-semibold">{vehicle.fuelType}</p></div>
            <div><Calendar className="w-4 h-4 text-slate-400 mb-1" /><span className="text-xs text-slate-500">Year</span><p className="text-sm font-semibold">{vehicle.year}</p></div>
          </div>
        </div>
      ))}
    </div>
  </div>
};

export default Vehicles;
