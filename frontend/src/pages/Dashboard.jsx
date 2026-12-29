import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CarFront,
  CircleDollarSign,
  Fuel,
  Gauge,
  History,
  House,
  LogOut,
  Plus,
  Sparkles,
  Wrench,
} from 'lucide-react';
import CostChart from '../components/CostChart';
import AddVehicleModal from '../components/AddVehicleModal';
import LogEntryModal from '../components/LogEntryModal';
import AnimatedCounter from '../components/AnimatedCounter';
import {
  getUserVehicles,
  getVehicleFuelLogs,
  getVehicleMaintenanceLogs,
} from '../services/vehicleService';
import { logoutUser } from '../services/authService';
import { predictNextService } from '../utils/predictor';
import { buildMonthlyCostChartData } from '../utils/chartHelper';
import { generateAiVehicleInsights } from '../services/aiPredictorService';
import VehicleAiChatBox from '../components/VehicleAiChatBox';
import {
  getVehiclePhotoUrl,
  handleImageFallback,
  SERVICE_GARAGE_PHOTO,
} from '../utils/vehicleMedia';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: House },
  { id: 'vehicles', label: 'My Cars', icon: CarFront },
  { id: 'fuel', label: 'Fuel', icon: Fuel },
  { id: 'service', label: 'Service', icon: Wrench },
  { id: 'history', label: 'History', icon: History },
];

const cardVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: (index = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: index * 0.08, duration: 0.45, ease: [0.16, 1, 0.3, 1] },
  }),
};

const formatMoney = (value) => `Rs. ${Number(value || 0).toLocaleString()}`;

const EmptyState = ({ message, onAdd, buttonLabel }) => (
  <div className="rounded-2xl border border-dashed border-amber-400/40 bg-zinc-950 px-6 py-10 text-center text-white">
    <CarFront className="mx-auto h-10 w-10 text-amber-300" aria-hidden="true" />
    <p className="mt-3 text-base font-semibold text-white">{message}</p>
    {onAdd && (
      <button
        type="button"
        onClick={onAdd}
        className="gold-btn mt-5 min-h-11 rounded-xl px-5 py-2.5 text-sm font-bold transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
      >
        {buttonLabel}
      </button>
    )}
  </div>
);

const RecordCard = ({ icon: Icon, title, detail, date, cost, color = 'blue' }) => {
  const iconColors = color === 'green'
    ? 'bg-zinc-900 text-amber-300'
    : 'bg-zinc-900 text-white';

  return (
    <article className="flex items-center gap-4 rounded-2xl border border-amber-400/25 bg-zinc-950 p-4 text-white shadow-sm transition hover:-translate-y-0.5 hover:border-amber-400/50 hover:shadow-md sm:p-5">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconColors}`}>
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold text-white">{title}</h3>
        <p className="mt-1 text-sm text-zinc-300">{detail}</p>
        <p className="mt-1 text-xs text-zinc-400">{date}</p>
      </div>
      <p className="shrink-0 text-right text-sm font-bold text-amber-300">{formatMoney(cost)}</p>
    </article>
  );
};

const Dashboard = ({ user }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [showLogEntry, setShowLogEntry] = useState(false);
  const [logType, setLogType] = useState('fuel');
  const [fuelLogs, setFuelLogs] = useState([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [loadError, setLoadError] = useState('');
  const [logoutError, setLogoutError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [aiInsight, setAiInsight] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    let active = true;
    setLoadError('');
    getUserVehicles(user.uid)
      .then((loadedVehicles) => {
        if (!active) return;
        setVehicles(loadedVehicles);
        setSelectedVehicleId((currentId) => (
          loadedVehicles.some((vehicle) => vehicle.id === currentId)
            ? currentId
            : loadedVehicles[0]?.id || ''
        ));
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

    if (!selectedVehicle) {
      setAiInsight(null);
      setAiError('');
      setLoadingAi(false);
      return () => {
        active = false;
      };
    }

    setLoadingAi(true);
    setAiError('');
    generateAiVehicleInsights({ vehicle: selectedVehicle, fuelLogs, maintenanceLogs })
      .then((insight) => {
        if (active) setAiInsight(insight);
      })
      .catch((error) => {
        if (active) {
          setAiInsight(null);
          setAiError(error.message || 'Could not generate an AI vehicle insight.');
        }
      })
      .finally(() => {
        if (active) setLoadingAi(false);
      });

    return () => {
      active = false;
    };
  }, [selectedVehicle, fuelLogs, maintenanceLogs]);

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
    setActiveTab('vehicles');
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
        ? {
          ...vehicle,
          currentMileage: Math.max(
            Number(vehicle.currentMileage || 0),
            Number(log.odometerReading)
          ),
        }
        : vehicle
    )));
    setRefreshKey((current) => current + 1);
  };

  const openLogForm = (type) => {
    setLogType(type);
    setShowLogEntry(true);
  };

  const handleLogout = async () => {
    setLogoutError('');
    setLoggingOut(true);
    try {
      await logoutUser();
    } catch (error) {
      setLogoutError(error.message || 'Could not log out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  };

  const chartData = buildMonthlyCostChartData(fuelLogs, maintenanceLogs, 6);
  const totalFuelCost = fuelLogs.reduce((sum, item) => sum + Number(item.cost || 0), 0);
  const totalMaintenanceCost = maintenanceLogs.reduce((sum, item) => sum + Number(item.cost || 0), 0);
  const currentOdometer = Number(selectedVehicle?.currentMileage || 0);
  const upcomingServices = selectedVehicle
    ? predictNextService(selectedVehicle, fuelLogs, maintenanceLogs)
    : [];
  const nextService = upcomingServices[0];
  const oilInterval = Number(selectedVehicle?.oilChangeInterval) || 5000;
  const tireInterval = Number(selectedVehicle?.tireRotationInterval) || 10000;
  const oilService = upcomingServices.find((service) => service.name === 'Oil Change');
  const tireService = upcomingServices.find((service) => service.name === 'Tire Rotation');
  const getServiceProgress = (service, interval) => (
    selectedVehicle
      ? Math.max(8, Math.min(100, Math.round(((service?.remainingKm ?? interval) / interval) * 100)))
      : 0
  );
  const oilHealthPercent = getServiceProgress(oilService, oilInterval);
  const tireHealthPercent = getServiceProgress(tireService, tireInterval);
  const costPerKm = useMemo(() => {
    if (fuelLogs.length < 2) return 0;
    const odometers = fuelLogs
      .map((log) => Number(log.odometerReading) || 0)
      .sort((a, b) => a - b);
    const distance = odometers[odometers.length - 1] - odometers[0];
    return distance > 0 ? (totalFuelCost + totalMaintenanceCost) / distance : 0;
  }, [fuelLogs, totalFuelCost, totalMaintenanceCost]);
  const historyItems = useMemo(() => [
    ...fuelLogs.map((log) => ({
      ...log,
      category: 'Fuel',
      description: `${Number(log.liters || 0).toLocaleString()} L fuel`,
      odometer: log.odometerReading,
    })),
    ...maintenanceLogs.map((log) => ({
      ...log,
      category: 'Service',
      description: log.serviceType,
      odometer: log.odometerReading,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [
    fuelLogs,
    maintenanceLogs,
  ]);
  const currentPage = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];
  const userName = user.displayName || user.email?.split('@')[0] || 'Driver';

  const stats = [
    {
      label: 'Fuel spending',
      value: totalFuelCost,
      prefix: 'Rs. ',
      note: `${fuelLogs.length} fuel ${fuelLogs.length === 1 ? 'entry' : 'entries'}`,
      icon: Fuel,
    },
    {
      label: 'Service spending',
      value: totalMaintenanceCost,
      prefix: 'Rs. ',
      note: `${maintenanceLogs.length} ${maintenanceLogs.length === 1 ? 'service' : 'services'}`,
      icon: CircleDollarSign,
    },
    {
      label: 'Car mileage',
      value: currentOdometer,
      suffix: ' km',
      note: selectedVehicle ? `${selectedVehicle.make} ${selectedVehicle.model}` : 'Add your car to begin',
      icon: Gauge,
    },
    {
      label: 'Cost per kilometer',
      value: costPerKm,
      prefix: 'Rs. ',
      decimals: 2,
      note: costPerKm > 0 ? 'Live running efficiency' : 'Add 2+ fuel logs',
      icon: CircleDollarSign,
    },
  ];

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="sticky top-0 z-30 border-b border-white/15 bg-black/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-zinc-950 text-amber-300">
              <CarFront className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-bold text-white">AutoPredict</p>
              <p className="hidden text-xs text-zinc-400 sm:block">Your car, made easy</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden max-w-40 truncate text-sm text-zinc-300 md:block">{userName}</span>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-400/40 bg-zinc-900 px-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{loggingOut ? 'Leaving...' : 'Log out'}</span>
            </button>
          </div>
        </div>
        <nav aria-label="Main menu" className="border-t border-white/10">
          <div className="mx-auto grid max-w-6xl grid-cols-5 gap-1 px-2 py-2 sm:gap-2 sm:px-6">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border px-1 text-xs font-semibold transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:min-h-16 sm:flex-row sm:gap-2 sm:px-3 sm:text-sm ${
                    isActive
                      ? 'border-amber-400/40 bg-zinc-900 text-amber-300'
                      : 'border-transparent text-zinc-300 hover:bg-zinc-900 hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 text-white sm:px-6 sm:py-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-amber-300">Hi, {userName}!</p>
            <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">{currentPage.label}</h1>
            <p className="mt-1 text-sm text-zinc-300">
              {activeTab === 'overview' && 'Everything about your car in one easy place.'}
              {activeTab === 'vehicles' && 'See your cars and choose which one to manage.'}
              {activeTab === 'fuel' && 'Keep track of fuel and the money you spend.'}
              {activeTab === 'service' && 'Record repairs and keep your car in good shape.'}
              {activeTab === 'history' && 'See all your recent fuel and service records.'}
            </p>
          </div>
          {vehicles.length > 1 && activeTab !== 'vehicles' && (
            <label className="flex flex-col gap-1 text-sm font-medium text-zinc-200 sm:min-w-56">
              Choose a car
              <select
                aria-label="Choose a car"
                value={selectedVehicleId}
                onChange={(event) => setSelectedVehicleId(event.target.value)}
                className="min-h-11 rounded-xl border border-amber-400/40 bg-zinc-950 px-3 text-sm text-white"
              >
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.make} {vehicle.model}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {(loadError || logoutError) && (
          <p role="alert" className="rounded-xl border border-red-500/40 bg-zinc-950 p-4 text-sm text-red-200">
            {loadError || logoutError}
          </p>
        )}

        {activeTab === 'overview' && (
          <div key={activeTab} className="space-y-6 animate-fade-up">
            <motion.section
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              className="relative overflow-hidden rounded-3xl border border-amber-400/25 bg-black text-white shadow-xl"
            >
              <motion.img
                key={selectedVehicle?.id || 'default'}
                initial={{ scale: 1.08, opacity: 0.8 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.7 }}
                src={getVehiclePhotoUrl(selectedVehicle)}
                alt={selectedVehicle ? `${selectedVehicle.make} ${selectedVehicle.model}` : 'Vehicle showcase'}
                onError={(event) => handleImageFallback(event)}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/30" />
              <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-5 lg:items-end">
                <div className="space-y-5 lg:col-span-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-black/75 px-3 py-1 text-xs font-semibold text-amber-300">
                    <span className="h-2 w-2 rounded-full bg-amber-400 motion-safe:animate-pulse" />
                    {selectedVehicle ? 'Active Vehicle Telemetry' : 'Garage Ready'}
                  </span>
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-wider text-amber-300">Your vehicle</p>
                    <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                      {selectedVehicle
                        ? `${selectedVehicle.make} ${selectedVehicle.model}`
                        : 'Let’s add your car!'}
                    </h2>
                    <p className="mt-2 text-sm text-zinc-200 sm:text-base">
                      {selectedVehicle
                        ? `${selectedVehicle.year} · ${currentOdometer.toLocaleString()} km on the odometer${nextService ? ` · ${nextService.name} ${nextService.isDue ? 'is due' : `in ${nextService.remainingKm.toLocaleString()} km`}` : ''}.`
                        : 'Add your car to track expenses and get service reminders.'}
                    </p>
                  </div>
                  {!selectedVehicle && (
                    <button
                      type="button"
                      onClick={() => setShowAddVehicle(true)}
                      className="gold-btn min-h-11 rounded-xl px-5 py-2.5 font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      Add your first vehicle
                    </button>
                  )}
                </div>

                <div className="space-y-4 rounded-2xl border border-amber-400/40 bg-zinc-950/90 p-4 backdrop-blur-md lg:col-span-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                        Upcoming Service: {nextService?.name || 'Maintenance'}
                      </p>
                      <p className="mt-1 text-sm font-bold text-white">
                        {nextService
                          ? `Target: ${nextService.targetMileage.toLocaleString()} km`
                          : 'Add a vehicle to forecast'}
                      </p>
                    </div>
                    <Wrench className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
                  </div>
                  <div className="space-y-3">
                    {[
                      { label: 'Oil life remaining', value: oilHealthPercent },
                      { label: 'Tire rotation interval', value: tireHealthPercent },
                    ].map((progress) => (
                      <div key={progress.label}>
                        <div className="mb-1.5 flex justify-between text-xs">
                          <span className="text-zinc-300">{progress.label}</span>
                          <span className="font-semibold text-amber-300">{progress.value}%</span>
                        </div>
                        <div
                          role="progressbar"
                          aria-label={progress.label}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={progress.value}
                          className="h-2 overflow-hidden rounded-full bg-zinc-800"
                        >
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${progress.value}%` }}
                            transition={{ duration: 0.9, ease: 'easeOut' }}
                            className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-300 to-white"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  {nextService && (
                    <p className="text-xs text-zinc-300">
                      {nextService.isDue
                        ? 'Service is due now'
                        : `${nextService.remainingKm.toLocaleString()} km left`}
                      {nextService.estimatedCost != null
                        ? ` · Est. ${formatMoney(nextService.estimatedCost)}`
                        : ''}
                    </p>
                  )}
                </div>
              </div>
            </motion.section>

            <section aria-labelledby="quick-actions-title">
              <h2 id="quick-actions-title" className="text-lg font-bold text-white">What would you like to do?</h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setShowAddVehicle(true)}
                  className="group gold-btn flex min-h-28 items-center gap-4 rounded-2xl p-5 text-left font-bold shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                >
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-black/10 text-black transition group-hover:bg-black/15">
                    <CarFront className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-bold text-black">Add my car</span>
                    <span className="mt-1 block text-sm text-black/75">Start with your car details</span>
                  </span>
                  <Plus className="ml-auto h-5 w-5 shrink-0 text-black" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={!selectedVehicle}
                  onClick={() => openLogForm('fuel')}
                  className="group flex min-h-28 items-center gap-4 rounded-2xl border border-amber-400/40 bg-zinc-900 p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-amber-300 hover:bg-zinc-800 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-black text-white transition group-hover:bg-zinc-950">
                    <Fuel className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-bold text-white">Add fuel</span>
                    <span className="mt-1 block text-sm text-zinc-300">
                      {selectedVehicle ? 'Save a fuel fill-up' : 'Add a car first'}
                    </span>
                  </span>
                  <Plus className="ml-auto h-5 w-5 shrink-0 text-white" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={!selectedVehicle}
                  onClick={() => openLogForm('maintenance')}
                  className="group flex min-h-28 items-center gap-4 rounded-2xl border border-amber-400/40 bg-zinc-900 p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-amber-300 hover:bg-zinc-800 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-black text-white transition group-hover:bg-zinc-950">
                    <Wrench className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-bold text-white">Log a service</span>
                    <span className="mt-1 block text-sm text-zinc-300">
                      {selectedVehicle ? 'Save a repair or check-up' : 'Add a car first'}
                    </span>
                  </span>
                  <Plus className="ml-auto h-5 w-5 shrink-0 text-white" aria-hidden="true" />
                </button>
              </div>
            </section>

            <motion.section
              aria-label="AI vehicle advisor"
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              custom={1}
              className="rounded-3xl border border-amber-400/35 bg-zinc-950 p-5 text-white shadow-xl sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full border border-amber-400/40 bg-black px-3 py-1 text-xs font-semibold text-amber-300">
                    <Sparkles className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                    AI Smart Advisor
                  </span>
                  <span className="text-xs text-zinc-300">
                    {loadingAi
                      ? 'Analyzing vehicle records...'
                      : aiInsight?.source === 'ai'
                      ? 'Powered by Gemini AI'
                      : 'Smart baseline forecast'}
                  </span>
                </div>
                {aiInsight?.predictedDate && (
                  <span className="text-xs font-medium text-amber-300">
                    Forecast date: {aiInsight.predictedDate}
                  </span>
                )}
              </div>
              <p
                role={aiError ? 'alert' : undefined}
                className="mt-4 text-sm leading-relaxed text-white"
              >
                {loadingAi
                  ? 'Calculating mileage patterns, fuel spending, and upcoming service intervals...'
                  : aiError || aiInsight?.summary || 'Select a vehicle to view maintenance recommendations.'}
              </p>
              {Array.isArray(aiInsight?.recommendations) && aiInsight.recommendations.length > 0 && (
                <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-3">
                  {aiInsight.recommendations.map((recommendation, index) => (
                    <motion.div
                      key={`${index}-${recommendation}`}
                      whileHover={{ y: -3 }}
                      className="flex items-start gap-2 rounded-xl border border-white/20 bg-black px-3.5 py-3 text-xs text-zinc-200"
                    >
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                      <span>{recommendation}</span>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.section>

            <section aria-label="Car and spending summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <motion.article
                    key={stat.label}
                    variants={cardVariants}
                    initial="hidden"
                    animate="visible"
                    custom={2}
                    whileHover={{ y: -5, transition: { duration: 0.2 } }}
                    className="rounded-2xl border border-amber-400/25 bg-zinc-950 p-5 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-black text-amber-300">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <p className="text-sm font-semibold text-zinc-300">{stat.label}</p>
                    </div>
                    <p className="mt-4 text-2xl font-bold text-white">
                      <AnimatedCounter
                        value={stat.value}
                        prefix={stat.prefix}
                        suffix={stat.suffix}
                        decimals={stat.decimals || 0}
                      />
                    </p>
                    <p className="mt-1 text-sm text-zinc-400">{stat.note}</p>
                  </motion.article>
                );
              })}
            </section>

            {nextService && (
              <motion.section
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                custom={3}
                whileHover={{ y: -3 }}
                className="flex items-start gap-3 rounded-2xl border border-amber-400/35 bg-zinc-950 p-5"
              >
                <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-300" aria-hidden="true" />
                <div>
                  <h2 className="font-bold text-white">
                    {nextService.isDue ? `${nextService.name} is due` : `Next up: ${nextService.name}`}
                  </h2>
                  <p className="mt-1 text-sm text-zinc-300">
                    {nextService.isDue
                      ? 'Plan a service visit soon.'
                      : `${nextService.remainingKm.toLocaleString()} km left · Estimated ${formatMoney(nextService.estimatedCost)}`}
                  </p>
                </div>
              </motion.section>
            )}

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <motion.section
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                custom={4}
                whileHover={{ y: -3, transition: { duration: 0.2 } }}
                className="rounded-2xl border border-amber-400/25 bg-zinc-950 p-5 shadow-sm sm:p-6 lg:col-span-2"
              >
                <h2 className="text-lg font-bold text-white">Where does the money go?</h2>
                <p className="mt-1 text-sm text-zinc-300">Compare fuel and service costs each month.</p>
                <div className="mt-4 h-64">
                  <CostChart chartData={chartData} />
                </div>
                <div className="mt-3 flex justify-end gap-4 text-sm text-zinc-300">
                  <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-amber-400" />Fuel</span>
                  <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-white" />Service</span>
                </div>
              </motion.section>

              <motion.section
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                custom={5}
                whileHover={{ y: -3, transition: { duration: 0.2 } }}
                className="overflow-hidden rounded-2xl border border-amber-400/25 bg-zinc-950 shadow-sm"
              >
                <div className="relative h-32">
                  <img
                    src={SERVICE_GARAGE_PHOTO}
                    alt="Vehicle service workshop"
                    onError={(event) => handleImageFallback(event)}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 to-transparent" />
                  <h2 className="absolute bottom-4 left-5 text-lg font-bold text-white">Coming up</h2>
                </div>
                <div className="p-5 sm:p-6">
                  <p className="text-sm text-zinc-300">Things to check on your car.</p>
                <div className="mt-4 space-y-3">
                  {upcomingServices.length ? upcomingServices.map((service) => (
                    <article key={service.name} className="rounded-xl border border-white/10 bg-black p-4">
                      <h3 className="font-semibold text-white">{service.name}</h3>
                      <p className="mt-1 text-sm text-zinc-300">
                        {service.isDue ? 'Due now' : `${service.remainingKm.toLocaleString()} km left`}
                      </p>
                      <p className="mt-1 text-xs text-zinc-400">
                        Estimate: {service.estimatedCost === null || service.estimatedCost === undefined
                          ? 'Not available yet'
                          : formatMoney(service.estimatedCost)}
                      </p>
                    </article>
                  )) : (
                    <p className="rounded-xl border border-white/10 bg-black p-4 text-sm text-zinc-300">
                      Add a car to see its service reminders.
                    </p>
                  )}
                </div>
                </div>
              </motion.section>
            </div>

            <motion.div
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              custom={6}
              whileHover={{ y: -2, transition: { duration: 0.2 } }}
            >
              <VehicleAiChatBox
                vehicle={selectedVehicle}
                fuelLogs={fuelLogs}
                maintenanceLogs={maintenanceLogs}
                prediction={aiInsight}
              />
            </motion.div>
          </div>
        )}

        {activeTab === 'vehicles' && (
          <section key={activeTab} className="space-y-4 animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-zinc-300">Choose a car to see its fuel and service records.</p>
              <button
                type="button"
                onClick={() => setShowAddVehicle(true)}
                className="gold-btn inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition hover:-translate-y-0.5"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Add a car
              </button>
            </div>
            {vehicles.length ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {vehicles.map((vehicle) => {
                  const isSelected = vehicle.id === selectedVehicleId;
                  return (
                    <button
                      key={vehicle.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedVehicleId(vehicle.id)}
                      className={`vehicle-card relative overflow-hidden rounded-2xl border p-0 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
                        isSelected ? 'border-amber-400/60 bg-zinc-900' : 'border-white/15 bg-zinc-950'
                      }`}
                    >
                      <div className="relative h-44 overflow-hidden bg-zinc-900 sm:h-48">
                        <img
                          src={getVehiclePhotoUrl(vehicle)}
                          onError={handleImageFallback}
                          alt={`${vehicle.make} ${vehicle.model}`}
                          className="vehicle-photo h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-white/10" />

                        <img
                          src="/stickers/real-road-car.jpg"
                          alt="Actual vehicle"
                          aria-hidden="true"
                          className="sticker-live absolute right-4 top-3 h-14 w-20 rounded-lg border-2 border-amber-300 object-cover shadow-lg"
                        />
                        <img
                          src="/stickers/real-fuel.jpg"
                          alt="Fuel vehicle"
                          aria-hidden="true"
                          className="sticker-fuel absolute bottom-3 right-24 h-16 w-16 rounded-full border-2 border-amber-300 object-cover shadow-lg"
                        />
                        <img
                          src="/stickers/real-mechanic.jpg"
                          alt="Vehicle maintenance"
                          aria-hidden="true"
                          className="sticker-car absolute bottom-2 left-3 h-14 w-20 rounded-lg border-2 border-amber-300 object-cover shadow-lg"
                        />
                      </div>
                      <div className="p-5">
                        <span className="block text-lg font-bold text-white">
                          {vehicle.make} {vehicle.model}
                        </span>
                        <span className="mt-1 block text-sm text-zinc-300">{vehicle.year} · {vehicle.fuelType || 'Vehicle'}</span>
                        <span className="mt-3 flex items-center gap-2 text-sm font-medium text-zinc-200">
                          <Gauge className="h-4 w-4 text-amber-300" aria-hidden="true" />
                          {Number(vehicle.currentMileage || 0).toLocaleString()} km
                        </span>
                        <span className={`mt-4 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${isSelected ? 'gold-btn' : 'bg-zinc-900 text-zinc-300 border border-white/15'}`}>
                          {isSelected ? 'Selected car' : 'Tap to select'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                message="No cars yet. Add your first car to get started."
                onAdd={() => setShowAddVehicle(true)}
                buttonLabel="Add my car"
              />
            )}
          </section>
        )}

        {activeTab === 'fuel' && (
          <section key={activeTab} className="space-y-4 animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-zinc-950 p-5">
              <div>
                <p className="text-sm font-medium text-zinc-300">Total fuel spending</p>
                <p className="mt-1 text-2xl font-bold text-amber-300">{formatMoney(totalFuelCost)}</p>
              </div>
              <button
                type="button"
                disabled={!selectedVehicle}
                onClick={() => openLogForm('fuel')}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-400/40 bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Add fuel
              </button>
            </div>
            {fuelLogs.length ? (
              <div className="space-y-3">
                {fuelLogs.map((log) => (
                  <RecordCard
                    key={log.id}
                    icon={Fuel}
                    title={`${Number(log.liters || 0).toLocaleString()} L fuel`}
                    detail={`${Number(log.odometerReading || 0).toLocaleString()} km on the car`}
                    date={log.date}
                    cost={log.cost}
                    color="green"
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                message={selectedVehicle ? 'No fuel records yet.' : 'Add a car before recording fuel.'}
                onAdd={selectedVehicle ? () => openLogForm('fuel') : undefined}
                buttonLabel="Add fuel record"
              />
            )}
          </section>
        )}

        {activeTab === 'service' && (
          <section key={activeTab} className="space-y-4 animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-zinc-950 p-5">
              <div>
                <p className="text-sm font-medium text-zinc-300">Total service spending</p>
                <p className="mt-1 text-2xl font-bold text-amber-300">{formatMoney(totalMaintenanceCost)}</p>
              </div>
              <button
                type="button"
                disabled={!selectedVehicle}
                onClick={() => openLogForm('maintenance')}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-400/40 bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Log a service
              </button>
            </div>
            {maintenanceLogs.length ? (
              <div className="space-y-3">
                {maintenanceLogs.map((log) => (
                  <RecordCard
                    key={log.id}
                    icon={Wrench}
                    title={log.serviceType}
                    detail={`${Number(log.odometerReading || 0).toLocaleString()} km on the car${log.notes ? ` · ${log.notes}` : ''}`}
                    date={log.date}
                    cost={log.cost}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                message={selectedVehicle ? 'No service records yet.' : 'Add a car before recording a service.'}
                onAdd={selectedVehicle ? () => openLogForm('maintenance') : undefined}
                buttonLabel="Log a service"
              />
            )}
          </section>
        )}

        {activeTab === 'history' && (
          <section key={activeTab} className="space-y-3 animate-fade-up">
            {historyItems.length ? historyItems.map((item) => (
              <RecordCard
                key={`${item.category}-${item.id}`}
                icon={item.category === 'Fuel' ? Fuel : Wrench}
                title={item.description}
                detail={`${item.category} · ${Number(item.odometer || 0).toLocaleString()} km`}
                date={item.date}
                cost={item.cost}
                color={item.category === 'Fuel' ? 'green' : 'blue'}
              />
            )) : (
              <EmptyState message="Your fuel and service records will show up here." />
            )}
          </section>
        )}
      </main>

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
