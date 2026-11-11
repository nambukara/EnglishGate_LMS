'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/common/error-message';
import { useAuth } from '@/hooks/use-auth';
import { UserRole } from '@/types';
import { Eye, EyeOff } from 'lucide-react';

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
      setError(err instanceof Error ? err.message : 'Invalid credentials or connection error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">Sign In to EnglishGate LMS</h2>
        <p className="mt-1 text-xs text-slate-500">
          Enter your User ID (e.g. ADM-0001, STU-260001, TCH-0001) or mobile number.
        </p>
      </div>

      {error && <ErrorMessage message={error} />}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="User ID"
          type="text"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="e.g. ADM-0001, STU-260001 or 0771234567"
          required
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          required
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-slate-400 hover:text-slate-600 focus:outline-none"
              tabIndex={-1}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        <div className="rounded-lg bg-blue-50/70 border border-blue-100 p-2.5 text-[11px] text-blue-900 space-y-1">
          <p className="font-semibold text-blue-950">Role Identifiers:</p>
          <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600">
            <span>• <strong>ADM-xxxx</strong>: Admin</span>
            <span>• <strong>TCH-xxxx</strong>: Teacher</span>
            <span>• <strong>STU-26xxxx</strong>: Student (Reg Year 26)</span>
            <span>• <strong>MGR-xxxx</strong>: Manager</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 text-slate-600">
            <input
              type="checkbox"
              defaultChecked
              className="rounded border-slate-300 text-blue-900 focus:ring-blue-900"
            />
            Remember session
          </label>
          <Link href="/forgot-password" className="font-medium text-blue-900 hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" isLoading={loading} className="w-full">
          Sign In
        </Button>
      </form>

      <div className="border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
        New student at EnglishGate?{' '}
        <Link href="/register" className="font-semibold text-blue-900 hover:underline">
          Register online
        </Link>
      </div>
    </div>
  );
}
