'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { UserRole } from '@/types';

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>('admin');
  const [email, setEmail] = useState('demo.admin@englishgate.lk');
  const [password, setPassword] = useState('••••••••');
  const [isLoading, setIsLoading] = useState(false);

  const roleRedirectMap: Record<UserRole, string> = {
    admin: '/admin',
    teacher: '/teacher',
    student: '/student',
    center_manager: '/center-manager',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Simulate navigation to chosen dashboard role (Actual auth integration in next phase)
    setTimeout(() => {
      setIsLoading(false);
      router.push(roleRedirectMap[role]);
    }, 600);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">Sign in to your portal</h2>
        <p className="mt-1 text-xs text-slate-500">
          Enter your institute credentials or select a role to preview its dashboard.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Portal Role"
          value={role}
          onChange={(e) => setRole(e.target.value as UserRole)}
          options={[
            { value: 'admin', label: 'Institute Administrator' },
            { value: 'teacher', label: 'Faculty / Teacher (30+)' },
            { value: 'student', label: 'Student Learner (200+)' },
            { value: 'center_manager', label: 'Center Branch Manager' },
          ]}
        />

        <Input
          label="Email Address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <Input
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 text-slate-600">
            <input type="checkbox" defaultChecked className="rounded border-slate-300 text-blue-900 focus:ring-blue-900" />
            Remember me
          </label>
          <a href="#" className="font-medium text-blue-900 hover:underline">
            Forgot password?
          </a>
        </div>

        <Button type="submit" isLoading={isLoading} className="w-full">
          Sign In to LMS
        </Button>
      </form>

      <div className="border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
        Need to register a new student or teacher?{' '}
        <Link href="/register" className="font-semibold text-blue-900 hover:underline">
          Create an account
        </Link>
      </div>
    </div>
  );
}

