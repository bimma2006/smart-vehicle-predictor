import React from 'react';
import { Car, Gauge, Calendar, Fuel } from 'lucide-react';

const Vehicles = () => (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Vehicles</h1>
        <p className="text-sm text-slate-500">Manage vehicles and their current status.</p>
      </div>
      <button className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg">+ Add Vehicle</button>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {[
        { name: 'Toyota Aqua', year: '2018', plate: 'CAA-2148', odometer: '54,200 km', fuel: 'Hybrid', active: true },
        { name: 'Honda Vezel', year: '2019', plate: 'WP-CA 7832', odometer: '38,450 km', fuel: 'Petrol', active: false },
      ].map((vehicle) => (
        <div key={vehicle.name} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex gap-3">
              <div className="p-3 rounded-lg bg-blue-100 text-blue-600"><Car className="w-6 h-6" /></div>
              <div>
                <h2 className="font-bold text-slate-900">{vehicle.name}</h2>
                <p className="text-sm text-slate-500">{vehicle.year} • {vehicle.plate}</p>
              </div>
            </div>
            {vehicle.active && <span className="text-xs px-2 py-1 bg-emerald-100 text-emerald-700 rounded-full font-semibold">Active</span>}
          </div>
          <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-slate-100">
            <div><Gauge className="w-4 h-4 text-slate-400 mb-1" /><span className="text-xs text-slate-500">Odometer</span><p className="text-sm font-semibold">{vehicle.odometer}</p></div>
            <div><Fuel className="w-4 h-4 text-slate-400 mb-1" /><span className="text-xs text-slate-500">Engine</span><p className="text-sm font-semibold">{vehicle.fuel}</p></div>
            <div><Calendar className="w-4 h-4 text-slate-400 mb-1" /><span className="text-xs text-slate-500">Year</span><p className="text-sm font-semibold">{vehicle.year}</p></div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default Vehicles;
