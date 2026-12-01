import React, { useEffect, useState } from 'react';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../AuthContext';

const History = () => {
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [fuel, maintenance] = await Promise.all([
        getDocs(query(collection(db, 'users', user.uid, 'fuelLogs'), orderBy('date', 'desc'))),
        getDocs(query(collection(db, 'users', user.uid, 'maintenanceLogs'), orderBy('date', 'desc'))),
      ]);
      const rows = [
        ...fuel.docs.map((item) => ({ id: item.id, ...item.data(), category: 'Fuel Purchase' })),
        ...maintenance.docs.map((item) => ({ id: item.id, ...item.data(), category: item.service })),
      ].sort((a, b) => String(b.date).localeCompare(String(a.date)));
      setHistory(rows);
    };
    load();
  }, [user]);
  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold text-slate-900">Expense History</h1><p className="text-sm text-slate-500">All fuel and maintenance transactions.</p></div>
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-500"><tr>{['Date', 'Category', 'Amount', 'Odometer'].map((head) => <th key={head} className="text-left px-5 py-3 font-medium">{head}</th>)}</tr></thead>
        <tbody>{history.map((row) => <tr key={row.id} className="border-t border-slate-100"><td className="px-5 py-4">{row.date}</td><td className="px-5 py-4">{row.category}</td><td className="px-5 py-4 font-semibold">Rs. {Number(row.cost).toLocaleString()}</td><td className="px-5 py-4">{Number(row.odometer).toLocaleString()} km</td></tr>)}</tbody>
      </table>
    </div>
  </div>
};

export default History;
