import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase/config';
import Dashboard from './pages/Dashboard';
import AuthPage from './pages/AuthPage';

function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setCheckingAuth(false);
    });

    return () => unsubscribe();
  }, []);

  if (checkingAuth) {
    return (
      <main role="status" className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600">
        <span className="h-8 w-8 motion-safe:animate-spin rounded-full border-4 border-blue-100 border-t-blue-700" aria-hidden="true" />
        <span className="text-sm font-medium">Getting your car dashboard ready...</span>
      </main>
    );
  }

  if (!user) {
    return <AuthPage onAuthSuccess={(loggedInUser) => setUser(loggedInUser)} />;
  }

  return <Dashboard user={user} />;
}

export default App;