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
    <div className="min-h-screen bg-white font-sans text-slate-900 scroll-smooth selection:bg-blue-900 selection:text-white">
      {/* ========================================================
          1. HEADER AND RESPONSIVE NAVIGATION
      ======================================================== */}
      <header className="sticky top-0 z-50 border-b border-slate-200/90 bg-white/95 backdrop-blur-md transition-all">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand Logo & Name */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1 border border-slate-200 shadow-md shadow-blue-900/10 group-hover:scale-105 transition-transform overflow-hidden shrink-0">
              <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight text-slate-900 block leading-tight">
                {instituteConfig.brand.name}
              </span>
              <span className="block text-[10px] font-bold tracking-wider uppercase text-blue-900">
                Institute Sri Lanka
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-8 text-sm font-semibold text-slate-600">
            <a
              href="#home"
              onClick={() => setActiveNav('home')}
              className={`transition-colors hover:text-blue-900 ${activeNav === 'home' ? 'text-blue-900 font-bold' : ''}`}
            >
              Home
            </a>
            <a
              href="#about"
              onClick={() => setActiveNav('about')}
              className={`transition-colors hover:text-blue-900 ${activeNav === 'about' ? 'text-blue-900 font-bold' : ''}`}
            >
              About Us
            </a>
            <a
              href="#courses"
              onClick={() => setActiveNav('courses')}
              className={`transition-colors hover:text-blue-900 ${activeNav === 'courses' ? 'text-blue-900 font-bold' : ''}`}
            >
              Courses
            </a>
            <a
              href="#why-choose-us"
              onClick={() => setActiveNav('why-choose-us')}
              className={`transition-colors hover:text-blue-900 ${activeNav === 'why-choose-us' ? 'text-blue-900 font-bold' : ''}`}
            >
              Why Choose Us
            </a>
            <a
              href="#hybrid-learning"
              onClick={() => setActiveNav('hybrid-learning')}
              className={`transition-colors hover:text-blue-900 ${activeNav === 'hybrid-learning' ? 'text-blue-900 font-bold' : ''}`}
            >
              Online Learning
            </a>
            <a
              href="#campuses"
              onClick={() => setActiveNav('campuses')}
              className={`transition-colors hover:text-blue-900 ${activeNav === 'campuses' ? 'text-blue-900 font-bold' : ''}`}
            >
              Campuses
            </a>
            <a
              href="#contact"
              onClick={() => setActiveNav('contact')}
              className={`transition-colors hover:text-blue-900 ${activeNav === 'contact' ? 'text-blue-900 font-bold' : ''}`}
            >
              Contact
            </a>
          </nav>

          {/* Right Header CTAs */}
          <div className="hidden sm:flex items-center gap-3">
            {currentUser ? (
              <Link href={getDashboardHref(currentUser.role)}>
                <Button size="sm" className="bg-[#0c2340] hover:bg-[#132e54] text-white text-xs font-bold gap-2 shadow-sm h-10 px-4">
                  <span>Dashboard ({currentUser.firstName})</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="outline" size="sm" className="text-xs font-bold border-slate-300 hover:border-[#0c2340] hover:text-[#0c2340] h-10 px-4">
                    Student Login
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" className="bg-[#c9182b] hover:bg-[#b91c1c] text-white text-xs font-bold gap-1.5 shadow-sm shadow-red-900/20 h-10 px-4">
                    Register Now
                    <ArrowRight className="h-3.5 w-3.5" />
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
          <div className="lg:hidden border-b border-slate-200 bg-white px-5 pt-3 pb-6 space-y-4 shadow-xl">
            <nav className="flex flex-col space-y-2.5 text-sm font-semibold text-slate-700">
              <a
                href="#home"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 hover:text-blue-900"
              >
                Home
              </a>
              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 hover:text-blue-900"
              >
                About Us
              </a>
              <a
                href="#courses"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 hover:text-blue-900"
              >
                Available Courses
              </a>
              <a
                href="#why-choose-us"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 hover:text-blue-900"
              >
                Why Choose Us
              </a>
              <a
                href="#hybrid-learning"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 hover:text-blue-900"
              >
                Online & Hybrid Learning
              </a>
              <a
                href="#campuses"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 hover:text-blue-900"
              >
                Physical Campuses
              </a>
              <a
                href="#contact"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-slate-100 hover:text-blue-900"
              >
                Contact & Inquiries
              </a>
            </nav>

            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2.5">
              {currentUser ? (
                <Link href={getDashboardHref(currentUser.role)} onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full bg-blue-900 text-white text-xs font-bold h-11">
                    Go to Dashboard ({currentUser.firstName})
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" className="w-full text-xs font-bold h-11 border-slate-300">
                      Student Login
                    </Button>
                  </Link>
                  <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full bg-blue-900 text-white text-xs font-bold h-11">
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
          2. HERO SECTION
      ======================================================== */}
      <section
        id="home"
        className="relative overflow-hidden bg-gradient-to-b from-[#0c2340] via-[#091b31] to-[#061222] py-24 sm:py-32 text-white"
      >
        {/* Subtle ambient lighting */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-blue-500/15 blur-[140px] pointer-events-none rounded-full" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-900/60 px-4 py-1.5 text-xs font-semibold text-blue-200 shadow-sm backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-blue-300" />
            <span>{instituteConfig.hero.badge}</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-7xl font-black tracking-tight leading-[1.1] max-w-5xl mx-auto">
            Learn Today. <br className="hidden sm:block" />
            <span className="bg-gradient-to-r from-blue-200 via-sky-300 to-indigo-200 bg-clip-text text-transparent">
              Build Your Future.
            </span>
          </h1>

          <p className="mx-auto max-w-3xl text-base sm:text-lg text-slate-300 leading-relaxed font-normal">
            {instituteConfig.hero.subheadline}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
            <a href="#courses">
              <Button size="lg" className="bg-white text-blue-950 hover:bg-slate-100 font-bold shadow-xl shadow-white/10 gap-2 h-12 px-7 text-sm">
                Explore Courses
                <ArrowRight className="h-4 w-4" />
              </Button>
            </a>
            <Link href="/register">
              <Button size="lg" variant="outline" className="border-blue-400/50 text-white hover:bg-blue-900/60 font-semibold backdrop-blur-xs h-12 px-7 text-sm">
                Join Now
              </Button>
            </Link>
          </div>

          {/* Dynamic Statistics Ribbon (Loaded from Real Database) */}
          <div className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4 rounded-2xl border border-blue-800/60 bg-blue-950/50 p-5 backdrop-blur-md shadow-2xl">
            <div className="p-2">
              <p className="text-3xl font-black text-white">
                {instituteInfo ? instituteInfo.activeCourses : courses.length > 0 ? courses.length : 'Active'}
              </p>
              <p className="text-xs text-blue-200 font-medium mt-1">Active Courses</p>
            </div>
            <div className="p-2 border-l border-blue-800/50">
              <p className="text-3xl font-black text-white">
                {instituteInfo ? instituteInfo.activeTeachers : 'Dedicated'}
              </p>
              <p className="text-xs text-blue-200 font-medium mt-1">Expert Teachers</p>
            </div>
            <div className="p-2 border-l border-blue-800/50">
              <p className="text-3xl font-black text-white">3</p>
              <p className="text-xs text-blue-200 font-medium mt-1">Branch Campuses</p>
            </div>
            <div className="p-2 border-l border-blue-800/50">
              <p className="text-3xl font-black text-white">LKR</p>
              <p className="text-xs text-blue-200 font-medium mt-1">1st–30th Monthly Cycle</p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          3. ABOUT THE INSTITUTE
      ======================================================== */}
      <section id="about" className="py-20 sm:py-24 bg-white border-b border-slate-200/80 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <Badge variant="default" className="text-xs font-semibold px-3 py-1">
              {instituteConfig.about.badge}
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              {instituteConfig.about.title}
            </h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              {instituteConfig.about.leadParagraph}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
            {/* Mission & Vision */}
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 p-7 bg-slate-50/60 space-y-3 shadow-xs">
                <div className="flex items-center gap-2.5 text-blue-900 font-bold text-base">
                  <Compass className="h-5 w-5" />
                  <h3>Our Mission</h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {instituteConfig.about.mission}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 p-7 bg-slate-50/60 space-y-3 shadow-xs">
                <div className="flex items-center gap-2.5 text-blue-900 font-bold text-base">
                  <Award className="h-5 w-5" />
                  <h3>Our Vision</h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {instituteConfig.about.vision}
                </p>
              </div>
            </div>

            {/* Teaching Approach & Learning Environment */}
            <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-8 space-y-6 shadow-xs">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-blue-900" />
                Teaching Approach & Student Success
              </h3>

              <div className="space-y-3">
                {instituteConfig.about.teachingApproach.map((point, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-blue-200/60 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-950">
                  Modern Learning Environment
                </h4>
                <div className="space-y-2.5">
                  {instituteConfig.about.learningEnvironment.map((point, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-900 mt-1.5 shrink-0" />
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
      <section id="courses" className="py-20 sm:py-24 bg-slate-50/70 border-b border-slate-200/80 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 border-b border-slate-200 pb-6">
            <div>
              <Badge variant="default" className="mb-2 text-xs font-semibold">
                Course Catalog
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                Featured Active Courses
              </h2>
              <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-xl">
                Browse official English programs with transparent tuition fees formatted in Sri Lankan Rupees (LKR).
              </p>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search course title or code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-10 text-xs bg-white border-slate-300"
                />
              </div>

              {categories.length > 1 && (
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 focus:outline-none"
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
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-3 border-blue-900 border-t-transparent"></div>
              <p className="text-xs font-medium text-slate-500">Retrieving active courses from educational database...</p>
            </div>
          ) : courseError ? (
            <div className="rounded-2xl border border-red-200 bg-red-50/70 p-10 text-center space-y-3">
              <AlertCircle className="h-8 w-8 mx-auto text-red-600" />
              <p className="text-sm font-bold text-red-900">{courseError}</p>
              <Button size="sm" variant="outline" onClick={() => window.location.reload()} className="text-xs">
                Retry Connection
              </Button>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-14 text-center space-y-3 shadow-xs">
              <BookOpen className="h-10 w-10 mx-auto text-slate-300" />
              <h3 className="text-base font-bold text-slate-900">No Active Courses Found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No active courses match your current search criteria. You can register online to be notified when enrollment opens for the next batch.
              </p>
              <div className="pt-2">
                <Link href="/register">
                  <Button size="sm" className="bg-blue-900 text-white text-xs font-bold">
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
                  className="flex flex-col justify-between border-slate-200 hover:border-blue-300 hover:shadow-lg transition-all duration-200 overflow-hidden bg-white"
                >
                  <CardHeader className="space-y-2.5 pb-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold text-blue-900 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200/60">
                        {c.code}
                      </span>
                      <Badge variant="success" className="text-[10px]">
                        {c.level || 'ALL LEVELS'}
                      </Badge>
                    </div>

                    <CardTitle className="text-lg font-bold text-slate-900 leading-snug">
                      {c.title}
                    </CardTitle>

                    <CardDescription className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {c.description}
                    </CardDescription>

                    <div className="flex items-center gap-3 pt-2 text-xs text-slate-600 font-medium">
                      <span className="flex items-center gap-1">
                        <Video className="h-3.5 w-3.5 text-blue-700" />
                        {c.deliveryMode || 'HYBRID'}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {c.duration || `${c.durationWeeks || 12} Weeks`}
                      </span>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 pt-0 border-t border-slate-100 bg-slate-50/50 p-5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Monthly Tuition:</span>
                      <span className="text-lg font-black text-blue-950">
                        {formatLKR(c.feeLKR || 0)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Link href={`/courses/${c.id}`} className="block">
                        <Button variant="outline" size="sm" className="w-full text-xs font-bold border-slate-300 hover:bg-white">
                          View Details
                        </Button>
                      </Link>
                      <Link href="/register" className="block">
                        <Button size="sm" className="w-full bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold gap-1 shadow-xs">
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
              <Button variant="outline" size="lg" className="border-slate-300 text-xs font-bold gap-2">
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
      <section id="why-choose-us" className="py-20 sm:py-24 bg-white border-b border-slate-200/80 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <Badge variant="default" className="text-xs font-semibold">
              Institute Strengths
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Why Choose EnglishGate
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm">
              Purpose-built technology and pedagogical standards designed specifically for Sri Lankan students.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="rounded-2xl border border-slate-200 p-6 space-y-3 hover:border-blue-200 hover:shadow-md transition-all">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">
                <Users className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Experienced Teachers</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Senior certified language educators assigned to structured syllabus modules with individualized mentoring.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-6 space-y-3 hover:border-blue-200 hover:shadow-md transition-all">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">
                <Video className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Interactive Zoom Classes</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Direct Zoom REST API server integration ensuring live two-way classroom sessions with automated passcodes.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-6 space-y-3 hover:border-blue-200 hover:shadow-md transition-all">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Structured PDF Materials</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Digital lesson handouts and study kits streamed securely in-browser with binary signature protection.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-6 space-y-3 hover:border-blue-200 hover:shadow-md transition-all">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Secure Student Portal</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Every student receives a unique registration code (STU-26xxxx) with strict Role-Based Access Control.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-6 space-y-3 hover:border-blue-200 hover:shadow-md transition-all">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">
                <Building className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Physical Campus Network</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Modern multimedia campuses located in Colombo 03, Kandy, and Gampaha for face-to-face coaching.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-6 space-y-3 hover:border-blue-200 hover:shadow-md transition-all">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">
                <CreditCard className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">LKR Monthly Subscriptions</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Predictable 8th–7th monthly tuition cycles with counter cash payments or bank deposit slips.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-6 space-y-3 hover:border-blue-200 hover:shadow-md transition-all">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">
                <Clock className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Cloud Recorded Lectures</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Re-watch published class recordings directly within the LMS anytime revision or make-up study is required.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-6 space-y-3 hover:border-blue-200 hover:shadow-md transition-all">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">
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
      <section id="hybrid-learning" className="py-20 sm:py-24 bg-slate-900 text-white scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <Badge variant="outline" className="text-xs font-semibold text-blue-300 border-blue-400/30">
              {instituteConfig.hybrid.badge}
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {instituteConfig.hybrid.title}
            </h2>
            <p className="text-slate-400 text-xs sm:text-sm">
              {instituteConfig.hybrid.description}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
            {/* Physical Learning Card */}
            <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-8 sm:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-5">
                <div className="h-12 w-12 rounded-2xl bg-blue-900/60 border border-blue-500/30 flex items-center justify-center text-blue-300">
                  <Building className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-white">
                  {instituteConfig.hybrid.physicalTitle}
                </h3>
                <div className="space-y-3 text-xs sm:text-sm text-slate-300">
                  {instituteConfig.hybrid.physicalPoints.map((point, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-4 border-t border-slate-800">
                <a href="#campuses" className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1.5">
                  <span>Explore Campus Facilities</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {/* Online Learning Card */}
            <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-8 sm:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-5">
                <div className="h-12 w-12 rounded-2xl bg-indigo-900/60 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
                  <Video className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-white">
                  {instituteConfig.hybrid.onlineTitle}
                </h3>
                <div className="space-y-3 text-xs sm:text-sm text-slate-300">
                  {instituteConfig.hybrid.onlinePoints.map((point, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-4 border-t border-slate-800">
                <Link href="/register" className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1.5">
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
      <section className="py-20 sm:py-24 bg-white border-b border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <Badge variant="default" className="text-xs font-semibold">
              Simple 4-Step Process
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              How EnglishGate Works
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm">
              From online registration to interactive live Zoom classes in 4 structured steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
            {/* Step 1 */}
            <div className="rounded-2xl border border-slate-200 p-6 space-y-3 bg-slate-50/50">
              <span className="text-2xl font-black text-blue-900 font-mono">01</span>
              <h3 className="text-base font-bold text-slate-900">Register Account</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Complete the public student registration form and receive your unique Student ID (STU-26xxxx).
              </p>
            </div>

            {/* Step 2 */}
            <div className="rounded-2xl border border-slate-200 p-6 space-y-3 bg-slate-50/50">
              <span className="text-2xl font-black text-blue-900 font-mono">02</span>
              <h3 className="text-base font-bold text-slate-900">Explore Courses</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Browse our active course catalog, review syllabus outlines, and choose your preferred study schedule.
              </p>
            </div>

            {/* Step 3 */}
            <div className="rounded-2xl border border-slate-200 p-6 space-y-3 bg-slate-50/50">
              <span className="text-2xl font-black text-blue-900 font-mono">03</span>
              <h3 className="text-base font-bold text-slate-900">Enroll & Subscribe</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Request batch enrollment and settle your monthly tuition via branch counter cash or bank deposit slip.
              </p>
            </div>

            {/* Step 4 */}
            <div className="rounded-2xl border border-slate-200 p-6 space-y-3 bg-blue-50/60 border-blue-200">
              <span className="text-2xl font-black text-blue-900 font-mono">04</span>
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
      <section className="py-20 sm:py-24 bg-slate-50/60 border-b border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <Badge variant="info" className="text-xs font-semibold">
              Student Hub Features
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Benefits of the Student Portal
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm">
              All digital learning tools consolidated into one unified, responsive workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="flex items-start gap-4 p-6 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <div className="p-2.5 rounded-xl bg-blue-50 text-blue-900 shrink-0">
                <Video className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Scheduled Zoom Live Classes</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Join online classes directly from your timetable with meeting passcodes automatically applied.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <div className="p-2.5 rounded-xl bg-blue-50 text-blue-900 shrink-0">
                <FileText className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">PDF Study Handouts</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Stream high-definition lecture slides and grammar kits directly in your browser.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <div className="p-2.5 rounded-xl bg-blue-50 text-blue-900 shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Lecture Cloud Recordings</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Never miss out; review past class recordings published by your instructor at any time.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <div className="p-2.5 rounded-xl bg-blue-50 text-blue-900 shrink-0">
                <CreditCard className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Payment & Receipt Ledger</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Check verified monthly subscriptions (8th–7th) and download payment receipt records.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <div className="p-2.5 rounded-xl bg-blue-50 text-blue-900 shrink-0">
                <ExternalLink className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Curated Learning Links</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Direct access to teacher-approved external listening podcasts and practice exercises.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <div className="p-2.5 rounded-xl bg-blue-50 text-blue-900 shrink-0">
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
      <section id="campuses" className="py-20 sm:py-24 bg-white border-b border-slate-200/80 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <Badge variant="default" className="text-xs font-semibold">
              Regional Presence
            </Badge>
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
                className="rounded-2xl border border-slate-200 p-7 flex flex-col justify-between space-y-5 bg-white hover:border-blue-200 hover:shadow-lg transition-all"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-2.5 py-1 rounded border border-blue-200/60">
                      {campus.badge}
                    </span>
                    <MapPin className="h-4 w-4 text-slate-400" />
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{campus.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">{campus.address}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">Campus Highlights:</h4>
                    <div className="space-y-1.5">
                      {campus.features.map((f, fIdx) => (
                        <div key={fIdx} className="flex items-start gap-2 text-xs text-slate-600">
                          <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-1.5 text-xs text-slate-500 font-mono">
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3 w-3 text-slate-400" />
                    <span>{campus.phone}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Mail className="h-3 w-3 text-slate-400" />
                    <span className="text-blue-900">{campus.email}</span>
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
      <section className="py-20 sm:py-24 bg-gradient-to-r from-blue-950 via-blue-900 to-slate-950 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center space-y-7">
          <Badge variant="outline" className="text-xs text-blue-200 border-blue-400/40 px-3 py-1">
            Enrollment Open for Upcoming Term
          </Badge>

          <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Your Learning Journey Starts Here.
          </h2>

          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Join our learning community and take the next step toward your educational and career goals with verified English mastery.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link href="/register">
              <Button size="lg" className="bg-white text-blue-950 hover:bg-slate-100 font-bold shadow-xl h-12 px-8 text-sm">
                Register Now
              </Button>
            </Link>
            <a href="#courses">
              <Button size="lg" variant="outline" className="border-blue-400/40 text-white hover:bg-blue-900/60 font-semibold h-12 px-8 text-sm">
                Explore Courses
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* ========================================================
          11. CONTACT & INQUIRY SECTION (CONFIGURABLE & VALIDATED)
      ======================================================== */}
      <section id="contact" className="py-20 sm:py-24 bg-white border-b border-slate-200/80 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <Badge variant="default" className="text-xs font-semibold">
              Get in Touch
            </Badge>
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
              <div className="rounded-2xl border border-slate-200 p-8 space-y-6 bg-slate-50/50">
                <h3 className="text-lg font-bold text-slate-900">Institute Admissions Desk</h3>

                <div className="space-y-4 text-xs sm:text-sm text-slate-600">
                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-blue-900 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900">Headquarters</p>
                      <p className="text-xs text-slate-500 mt-0.5">{instituteConfig.contact.headquartersAddress}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="h-5 w-5 text-blue-900 shrink-0 mt-0.5" />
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
                    <Mail className="h-5 w-5 text-blue-900 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900">Admissions Email</p>
                      <p className="text-xs text-blue-900 font-mono mt-0.5">{instituteConfig.contact.admissionsEmail}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 text-blue-900 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900">Operating Hours</p>
                      <p className="text-xs text-slate-500 mt-0.5">{instituteConfig.contact.businessHours}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Social Media Links */}
              <div className="p-6 rounded-2xl border border-slate-200 bg-white flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Connect with EnglishGate:</span>
                <div className="flex items-center gap-2">
                  {instituteConfig.contact.socialLinks.map((s) => (
                    <a
                      key={s.platform}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-blue-50 hover:text-blue-900 transition-colors"
                    >
                      {s.platform}
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Validated Inquiry Submission Form */}
            <div className="lg:col-span-7">
              <Card className="border-slate-200 shadow-md">
                <CardHeader className="space-y-1">
                  <CardTitle className="text-xl font-bold">Send An Inquiry</CardTitle>
                  <CardDescription className="text-xs">
                    Submit your query and our academic admissions officer will reach out via email or telephone.
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    {formSuccess && (
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-medium text-emerald-800 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>{formSuccess}</span>
                      </div>
                    )}

                    {formError && (
                      <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-xs font-medium text-red-800 flex items-center gap-2">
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
                          className="h-10 text-xs"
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
                          className="h-10 text-xs"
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
                          className="h-10 text-xs"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">Subject / Program of Interest</label>
                        <Input
                          placeholder="e.g. Spoken English Weekend Batch"
                          value={formData.subject}
                          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                          className="h-10 text-xs"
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
                        className="w-full rounded-md border border-slate-300 bg-white p-3 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={formSubmitting}
                      className="w-full bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold gap-2 h-11"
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
          12. PROFESSIONAL FOOTER
      ======================================================== */}
      <footer className="border-t border-slate-200 bg-slate-950 text-slate-300 pt-16 pb-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
            {/* Column 1: Brand & Description */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-3 text-white">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1 border border-slate-700 shadow-sm overflow-hidden shrink-0">
                  <img src="/images/logo.png" alt="EnglishGate Logo" className="h-full w-full object-contain" />
                </div>
                <div>
                  <span className="font-black text-lg tracking-tight block text-white">
                    {instituteConfig.brand.name}
                  </span>
                  <span className="text-[10px] text-blue-400 font-bold tracking-wider uppercase block">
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
                <li><a href="#home" className="hover:text-white transition-colors">Home</a></li>
                <li><a href="#about" className="hover:text-white transition-colors">About Us</a></li>
                <li><a href="#courses" className="hover:text-white transition-colors">Featured Courses</a></li>
                <li><a href="#why-choose-us" className="hover:text-white transition-colors">Why Choose Us</a></li>
                <li><a href="#hybrid-learning" className="hover:text-white transition-colors">Online Learning</a></li>
                <li><a href="#campuses" className="hover:text-white transition-colors">Branch Campuses</a></li>
                <li><a href="#contact" className="hover:text-white transition-colors">Contact Inquiries</a></li>
              </ul>
            </div>

            {/* Column 3: Institute Portals */}
            <div className="space-y-3 text-xs">
              <h4 className="font-bold text-white uppercase tracking-wider text-[11px]">Institute Portals</h4>
              <ul className="space-y-2 text-slate-400">
                <li><Link href="/login" className="hover:text-white transition-colors">Student Login</Link></li>
                <li><Link href="/register" className="hover:text-white transition-colors">Student Registration</Link></li>
                <li><Link href="/teacher/dashboard" className="hover:text-white transition-colors">Teacher Faculty Studio</Link></li>
                <li><Link href="/center-manager/dashboard" className="hover:text-white transition-colors">Center Manager Ops</Link></li>
                <li><Link href="/admin/dashboard" className="hover:text-white transition-colors">Institutional Admin</Link></li>
              </ul>
            </div>

            {/* Column 4: Legal & Policies */}
            <div className="space-y-3 text-xs">
              <h4 className="font-bold text-white uppercase tracking-wider text-[11px]">Policies & Legal</h4>
              <ul className="space-y-2 text-slate-400">
                <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-white transition-colors">Terms and Conditions</Link></li>
                <li><span className="text-slate-500">Student Code of Conduct</span></li>
                <li><span className="text-slate-500">Refund & Subscription Rules</span></li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright & Status Bar */}
          <div className="border-t border-slate-800 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
            <p>&copy; {new Date().getFullYear()} {instituteConfig.brand.legalName}. All rights reserved.</p>
            <div className="flex items-center gap-3">
              <span>Sri Lanka Standard Time (UTC+05:30)</span>
              <span>&bull;</span>
              <span className="text-emerald-500 font-semibold flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
                LMS Engine Online
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
