'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  GraduationCap,
  Users,
  Building,
  Video,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  BookOpen,
  Sparkles,
  MapPin,
  Clock,
  Phone,
  Mail,
  CheckCircle2,
  FileText,
  Menu,
  X,
  Compass,
  Award,
  Lock,
  Search,
  LogIn,
  User as UserIcon,
  ExternalLink,
  Calendar,
  Layers,
  Send,
  MessageCircle,
  HelpCircle,
  AlertCircle,
  Check,
  Instagram,
  Facebook,
  Twitter,
  Youtube,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { formatLKR } from '@/lib/currency';
import { publicApi, PublicInstituteInfo } from '@/services/public';
import { authApi } from '@/services/auth';
import { Course, User, TeacherPublicProfile } from '@/types';
import { instituteConfig } from '@/config/institute.config';
import { LoadingScreen } from '@/components/common/loading-screen';
import { WelcomePopupModal } from '@/components/public/welcome-popup-modal';

export interface LandingClientProps {
  initialCourses: Course[];
  initialTeachers: TeacherPublicProfile[];
  initialInstituteInfo: PublicInstituteInfo | null;
}

export function LandingClient({
  initialCourses,
  initialTeachers,
  initialInstituteInfo,
}: LandingClientProps) {
  const [courses, setCourses] = useState<Course[]>(initialCourses);
  const [featuredTeachers, setFeaturedTeachers] = useState<TeacherPublicProfile[]>(initialTeachers);
  const [instituteInfo, setInstituteInfo] = useState<PublicInstituteInfo | null>(initialInstituteInfo);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoadingCourses, setIsLoadingCourses] = useState(initialCourses.length === 0);
  const [isLoadingTeachers, setIsLoadingTeachers] = useState(initialTeachers.length === 0);
  const [courseError, setCourseError] = useState<string | null>(null);
  const [teacherError, setTeacherError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Course Filter & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedDeliveryMode, setSelectedDeliveryMode] = useState<string>('ALL');

  // Contact Form State
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    subject: '',
    message: '',
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Active section tracking for smooth scroll navigation
  const [activeNav, setActiveNav] = useState('home');

  useEffect(() => {
    async function loadData() {
      const needsPublicFetch = initialCourses.length === 0 || !initialInstituteInfo;
      if (needsPublicFetch) {
        setIsLoadingCourses(initialCourses.length === 0);
        setIsLoadingTeachers(initialTeachers.length === 0);
      }
      setCourseError(null);
      setTeacherError(null);
      try {
        const [coursesRes, teachersRes, infoRes, userRes] = await Promise.allSettled([
          needsPublicFetch ? publicApi.getCourses({ limit: 6 }) : Promise.resolve(null),
          needsPublicFetch ? publicApi.getFeaturedTeachers(3) : Promise.resolve(null),
          needsPublicFetch ? publicApi.getInstituteInfo() : Promise.resolve(null),
          authApi.getMe(),
        ]);

        if (coursesRes.status === 'fulfilled' && coursesRes.value?.data) {
          setCourses(coursesRes.value.data || []);
        } else if (coursesRes.status === 'rejected' && initialCourses.length === 0) {
          setCourseError('Unable to load active courses at the moment. Please check back shortly.');
        }

        if (teachersRes.status === 'fulfilled' && teachersRes.value?.data) {
          setFeaturedTeachers(teachersRes.value.data || []);
        } else if (teachersRes.status === 'rejected' && initialTeachers.length === 0) {
          setTeacherError('Unable to load featured teachers at this time.');
        }

        if (infoRes.status === 'fulfilled' && infoRes.value?.data) {
          setInstituteInfo(infoRes.value.data);
        }

        if (userRes.status === 'fulfilled' && userRes.value?.data) {
          setCurrentUser(userRes.value.data);
        }
      } catch {
        if (initialCourses.length === 0) {
          setCourseError('Failed to communicate with educational database.');
        }
      } finally {
        setIsLoadingCourses(false);
        setIsLoadingTeachers(false);
      }
    }

    loadData();
  }, [initialCourses.length, initialTeachers.length, initialInstituteInfo]);

  const getDashboardHref = (role?: string) => {
    switch (role) {
      case 'ADMIN':
        return '/admin/dashboard';
      case 'TEACHER':
        return '/teacher/dashboard';
      case 'CENTER_MANAGER':
        return '/center-manager/dashboard';
      case 'STUDENT':
      default:
        return '/student/dashboard';
    }
  };

  const categories = ['ALL', ...(Array.from(new Set(courses.map((c) => c.category).filter(Boolean))) as string[])];

  const filteredCourses = courses.filter((c) => {
    const matchesCategory = selectedCategory === 'ALL' || c.category === selectedCategory;
    const matchesDeliveryMode = selectedDeliveryMode === 'ALL' || c.deliveryMode === selectedDeliveryMode;
    const matchesSearch =
      !searchQuery.trim() ||
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesDeliveryMode && matchesSearch;
  });

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormSuccess(null);
    setFormError(null);

    // Validation
    if (!formData.fullName.trim() || !formData.email.trim() || !formData.phoneNumber.trim() || !formData.message.trim()) {
      setFormError('Please fill in all required inquiry fields.');
      setFormSubmitting(false);
      return;
    }

    try {
      const res = await publicApi.submitContactInquiry({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        subject: formData.subject.trim() || 'General Inquiry',
        message: formData.message.trim(),
      });

      setFormSuccess(res.message || 'Inquiry sent successfully! Our admissions counselor will contact you shortly.');
      setFormData({
        fullName: '',
        email: '',
        phoneNumber: '',
        subject: '',
        message: '',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to submit inquiry. Please try again or call our hotline directly.';
      setFormError(msg);
    } finally {
      setFormSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 scroll-smooth selection:bg-[#2563eb] selection:text-white overflow-x-clip">
      {/* ========================================================
          1. HEADER AND RESPONSIVE NAVIGATION
      ======================================================== */}
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md shadow-xs transition-all">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand Logo & Name */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1 border border-slate-200 shadow-xs group-hover:scale-105 transition-transform overflow-hidden shrink-0">
              <Image src="/images/logo.png" alt="EnglishGate Logo" width={36} height={36} className="h-full w-full object-contain" priority />
            </div>
            <div className="leading-tight max-w-[190px] xs:max-w-[240px] sm:max-w-none">
              <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 block leading-tight truncate sm:whitespace-normal">
                {instituteConfig.brand.name}
              </span>
              <span className="block text-[10px] font-bold tracking-wider uppercase text-[#2563eb]">
                Institute Sri Lanka
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center bg-slate-100/80 border border-slate-200/80 rounded-full p-1.5 shadow-inner gap-1">
            <a
              href="#home"
              onClick={() => setActiveNav('home')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${activeNav === 'home'
                ? 'bg-[#2563eb] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#2563eb] hover:bg-white/80'
                }`}
            >
              Home
            </a>
            <a
              href="#about"
              onClick={() => setActiveNav('about')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${activeNav === 'about'
                ? 'bg-[#2563eb] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#2563eb] hover:bg-white/80'
                }`}
            >
              About
            </a>
            <Link
              href="/courses"
              onClick={() => setActiveNav('courses')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${activeNav === 'courses'
                ? 'bg-[#2563eb] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#2563eb] hover:bg-white/80'
                }`}
            >
              Courses
            </Link>
            <Link
              href="/teachers"
              onClick={() => setActiveNav('teachers')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${activeNav === 'teachers'
                ? 'bg-[#2563eb] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#2563eb] hover:bg-white/80'
                }`}
            >
              Teachers
            </Link>
            <a
              href="#why-choose-us"
              onClick={() => setActiveNav('why-choose-us')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all hidden xl:inline-block ${activeNav === 'why-choose-us'
                ? 'bg-[#2563eb] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#2563eb] hover:bg-white/80'
                }`}
            >
              Why Us
            </a>
            <a
              href="#how-it-works"
              onClick={() => setActiveNav('how-it-works')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${activeNav === 'how-it-works'
                ? 'bg-[#2563eb] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#2563eb] hover:bg-white/80'
                }`}
            >
              How It Works
            </a>
            <a
              href="#contact"
              onClick={() => setActiveNav('contact')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${activeNav === 'contact'
                ? 'bg-[#2563eb] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#2563eb] hover:bg-white/80'
                }`}
            >
              Contact
            </a>
          </nav>

          {/* Right Header Login / Portal Access */}
          <div className="hidden sm:flex items-center gap-3">
            {currentUser ? (
              <Link href={getDashboardHref(currentUser.role)}>
                <Button size="sm" className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full px-5 h-10 shadow-md shadow-blue-500/20 gap-2">
                  <UserIcon className="h-3.5 w-3.5" />
                  <span>Dashboard ({currentUser.firstName})</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <Link href="/login">
                <Button size="sm" className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full px-5 h-10 shadow-md shadow-blue-500/20 gap-2 transition-all">
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Login</span>
                </Button>
              </Link>
            )}
          </div>

          {/* Mobile Menu Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-700 hover:text-[#2563eb] hover:bg-blue-50 focus:outline-none transition-colors border border-slate-200"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Slide-down Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-slate-200 bg-white/98 backdrop-blur-md px-5 pt-3 pb-6 space-y-4 shadow-xl">
            <nav className="flex flex-col space-y-1 text-sm font-semibold text-slate-700">
              <a
                href="#home"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl hover:bg-blue-50 hover:text-[#2563eb] transition-colors"
              >
                Home
              </a>
              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl hover:bg-blue-50 hover:text-[#2563eb] transition-colors"
              >
                About Us
              </a>
              <Link
                href="/courses"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl hover:bg-blue-50 hover:text-[#2563eb] transition-colors"
              >
                Courses
              </Link>
              <Link
                href="/teachers"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl hover:bg-blue-50 hover:text-[#2563eb] transition-colors"
              >
                Teachers
              </Link>
              <a
                href="#why-choose-us"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl hover:bg-blue-50 hover:text-[#2563eb] transition-colors"
              >
                Why Choose Us
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl hover:bg-blue-50 hover:text-[#2563eb] transition-colors"
              >
                How It Works
              </a>
              <a
                href="#contact"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2.5 rounded-xl hover:bg-blue-50 hover:text-[#2563eb] transition-colors"
              >
                Contact
              </a>
            </nav>

            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              {currentUser ? (
                <Link href={getDashboardHref(currentUser.role)} onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full h-11 gap-2 shadow-sm">
                    <UserIcon className="h-4 w-4" />
                    <span>Go to Dashboard ({currentUser.firstName})</span>
                  </Button>
                </Link>
              ) : (
                <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full h-11 gap-2 shadow-md shadow-blue-500/20">
                    <LogIn className="h-4 w-4" />
                    <span>Login</span>
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* ========================================================
          2. HERO SECTION (EXACT DESIGN REPLICA)
      ======================================================== */}
      <section
        id="home"
        className="relative overflow-hidden bg-gradient-to-br from-[#f8f6fc] via-[#f2f4fc] to-[#eaf0f9] pt-8 pb-16 sm:pt-12 sm:pb-20 lg:pt-16 lg:pb-24 text-slate-900"
      >
        {/* Floating 3D Pastel Shapes */}
        {/* 1. Soft mint-green 3D triangle between headline and image */}
        <div className="absolute top-[50%] left-[44%] hidden xl:block w-12 h-12 bg-gradient-to-br from-emerald-200 to-teal-300 rounded-2xl rotate-45 shadow-lg shadow-teal-500/20 opacity-80 pointer-events-none transform -translate-x-1/2 -translate-y-1/2" />

        {/* 2. Soft peach/coral 3D triangle near bottom left */}
        <div className="absolute bottom-10 left-[27%] hidden md:block w-14 h-14 bg-gradient-to-tr from-rose-200 to-orange-200 rounded-2xl -rotate-12 shadow-lg shadow-rose-400/20 opacity-70 pointer-events-none" />

        {/* 3. Soft lavender rounded blur glow at bottom */}
        <div className="absolute -bottom-8 right-[14%] hidden md:block w-36 h-36 bg-gradient-to-br from-indigo-200/50 to-purple-200/50 rounded-full blur-2xl pointer-events-none" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">

            {/* HERO LEFT COLUMN */}
            <div className="lg:col-span-7 space-y-6 max-w-2xl">
              <div>
                <span className="text-xl sm:text-3xl lg:text-4xl font-semibold text-slate-700 tracking-tight block">
                  EnglishGate Sri Lanka
                </span>
                <h1 className="text-4xl sm:text-6xl lg:text-7xl xl:text-8xl font-black text-[#2563eb] tracking-tight leading-none my-1 sm:my-2 break-words">
                  Master English
                </h1>
                <span className="text-3xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold text-slate-800 tracking-tight leading-tight block">
                  {instituteConfig.hero.headline}
                </span>
              </div>

              <p className="text-slate-500 text-sm sm:text-base leading-relaxed max-w-md">
                {instituteConfig.hero.subheadline}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 pt-2">
                <Link href="/register" className="w-full sm:w-auto">
                  <button className="w-full sm:w-auto text-center rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white font-semibold px-8 py-3.5 shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-[1.02] active:scale-95 transition-all text-sm sm:text-base cursor-pointer">
                    Apply now
                  </button>
                </Link>
                <a href="#courses" className="w-full sm:w-auto">
                  <button className="w-full sm:w-auto text-center rounded-full border border-indigo-200/90 bg-white/90 hover:bg-white text-slate-700 font-semibold px-8 py-3.5 shadow-xs hover:shadow transition-all text-sm sm:text-base cursor-pointer">
                    Courses
                  </button>
                </a>
              </div>

              {/* Social Media Row at Bottom Left */}
              <div className="pt-6 sm:pt-10 flex items-center gap-2.5">
                <a
                  href="https://instagram.com/englishgate.lk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full border border-indigo-200 text-indigo-400 hover:text-[#2563eb] hover:border-indigo-400 hover:bg-white flex items-center justify-center transition-colors"
                  aria-label="EnglishGate Instagram"
                >
                  <Instagram className="h-4 w-4" />
                </a>
                <a
                  href="https://facebook.com/englishgate.lk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full border border-indigo-200 text-indigo-400 hover:text-[#2563eb] hover:border-indigo-400 hover:bg-white flex items-center justify-center transition-colors"
                  aria-label="EnglishGate Facebook"
                >
                  <Facebook className="h-4 w-4" />
                </a>
                <a
                  href="https://x.com/englishgate_lk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full border border-indigo-200 text-indigo-400 hover:text-[#2563eb] hover:border-indigo-400 hover:bg-white flex items-center justify-center transition-colors"
                  aria-label="EnglishGate X Profile"
                >
                  <Twitter className="h-4 w-4" />
                </a>
                <a
                  href="https://youtube.com/@englishgate_lk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full border border-indigo-200 text-indigo-400 hover:text-[#2563eb] hover:border-indigo-400 hover:bg-white flex items-center justify-center transition-colors"
                  aria-label="EnglishGate YouTube Channel"
                >
                  <Youtube className="h-4 w-4" />
                </a>
                <a
                  href={`https://wa.me/${instituteConfig.contact.whatsApp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full border border-indigo-200 text-indigo-400 hover:text-[#2563eb] hover:border-indigo-400 hover:bg-white flex items-center justify-center transition-colors"
                  aria-label="EnglishGate WhatsApp"
                >
                  <Phone className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {/* HERO RIGHT COLUMN (ORGANIC BLOB MASK & ACCENTS) */}
            <div className="lg:col-span-5 relative flex items-center justify-center lg:justify-end">
              {/* Layered Mint-Green Leaf Shape Behind Blob */}
              <div className="absolute -top-6 -right-2 sm:-top-8 sm:right-4 w-60 h-60 sm:w-72 sm:h-72 lg:w-84 lg:h-84 bg-gradient-to-tr from-[#dcfce7] via-[#ecfdf5] to-[#f0fdf4] rounded-[52px] rotate-[26deg] shadow-lg shadow-emerald-500/10 pointer-events-none z-0" />

              {/* Asymmetrical Organic Blob Container */}
              <div className="relative z-10 w-full max-w-[300px] xs:max-w-[360px] sm:max-w-[430px] lg:max-w-[480px] aspect-[1.12/1] overflow-hidden shadow-2xl shadow-indigo-900/10 bg-white border border-white/60 rounded-[38%_62%_68%_32%/42%_42%_58%_58%]">
                <Image
                  src="/images/hero-student-hd.jpg"
                  alt="Sri Lankan student learning English online via EnglishGate LMS"
                  fill
                  priority
                  sizes="(max-width: 768px) 360px, 480px"
                  className="object-cover object-center transform hover:scale-105 transition-transform duration-700"
                />
              </div>

              {/* Far Right Vertical Dots Slider Indicator */}
              <div className="hidden lg:flex flex-col items-center gap-2 absolute -right-5 xl:-right-9 top-1/2 -translate-y-1/2 z-20">
                <span className="w-1.5 h-6 bg-[#2563eb] rounded-full shadow-xs" />
                <span className="w-1.5 h-1.5 bg-indigo-300 rounded-full" />
                <span className="w-1.5 h-1.5 bg-indigo-300 rounded-full" />
                <span className="w-1.5 h-1.5 bg-indigo-300 rounded-full" />
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Floating Circular Chat Widget at Bottom-Right */}
      <a
        href="#contact"
        className="fixed bottom-6 right-6 z-50 group flex items-center justify-center"
        aria-label="Contact and Live Inquiries"
      >
        <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#5d66e8] to-[#767ef2] text-white flex items-center justify-center shadow-xl shadow-blue-500/30 group-hover:scale-110 active:scale-95 transition-all">
          <MessageCircle className="h-6 w-6 stroke-[2.2]" />
        </div>
      </a>

      {/* Dynamic Statistics Ribbon (Real database metrics only) */}
      <div className="mx-auto max-w-5xl px-4 -mt-7 sm:-mt-9 relative z-20">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-2xl border border-indigo-100 bg-white/95 p-5 backdrop-blur-md shadow-xl shadow-blue-500/5">
          <div className="p-2 text-center">
            <p className="text-2xl sm:text-3xl font-black text-slate-800">
              {instituteInfo ? instituteInfo.activeCourses : '—'}
            </p>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Active Courses</p>
          </div>
          <div className="p-2 text-center border-l border-slate-100">
            <p className="text-2xl sm:text-3xl font-black text-slate-800">
              {instituteInfo ? instituteInfo.activeTeachers : '—'}
            </p>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Lecturers</p>
          </div>
          <div className="p-2 text-center border-t sm:border-t-0 sm:border-l border-slate-100">
            <p className="text-2xl sm:text-3xl font-black text-slate-800">
              {instituteInfo ? instituteInfo.activeStudents : '—'}
            </p>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Students</p>
          </div>
          <div className="p-2 text-center border-t sm:border-t-0 border-l border-slate-100">
            <p className="text-2xl sm:text-3xl font-black text-slate-800">
              {instituteInfo ? instituteInfo.branchesCount : '—'}
            </p>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Learning Centers</p>
          </div>
        </div>
      </div>

      {/* ========================================================
          3. ABOUT THE INSTITUTE
      ======================================================== */}
      <section id="about" className="py-20 sm:py-24 bg-white border-b border-indigo-100/60 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-4 py-1 text-xs font-bold text-[#2563eb] shadow-xs">
              {instituteConfig.about.badge}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              {instituteConfig.about.title}
            </h2>
            <p className="text-slate-500 text-sm sm:text-base leading-relaxed">
              {instituteConfig.about.leadParagraph}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
            {/* Mission & Vision */}
            <div className="space-y-6">
              <div className="rounded-3xl border border-indigo-100/70 p-8 bg-[#f9faff] space-y-3.5 shadow-xs hover:border-indigo-200 hover:shadow-md transition-all">
                <div className="flex items-center gap-2.5 text-[#2563eb] font-bold text-base">
                  <div className="h-9 w-9 rounded-xl bg-indigo-50 flex items-center justify-center border border-indigo-100/60">
                    <Compass className="h-5 w-5" />
                  </div>
                  <h3>Our Mission</h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pl-0.5">
                  {instituteConfig.about.mission}
                </p>
              </div>

              <div className="rounded-3xl border border-indigo-100/70 p-8 bg-[#f9faff] space-y-3.5 shadow-xs hover:border-indigo-200 hover:shadow-md transition-all">
                <div className="flex items-center gap-2.5 text-[#2563eb] font-bold text-base">
                  <div className="h-9 w-9 rounded-xl bg-indigo-50 flex items-center justify-center border border-indigo-100/60">
                    <Award className="h-5 w-5" />
                  </div>
                  <h3>Our Vision</h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pl-0.5">
                  {instituteConfig.about.vision}
                </p>
              </div>
            </div>

            {/* Teaching Approach & Learning Environment */}
            <div className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50/60 via-purple-50/30 to-white p-8 space-y-6 shadow-xs">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-[#2563eb]" />
                Teaching Approach & Student Success
              </h3>

              <div className="space-y-3">
                {instituteConfig.about.teachingApproach.map((point, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
                    <Check className="h-4 w-4 text-[#2563eb] shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-indigo-200/50 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#2563eb]">
                  Modern Learning Environment
                </h4>
                <div className="space-y-2.5">
                  {instituteConfig.about.learningEnvironment.map((point, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2563eb] mt-1.5 shrink-0" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          3.5. MEET OUR EXPERIENCED TEACHERS SECTION
      ======================================================== */}
      <section id="teachers" className="py-20 sm:py-24 bg-white border-b border-indigo-100/60 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-indigo-100/80 pb-6">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-4 py-1 text-xs font-bold text-[#2563eb] shadow-xs">
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Dedicated Faculty</span>
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                Meet Our Experienced Teachers
              </h2>
              <p className="text-slate-500 text-xs sm:text-sm leading-relaxed">
                Learn from dedicated and experienced educators who are committed to helping students achieve their academic goals.
              </p>
            </div>

            <Link href="/teachers" className="shrink-0">
              <Button
                variant="outline"
                className="rounded-full border-blue-200 hover:border-[#2563eb] text-[#2563eb] hover:bg-blue-50 text-xs font-bold px-5 py-2.5 shadow-xs gap-1.5"
              >
                <span>View All Teachers</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>

          {/* Teachers Cards Grid */}
          {isLoadingTeachers ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs animate-pulse space-y-4"
                >
                  <div className="w-full aspect-[4/3] rounded-2xl bg-slate-100" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded-lg" />
                  <div className="h-4 w-1/2 bg-slate-100 rounded-lg" />
                  <div className="h-12 w-full bg-slate-100 rounded-lg" />
                  <div className="h-10 w-full bg-slate-200 rounded-full" />
                </div>
              ))}
            </div>
          ) : teacherError ? (
            <div className="rounded-[2rem] border border-rose-100 bg-rose-50/50 p-8 text-center space-y-3">
              <AlertCircle className="h-8 w-8 text-rose-500 mx-auto" />
              <p className="text-sm font-bold text-slate-800">{teacherError}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.reload()}
                className="rounded-full text-xs font-bold"
              >
                Retry
              </Button>
            </div>
          ) : featuredTeachers.length === 0 ? (
            <div className="rounded-[2rem] border border-slate-200/80 bg-[#f9faff] p-10 text-center space-y-3">
              <GraduationCap className="h-10 w-10 text-blue-500/50 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-800">Teacher Directory Updating</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Our faculty profile showcase is being refreshed. You can view all our active courses or contact admissions.
              </p>
              <Link href="/courses">
                <Button size="sm" className="rounded-full bg-[#2563eb] text-white text-xs font-bold mt-2">
                  Browse Courses
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {featuredTeachers.map((teacher) => (
                <div
                  key={teacher.id}
                  className="rounded-[2rem] border border-slate-200/80 bg-white p-6 shadow-xs hover:shadow-xl hover:border-blue-200/80 transition-all duration-300 flex flex-col justify-between group"
                >
                  <div className="space-y-4">
                    {/* Teacher Photo */}
                    <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 border border-slate-100 flex items-center justify-center">
                      {teacher.profileImage ? (
                        <img
                          src={teacher.profileImage}
                          alt={teacher.name}
                          className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0c2340] to-blue-700 text-white text-3xl font-black tracking-tight">
                          {teacher.name
                            .split(' ')
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((n) => n[0])
                            .join('')
                            .toUpperCase() || 'EG'}
                        </div>
                      )}
                      {teacher.isFeatured && (
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-amber-700 font-extrabold text-[10px] flex items-center gap-1 shadow-sm border border-amber-200/60">
                          <Sparkles className="h-3 w-3 text-amber-500" />
                          Featured Educator
                        </span>
                      )}
                      {teacher.experienceYears > 0 && (
                        <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-white font-bold text-[10px] shadow-sm">
                          {teacher.experienceYears}+ Years Exp
                        </span>
                      )}
                    </div>

                    {/* Teacher Info */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-lg font-black text-slate-900 group-hover:text-[#2563eb] transition-colors leading-snug truncate">
                          {teacher.name}
                        </h3>
                        {teacher.activeCoursesCount > 0 && (
                          <span className="text-[10px] font-extrabold text-blue-700 bg-blue-50 border border-blue-200/60 px-2 py-0.5 rounded-full shrink-0">
                            {teacher.activeCoursesCount} Course{teacher.activeCoursesCount !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>

                      {/* Specialization Badges */}
                      {teacher.specialization && teacher.specialization.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {teacher.specialization.slice(0, 2).map((spec, i) => (
                            <span
                              key={i}
                              className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563eb] text-[11px] font-bold border border-blue-100"
                            >
                              {spec}
                            </span>
                          ))}
                          {teacher.specialization.length > 2 && (
                            <span className="text-[10px] font-bold text-slate-400 self-center">
                              +{teacher.specialization.length - 2} more
                            </span>
                          )}
                        </div>
                      )}

                      {/* Academic Bio (Database only) */}
                      {teacher.bio && (
                        <p className="text-xs sm:text-sm text-slate-500 line-clamp-3 leading-relaxed font-medium pt-1">
                          {teacher.bio}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* View Profile Action */}
                  <div className="pt-5 mt-auto">
                    <Link href={`/teachers/${teacher.slug}`} className="block w-full">
                      <Button className="w-full rounded-full bg-slate-50 hover:bg-[#2563eb] text-slate-700 hover:text-white border border-slate-200/80 hover:border-[#2563eb] text-xs font-bold py-2.5 transition-all flex items-center justify-center gap-1.5 group-hover:bg-[#2563eb] group-hover:text-white shadow-2xs cursor-pointer">
                        <span>View Profile</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ========================================================
          4. FEATURED COURSES SECTION (DYNAMIC FROM API)
      ======================================================== */}
      <section id="courses" className="py-20 sm:py-24 bg-[#f8f6fc]/70 border-b border-indigo-100/60 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 border-b border-indigo-100/80 pb-6">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-4 py-1 text-xs font-bold text-[#2563eb] shadow-xs">
                <span> Official Course Catalog</span>
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                Featured Institute Courses
              </h2>
              <p className="text-slate-500 text-xs sm:text-sm max-w-xl">
                Accredited English language programs, flexible online virtual classes, and on-premise physical batches across Sri Lanka.
              </p>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-64 min-w-[200px]">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search title, code (CRS-...)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9.5 pr-8 h-10 text-xs bg-white border-indigo-200/80 rounded-full focus:border-[#2563eb] focus:ring-1 focus:ring-[#2563eb] shadow-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Delivery Mode Filter Pills */}
              <div className="flex items-center bg-white border border-indigo-200/80 rounded-full p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setSelectedDeliveryMode('ALL')}
                  className={`px-3 py-1 text-xs font-bold rounded-full transition-all ${selectedDeliveryMode === 'ALL'
                    ? 'bg-[#2563eb] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#2563eb]'
                    }`}
                >
                  All Modes
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDeliveryMode('ONLINE')}
                  className={`px-3 py-1 text-xs font-bold rounded-full transition-all flex items-center gap-1 ${selectedDeliveryMode === 'ONLINE'
                    ? 'bg-[#2563eb] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#2563eb]'
                    }`}
                >
                  <Video className="h-3 w-3" />
                  <span>Online</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDeliveryMode('PHYSICAL')}
                  className={`px-3 py-1 text-xs font-bold rounded-full transition-all flex items-center gap-1 ${selectedDeliveryMode === 'PHYSICAL'
                    ? 'bg-[#2563eb] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#2563eb]'
                    }`}
                >
                  <Building className="h-3 w-3" />
                  <span>Physical</span>
                </button>
              </div>

              {categories.length > 1 && (
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="h-10 rounded-full border border-indigo-200/80 bg-white px-4 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#2563eb] shadow-xs"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'ALL' ? 'All Categories' : cat}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Results Summary Counter */}
          {!isLoadingCourses && !courseError && courses.length > 0 && (
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                Showing <strong className="text-slate-800">{filteredCourses.length}</strong> of{' '}
                <strong className="text-slate-800">{courses.length}</strong> active courses registered in database
              </span>
              {(searchQuery || selectedDeliveryMode !== 'ALL' || selectedCategory !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedDeliveryMode('ALL');
                    setSelectedCategory('ALL');
                  }}
                  className="text-[#2563eb] hover:underline font-semibold"
                >
                  Reset filters
                </button>
              )}
            </div>
          )}

          {/* Course Grid State Handling */}
          {isLoadingCourses ? (
            <LoadingScreen
              message="Retrieving active courses from educational database..."
              fullScreen={false}
              className="py-14"
            />
          ) : courseError ? (
            <div className="rounded-3xl border border-red-200 bg-red-50/70 p-10 text-center space-y-3">
              <AlertCircle className="h-8 w-8 mx-auto text-red-600" />
              <p className="text-sm font-bold text-red-900">{courseError}</p>
              <Button size="sm" variant="outline" onClick={() => window.location.reload()} className="text-xs rounded-full">
                Retry Connection
              </Button>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="rounded-3xl border border-indigo-100 bg-white p-14 text-center space-y-4 shadow-xs">
              <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-400 flex items-center justify-center mx-auto">
                <BookOpen className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  {courses.length === 0 ? 'No Active Courses Found' : 'No Matching Courses Found'}
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  {courses.length === 0
                    ? 'There are currently no active public courses in the database. Please check back shortly or contact our admissions office.'
                    : 'No courses match your active filter criteria. Try clearing search filters to see all available programs.'}
                </p>
              </div>
              <div>
                {courses.length > 0 ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedDeliveryMode('ALL');
                      setSelectedCategory('ALL');
                    }}
                    className="text-xs rounded-full border-indigo-200 text-slate-700 hover:bg-indigo-50"
                  >
                    Clear Filter
                  </Button>
                ) : (
                  <a href="#contact">
                    <Button size="sm" className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-full px-5">
                      Contact Admissions
                    </Button>
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map((c, idx) => (
                <Card
                  key={c.id || (c as any)._id || c.code || `crs-${idx}`}
                  className="flex flex-col justify-between border-indigo-100/80 hover:border-indigo-300 hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-300 overflow-hidden bg-white rounded-3xl group"
                >
                  {/* Top Thumbnail / Banner */}
                  <div>
                    {c.thumbnailUrl ? (
                      <div className="aspect-[16/9] w-full bg-slate-100 overflow-hidden border-b border-indigo-50 relative">
                        <img
                          src={c.thumbnailUrl}
                          alt={c.title}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute top-3 right-3">
                          <span
                            className={`text-[10px] font-bold shadow-xs px-3 py-1 rounded-full flex items-center gap-1 ${c.deliveryMode === 'ONLINE' ? 'bg-emerald-600 text-white' : 'bg-[#2563eb] text-white'
                              }`}
                          >
                            {c.deliveryMode === 'ONLINE' ? (
                              <>
                                <Video className="h-3 w-3" />
                                <span>Online Virtual</span>
                              </>
                            ) : (
                              <>
                                <Building className="h-3 w-3" />
                                <span>Physical Classroom</span>
                              </>
                            )}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="aspect-[16/9] w-full bg-gradient-to-br from-[#2563eb] via-[#3b82f6] to-[#60a5fa] p-5 flex flex-col justify-between text-white relative overflow-hidden border-b border-indigo-100">
                        <div className="flex items-center justify-between relative z-10">
                          <span className="font-mono text-xs font-bold bg-white/20 px-3 py-0.5 rounded-full backdrop-blur-xs">
                            {c.code}
                          </span>
                          <span
                            className={`text-[10px] font-bold shadow-xs px-3 py-1 rounded-full flex items-center gap-1 ${c.deliveryMode === 'ONLINE' ? 'bg-emerald-500/90 text-white' : 'bg-white/25 text-white'
                              }`}
                          >
                            {c.deliveryMode === 'ONLINE' ? (
                              <>
                                <Video className="h-3 w-3" />
                                <span>Online Virtual</span>
                              </>
                            ) : (
                              <>
                                <Building className="h-3 w-3" />
                                <span>Physical Classroom</span>
                              </>
                            )}
                          </span>
                        </div>
                        <div className="relative z-10 flex items-center gap-3">
                          <div className="h-10 w-10 rounded-2xl bg-white/20 flex items-center justify-center text-white border border-white/30 shrink-0">
                            <GraduationCap className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-extrabold text-sm text-white line-clamp-1 leading-snug">{c.title}</p>
                            <p className="text-[10px] text-indigo-100">EnglishGate Institute</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <CardHeader className="space-y-2.5 pb-4">
                      {c.thumbnailUrl && (
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-bold text-[#2563eb] bg-indigo-50 px-3 py-0.5 rounded-full border border-indigo-200/60">
                            {c.code}
                          </span>
                        </div>
                      )}

                      <CardTitle className="text-lg font-bold text-slate-900 group-hover:text-[#2563eb] transition-colors leading-snug line-clamp-2">
                        {c.title}
                      </CardTitle>

                      <CardDescription className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {c.description}
                      </CardDescription>

                      {/* Course Schedule or Duration if available in DB */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-slate-600 font-medium">
                        {(c.classDate || c.classTime) && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563eb] font-semibold text-[11px]">
                            <Calendar className="h-3 w-3" />
                            <span>
                              {c.classDate ? `${c.classDate} ` : ''}
                              {c.classTime || ''}
                            </span>
                          </span>
                        )}
                        {(c.duration || c.durationWeeks) && (
                          <span className="inline-flex items-center gap-1 text-slate-500 text-[11px]">
                            <Clock className="h-3 w-3 text-slate-400" />
                            <span>{c.duration || `${c.durationWeeks} Weeks`}</span>
                          </span>
                        )}
                      </div>

                      {/* Assigned Lecturer if present in DB */}
                      {c.assignedTeacher && (
                        <div className="flex items-center gap-2 pt-2 border-t border-indigo-50 text-xs text-slate-600">
                          <div className="h-6 w-6 rounded-full bg-blue-100 text-[#2563eb] flex items-center justify-center font-bold text-[10px] overflow-hidden shrink-0">
                            {c.assignedTeacher.profileImage ? (
                              <img src={c.assignedTeacher.profileImage} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <UserIcon className="h-3.5 w-3.5" />
                            )}
                          </div>
                          <span className="font-medium truncate text-xs">
                            Lecturer: {c.assignedTeacher.firstName} {c.assignedTeacher.lastName}
                          </span>
                        </div>
                      )}
                    </CardHeader>
                  </div>

                  {/* Card Bottom: Fee and CTA */}
                  <CardContent className="space-y-3 pt-3 border-t border-indigo-50 bg-[#fafbff] p-5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Monthly Tuition:</span>
                      <span className="text-lg font-black text-slate-900">
                        {formatLKR(c.feeLKR || 0)}
                      </span>
                    </div>

                    <Link href={`/courses/${c.id}`} className="block">
                      <Button
                        size="sm"
                        className="w-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold gap-1.5 shadow-md shadow-blue-500/20 hover:shadow-blue-500/30 rounded-full h-10 transition-all"
                      >
                        <span>View Syllabus & Details</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {courses.length > 0 && (
            <div className="text-center pt-4">
              <Link href="/courses">
                <Button variant="outline" size="lg" className="border-indigo-200/90 hover:bg-indigo-50/50 text-slate-700 text-xs font-bold gap-2 rounded-full px-8 shadow-xs">
                  <span>Explore All Academic Courses ({courses.length})</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          )}
        </div>
      </section >

      {/* ========================================================
          5. WHY CHOOSE US SECTION (GENUINE LMS CAPABILITIES)
      ======================================================== */}
      < section id="why-choose-us" className="py-20 sm:py-24 bg-white border-b border-indigo-100/60 scroll-mt-20" >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-4 py-1 text-xs font-bold text-[#2563eb] shadow-xs">
              Institute Strengths
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Why Choose EnglishGate
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm">
              Purpose-built technology and pedagogical standards designed specifically for Sri Lankan students.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-blue-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#2563eb] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Experienced Teachers</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Senior certified language educators assigned to structured syllabus modules with individualized mentoring.
              </p>
            </div>

            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-blue-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#2563eb] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <Video className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Interactive Zoom Classes</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Direct Zoom REST API server integration ensuring live two-way classroom sessions with automated passcodes.
              </p>
            </div>

            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-blue-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#2563eb] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Structured PDF Materials</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Digital lesson handouts and study kits streamed securely in-browser with binary signature protection.
              </p>
            </div>

            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-blue-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#2563eb] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Secure Student Portal</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Every student receives a unique registration code (STU-26xxxx) with strict Role-Based Access Control.
              </p>
            </div>

            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-blue-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#2563eb] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <Building className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Physical Campus Network</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Modern multimedia campuses located in Colombo 03, Kandy, and Gampaha for face-to-face coaching.
              </p>
            </div>

            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-blue-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#2563eb] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <CreditCard className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">LKR Monthly Subscriptions</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Predictable monthly tuition cycles with counter cash payments or bank deposit slips.
              </p>
            </div>

            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-blue-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#2563eb] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <Clock className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Cloud Recorded Lectures</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Re-watch published class recordings directly within the LMS anytime revision or make-up study is required.
              </p>
            </div>

            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-blue-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#2563eb] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Student Progress Support</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Branch center managers and instructors provide dedicated academic counseling and timetable guidance.
              </p>
            </div>
          </div>
        </div>
      </section >

      {/* ========================================================
          6. HOW IT WORKS SECTION (STUDENT JOURNEY)
      ======================================================== */}
      <section id="how-it-works" className="py-20 sm:py-24 bg-[#f8f6fc]/70 border-b border-indigo-100/60 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-4 py-1 text-xs font-bold text-[#2563eb] shadow-xs">
              Simple 4-Step Process
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              How EnglishGate Works
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm">
              From online registration to interactive live Zoom classes in 4 structured steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
            {/* Step 1 */}
            <div className="rounded-3xl border border-indigo-100/70 p-7 space-y-3 bg-white shadow-xs hover:border-indigo-300 hover:shadow-lg transition-all">
              <span className="text-3xl font-black text-[#2563eb] font-mono">01</span>
              <h3 className="text-base font-bold text-slate-900">Register Account</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Complete the public student registration form and receive your unique Student ID (STU-26xxxx).
              </p>
            </div>

            {/* Step 2 */}
            <div className="rounded-3xl border border-indigo-100/70 p-7 space-y-3 bg-white shadow-xs hover:border-indigo-300 hover:shadow-lg transition-all">
              <span className="text-3xl font-black text-[#2563eb] font-mono">02</span>
              <h3 className="text-base font-bold text-slate-900">Explore Courses</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Browse our active course catalog, review syllabus outlines, and choose your preferred study schedule.
              </p>
            </div>

            {/* Step 3 */}
            <div className="rounded-3xl border border-indigo-100/70 p-7 space-y-3 bg-white shadow-xs hover:border-indigo-300 hover:shadow-lg transition-all">
              <span className="text-3xl font-black text-[#2563eb] font-mono">03</span>
              <h3 className="text-base font-bold text-slate-900">Enroll & Subscribe</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Request batch enrollment and settle your monthly tuition via branch counter cash or bank deposit slip.
              </p>
            </div>

            {/* Step 4 */}
            <div className="rounded-3xl border border-indigo-300/80 p-7 space-y-3 bg-gradient-to-br from-indigo-50/80 to-purple-50/50 shadow-md shadow-blue-500/5">
              <span className="text-3xl font-black text-[#2563eb] font-mono">04</span>
              <h3 className="text-base font-bold text-slate-900">Start Learning</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Log into your student hub to access live Zoom lectures, download lesson PDFs, and review recordings.
              </p>
            </div>
          </div>
        </div>
      </section >

      {/* ========================================================
          7. CONTACT & INQUIRY SECTION (CONFIGURABLE & VALIDATED)
      ======================================================== */}
      <section id="contact" className="py-20 sm:py-24 bg-white border-b border-indigo-100/60 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-4 py-1 text-xs font-bold text-[#2563eb] shadow-xs">
              Get in Touch
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Contact & Inquiries
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm">
              Have questions regarding course schedules, admission requirements, or tuition fees? Our admissions counselors are ready to help.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Left: Configurable Contact Information */}
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-3xl border border-indigo-100/80 p-8 space-y-6 bg-[#f9faff]">
                <h3 className="text-lg font-bold text-slate-900">Institute Admissions Desk</h3>

                <div className="space-y-4 text-xs sm:text-sm text-slate-600">
                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-[#2563eb] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900">Headquarters</p>
                      <p className="text-xs text-slate-500 mt-0.5">{instituteConfig.contact.headquartersAddress}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="h-5 w-5 text-[#2563eb] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900">General Hotline</p>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono">{instituteConfig.contact.generalPhone}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MessageCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900">WhatsApp Student Help</p>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono">{instituteConfig.contact.whatsApp}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Mail className="h-5 w-5 text-[#2563eb] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900">Admissions Support</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Submit an inquiry via the form or{' '}
                        <button
                          type="button"
                          onClick={() => {
                            const [user, domain] = instituteConfig.contact.admissionsEmail.trim().split('@');
                            if (user && domain) {
                              window.location.href = `mailto:${user}@${domain}`;
                            }
                          }}
                          className="text-[#2563eb] font-semibold underline hover:text-[#1d4ed8]"
                        >
                          email our admissions desk
                        </button>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 text-[#2563eb] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900">Operating Hours</p>
                      <p className="text-xs text-slate-500 mt-0.5">{instituteConfig.contact.businessHours}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Social Media Links */}
              <div className="p-6 rounded-3xl border border-indigo-100/80 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs font-bold text-slate-700">Connect with EnglishGate:</span>
                <div className="flex items-center gap-2">
                  {instituteConfig.contact.socialLinks.map((s) => (
                    <a
                      key={s.platform}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 rounded-full text-[11px] font-semibold text-[#2563eb] bg-indigo-50 hover:bg-[#2563eb] hover:text-white transition-colors"
                    >
                      {s.platform}
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Validated Inquiry Submission Form */}
            <div className="lg:col-span-7">
              <Card className="border-indigo-100/80 shadow-xl shadow-blue-500/5 rounded-3xl p-2 sm:p-4 bg-white">
                <CardHeader className="space-y-1">
                  <CardTitle className="text-xl font-bold">Send An Inquiry</CardTitle>
                  <CardDescription className="text-xs">
                    Submit your query and our academic admissions officer will reach out via email or telephone.
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    {formSuccess && (
                      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-medium text-emerald-800 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>{formSuccess}</span>
                      </div>
                    )}

                    {formError && (
                      <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-xs font-medium text-red-800 flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                        <span>{formError}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Full Name *</label>
                        <Input
                          placeholder="e.g. Kasun Fernando"
                          value={formData.fullName}
                          onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                          required
                          className="h-10 text-xs rounded-xl border-indigo-200/80 focus:border-[#2563eb]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Email Address *</label>
                        <Input
                          type="email"
                          placeholder="kasun@example.com"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          required
                          className="h-10 text-xs rounded-xl border-indigo-200/80 focus:border-[#2563eb]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Phone Number *</label>
                        <Input
                          placeholder="+94 77 123 4567"
                          value={formData.phoneNumber}
                          onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                          required
                          className="h-10 text-xs rounded-xl border-indigo-200/80 focus:border-[#2563eb]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Subject / Program of Interest</label>
                        <Input
                          placeholder="e.g. Spoken English Weekend Batch"
                          value={formData.subject}
                          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                          className="h-10 text-xs rounded-xl border-indigo-200/80 focus:border-[#2563eb]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">Your Message *</label>
                      <textarea
                        rows={4}
                        placeholder="Please describe your question or inquiry..."
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        required
                        className="w-full rounded-xl border border-indigo-200/80 bg-white p-3 text-xs text-slate-900 focus:border-[#2563eb] focus:outline-none"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={formSubmitting}
                      className="w-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold gap-2 h-11 rounded-full shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-[1.01] active:scale-95 transition-all"
                    >
                      <Send className="h-4 w-4" />
                      <span>{formSubmitting ? 'Sending Inquiry...' : 'Submit Inquiry'}</span>
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section >

      {/* ========================================================
          12. PROFESSIONAL FOOTER (CLASS MATE / ENGLISH GATE STYLE)
      ======================================================== */}
      < footer className="border-t border-indigo-950 bg-[#13152d] text-slate-300 pt-16 pb-12" >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
            {/* Column 1: Brand & Description */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-3 text-white">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1 border border-slate-700 shadow-sm overflow-hidden shrink-0">
                  <Image src="/images/logo.png" alt="EnglishGate Logo" width={36} height={36} className="h-full w-full object-contain" priority />
                </div>
                <div>
                  <span className="font-black text-lg tracking-tight block text-white">
                    {instituteConfig.brand.name}
                  </span>
                  <span className="text-[10px] text-[#3b82f6] font-bold tracking-wider uppercase block">
                    {instituteConfig.brand.tagline}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                Leading hybrid English language learning management system in Sri Lanka combining air-conditioned physical classroom teaching with virtual live Zoom sessions and cloud recording archives.
              </p>

              <div className="pt-2 text-xs text-slate-500">
                <p>Registered in Sri Lanka: {instituteConfig.brand.legalName}</p>
                <p className="mt-0.5">Operating under Asia/Colombo Timezone</p>
              </div>
            </div>

            {/* Column 2: Navigation Links */}
            <div className="space-y-3 text-xs">
              <h4 className="font-bold text-white uppercase tracking-wider text-[11px]">Quick Navigation</h4>
              <ul className="space-y-2 text-slate-400">
                <li><a href="#home" className="hover:text-[#848bf9] transition-colors">Home</a></li>
                <li><a href="#about" className="hover:text-[#848bf9] transition-colors">About Us</a></li>
                <li><a href="#courses" className="hover:text-[#848bf9] transition-colors">Featured Courses</a></li>
                <li><a href="#why-choose-us" className="hover:text-[#848bf9] transition-colors">Why Choose Us</a></li>
                <li><a href="#how-it-works" className="hover:text-[#848bf9] transition-colors">How It Works</a></li>
                <li><a href="#contact" className="hover:text-[#848bf9] transition-colors">Contact Inquiries</a></li>
              </ul>
            </div>

            {/* Column 3: Institute Portals */}
            <div className="space-y-3 text-xs">
              <h4 className="font-bold text-white uppercase tracking-wider text-[11px]">Institute Portals</h4>
              <ul className="space-y-2 text-slate-400">
                <li><Link href="/login" className="hover:text-[#848bf9] transition-colors">Student Login</Link></li>
                <li><Link href="/register" className="hover:text-[#848bf9] transition-colors">Student Registration</Link></li>
                <li><Link href="/teacher/dashboard" className="hover:text-[#848bf9] transition-colors">Teacher Faculty Studio</Link></li>
                <li><Link href="/center-manager/dashboard" className="hover:text-[#848bf9] transition-colors">Center Manager Ops</Link></li>
                <li><Link href="/admin/dashboard" className="hover:text-[#848bf9] transition-colors">Institutional Admin</Link></li>
              </ul>
            </div>

            {/* Column 4: Legal & Policies */}
            <div className="space-y-3 text-xs">
              <h4 className="font-bold text-white uppercase tracking-wider text-[11px]">Policies & Legal</h4>
              <ul className="space-y-2 text-slate-400">
                <li><Link href="/privacy" className="hover:text-[#848bf9] transition-colors">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-[#848bf9] transition-colors">Terms and Conditions</Link></li>
                <li><span className="text-slate-500">Student Code of Conduct</span></li>
                <li><span className="text-slate-500">Refund & Subscription Rules</span></li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright Bar */}
          <div className="border-t border-indigo-950/80 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <p>&copy; {new Date().getFullYear()} {instituteConfig.brand.legalName}. All rights reserved.</p>
            <div className="flex items-center gap-3">
              <span>Sri Lanka Standard Time (UTC+05:30)</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Interactive Welcome Announcement Popup */}
      <WelcomePopupModal />
    </div>
  );
}
