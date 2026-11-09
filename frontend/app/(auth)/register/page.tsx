'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';

export default function RegisterPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      router.push('/login');
    }, 600);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">Create LMS Account</h2>
        <p className="mt-1 text-xs text-slate-500">
          Register with EnglishGate Hybrid Institute.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input label="First Name" placeholder="e.g. Ruwan" required />
          <Input label="Last Name" placeholder="e.g. Perera" required />
        </div>

        <Input label="Email Address" type="email" placeholder="ruwan@example.lk" required />

        <Select
          label="Account Role"
          options={[
            { value: 'student', label: 'Student (Physical / Online)' },
            { value: 'teacher', label: 'Teacher / Lecturer' },
            { value: 'center_manager', label: 'Center Manager' },
          ]}
        />

        <Input label="Phone Number" placeholder="+94 77 123 4567" />

        <Input label="Password" type="password" placeholder="At least 8 characters" required />

        <Button type="submit" isLoading={isLoading} className="w-full">
          Submit Registration
        </Button>
      </form>

      <div className="border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-blue-900 hover:underline">
          Sign In
        </Link>
      </div>
    </div>
  );
}

