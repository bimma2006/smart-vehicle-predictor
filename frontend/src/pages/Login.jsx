import React, { useState } from 'react';
import { Car } from 'lucide-react';
import { loginUser, registerUser } from '../services/authService';

const Login = () => {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isSignup) {
        await registerUser({ name, email, password });
      } else {
        await loginUser({ email, password });
      }
    } catch (err) {
      setError(err.message.replace('Firebase:', '').trim());
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-xl p-7 shadow-xl">
        <div className="flex items-center gap-2 mb-6">
          <Car className="w-7 h-7 text-blue-600" />
          <span className="text-xl font-bold">AutoPredict</span>
        </div>
        <h1 className="text-xl font-bold text-slate-900">{isSignup ? 'Create account' : 'Sign in'}</h1>
        {error && <p className="mt-4 text-sm text-red-700 bg-red-50 p-3 rounded-lg">{error}</p>}
        <div className="mt-5 space-y-4">
          {isSignup && (
            <div>
              <label className="block text-sm font-medium mb-1">Name</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full border rounded-lg px-3 py-2" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border rounded-lg px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Password</label>
            <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border rounded-lg px-3 py-2" />
          </div>
        </div>
        <button disabled={submitting} className="mt-5 w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium disabled:opacity-60">
          {submitting ? 'Please wait...' : isSignup ? 'Create account' : 'Sign in'}
        </button>
        <button type="button" onClick={() => setIsSignup((value) => !value)} className="mt-4 w-full text-sm text-blue-700">
          {isSignup ? 'Already have an account? Sign in' : 'New user? Create account'}
        </button>
      </form>
    </div>
  );
};

export default Login;
