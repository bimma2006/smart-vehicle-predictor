import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { loginUser, registerUser } from '../services/authService';
import { AUTH_HERO_PHOTO, handleImageFallback } from '../utils/vehicleMedia';

const AuthPage = ({ onAuthSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const getFriendlyError = (code) => {
    switch (code) {
      case 'auth/email-already-in-use':
        return 'This email is already registered. Please sign in instead.';
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'Invalid email or password.';
      case 'auth/weak-password':
        return 'Password must be at least 6 characters.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      default:
        return 'Authentication failed. Please try again.';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = isLogin
        ? await loginUser({ email: formData.email.trim(), password: formData.password })
        : await registerUser({
            name: formData.name.trim(),
            email: formData.email.trim(),
            password: formData.password,
          });
      if (onAuthSuccess) onAuthSuccess(user);
    } catch (err) {
      setError(getFriendlyError(err.code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-4 relative overflow-hidden">
      {/* Subtle Gold & White Ambient Glow */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.14, 0.25, 0.14] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-32 -left-32 w-[440px] h-[440px] rounded-full bg-amber-400 blur-3xl"
      />
      <motion.div
        animate={{ scale: [1.1, 1, 1.1], opacity: [0.08, 0.16, 0.08] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-32 -right-32 w-[440px] h-[440px] rounded-full bg-white blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 rounded-3xl overflow-hidden border border-amber-500/30 bg-zinc-950 shadow-2xl relative z-10"
      >
        {/* Left Showcase */}
        <div className="relative hidden lg:flex flex-col justify-between p-9 min-h-[580px] overflow-hidden border-r border-zinc-800">
          <motion.img
            initial={{ scale: 1.08 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.4, ease: 'easeOut' }}
            src={AUTH_HERO_PHOTO}
            alt="Luxury vehicle interior"
            onError={(e) => handleImageFallback(e)}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/35" />

          <div className="relative z-10 inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-black/75 backdrop-blur-md border border-amber-400/40 text-xs font-semibold text-amber-300">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            AI Vehicle Maintenance &amp; Cost Suite
          </div>

          <div className="relative z-10 space-y-4">
            <h2 className="text-3xl font-bold tracking-tight gold-gradient-text leading-snug">
              Precision Care &amp; Cost Forecasting for Every Drive.
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Track fuel expenses, log maintenance history, monitor odometer milestones, and ask the AI assistant for instant guidance.
            </p>
            <div className="grid grid-cols-3 gap-3 pt-2">
              {[
                { label: 'AI Insights', value: 'Gemini 2.5' },
                { label: 'Expense Logs', value: 'Cloud Sync' },
                { label: 'Service Alerts', value: 'Predictive' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl bg-black/75 backdrop-blur-md border border-amber-500/20 p-3"
                >
                  <p className="text-xs font-bold text-amber-300">{item.value}</p>
                  <p className="text-[11px] text-zinc-400">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 sm:p-10 flex flex-col justify-center bg-zinc-950">
          <div className="mb-7">
            <span className="text-xs font-semibold uppercase tracking-widest text-amber-400">
              Smart Vehicle Predictor
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              {isLogin
                ? 'Sign in to view your vehicles and AI predictions'
                : 'Create an account to start tracking expenses and maintenance'}
            </p>
          </div>

          <div className="grid grid-cols-2 bg-black p-1 rounded-xl border border-zinc-800 mb-6">
            <button
              type="button"
              onClick={() => {
                setIsLogin(true);
                setError('');
              }}
              className={`py-2.5 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                isLogin
                  ? 'gold-btn shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setIsLogin(false);
                setError('');
              }}
              className={`py-2.5 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                !isLogin
                  ? 'gold-btn shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="mb-5 p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-sm text-red-200"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence initial={false}>
              {!isLogin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <label className="block text-xs font-medium uppercase tracking-wider text-zinc-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    required={!isLogin}
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Alex Morgan"
                    className="w-full px-4 py-2.5 rounded-xl bg-black border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-zinc-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl bg-black border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-zinc-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                name="password"
                required
                minLength={6}
                value={formData.password}
                onChange={handleChange}
                placeholder="Minimum 6 characters"
                className="w-full px-4 py-2.5 rounded-xl bg-black border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 transition"
              />
            </div>

            <motion.button
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-xl gold-btn disabled:opacity-60 text-sm font-bold shadow-lg shadow-amber-500/20 transition cursor-pointer"
            >
              {loading
                ? isLogin
                  ? 'Signing in...'
                  : 'Creating account...'
                : isLogin
                ? 'Open Dashboard'
                : 'Create Account'}
            </motion.button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default AuthPage;
