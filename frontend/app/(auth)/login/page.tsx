'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/use-auth';
import { UserRole } from '@/types';
import { Eye, EyeOff, User, AlertCircle, ArrowRight, Sparkles, Lock } from 'lucide-react';
import { instituteConfig } from '@/config/institute.config';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const roleRedirectMap: Record<UserRole, string> = {
    ADMIN: '/admin/dashboard',
    TEACHER: '/teacher/dashboard',
    STUDENT: '/student/dashboard',
    CENTER_MANAGER: '/center-manager/dashboard',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const user = await login({ identifier: identifier.trim(), password });
      const targetDashboard = roleRedirectMap[user.role] || '/admin/dashboard';
      router.push(targetDashboard);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid credentials or connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Aesthetic Capsule Badge */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200/80 text-[#5c65e8] text-xs font-bold shadow-xs">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Official Institute Portal</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 leading-tight">
          Sign In to Your Account
        </h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          Enter your Student ID (e.g. STU-260001), registered mobile number, or faculty credentials to access your session.
        </p>
      </div>

      {/* Error Alert Banner */}
      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200/90 p-4 text-xs font-medium text-rose-800 flex items-start gap-3 animate-in fade-in duration-150 shadow-xs">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold">Authentication Failed</span>
            <p className="leading-snug text-[11px] text-rose-700">{error}</p>
          </div>
        </div>
      )}

      {/* Form Inputs */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Input
            label="Student ID or Registered Mobile"
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="e.g. STU-260001 or 077 123 4567"
            required
            className="h-11 rounded-2xl bg-[#f9faff] border-indigo-200/80 focus:border-[#5c65e8] focus:ring-3 focus:ring-indigo-500/15 focus:bg-white text-xs"
            rightElement={<User className="h-4 w-4 text-slate-400" />}
          />
        </div>

        <div>
          <Input
            label="Account Password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            required
            className="h-11 rounded-2xl bg-[#f9faff] border-indigo-200/80 focus:border-[#5c65e8] focus:ring-3 focus:ring-indigo-500/15 focus:bg-white text-xs"
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-[#5c65e8] transition-colors focus:outline-none p-1"
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />
        </div>

        <div className="flex items-center justify-between text-xs pt-1">
          <label className="flex items-center gap-2 text-slate-600 font-medium cursor-pointer">
            <input
              type="checkbox"
              defaultChecked
              className="rounded-md border-indigo-200 text-[#5c65e8] focus:ring-[#5c65e8] h-4 w-4"
            />
            <span>Remember session</span>
          </label>
          <Link
            href="/forgot-password"
            className="font-bold text-[#5c65e8] hover:text-[#4b54dc] hover:underline transition-colors"
          >
            Forgot password?
          </Link>
        </div>

        {/* Primary Pill Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 text-xs font-bold rounded-full bg-gradient-to-r from-[#5f68eb] to-[#7c84f6] text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-2"
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>Authenticating...</span>
            </div>
          ) : (
            <>
              <span>Sign In to {instituteConfig.brand.name}</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      {/* Footer Navigation */}
      <div className="border-t border-indigo-50 pt-4 text-center text-xs text-slate-500">
        New student at {instituteConfig.brand.name}?{' '}
        <Link
          href="/register"
          className="font-bold text-[#5c65e8] hover:text-[#4b54dc] hover:underline transition-colors"
        >
          Register Online Now →
        </Link>
      </div>
    </div>
  );
}
