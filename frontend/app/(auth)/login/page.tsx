'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/use-auth';
import { UserRole } from '@/types';
import { Eye, EyeOff, User, AlertCircle, ArrowRight, Lock, Clock } from 'lucide-react';
import { instituteConfig } from '@/config/institute.config';
import { LoadingIndicator } from '@/components/common/loading-indicator';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const isSessionExpired = searchParams?.get('expired') === 'true';
  const redirectUrl = searchParams?.get('redirect');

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
      const targetDashboard =
        redirectUrl && redirectUrl.startsWith('/') && !redirectUrl.startsWith('/login')
          ? redirectUrl
          : roleRedirectMap[user.role] || '/admin/dashboard';
      router.push(targetDashboard);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid credentials or connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 leading-tight">
          Sign In to Your Account
        </h2>
        <p className="text-xs text-slate-500 font-medium">
          Enter your credentials to access your {instituteConfig.brand.name} portal.
        </p>
      </div>

      {/* Session Expired / Token Missing Notification */}
      {isSessionExpired && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200/90 p-4 text-xs font-medium text-amber-800 flex items-start gap-3 animate-in fade-in duration-150 shadow-xs">
          <Clock className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold">Session Ended</span>
            <p className="leading-snug text-[11px] text-amber-700">
              Your authentication token was missing or has expired. Please sign in again to continue.
            </p>
          </div>
        </div>
      )}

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
            className="h-11 rounded-2xl bg-[#f9faff] border-indigo-200/80 focus:border-[#2563eb] focus:ring-3 focus:ring-indigo-500/15 focus:bg-white text-xs"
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
            className="h-11 rounded-2xl bg-[#f9faff] border-indigo-200/80 focus:border-[#2563eb] focus:ring-3 focus:ring-indigo-500/15 focus:bg-white text-xs"
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-[#2563eb] transition-colors focus:outline-none p-1 cursor-pointer"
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
              className="rounded-md border-indigo-200 text-[#2563eb] focus:ring-[#2563eb] h-4 w-4"
            />
            <span>Remember session</span>
          </label>
          <Link
            href="/forgot-password"
            className="font-bold text-[#2563eb] hover:text-[#4b54dc] hover:underline transition-colors"
          >
            Forgot password?
          </Link>
        </div>

        {/* Primary Pill Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 text-xs font-bold rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed mt-2"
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
          className="font-bold text-[#2563eb] hover:text-[#4b54dc] hover:underline transition-colors"
        >
          Register Online Now →
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center">
          <LoadingIndicator message="Loading Portal Sign In..." />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
