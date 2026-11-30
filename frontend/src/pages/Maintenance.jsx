import React from 'react';
import { Plus, Wrench } from 'lucide-react';

const services = [
  { date: '12 Nov 2026', service: 'Brake inspection', provider: 'City Auto Works', odometer: '53,840 km', cost: 'Rs. 4,500', status: 'Completed' },
  { date: '24 Sep 2026', service: 'Oil and filter change', provider: 'Toyota Care', odometer: '52,100 km', cost: 'Rs. 14,500', status: 'Completed' },
  { date: '05 Sep 2026', service: 'Battery replacement', provider: 'Quick Charge', odometer: '51,600 km', cost: 'Rs. 18,000', status: 'Completed' },
];

const Maintenance = () => (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div><h1 className="text-2xl font-bold text-slate-900">Maintenance Logs</h1><p className="text-sm text-slate-500">Review service history and expenses.</p></div>
      <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg"><Plus className="w-4 h-4" />Log Service</button>
    </div>
    <div className="space-y-3">
      {services.map((item) => (
        <div key={item.date} className="bg-white border border-slate-200 rounded-xl p-5 flex items-center gap-4">
          <div className="p-3 bg-amber-100 text-amber-700 rounded-lg"><Wrench className="w-5 h-5" /></div>
          <div className="flex-1">
            <div className="flex items-center gap-2"><h2 className="font-bold text-slate-900">{item.service}</h2><span className="text-xs px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full">{item.status}</span></div>
            <p className="text-sm text-slate-500 mt-1">{item.provider} • {item.date} • {item.odometer}</p>
          </div>
          <p className="font-bold text-slate-900">{item.cost}</p>
        </div>
      ))}
    </div>
  </div>
);

export default Maintenance;
