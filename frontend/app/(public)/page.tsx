import React from 'react';
import Link from 'next/link';
import {
  GraduationCap,
  Users,
  Building,
  Video,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  BookOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatLKR } from '@/lib/currency';

export default function PublicHomePage() {
  const portalCards = [
    {
      role: 'Admin Portal',
      description: 'System administration, fee structures, user authorization, and institution analytics.',
      href: '/admin',
      badge: 'Admin Access',
      icon: ShieldCheck,
      color: 'bg-indigo-50 text-indigo-700',
    },
    {
      role: 'Teacher Portal',
      description: 'Schedule Zoom classes, track 30+ teacher assignments, share materials, and record attendance.',
      href: '/teacher',
      badge: 'Faculty',
      icon: Users,
      color: 'bg-emerald-50 text-emerald-700',
    },
    {
      role: 'Student Hub',
      description: 'Access 200+ student profiles, live online lectures, coursework, and LKR payment history.',
      href: '/student',
      badge: 'Learners',
      icon: GraduationCap,
      color: 'bg-blue-50 text-blue-700',
    },
    {
      role: 'Center Manager',
      description: 'Oversee physical branches in Sri Lanka, room allocation, local counter payments, and physical batches.',
      href: '/center-manager',
      badge: 'Branches',
      icon: Building,
      color: 'bg-amber-50 text-amber-700',
    },
  ];

  const featuredCourses = [
    {
      code: 'EG-IELTS-01',
      title: 'Comprehensive IELTS Academic & General Masterclass',
      level: 'Advanced',
      mode: 'Hybrid (Physical + Zoom)',
      duration: '12 Weeks',
      fee: 28500,
    },
    {
      code: 'EG-SPOKEN-02',
      title: 'Executive Professional English & Corporate Fluency',
      level: 'Intermediate',
      mode: 'Online Zoom Batches',
      duration: '8 Weeks',
      fee: 18000,
    },
    {
      code: 'EG-FOUND-03',
      title: 'Foundation English & Grammar Acceleration',
      level: 'Beginner',
      mode: 'Physical Center Classes',
      duration: '10 Weeks',
      fee: 14500,
    },
  ];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-900 via-blue-950 to-slate-900 py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <Badge variant="outline" className="border-blue-400 text-blue-200 px-3 py-1 bg-blue-950/60">
            Sri Lanka’s Hybrid LMS Architecture
          </Badge>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight">
            EnglishGate Learning Management System
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-slate-300">
            Tailored hybrid education engine empowering 200+ students, 30+ faculty teachers, branch center managers, and administrators across Sri Lanka.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link href="/admin">
              <Button size="lg" className="bg-white text-blue-950 hover:bg-slate-100 font-semibold shadow-md">
                Explore Admin Dashboard
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="border-blue-400/40 text-white hover:bg-blue-900/60">
                Sign In to Account
              </Button>
            </Link>
          </div>

          {/* Quick metrics bar */}
          <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4 rounded-xl border border-blue-800/60 bg-blue-900/40 p-6 backdrop-blur-sm">
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-white">200+</p>
              <p className="text-xs text-blue-200 mt-1">Enrolled Students</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-white">30+</p>
              <p className="text-xs text-blue-200 mt-1">Expert Teachers</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-white">Hybrid</p>
              <p className="text-xs text-blue-200 mt-1">Physical & Zoom</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold text-white">LKR</p>
              <p className="text-xs text-blue-200 mt-1">Local Fee Structure</p>
            </div>
          </div>
        </div>
      </section>

      {/* Role Portal Access Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            Multi-Role Dashboard Portals
          </h2>
          <p className="text-slate-500 max-w-xl mx-auto">
            Experience role-tailored dashboards designed with high-density LMS productivity in mind.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {portalCards.map((portal) => {
            const Icon = portal.icon;
            return (
              <Card key={portal.role} className="flex flex-col justify-between hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-center justify-between mb-3">
                    <div className={`p-2.5 rounded-lg ${portal.color}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <Badge variant="secondary">{portal.badge}</Badge>
                  </div>
                  <CardTitle className="text-xl">{portal.role}</CardTitle>
                  <CardDescription className="pt-2">{portal.description}</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Link href={portal.href} className="w-full">
                    <Button variant="outline" className="w-full group">
                      Open Portal
                      <ArrowRight className="h-4 w-4 ml-1.5 transition-transform group-hover:translate-x-1" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Sample Course Offerings with Sri Lankan Rupee formatting */}
      <section id="courses" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <Badge variant="default" className="mb-2">Academic Programs</Badge>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">Sample Hybrid Courses</h2>
            <p className="text-slate-500">Program costs formatted in standard Sri Lankan Rupees (LKR).</p>
          </div>
          <Link href="/admin">
            <Button variant="ghost" size="sm">Manage in Admin →</Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredCourses.map((c) => (
            <Card key={c.code} className="hover:border-blue-300 transition-colors">
              <CardHeader>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono font-bold text-slate-500">{c.code}</span>
                  <Badge variant="success">{c.level}</Badge>
                </div>
                <CardTitle className="text-lg">{c.title}</CardTitle>
                <CardDescription className="flex items-center gap-1.5 pt-1 text-xs">
                  <Video className="h-3.5 w-3.5 text-blue-600" />
                  {c.mode}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-500">Course Duration</span>
                  <span className="text-xs font-semibold text-slate-700">{c.duration}</span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-500">Institute Fee</span>
                  <span className="text-base font-bold text-blue-900">{formatLKR(c.fee)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

