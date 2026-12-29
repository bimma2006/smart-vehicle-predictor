import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { addVehicle } from '../services/vehicleService';
import {
  DEFAULT_VEHICLE_PHOTO,
  VEHICLE_PRESET_PHOTOS,
  handleImageFallback,
} from '../utils/vehicleMedia';

const AddVehicleModal = ({ isOpen, onClose, userId, onVehicleAdded }) => {
  const [formData, setFormData] = useState({
    make: '',
    model: '',
    year: new Date().getFullYear(),
    currentMileage: '',
    oilChangeInterval: 5000,
    tireRotationInterval: 10000,
    photoUrl: DEFAULT_VEHICLE_PHOTO,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const created = await addVehicle({ ...formData, userId });
      if (onVehicleAdded) onVehicleAdded(created);
      setFormData({
        make: '',
        model: '',
        year: new Date().getFullYear(),
        currentMileage: '',
        oilChangeInterval: 5000,
        tireRotationInterval: 10000,
        photoUrl: DEFAULT_VEHICLE_PHOTO,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to add vehicle.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 18 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="bg-slate-900 w-full max-w-xl rounded-3xl border border-slate-800 shadow-2xl p-6 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-white">Add New Vehicle</h2>
                <p className="text-xs text-slate-400">
                  Choose a vehicle style, odometer baseline, and service intervals
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-lg transition cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Live Vehicle Preview Banner */}
            <div className="relative h-36 rounded-2xl overflow-hidden border border-slate-800 mb-3 bg-slate-950">
              <img
                src={formData.photoUrl || DEFAULT_VEHICLE_PHOTO}
                alt="Vehicle preview"
                onError={(e) => handleImageFallback(e)}
                className="w-full h-full object-cover transition-all duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent flex items-end justify-between p-3.5">
                <span className="text-sm font-bold text-white">
                  {formData.make || formData.model
                    ? `${formData.make} ${formData.model} (${formData.year})`
                    : 'Vehicle Preview'}
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/25 text-indigo-200 border border-indigo-400/30">
                  {Number(formData.currentMileage || 0).toLocaleString()} km
                </span>
              </div>
            </div>

            {/* One-Click Preset Photo Selector */}
            <div className="mb-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-2">
                Select Vehicle Photo
              </p>
              <div className="grid grid-cols-4 gap-2">
                {VEHICLE_PRESET_PHOTOS.map((preset) => {
                  const selected = formData.photoUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, photoUrl: preset.url }))}
                      className={`relative h-14 rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                        selected
                          ? 'border-cyan-400 ring-2 ring-cyan-400/30'
                          : 'border-slate-800 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-1">
                    Make
                  </label>
                  <input
                    type="text"
                    name="make"
                    required
                    value={formData.make}
                    onChange={handleChange}
                    placeholder="Toyota"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-1">
                    Model
                  </label>
                  <input
                    type="text"
                    name="model"
                    required
                    value={formData.model}
                    onChange={handleChange}
                    placeholder="Prius"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-1">
                    Year
                  </label>
                  <input
                    type="number"
                    name="year"
                    required
                    min="1980"
                    max="2030"
                    value={formData.year}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-1">
                    Current Mileage (km)
                  </label>
                  <input
                    type="number"
                    name="currentMileage"
                    required
                    min="0"
                    value={formData.currentMileage}
                    onChange={handleChange}
                    placeholder="50200"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-1">
                    Oil Change Interval (km)
                  </label>
                  <input
                    type="number"
                    name="oilChangeInterval"
                    required
                    min="1000"
                    value={formData.oilChangeInterval}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-1">
                    Tire Rotation Interval (km)
                  </label>
                  <input
                    type="number"
                    name="tireRotationInterval"
                    required
                    min="1000"
                    value={formData.tireRotationInterval}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-slate-400 mb-1">
                  Custom Photo URL (Optional)
                </label>
                <input
                  type="url"
                  name="photoUrl"
                  value={formData.photoUrl}
                  onChange={handleChange}
                  placeholder="https://example.com/my-car.jpg"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 disabled:opacity-60 rounded-xl shadow-lg shadow-indigo-600/25 transition cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Save Vehicle'}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AddVehicleModal;
