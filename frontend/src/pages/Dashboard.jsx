import React, { useEffect, useState } from 'react';
import { AlertTriangle, DollarSign, Fuel, Gauge, TrendingUp } from 'lucide-react';
import CostChart from '../components/CostChart';
import AddVehicleModal from '../components/AddVehicleModal';
import LogEntryModal from '../components/LogEntryModal';
import {
  getUserVehicles,
  getVehicleFuelLogs,
  getVehicleMaintenanceLogs,
} from '../services/vehicleService';
import { predictNextService } from '../utils/predictor';

const Dashboard = ({ user }) => {
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [showLogEntry, setShowLogEntry] = useState(false);
  const [logType, setLogType] = useState('fuel');
  const [fuelLogs, setFuelLogs] = useState([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [loadError, setLoadError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoadError('');
    getUserVehicles(user.uid)
      .then((loadedVehicles) => {
        if (!active) return;
        setVehicles(loadedVehicles);
        setSelectedVehicleId((currentId) => currentId || loadedVehicles[0]?.id || '');
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Could not load vehicles.');
      });

    return () => {
      active = false;
    };
  }, [user.uid, refreshKey]);

  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === selectedVehicleId);

  useEffect(() => {
    let active = true;
    if (!selectedVehicleId) {
      setFuelLogs([]);
      setMaintenanceLogs([]);
      return () => {
        active = false;
      };
    }

    setFuelLogs([]);
    setMaintenanceLogs([]);
    setLoadError('');
    Promise.all([
      getVehicleFuelLogs(selectedVehicleId),
      getVehicleMaintenanceLogs(selectedVehicleId),
    ])
      .then(([fuel, maintenance]) => {
        if (!active) return;
        setFuelLogs(fuel);
        setMaintenanceLogs(maintenance);
        setLoadError('');
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Could not load vehicle logs.');
      });

    return () => {
      active = false;
    };
  }, [selectedVehicleId, refreshKey]);

  const handleVehicleAdded = (vehicle) => {
    setVehicles((current) => [vehicle, ...current]);
    setSelectedVehicleId(vehicle.id);
    setLoadError('');
    setRefreshKey((current) => current + 1);
  };

  const handleLogAdded = (type, log) => {
    if (type === 'fuel') {
      setFuelLogs((current) => [log, ...current]);
    } else {
      setMaintenanceLogs((current) => [log, ...current]);
    }
    setVehicles((current) => current.map((vehicle) => (
      vehicle.id === log.vehicleId
        ? { ...vehicle, currentMileage: Math.max(Number(vehicle.currentMileage || 0), Number(log.odometerReading)) }
        : vehicle
    )));
    setRefreshKey((current) => current + 1);
  };

  const toMonthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  const currentMonth = toMonthKey(new Date());
  const currentYear = String(new Date().getFullYear());
  const monthlyFuel = fuelLogs
    .filter((item) => String(item.date || '').startsWith(currentMonth))
    .reduce((sum, item) => sum + Number(item.cost || 0), 0);
  const maintenanceCost = maintenanceLogs
    .filter((item) => String(item.date || '').startsWith(currentYear))
    .reduce((sum, item) => sum + Number(item.cost || 0), 0);
  const currentOdometer = Number(selectedVehicle?.currentMileage || 0);
  const upcomingServices = predictNextService(selectedVehicle, fuelLogs, maintenanceLogs);
  const nextService = upcomingServices[0];
  const chartMonths = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - 5 + index);
    return date;
  });
  const chartData = chartMonths.map((month) => {
    const key = toMonthKey(month);
    const totalForMonth = (logs) => logs
      .filter((item) => String(item.date || '').startsWith(key))
      .reduce((sum, item) => sum + Number(item.cost || 0), 0) / 500;
    return {
      month: month.toLocaleString('en', { month: 'short' }),
      fuel: totalForMonth(fuelLogs),
      maintenance: totalForMonth(maintenanceLogs),
    };
  });
  const stats = [
    { title: 'Monthly Fuel Cost', value: `Rs. ${monthlyFuel.toLocaleString()}`, change: `${fuelLogs.length} entries logged`, icon: Fuel, color: 'text-blue-600 bg-blue-100' },
    { title: 'Maintenance Cost (YTD)', value: `Rs. ${maintenanceCost.toLocaleString()}`, change: `${maintenanceLogs.length} services logged`, icon: DollarSign, color: 'text-emerald-600 bg-emerald-100' },
    { title: 'Current Odometer', value: `${currentOdometer.toLocaleString()} km`, change: selectedVehicle ? `${selectedVehicle.make} ${selectedVehicle.model}` : 'Add a vehicle to begin', icon: Gauge, color: 'text-purple-600 bg-purple-100' },
    { title: 'Cost per Kilometer', value: 'Rs. 28.50', change: 'Optimal efficiency', icon: TrendingUp, color: 'text-amber-600 bg-amber-100' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Vehicle Overview</h1>
          <p className="text-sm text-slate-500">Track expenses, mileage, and upcoming AI-predicted services.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {vehicles.length > 0 && (
            <select
              aria-label="Select vehicle"
              value={selectedVehicleId}
              onChange={(event) => setSelectedVehicleId(event.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              {vehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>{vehicle.make} {vehicle.model}</option>
              ))}
            </select>
          )}
          <button
            onClick={() => setShowAddVehicle(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm transition-colors"
          >
            + Add Vehicle
          </button>
          <button
            disabled={!selectedVehicle}
            onClick={() => { setLogType('fuel'); setShowLogEntry(true); }}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg shadow-sm transition-colors"
          >
            + Add Fuel Log
          </button>
          <button
            disabled={!selectedVehicle}
            onClick={() => { setLogType('maintenance'); setShowLogEntry(true); }}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg shadow-sm transition-colors"
          >
            + Add Maintenance
          </button>
        </div>
      </div>

      {loadError && (
        <p role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {loadError}
        </p>
      )}

      {!selectedVehicle && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
          Add a vehicle to start recording fuel and maintenance logs.
        </div>
      )}

      {nextService && (
        <div className={`border-l-4 p-4 rounded-r-lg flex items-start gap-4 shadow-sm ${nextService.isDue ? 'bg-amber-50 border-amber-500' : 'bg-blue-50 border-blue-500'}`}>
          <AlertTriangle className={`w-6 h-6 flex-shrink-0 mt-0.5 ${nextService.isDue ? 'text-amber-600' : 'text-blue-600'}`} />
          <div className="flex-1">
            <h3 className={`text-sm font-bold ${nextService.isDue ? 'text-amber-900' : 'text-blue-900'}`}>
              {nextService.isDue ? `${nextService.name} is due` : `Upcoming service: ${nextService.name}`}
            </h3>
            <p className={`text-sm mt-1 ${nextService.isDue ? 'text-amber-800' : 'text-blue-800'}`}>
              Target mileage: <strong>{nextService.targetMileage.toLocaleString()} km</strong>
              {!nextService.isDue && <> · {nextService.remainingKm.toLocaleString()} km remaining</>}
              {nextService.daysRemaining !== null && <> · {nextService.daysRemaining} days</>}
              {nextService.predictedDate && <> · {nextService.predictedDate}</>}
              {nextService.estimatedCost !== null && <> · Est. Rs. {nextService.estimatedCost.toLocaleString()}</>}
            </p>
          </div>
        </div>
      )}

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

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4">Upcoming Services</h3>
          <div className="space-y-4">
            {upcomingServices.length ? upcomingServices.map((service) => (
              <div key={service.name} className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-sm text-slate-800">{service.name}</span>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${service.isDue ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
                    {service.isDue ? 'Due now' : `${service.remainingKm.toLocaleString()} km left`}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Target: {service.targetMileage.toLocaleString()} km
                  {service.daysRemaining !== null && ` · ${service.daysRemaining} days`}
                  {service.predictedDate && ` · ${service.predictedDate}`}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Estimated cost: {service.estimatedCost === null ? 'Not enough service history' : `Rs. ${service.estimatedCost.toLocaleString()}`}
                </p>
              </div>
            )) : (
              <p className="text-sm text-slate-500">Add a vehicle to see predicted services.</p>
            )}
          </div>
        </div>
      </div>
      <AddVehicleModal
        isOpen={showAddVehicle}
        onClose={() => setShowAddVehicle(false)}
        userId={user.uid}
        onVehicleAdded={handleVehicleAdded}
      />
      {showLogEntry && selectedVehicle && (
        <LogEntryModal
          isOpen={showLogEntry}
          onClose={() => setShowLogEntry(false)}
          type={logType}
          vehicle={selectedVehicle}
          userId={user.uid}
          onLogAdded={handleLogAdded}
        />
      )}
    </div>
  );
};

export default Dashboard;