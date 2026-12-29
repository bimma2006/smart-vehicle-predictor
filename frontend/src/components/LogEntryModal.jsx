import React, { useState } from 'react';
import { addFuelLog, addMaintenanceLog } from '../services/vehicleService';

const LogEntryModal = ({
  isOpen,
  onClose,
  type = 'fuel',
  vehicle,
  userId,
  onLogAdded,
}) => {
  const today = new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    date: today,
    odometerReading: vehicle?.currentMileage || '',
    liters: '',
    cost: '',
    serviceType: 'Oil Change',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !vehicle) return null;

  const isFuel = type === 'fuel';
  const inputClassName = 'min-h-12 w-full rounded-xl border border-slate-300 px-4 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100';

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (isFuel) {
        const created = await addFuelLog(
          {
            vehicleId: vehicle.id,
            userId,
            date: formData.date,
            odometerReading: formData.odometerReading,
            liters: formData.liters,
            cost: formData.cost,
          },
          vehicle.currentMileage
        );
        if (onLogAdded) onLogAdded('fuel', created);
      } else {
        const created = await addMaintenanceLog(
          {
            vehicleId: vehicle.id,
            userId,
            date: formData.date,
            serviceType: formData.serviceType,
            odometerReading: formData.odometerReading,
            cost: formData.cost,
            notes: formData.notes,
          },
          vehicle.currentMileage
        );
        if (onLogAdded) onLogAdded('maintenance', created);
      }

      setFormData({
        date: today,
        odometerReading: '',
        liters: '',
        cost: '',
        serviceType: 'Oil Change',
        notes: '',
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save log.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="log-entry-title"
        className="animate-modal-pop max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-7"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="log-entry-title" className="text-xl font-bold text-slate-900">
            {isFuel ? 'Add Fuel Log' : 'Add Maintenance Log'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close log form"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-2xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            &times;
          </button>
        </div>

        <p className="mb-5 text-sm text-slate-600">
          Vehicle: <span className="font-semibold text-slate-700">{vehicle.make} {vehicle.model}</span> (Current: {Number(vehicle.currentMileage).toLocaleString()} km)
        </p>

        {error && (
          <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="log-date" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Date
              </label>
              <input
                type="date"
                name="date"
                id="log-date"
                required
                value={formData.date}
                onChange={handleChange}
                className={inputClassName}
              />
            </div>

            <div>
              <label htmlFor="log-odometer" className="mb-1.5 block text-sm font-semibold text-slate-700">
                Odometer Reading (km)
              </label>
              <input
                type="number"
                name="odometerReading"
                id="log-odometer"
                required
                min="0"
                value={formData.odometerReading}
                onChange={handleChange}
                placeholder={String(vehicle.currentMileage || 0)}
                className={inputClassName}
              />
            </div>
          </div>

          {isFuel ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="log-liters" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Fuel (Liters)
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="liters"
                  id="log-liters"
                  required
                  min="0.1"
                  value={formData.liters}
                  onChange={handleChange}
                  placeholder="25.5"
                  className={inputClassName}
                />
              </div>

              <div>
                <label htmlFor="log-fuel-cost" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Total Cost (Rs.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="cost"
                  id="log-fuel-cost"
                  required
                  min="1"
                  value={formData.cost}
                  onChange={handleChange}
                  placeholder="8500"
                  className={inputClassName}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="log-service-type" className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Service Type
                  </label>
                  <select
                    name="serviceType"
                    id="log-service-type"
                    value={formData.serviceType}
                    onChange={handleChange}
                    className={`${inputClassName} bg-white`}
                  >
                    <option value="Oil Change">Oil Change</option>
                    <option value="Tire Rotation">Tire Rotation</option>
                    <option value="Brake Pads">Brake Pads</option>
                    <option value="Air Filter">Air Filter</option>
                    <option value="Battery Replacement">Battery Replacement</option>
                    <option value="Full Service">Full Service</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="log-service-cost" className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Service Cost (Rs.)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="cost"
                    id="log-service-cost"
                    required
                    min="1"
                    value={formData.cost}
                    onChange={handleChange}
                    placeholder="12500"
                    className={inputClassName}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="log-notes" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  name="notes"
                  id="log-notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="0W-20 synthetic oil + filter"
                  className={inputClassName}
                />
              </div>
            </>
          )}

          <div className="flex flex-col-reverse justify-end gap-3 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              className="min-h-12 rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-12 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Saving...' : isFuel ? 'Save Fuel Log' : 'Save Maintenance Log'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default LogEntryModal;
