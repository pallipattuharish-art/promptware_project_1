import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, ShieldCheck } from 'lucide-react';
import { SimpleRole, useSession } from '../contexts/SessionContext';

export const SignInPage: React.FC = () => {
  const { signIn } = useSession();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<SimpleRole>('citizen');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    signIn(name, email, role);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-md border border-slate-200 p-8">
        <Link to="/" className="text-xs font-bold text-[#2563EB] uppercase tracking-wider">
          ← Back to Emergency Management
        </Link>

        <div className="flex items-center gap-2 mt-3">
          <ShieldCheck className="w-6 h-6 text-[#2563EB]" />
          <h1 className="text-2xl font-bold text-[#101B2D]">Simple Sign In</h1>
        </div>
        <p className="text-sm text-slate-600 mt-1">
          Personalize your Emergency Management workspace, or continue directly without signing in.
        </p>

        {error && (
          <div role="alert" className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC2626]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="signin-name" className="block text-sm font-medium text-slate-700 mb-1">
              Full Name
            </label>
            <input
              id="signin-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Harish"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label htmlFor="signin-email" className="block text-sm font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <input
              id="signin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label htmlFor="signin-role" className="block text-sm font-medium text-slate-700 mb-1">
              Role
            </label>
            <select
              id="signin-role"
              value={role}
              onChange={(e) => setRole(e.target.value as SimpleRole)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="citizen">Citizen</option>
              <option value="emergency_responder">Emergency Responder</option>
              <option value="supplier">Supplier</option>
              <option value="logistics_coordinator">Logistics Coordinator</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
          >
            <LogIn className="w-4 h-4" /> Continue to Dashboard
          </button>
        </form>

        <div className="mt-4 pt-4 border-t border-slate-200 text-center">
          <Link
            to="/dashboard"
            className="text-xs font-semibold text-slate-600 hover:text-[#2563EB] hover:underline"
          >
            Continue as Guest (No Sign-In) →
          </Link>
        </div>
      </div>
    </div>
  );
};
