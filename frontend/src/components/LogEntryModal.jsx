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
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            {isFuel ? 'Add Fuel Log' : 'Add Maintenance Log'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl leading-none cursor-pointer"
          >
            &times;
          </button>
        </div>

        <p className="text-xs text-slate-500 mb-4">
          Vehicle: <span className="font-semibold text-slate-700">{vehicle.make} {vehicle.model}</span> (Current: {Number(vehicle.currentMileage).toLocaleString()} km)
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Date
              </label>
              <input
                type="date"
                name="date"
                required
                value={formData.date}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Odometer Reading (km)
              </label>
              <input
                type="number"
                name="odometerReading"
                required
                min="0"
                value={formData.odometerReading}
                onChange={handleChange}
                placeholder={String(vehicle.currentMileage || 0)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          {isFuel ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Fuel (Liters)
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="liters"
                  required
                  min="0.1"
                  value={formData.liters}
                  onChange={handleChange}
                  placeholder="25.5"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Total Cost (Rs.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="cost"
                  required
                  min="1"
                  value={formData.cost}
                  onChange={handleChange}
                  placeholder="8500"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Service Type
                  </label>
                  <select
                    name="serviceType"
                    value={formData.serviceType}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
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
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Service Cost (Rs.)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="cost"
                    required
                    min="1"
                    value={formData.cost}
                    onChange={handleChange}
                    placeholder="12500"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="0W-20 synthetic oil + filter"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {submitting ? 'Saving...' : isFuel ? 'Save Fuel Log' : 'Save Maintenance Log'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LogEntryModal;
