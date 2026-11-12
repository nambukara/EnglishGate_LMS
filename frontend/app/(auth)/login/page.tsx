'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { UserRole } from '@/types';
import { Eye, EyeOff, Lock, User, AlertCircle, ArrowRight } from 'lucide-react';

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
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
          Sign In to Your Account
        </h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          Enter your institutional User ID (e.g. ADM-0001, STU-260001) or registered mobile number.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200/90 p-3.5 text-xs font-medium text-rose-800 flex items-start gap-2.5 animate-in fade-in duration-150">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold">Authentication Failed</span>
            <p className="leading-snug text-[11px]">{error}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Input
            label="User ID or Mobile Number"
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="e.g. ADM-0001, STU-260001, or 0771234567"
            required
            rightElement={<User className="h-4 w-4 text-slate-400" />}
          />
        </div>

        <div>
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            required
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-slate-400 hover:text-slate-700 transition-colors focus:outline-none p-1"
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />
        </div>

        {/* Quick Format Help Guide */}
        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-[11px] space-y-1.5">
          <div className="flex items-center gap-1.5 text-blue-950 font-bold">
            <Lock className="h-3 w-3 text-blue-900" />
            <span>Format Guidelines:</span>
          </div>
          <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600 font-medium">
            <span>• <strong className="text-slate-900">ADM-xxxx</strong>: Admin</span>
            <span>• <strong className="text-slate-900">TCH-xxxx</strong>: Teacher</span>
            <span>• <strong className="text-slate-900">STU-26xxxx</strong>: Student</span>
            <span>• <strong className="text-slate-900">MGR-xxxx</strong>: Manager</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs pt-1">
          <label className="flex items-center gap-2 text-slate-600 font-medium cursor-pointer">
            <input
              type="checkbox"
              defaultChecked
              className="rounded-md border-slate-300 text-blue-900 focus:ring-blue-900 h-4 w-4"
            />
            Remember session
          </label>
          <Link href="/forgot-password" className="font-semibold text-blue-900 hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" isLoading={loading} className="w-full h-11 text-sm font-bold shadow-md shadow-blue-900/20">
          <span>Sign In to EnglishGate</span>
          <ArrowRight className="h-4 w-4 ml-1.5" />
        </Button>
      </form>

      <div className="border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
        New student at EnglishGate Institute?{' '}
        <Link href="/register" className="font-bold text-blue-900 hover:underline">
          Register Online Now
        </Link>
      </div>
    </div>
  );
}
