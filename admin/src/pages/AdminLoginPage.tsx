import React, { useState } from 'react';
import { Shield } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../services/supabase';

interface Props {
  onSuccess: () => void;
}

export const AdminLoginPage: React.FC<Props> = ({ onSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!supabase) {
      setError('Supabase is not configured in admin/.env');
      return;
    }
    setLoading(true);
    const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (authErr) setError(authErr.message);
    else onSuccess();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#101B2D] px-4">
      <div className="w-full max-w-md bg-white rounded-2xl p-8 shadow-xl">
        <div className="flex items-center gap-2 text-[#2563EB] font-bold text-xs uppercase tracking-wider">
          <Shield className="w-4 h-4" />
          Emergency Management Admin Portal
        </div>
        <h1 className="text-2xl font-bold text-[#101B2D] mt-2">Administrator Sign In</h1>
        <p className="text-xs text-slate-600 mt-1">
          Only accounts provisioned with the <code className="font-mono">admin</code> role may access this portal.
        </p>

        {!isSupabaseConfigured && (
          <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
            Configure <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in <code className="font-mono">admin/.env</code>.
          </div>
        )}

        {error && <div className="mt-4 p-3 rounded-lg bg-red-50 text-xs text-[#DC2626]">{error}</div>}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@yourdomain.com"
            className="w-full px-3.5 py-2.5 rounded-lg border text-sm"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full px-3.5 py-2.5 rounded-lg border text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white font-semibold text-sm"
          >
            {loading ? 'Verifying...' : 'Sign In to Admin'}
          </button>
        </form>
      </div>
    </div>
  );
};
