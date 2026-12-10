import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { extractErrorMessage } from '../services/api';

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required'),
    email: z.string().email('Enter a valid email address'),
    phone: z.string().min(7, 'Enter a valid phone number'),
    location: z.string().min(2, 'Location / City is required'),
    preferredLanguage: z.enum(['en', 'te']),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Confirm your password'),
    role: z.enum(['citizen', 'supplier']),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the terms and conditions' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { signUp } = useAuth();
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'citizen', preferredLanguage: 'en' },
  });

  const onSubmit = async (values: RegisterForm) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await signUp(values.email, values.password, values.fullName, values.role);
      setSuccessMsg(
        'Registration submitted! Please check your email for the verification link before signing in.'
      );
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] px-4 py-8">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-md border border-slate-200 p-8">
        <Link to="/" className="text-xs font-bold text-[#2563EB] uppercase tracking-wider">
          ← Back to Emergency Management
        </Link>
        <h1 className="text-2xl font-bold text-[#101B2D] mt-3">Create Account</h1>
        <p className="text-sm text-slate-600 mt-1">
          Register as a Citizen or Regional Supplier. Privileged roles are provisioned by administrators.
        </p>

        {errorMsg && (
          <div role="alert" className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC2626]">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div role="status" className="mt-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#16A34A]">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <input id="fullName" {...register('fullName')} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
              {errors.fullName && <p className="text-xs text-[#DC2626] mt-1">{errors.fullName.message}</p>}
            </div>
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
              <input id="phone" {...register('phone')} placeholder="+91 98765 43210" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
              {errors.phone && <p className="text-xs text-[#DC2626] mt-1">{errors.phone.message}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
            <input id="email" type="email" {...register('email')} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            {errors.email && <p className="text-xs text-[#DC2626] mt-1">{errors.email.message}</p>}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="location" className="block text-sm font-medium text-slate-700 mb-1">Location / City</label>
              <input id="location" {...register('location')} placeholder="e.g. Vijayawada" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
              {errors.location && <p className="text-xs text-[#DC2626] mt-1">{errors.location.message}</p>}
            </div>
            <div>
              <label htmlFor="preferredLanguage" className="block text-sm font-medium text-slate-700 mb-1">Preferred Language</label>
              <select id="preferredLanguage" {...register('preferredLanguage')} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white">
                <option value="en">English</option>
                <option value="te">తెలుగు (Telugu)</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  {...register('password')}
                  className="w-full px-3.5 py-2 pr-9 rounded-lg border border-slate-300 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-2.5 text-slate-500"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-[#DC2626] mt-1">{errors.password.message}</p>}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700 mb-1">Confirm Password</label>
              <input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                {...register('confirmPassword')}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
              {errors.confirmPassword && <p className="text-xs text-[#DC2626] mt-1">{errors.confirmPassword.message}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="role" className="block text-sm font-medium text-slate-700 mb-1">Account Type</label>
            <select id="role" {...register('role')} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              <option value="citizen">Citizen (SOS & Shelters)</option>
              <option value="supplier">Supplier (Relief Inventory & Orders)</option>
            </select>
          </div>

          <label className="flex items-start gap-2 text-xs text-slate-700">
            <input type="checkbox" {...register('acceptTerms')} className="mt-0.5" />
            <span>
              I accept the Terms & Conditions and understand this platform is a decision-support tool, not a replacement for 112 emergency services.
            </span>
          </label>
          {errors.acceptTerms && <p className="text-xs text-[#DC2626]">{errors.acceptTerms.message}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white font-semibold text-sm disabled:opacity-60 transition"
          >
            {isSubmitting ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="text-[#2563EB] font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
