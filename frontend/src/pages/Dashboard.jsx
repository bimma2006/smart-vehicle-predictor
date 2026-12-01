import React, { useEffect, useState } from 'react';
import { AlertTriangle, DollarSign, Fuel, Gauge, TrendingUp } from 'lucide-react';
import CostChart from '../components/CostChart';
import { addDoc, collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase';

const Dashboard = ({ user }) => {
  const [showQuickLog, setShowQuickLog] = useState(false);
  const [entryType, setEntryType] = useState('Fuel purchase');
  const [amount, setAmount] = useState('');
  const [odometer, setOdometer] = useState('');
  const [fuelLogs, setFuelLogs] = useState([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [fuel, maintenance, vehicle] = await Promise.all([
        getDocs(query(collection(db, 'users', user.uid, 'fuelLogs'), orderBy('date', 'desc'))),
        getDocs(query(collection(db, 'users', user.uid, 'maintenanceLogs'), orderBy('date', 'desc'))),
        getDocs(collection(db, 'users', user.uid, 'vehicles')),
      ]);
      setFuelLogs(fuel.docs.map((item) => item.data()));
      setMaintenanceLogs(maintenance.docs.map((item) => item.data()));
      setVehicles(vehicle.docs.map((item) => item.data()));
    };
    load();
  }, [user]);

  const saveQuickLog = async (event) => {
    event.preventDefault();
    const name = entryType === 'Fuel purchase' ? 'fuelLogs' : 'maintenanceLogs';
    await addDoc(collection(db, 'users', user.uid, name), {
      date: new Date().toISOString().slice(0, 10),
      cost: Number(amount),
      odometer: Number(odometer),
      ...(entryType === 'Fuel purchase' ? { liters: 0 } : { service: 'Quick maintenance entry', provider: '', status: 'Completed' }),
      createdAt: new Date(),
    });
    setShowQuickLog(false);
    setAmount('');
    setOdometer('');
  };
  const chartData = [
    { month: 'Jun', fuel: 48, maintenance: 18 },
    { month: 'Jul', fuel: 55, maintenance: 32 },
    { month: 'Aug', fuel: 52, maintenance: 22 },
    { month: 'Sep', fuel: 62, maintenance: 45 },
    { month: 'Oct', fuel: 58, maintenance: 28 },
    { month: 'Nov', fuel: 68, maintenance: 34 },
  ];

  const monthlyFuel = fuelLogs.reduce((sum, item) => sum + Number(item.cost || 0), 0);
  const maintenanceCost = maintenanceLogs.reduce((sum, item) => sum + Number(item.cost || 0), 0);
  const currentOdometer = vehicles.length ? Math.max(...vehicles.map((item) => Number(item.currentMileage || 0))) : 0;
  const stats = [
    { title: 'Monthly Fuel Cost', value: `Rs. ${monthlyFuel.toLocaleString()}`, change: `${fuelLogs.length} entries logged`, icon: Fuel, color: 'text-blue-600 bg-blue-100' },
    { title: 'Maintenance Cost (YTD)', value: `Rs. ${maintenanceCost.toLocaleString()}`, change: `${maintenanceLogs.length} services logged`, icon: DollarSign, color: 'text-emerald-600 bg-emerald-100' },
    { title: 'Current Odometer', value: `${currentOdometer.toLocaleString()} km`, change: 'Latest vehicle mileage', icon: Gauge, color: 'text-purple-600 bg-purple-100' },
    { title: 'Cost per Kilometer', value: 'Rs. 28.50', change: 'Optimal efficiency', icon: TrendingUp, color: 'text-amber-600 bg-amber-100' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Vehicle Overview</h1>
          <p className="text-sm text-slate-500">Track expenses, mileage, and upcoming AI-predicted services.</p>
        </div>
        <button
          onClick={() => setShowQuickLog(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm transition-colors"
        >
          + Quick Log Entry
        </button>
      </div>

      <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg flex items-start gap-4 shadow-sm">
        <AlertTriangle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h3 className="text-sm font-bold text-amber-900">Predictive Maintenance Alert: Oil Change Due Soon</h3>
          <p className="text-sm text-amber-800 mt-1">
            Based on your average driving pattern (42 km/day), your next oil change at <strong>55,000 km</strong> is predicted in approximately <strong>19 days</strong>. Estimated Cost: <strong>Rs. 14,500</strong>.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">{stat.title}</span>
                <div className={`p-2 rounded-lg ${stat.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <h2 className="text-2xl font-bold text-slate-900">{stat.value}</h2>
                <p className="text-xs text-slate-500 mt-1">{stat.change}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4">Monthly Fuel vs. Maintenance Cost</h3>
          <div className="h-64">
            <CostChart chartData={chartData} />
          </div>
          <div className="flex justify-end gap-4 mt-3 text-xs text-slate-500">
            <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-blue-500" />Fuel</span>
            <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />Maintenance</span>
          </div>
        </div>

        {showQuickLog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" onClick={() => setShowQuickLog(false)}>
            <div className="w-full max-w-md bg-white rounded-xl shadow-xl p-6" onClick={(event) => event.stopPropagation()}>
              <h2 className="text-lg font-bold text-slate-900">Quick Log Entry</h2>
              <p className="text-sm text-slate-500 mt-1">Record a new fuel or maintenance expense.</p>
              <form className="mt-5 space-y-4" onSubmit={saveQuickLog}>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Entry type</label>
                  <select value={entryType} onChange={(event) => setEntryType(event.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    <option>Fuel purchase</option>
                    <option>Maintenance service</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Amount (Rs.)</label>
                  <input type="number" required value={amount} onChange={(event) => setAmount(event.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" placeholder="0.00" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Odometer (km)</label>
                  <input type="number" required value={odometer} onChange={(event) => setOdometer(event.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" placeholder="54200" />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setShowQuickLog(false)} className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-300 rounded-lg">Cancel</button>
                  <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg">Save Entry</button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4">Upcoming Services</h3>
          <div className="space-y-4">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-sm text-slate-800">Engine Oil &amp; Filter</span>
                <span className="text-xs font-semibold px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full">In 19 days</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Target: 55,000 km • Est. Rs. 14,500</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-sm text-slate-800">Tire Rotation</span>
                <span className="text-xs font-semibold px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full">In 65 days</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Target: 57,000 km • Est. Rs. 3,500</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-sm text-slate-800">Brake Pad Inspection</span>
                <span className="text-xs font-semibold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full">In 4 months</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Target: 60,000 km • Est. Rs. 18,000</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;