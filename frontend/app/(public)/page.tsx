'use client';

import React, { useState, useEffect } from 'react';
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
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { formatLKR } from '@/lib/currency';
import { publicApi, PublicInstituteInfo } from '@/services/public';
import { authApi } from '@/services/auth';
import { Course, User } from '@/types';
import { instituteConfig } from '@/config/institute.config';

export default function ProfessionalPublicLandingPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [instituteInfo, setInstituteInfo] = useState<PublicInstituteInfo | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);
  const [courseError, setCourseError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Course Filter & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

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
      setIsLoadingCourses(true);
      setCourseError(null);
      try {
        const [coursesRes, infoRes, userRes] = await Promise.allSettled([
          publicApi.getCourses({ limit: 6 }),
          publicApi.getInstituteInfo(),
          authApi.getMe(),
        ]);

        if (coursesRes.status === 'fulfilled' && coursesRes.value.data) {
          setCourses(coursesRes.value.data || []);
        } else if (coursesRes.status === 'rejected') {
          setCourseError('Unable to load active courses at the moment. Please check back shortly.');
        }

        if (infoRes.status === 'fulfilled' && infoRes.value.data) {
          setInstituteInfo(infoRes.value.data);
        }

        if (userRes.status === 'fulfilled' && userRes.value?.data) {
          setCurrentUser(userRes.value.data);
        }
      } catch {
        setCourseError('Failed to communicate with educational database.');
      } finally {
        setIsLoadingCourses(false);
      }
    }

    loadData();
  }, []);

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

  const categories = ['ALL', ...Array.from(new Set(courses.map((c) => c.category).filter(Boolean)))];

  const filteredCourses = courses.filter((c) => {
    const matchesCategory = selectedCategory === 'ALL' || c.category === selectedCategory;
    const matchesSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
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
    <div className="min-h-screen bg-white font-sans text-slate-900 scroll-smooth selection:bg-[#5c65e8] selection:text-white overflow-x-clip">
      {/* ========================================================
          1. HEADER AND RESPONSIVE NAVIGATION
      ======================================================== */}
      <header className="sticky top-0 z-50 border-b border-indigo-100/60 bg-[#f8f6fc]/90 backdrop-blur-md transition-all">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand Logo & Name */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1 border border-indigo-100 shadow-sm shadow-indigo-500/10 group-hover:scale-105 transition-transform overflow-hidden shrink-0">
              <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
            </div>
            <div className="leading-tight max-w-[190px] xs:max-w-[240px] sm:max-w-none">
              <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 block leading-tight truncate sm:whitespace-normal">
                {instituteConfig.brand.name}
              </span>
              <span className="block text-[10px] font-bold tracking-wider uppercase text-[#5c65e8]">
                Institute Sri Lanka
              </span>
            </div>
          </Link>

          {/* Desktop Capsule Navigation Bar */}
          <div className="hidden lg:flex items-center bg-gradient-to-r from-[#5f68eb] via-[#717af4] to-[#7f88f8] text-white rounded-full pl-7 pr-2 py-1.5 shadow-lg shadow-indigo-500/20 gap-6">
            <nav className="flex items-center gap-6 text-xs font-semibold tracking-wide">
              <a
                href="#home"
                onClick={() => setActiveNav('home')}
                className="relative text-white font-bold hover:text-white transition-colors"
              >
                Home
                {activeNav === 'home' && (
                  <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-white rounded-full" />
                )}
              </a>
              <a
                href="#about"
                onClick={() => setActiveNav('about')}
                className="text-white/90 hover:text-white transition-colors"
              >
                About
              </a>
              <a
                href="#courses"
                onClick={() => setActiveNav('courses')}
                className="text-white/90 hover:text-white transition-colors"
              >
                Courses
              </a>
              <a
                href="#why-choose-us"
                onClick={() => setActiveNav('why-choose-us')}
                className="text-white/90 hover:text-white transition-colors hidden xl:inline-block"
              >
                Why Us
              </a>
              <a
                href="#hybrid-learning"
                onClick={() => setActiveNav('timing')}
                className="text-white/90 hover:text-white transition-colors"
              >
                Online
              </a>
              <a
                href="#campuses"
                onClick={() => setActiveNav('campuses')}
                className="text-white/90 hover:text-white transition-colors"
              >
                Campuses
              </a>
              <a
                href="#contact"
                onClick={() => setActiveNav('contact')}
                className="text-white/90 hover:text-white transition-colors"
              >
                Contact
              </a>
            </nav>

            {/* Pill Search Input inside Capsule */}
            <div className="flex items-center bg-white rounded-full pl-3.5 pr-2 py-1 shadow-inner">
              <input
                type="text"
                placeholder="Search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const el = document.getElementById('courses');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="w-20 xl:w-28 bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400 font-medium"
              />
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('courses');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-slate-400 hover:text-[#5c65e8] transition-colors p-0.5"
                aria-label="Search courses"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Right Header CTAs & Login Access */}
          <div className="hidden sm:flex items-center gap-2.5">
            {currentUser ? (
              <Link href={getDashboardHref(currentUser.role)}>
                <Button size="sm" className="bg-[#5c65e8] hover:bg-[#4b54dc] text-white text-xs font-bold rounded-full px-4 h-9 shadow-sm gap-1.5">
                  <span>Dashboard ({currentUser.firstName})</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="text-xs font-bold text-slate-700 hover:text-[#5c65e8] hover:bg-white/80 rounded-full px-4 h-9">
                    Login
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" className="bg-[#5c65e8] hover:bg-[#4b54dc] text-white text-xs font-bold rounded-full px-5 h-9 shadow-md shadow-indigo-500/25">
                    Register
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Slide-down Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-indigo-100 bg-[#f8f6fc] px-5 pt-3 pb-6 space-y-4 shadow-xl">
            <div className="flex items-center bg-white rounded-full px-4 py-2 border border-indigo-100 shadow-xs">
              <Search className="h-4 w-4 text-slate-400 mr-2" />
              <input
                type="text"
                placeholder="Search active courses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setMobileMenuOpen(false);
                    const el = document.getElementById('courses');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="w-full bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400"
              />
            </div>

            <nav className="flex flex-col space-y-2 text-sm font-semibold text-slate-700">
              <a
                href="#home"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-indigo-50 hover:text-[#5c65e8]"
              >
                Home
              </a>
              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-indigo-50 hover:text-[#5c65e8]"
              >
                About Us
              </a>
              <a
                href="#courses"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-indigo-50 hover:text-[#5c65e8]"
              >
                Available Courses
              </a>
              <a
                href="#why-choose-us"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-indigo-50 hover:text-[#5c65e8]"
              >
                Why Choose Us
              </a>
              <a
                href="#hybrid-learning"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-indigo-50 hover:text-[#5c65e8]"
              >
                Online Learning
              </a>
              <a
                href="#campuses"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-indigo-50 hover:text-[#5c65e8]"
              >
                Physical Campuses
              </a>
              <a
                href="#contact"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-indigo-50 hover:text-[#5c65e8]"
              >
                Contact
              </a>
            </nav>

            <div className="pt-3 border-t border-indigo-100/80 flex flex-col gap-2">
              {currentUser ? (
                <Link href={getDashboardHref(currentUser.role)} onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full bg-[#5c65e8] text-white text-xs font-bold rounded-full h-10">
                    Go to Dashboard ({currentUser.firstName})
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" className="w-full text-xs font-bold rounded-full h-10 border-indigo-200">
                      Student Login
                    </Button>
                  </Link>
                  <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full bg-[#5c65e8] text-white text-xs font-bold rounded-full h-10 shadow-sm">
                      Register Now
                    </Button>
                  </Link>
                </>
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
                  Lets
                </span>
                <h1 className="text-4xl sm:text-6xl lg:text-7xl xl:text-8xl font-black text-[#5c65e8] tracking-tight leading-none my-1 sm:my-2 break-words">
                  E-learning
                </h1>
                <span className="text-3xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold text-slate-800 tracking-tight leading-tight block">
                  at your home
                </span>
              </div>

              <p className="text-slate-500 text-sm sm:text-base leading-relaxed max-w-md">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 pt-2">
                <Link href="/register" className="w-full sm:w-auto">
                  <button className="w-full sm:w-auto text-center rounded-full bg-gradient-to-r from-[#5f68eb] to-[#7c84f6] text-white font-semibold px-8 py-3.5 shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.02] active:scale-95 transition-all text-sm sm:text-base cursor-pointer">
                    Apply now
                  </button>
                </Link>
                <a href="#about" className="w-full sm:w-auto">
                  <button className="w-full sm:w-auto text-center rounded-full border border-indigo-200/90 bg-white/90 hover:bg-white text-slate-700 font-semibold px-8 py-3.5 shadow-xs hover:shadow transition-all text-sm sm:text-base cursor-pointer">
                    Read More
                  </button>
                </a>
              </div>

              {/* Social Media Row at Bottom Left */}
              <div className="pt-6 sm:pt-10 flex items-center gap-2.5">
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noreferrer"
                  className="w-8 h-8 rounded-full border border-indigo-200 text-indigo-400 hover:text-[#5c65e8] hover:border-indigo-400 hover:bg-white flex items-center justify-center transition-colors"
                  aria-label="Instagram"
                >
                  <Instagram className="h-4 w-4" />
                </a>
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noreferrer"
                  className="w-8 h-8 rounded-full border border-indigo-200 text-indigo-400 hover:text-[#5c65e8] hover:border-indigo-400 hover:bg-white flex items-center justify-center transition-colors"
                  aria-label="Facebook"
                >
                  <Facebook className="h-4 w-4" />
                </a>
                <a
                  href="https://twitter.com"
                  target="_blank"
                  rel="noreferrer"
                  className="w-8 h-8 rounded-full border border-indigo-200 text-indigo-400 hover:text-[#5c65e8] hover:border-indigo-400 hover:bg-white flex items-center justify-center transition-colors"
                  aria-label="Twitter"
                >
                  <Twitter className="h-4 w-4" />
                </a>
                <a
                  href="https://wa.me/94770000000"
                  target="_blank"
                  rel="noreferrer"
                  className="w-8 h-8 rounded-full border border-indigo-200 text-indigo-400 hover:text-[#5c65e8] hover:border-indigo-400 hover:bg-white flex items-center justify-center transition-colors"
                  aria-label="WhatsApp"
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
              <div
                className="relative z-10 w-full max-w-[300px] xs:max-w-[360px] sm:max-w-[430px] lg:max-w-[480px] aspect-[1.12/1] overflow-hidden shadow-2xl shadow-indigo-900/10 bg-white border border-white/60"
                style={{ borderRadius: '38% 62% 68% 32% / 42% 42% 58% 58%' }}
              >
                <img
                  src="/images/hero-student-hd.jpg"
                  alt="Student e-learning with headphones at home"
                  className="w-full h-full object-cover object-center transform hover:scale-105 transition-transform duration-700"
                />
              </div>

              {/* Far Right Vertical Dots Slider Indicator */}
              <div className="hidden lg:flex flex-col items-center gap-2 absolute -right-5 xl:-right-9 top-1/2 -translate-y-1/2 z-20">
                <span className="w-1.5 h-6 bg-[#5c65e8] rounded-full shadow-xs" />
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
        <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#5d66e8] to-[#767ef2] text-white flex items-center justify-center shadow-xl shadow-indigo-500/30 group-hover:scale-110 active:scale-95 transition-all">
          <MessageCircle className="h-6 w-6 stroke-[2.2]" />
        </div>
      </a>

      {/* Dynamic Statistics Ribbon (Transitional card connecting Hero to About) */}
      <div className="mx-auto max-w-5xl px-4 -mt-7 sm:-mt-9 relative z-20">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-2xl border border-indigo-100 bg-white/95 p-5 backdrop-blur-md shadow-xl shadow-indigo-500/5">
          <div className="p-2 text-center">
            <p className="text-2xl sm:text-3xl font-black text-slate-800">
              {instituteInfo ? instituteInfo.activeCourses : courses.length > 0 ? courses.length : 'Active'}
            </p>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Active Courses</p>
          </div>
          <div className="p-2 text-center border-l border-slate-100">
            <p className="text-2xl sm:text-3xl font-black text-slate-800">
              {instituteInfo ? instituteInfo.activeTeachers : 'Dedicated'}
            </p>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Expert Teachers</p>
          </div>
          <div className="p-2 text-center border-t sm:border-t-0 sm:border-l border-slate-100">
            <p className="text-2xl sm:text-3xl font-black text-slate-800">3</p>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Branch Campuses</p>
          </div>
          <div className="p-2 text-center border-t sm:border-t-0 border-l border-slate-100">
            <p className="text-2xl sm:text-3xl font-black text-slate-800">LKR</p>
            <p className="text-xs text-slate-500 font-medium mt-0.5">Monthly Cycle</p>
          </div>
        </div>
      </div>

      {/* ========================================================
          3. ABOUT THE INSTITUTE
      ======================================================== */}
      <section id="about" className="py-20 sm:py-24 bg-white border-b border-indigo-100/60 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-4 py-1 text-xs font-bold text-[#5c65e8] shadow-xs">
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
                <div className="flex items-center gap-2.5 text-[#5c65e8] font-bold text-base">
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
                <div className="flex items-center gap-2.5 text-[#5c65e8] font-bold text-base">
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
                <CheckCircle2 className="h-5 w-5 text-[#5c65e8]" />
                Teaching Approach & Student Success
              </h3>

              <div className="space-y-3">
                {instituteConfig.about.teachingApproach.map((point, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
                    <Check className="h-4 w-4 text-[#5c65e8] shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-indigo-200/50 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#5c65e8]">
                  Modern Learning Environment
                </h4>
                <div className="space-y-2.5">
                  {instituteConfig.about.learningEnvironment.map((point, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#5c65e8] mt-1.5 shrink-0" />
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
          4. FEATURED COURSES SECTION (DYNAMIC FROM API)
      ======================================================== */}
      <section id="courses" className="py-20 sm:py-24 bg-[#f8f6fc]/70 border-b border-indigo-100/60 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 border-b border-indigo-100/80 pb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-4 py-1 text-xs font-bold text-[#5c65e8] mb-2 shadow-xs">
                Course Catalog
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                Featured Active Courses
              </h2>
              <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-xl">
                Browse official English programs with transparent tuition fees formatted in Sri Lankan Rupees (LKR).
              </p>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search course title or code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9.5 h-10 text-xs bg-white border-indigo-200/80 rounded-full focus:border-[#5c65e8] focus:ring-1 focus:ring-[#5c65e8] shadow-xs"
                />
              </div>

              {categories.length > 1 && (
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="h-10 w-full sm:w-auto rounded-full border border-indigo-200/80 bg-white px-4 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#5c65e8] shadow-xs"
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

          {/* Course Grid State Handling */}
          {isLoadingCourses ? (
            <div className="py-20 text-center space-y-3">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-3 border-[#5c65e8] border-t-transparent"></div>
              <p className="text-xs font-medium text-slate-500">Retrieving active courses from educational database...</p>
            </div>
          ) : courseError ? (
            <div className="rounded-3xl border border-red-200 bg-red-50/70 p-10 text-center space-y-3">
              <AlertCircle className="h-8 w-8 mx-auto text-red-600" />
              <p className="text-sm font-bold text-red-900">{courseError}</p>
              <Button size="sm" variant="outline" onClick={() => window.location.reload()} className="text-xs rounded-full">
                Retry Connection
              </Button>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="rounded-3xl border border-indigo-100 bg-white p-14 text-center space-y-3 shadow-xs">
              <BookOpen className="h-10 w-10 mx-auto text-indigo-300" />
              <h3 className="text-base font-bold text-slate-900">No Active Courses Found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No active courses match your current search criteria. You can register online to be notified when enrollment opens for the next batch.
              </p>
              <div className="pt-2">
                <Link href="/register">
                  <Button size="sm" className="bg-[#5c65e8] hover:bg-[#4c55dc] text-white text-xs font-bold rounded-full px-5">
                    Register for Next Batch
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map((c, idx) => (
                <Card
                  key={c.id || (c as any)._id || c.code || `crs-${idx}`}
                  className="flex flex-col justify-between border-indigo-100/80 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/10 transition-all duration-300 overflow-hidden bg-white rounded-3xl"
                >
                  <CardHeader className="space-y-2.5 pb-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold text-[#5c65e8] bg-indigo-50 px-3 py-0.5 rounded-full border border-indigo-200/60">
                        {c.code}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60">
                        {c.level || 'ALL LEVELS'}
                      </span>
                    </div>

                    <CardTitle className="text-lg font-bold text-slate-900 leading-snug">
                      {c.title}
                    </CardTitle>

                    <CardDescription className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {c.description}
                    </CardDescription>

                    <div className="flex items-center gap-3 pt-2 text-xs text-slate-600 font-medium">
                      <span className="flex items-center gap-1 text-[#5c65e8]">
                        <Video className="h-3.5 w-3.5" />
                        {c.deliveryMode || 'HYBRID'}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {c.duration || `${c.durationWeeks || 12} Weeks`}
                      </span>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 pt-0 border-t border-indigo-50 bg-[#fafbff] p-5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Monthly Tuition:</span>
                      <span className="text-lg font-black text-slate-900">
                        {formatLKR(c.feeLKR || 0)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Link href={`/courses/${c.id}`} className="block">
                        <Button variant="outline" size="sm" className="w-full text-xs font-bold border-indigo-200/80 hover:bg-white rounded-full">
                          View Details
                        </Button>
                      </Link>
                      <Link href="/register" className="block">
                        <Button size="sm" className="w-full bg-gradient-to-r from-[#5f68eb] to-[#7c84f6] text-white text-xs font-bold gap-1 shadow-md shadow-indigo-500/20 hover:shadow-indigo-500/35 rounded-full">
                          <span>Enroll Now</span>
                          <ArrowRight className="h-3 w-3" />
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <div className="text-center pt-4">
            <Link href="/courses">
              <Button variant="outline" size="lg" className="border-indigo-200/90 hover:bg-indigo-50/50 text-slate-700 text-xs font-bold gap-2 rounded-full px-8 shadow-xs">
                <span>View All Institute Courses</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ========================================================
          5. WHY CHOOSE US SECTION (GENUINE LMS CAPABILITIES)
      ======================================================== */}
      <section id="why-choose-us" className="py-20 sm:py-24 bg-white border-b border-indigo-100/60 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-4 py-1 text-xs font-bold text-[#5c65e8] shadow-xs">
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
            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#5c65e8] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Experienced Teachers</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Senior certified language educators assigned to structured syllabus modules with individualized mentoring.
              </p>
            </div>

            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#5c65e8] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <Video className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Interactive Zoom Classes</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Direct Zoom REST API server integration ensuring live two-way classroom sessions with automated passcodes.
              </p>
            </div>

            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#5c65e8] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Structured PDF Materials</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Digital lesson handouts and study kits streamed securely in-browser with binary signature protection.
              </p>
            </div>

            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#5c65e8] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Secure Student Portal</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Every student receives a unique registration code (STU-26xxxx) with strict Role-Based Access Control.
              </p>
            </div>

            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#5c65e8] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <Building className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Physical Campus Network</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Modern multimedia campuses located in Colombo 03, Kandy, and Gampaha for face-to-face coaching.
              </p>
            </div>

            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#5c65e8] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <CreditCard className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">LKR Monthly Subscriptions</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Predictable monthly tuition cycles with counter cash payments or bank deposit slips.
              </p>
            </div>

            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#5c65e8] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <Clock className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Cloud Recorded Lectures</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Re-watch published class recordings directly within the LMS anytime revision or make-up study is required.
              </p>
            </div>

            <div className="rounded-3xl border border-indigo-100/70 p-6 space-y-3.5 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/5 transition-all bg-white">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#5c65e8] flex items-center justify-center font-bold shadow-xs border border-indigo-100/60">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Student Progress Support</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Branch center managers and instructors provide dedicated academic counseling and timetable guidance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          6. HYBRID LEARNING SECTION (PHYSICAL VS ONLINE)
      ======================================================== */}
      <section id="hybrid-learning" className="py-20 sm:py-24 bg-gradient-to-br from-[#191b38] via-[#232752] to-[#1a1c3d] text-white relative overflow-hidden scroll-mt-20">
        <div className="absolute top-1/4 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-indigo-500/15 blur-[140px] pointer-events-none rounded-full" />
        
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-900/40 px-4 py-1 text-xs font-bold text-indigo-200 backdrop-blur-md shadow-xs">
              {instituteConfig.hybrid.badge}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {instituteConfig.hybrid.title}
            </h2>
            <p className="text-indigo-200/80 text-xs sm:text-sm">
              {instituteConfig.hybrid.description}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
            {/* Physical Learning Card */}
            <div className="rounded-3xl border border-indigo-400/20 bg-white/5 backdrop-blur-md p-8 sm:p-10 flex flex-col justify-between space-y-6 hover:border-indigo-400/40 hover:bg-white/[0.08] transition-all shadow-xl">
              <div className="space-y-5">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#5f68eb] to-[#7c84f6] flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
                  <Building className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-white">
                  {instituteConfig.hybrid.physicalTitle}
                </h3>
                <div className="space-y-3 text-xs sm:text-sm text-indigo-100/90">
                  {instituteConfig.hybrid.physicalPoints.map((point, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-4 border-t border-indigo-500/20">
                <a href="#campuses" className="text-xs font-bold text-indigo-300 hover:text-white flex items-center gap-1.5 transition-colors">
                  <span>Explore Campus Facilities</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {/* Online Learning Card */}
            <div className="rounded-3xl border border-indigo-400/20 bg-white/5 backdrop-blur-md p-8 sm:p-10 flex flex-col justify-between space-y-6 hover:border-indigo-400/40 hover:bg-white/[0.08] transition-all shadow-xl">
              <div className="space-y-5">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#5f68eb] to-[#7c84f6] flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
                  <Video className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-white">
                  {instituteConfig.hybrid.onlineTitle}
                </h3>
                <div className="space-y-3 text-xs sm:text-sm text-indigo-100/90">
                  {instituteConfig.hybrid.onlinePoints.map((point, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-4 border-t border-indigo-500/20">
                <Link href="/register" className="text-xs font-bold text-indigo-300 hover:text-white flex items-center gap-1.5 transition-colors">
                  <span>Register for Online Batch</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          7. HOW IT WORKS SECTION (STUDENT JOURNEY)
      ======================================================== */}
      <section className="py-20 sm:py-24 bg-[#f8f6fc]/70 border-b border-indigo-100/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-4 py-1 text-xs font-bold text-[#5c65e8] shadow-xs">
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
              <span className="text-3xl font-black text-[#5c65e8] font-mono">01</span>
              <h3 className="text-base font-bold text-slate-900">Register Account</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Complete the public student registration form and receive your unique Student ID (STU-26xxxx).
              </p>
            </div>

            {/* Step 2 */}
            <div className="rounded-3xl border border-indigo-100/70 p-7 space-y-3 bg-white shadow-xs hover:border-indigo-300 hover:shadow-lg transition-all">
              <span className="text-3xl font-black text-[#5c65e8] font-mono">02</span>
              <h3 className="text-base font-bold text-slate-900">Explore Courses</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Browse our active course catalog, review syllabus outlines, and choose your preferred study schedule.
              </p>
            </div>

            {/* Step 3 */}
            <div className="rounded-3xl border border-indigo-100/70 p-7 space-y-3 bg-white shadow-xs hover:border-indigo-300 hover:shadow-lg transition-all">
              <span className="text-3xl font-black text-[#5c65e8] font-mono">03</span>
              <h3 className="text-base font-bold text-slate-900">Enroll & Subscribe</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Request batch enrollment and settle your monthly tuition via branch counter cash or bank deposit slip.
              </p>
            </div>

            {/* Step 4 */}
            <div className="rounded-3xl border border-indigo-300/80 p-7 space-y-3 bg-gradient-to-br from-indigo-50/80 to-purple-50/50 shadow-md shadow-indigo-500/5">
              <span className="text-3xl font-black text-[#5c65e8] font-mono">04</span>
              <h3 className="text-base font-bold text-slate-900">Start Learning</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Log into your student hub to access live Zoom lectures, download lesson PDFs, and review recordings.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          8. STUDENT LMS BENEFITS SECTION
      ======================================================== */}
      <section className="py-20 sm:py-24 bg-white border-b border-indigo-100/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-4 py-1 text-xs font-bold text-[#5c65e8] shadow-xs">
              Student Hub Features
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Benefits of the Student Portal
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm">
              All digital learning tools consolidated into one unified, responsive workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="flex items-start gap-4 p-6 rounded-3xl bg-white border border-indigo-100/80 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#5c65e8] shrink-0 border border-indigo-100/60">
                <Video className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Scheduled Zoom Live Classes</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Join online classes directly from your timetable with meeting passcodes automatically applied.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 rounded-3xl bg-white border border-indigo-100/80 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#5c65e8] shrink-0 border border-indigo-100/60">
                <FileText className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">PDF Study Handouts</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Stream high-definition lecture slides and grammar kits directly in your browser.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 rounded-3xl bg-white border border-indigo-100/80 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#5c65e8] shrink-0 border border-indigo-100/60">
                <Clock className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Lecture Cloud Recordings</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Never miss out; review past class recordings published by your instructor at any time.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 rounded-3xl bg-white border border-indigo-100/80 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#5c65e8] shrink-0 border border-indigo-100/60">
                <CreditCard className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Payment & Receipt Ledger</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Check verified monthly subscriptions and download payment receipt records.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 rounded-3xl bg-white border border-indigo-100/80 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#5c65e8] shrink-0 border border-indigo-100/60">
                <ExternalLink className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Curated Learning Links</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Direct access to teacher-approved external listening podcasts and practice exercises.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 rounded-3xl bg-white border border-indigo-100/80 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-500/5 transition-all">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 text-[#5c65e8] shrink-0 border border-indigo-100/60">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Mobile & Desktop Friendly</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Responsive student dashboard optimized for smartphones, tablets, and laptops.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          9. PHYSICAL CAMPUS NETWORK SHOWCASE
      ======================================================== */}
      <section id="campuses" className="py-20 sm:py-24 bg-[#f8f6fc]/70 border-b border-indigo-100/60 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-4 py-1 text-xs font-bold text-[#5c65e8] shadow-xs">
              Regional Presence
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Our Physical Campuses in Sri Lanka
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm">
              Visit our modern branches for in-person consultations, spoken English batches, and counter admissions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {instituteConfig.campuses.map((campus) => (
              <div
                key={campus.id}
                className="rounded-3xl border border-indigo-100/80 p-8 flex flex-col justify-between space-y-5 bg-white hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/10 transition-all"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5c65e8] bg-indigo-50 px-3 py-1 rounded-full border border-indigo-200/60">
                      {campus.badge}
                    </span>
                    <MapPin className="h-4 w-4 text-slate-400" />
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{campus.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">{campus.address}</p>
                  </div>

                  <div className="pt-3 border-t border-indigo-50 space-y-2">
                    <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Campus Highlights:</h4>
                    <div className="space-y-1.5">
                      {campus.features.map((f, fIdx) => (
                        <div key={fIdx} className="flex items-start gap-2 text-xs text-slate-600">
                          <Check className="h-3.5 w-3.5 text-[#5c65e8] shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-indigo-50 space-y-1.5 text-xs text-slate-500 font-mono">
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3 w-3 text-slate-400" />
                    <span>{campus.phone}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Mail className="h-3 w-3 text-slate-400" />
                    <span className="text-[#5c65e8]">{campus.email}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================
          10. CALL-TO-ACTION SECTION
      ======================================================== */}
      <section className="py-20 sm:py-24 bg-gradient-to-r from-[#5f68eb] via-[#717af4] to-[#7f88f8] text-white relative overflow-hidden shadow-2xl">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-white/10 blur-[130px] pointer-events-none rounded-full" />
        
        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center space-y-7">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-4 py-1 text-xs font-bold text-white backdrop-blur-md shadow-xs">
            Enrollment Open for Upcoming Term
          </span>

          <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Your Learning Journey Starts Here.
          </h2>

          <p className="text-sm sm:text-base text-indigo-100 max-w-2xl mx-auto leading-relaxed">
            Join our learning community and take the next step toward your educational and career goals with verified English mastery.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link href="/register">
              <Button size="lg" className="rounded-full bg-white text-[#5c65e8] hover:bg-slate-50 font-bold shadow-xl shadow-indigo-950/20 px-8 py-3.5 text-sm hover:scale-[1.02] active:scale-95 transition-all">
                Register Now
              </Button>
            </Link>
            <a href="#courses">
              <Button size="lg" variant="outline" className="rounded-full border-2 border-white text-white hover:bg-white/15 font-bold px-8 py-3.5 text-sm transition-all">
                Explore Courses
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* ========================================================
          11. CONTACT & INQUIRY SECTION (CONFIGURABLE & VALIDATED)
      ======================================================== */}
      <section id="contact" className="py-20 sm:py-24 bg-white border-b border-indigo-100/60 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-4 py-1 text-xs font-bold text-[#5c65e8] shadow-xs">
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
                    <MapPin className="h-5 w-5 text-[#5c65e8] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900">Headquarters</p>
                      <p className="text-xs text-slate-500 mt-0.5">{instituteConfig.contact.headquartersAddress}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="h-5 w-5 text-[#5c65e8] shrink-0 mt-0.5" />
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
                    <Mail className="h-5 w-5 text-[#5c65e8] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900">Admissions Email</p>
                      <p className="text-xs text-[#5c65e8] font-mono mt-0.5">{instituteConfig.contact.admissionsEmail}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 text-[#5c65e8] shrink-0 mt-0.5" />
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
                      className="px-3 py-1 rounded-full text-[11px] font-semibold text-[#5c65e8] bg-indigo-50 hover:bg-[#5c65e8] hover:text-white transition-colors"
                    >
                      {s.platform}
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Validated Inquiry Submission Form */}
            <div className="lg:col-span-7">
              <Card className="border-indigo-100/80 shadow-xl shadow-indigo-500/5 rounded-3xl p-2 sm:p-4 bg-white">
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
                          className="h-10 text-xs rounded-xl border-indigo-200/80 focus:border-[#5c65e8]"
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
                          className="h-10 text-xs rounded-xl border-indigo-200/80 focus:border-[#5c65e8]"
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
                          className="h-10 text-xs rounded-xl border-indigo-200/80 focus:border-[#5c65e8]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Subject / Program of Interest</label>
                        <Input
                          placeholder="e.g. Spoken English Weekend Batch"
                          value={formData.subject}
                          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                          className="h-10 text-xs rounded-xl border-indigo-200/80 focus:border-[#5c65e8]"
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
                        className="w-full rounded-xl border border-indigo-200/80 bg-white p-3 text-xs text-slate-900 focus:border-[#5c65e8] focus:outline-none"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={formSubmitting}
                      className="w-full bg-gradient-to-r from-[#5f68eb] to-[#7c84f6] text-white text-xs font-bold gap-2 h-11 rounded-full shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.01] active:scale-95 transition-all"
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
      </section>

      {/* ========================================================
          12. PROFESSIONAL FOOTER (CLASS MATE / ENGLISH GATE STYLE)
      ======================================================== */}
      <footer className="border-t border-indigo-950 bg-[#13152d] text-slate-300 pt-16 pb-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
            {/* Column 1: Brand & Description */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-3 text-white">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1 border border-slate-700 shadow-sm overflow-hidden shrink-0">
                  <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
                </div>
                <div>
                  <span className="font-black text-lg tracking-tight block text-white">
                    {instituteConfig.brand.name}
                  </span>
                  <span className="text-[10px] text-[#7c84f6] font-bold tracking-wider uppercase block">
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
                <li><a href="#hybrid-learning" className="hover:text-[#848bf9] transition-colors">Online Learning</a></li>
                <li><a href="#campuses" className="hover:text-[#848bf9] transition-colors">Branch Campuses</a></li>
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

          {/* Bottom Copyright & Status Bar */}
          <div className="border-t border-indigo-950/80 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <p>&copy; {new Date().getFullYear()} {instituteConfig.brand.legalName}. All rights reserved.</p>
            <div className="flex items-center gap-3">
              <span>Sri Lanka Standard Time (UTC+05:30)</span>
              <span>&bull;</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                LMS Engine Online
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
