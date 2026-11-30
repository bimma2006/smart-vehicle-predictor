import React from 'react';
import { Plus, Fuel } from 'lucide-react';

const logs = [
  { date: '28 Nov 2026', liters: '32.5 L', cost: 'Rs. 11,050', odometer: '54,200 km', efficiency: '24.8 km/L' },
  { date: '14 Nov 2026', liters: '30.8 L', cost: 'Rs. 10,472', odometer: '53,392 km', efficiency: '25.1 km/L' },
  { date: '01 Nov 2026', liters: '33.2 L', cost: 'Rs. 11,288', odometer: '52,620 km', efficiency: '24.5 km/L' },
];

const FuelLogs = () => (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div><h1 className="text-2xl font-bold text-slate-900">Fuel &amp; Mileage Logs</h1><p className="text-sm text-slate-500">Track refills and fuel efficiency.</p></div>
      <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg"><Plus className="w-4 h-4" />Add Fuel Log</button>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {[['This Month', 'Rs. 34,500'], ['Average Efficiency', '24.8 km/L'], ['Last Refill', '32.5 L']].map(([label, value]) => (
        <div key={label} className="bg-white border border-slate-200 rounded-xl p-5"><p className="text-sm text-slate-500">{label}</p><p className="text-xl font-bold text-slate-900 mt-2">{value}</p></div>
      ))}
    </div>
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-500"><tr>{['Date', 'Volume', 'Cost', 'Odometer', 'Efficiency'].map((head) => <th key={head} className="text-left px-5 py-3 font-medium">{head}</th>)}</tr></thead>
        <tbody>{logs.map((log) => <tr key={log.date} className="border-t border-slate-100"><td className="px-5 py-4 font-medium">{log.date}</td><td className="px-5 py-4">{log.liters}</td><td className="px-5 py-4">{log.cost}</td><td className="px-5 py-4">{log.odometer}</td><td className="px-5 py-4"><span className="px-2 py-1 bg-emerald-50 text-emerald-700 rounded">{log.efficiency}</span></td></tr>)}</tbody>
      </table>
    </div>
  </div>
);

export default FuelLogs;
