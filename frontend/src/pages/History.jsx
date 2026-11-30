import React from 'react';

const history = [
  ['28 Nov 2026', 'Fuel Purchase', 'Rs. 11,050', '54,200 km'],
  ['12 Nov 2026', 'Brake Inspection', 'Rs. 4,500', '53,840 km'],
  ['14 Nov 2026', 'Fuel Purchase', 'Rs. 10,472', '53,392 km'],
  ['24 Sep 2026', 'Oil & Filter Change', 'Rs. 14,500', '52,100 km'],
  ['05 Sep 2026', 'Battery Replacement', 'Rs. 18,000', '51,600 km'],
];

const History = () => (
  <div className="space-y-6">
    <div><h1 className="text-2xl font-bold text-slate-900">Expense History</h1><p className="text-sm text-slate-500">All fuel and maintenance transactions.</p></div>
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-500"><tr>{['Date', 'Category', 'Amount', 'Odometer'].map((head) => <th key={head} className="text-left px-5 py-3 font-medium">{head}</th>)}</tr></thead>
        <tbody>{history.map((row) => <tr key={row[0] + row[1]} className="border-t border-slate-100">{row.map((cell, index) => <td key={cell} className={`px-5 py-4 ${index === 2 ? 'font-semibold text-slate-900' : ''}`}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  </div>
);

export default History;
