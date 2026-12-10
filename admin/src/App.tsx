import React, { useEffect, useState } from 'react';
import { supabase } from './services/supabase';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export const App: React.FC = () => {
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setAuthenticated(Boolean(data.session));
    });
  }, []);

  if (!authenticated) {
    return <AdminLoginPage onSuccess={() => setAuthenticated(true)} />;
  }

  return <AdminDashboardPage onLogout={() => setAuthenticated(false)} />;
};

export default App;
