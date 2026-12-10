import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../services/supabase';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!supabase) {
      setError('Supabase Auth is not configured.');
      return;
    }
    setSending(true);
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    setSending(false);
    if (resetErr) setError(resetErr.message);
    else setMessage('Password reset email sent if the account exists.');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-md border border-slate-200 p-8">
        <Link to="/login" className="text-xs font-bold text-[#2563EB]">
          ← Back to Sign In
        </Link>
        <h1 className="text-2xl font-bold text-[#101B2D] mt-3">Reset Password</h1>
        <p className="text-sm text-slate-600 mt-1">Enter your email to receive a password reset link.</p>

        {error && <div className="mt-4 p-3 rounded-lg bg-red-50 text-xs text-[#DC2626]">{error}</div>}
        {message && <div className="mt-4 p-3 rounded-lg bg-emerald-50 text-xs text-[#16A34A]">{message}</div>}

        <form onSubmit={handleReset} className="mt-6 space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
          />
          <button
            type="submit"
            disabled={sending}
            className="w-full py-2.5 rounded-lg bg-[#2563EB] text-white font-semibold text-sm"
          >
            {sending ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>
      </div>
    </div>
  );
};
