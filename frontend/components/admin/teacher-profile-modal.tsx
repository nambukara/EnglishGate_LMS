'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  X,
  Sparkles,
  Globe,
  Upload,
  Trash2,
  Plus,
  ExternalLink,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Award,
  Calendar,
  Phone,
  Link as LinkIcon,
  Save,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { teachersApi } from '@/services/teachers';
import {
  AdminTeacherProfile,
  UpdateTeacherProfilePayload,
  Course,
} from '@/types';

interface TeacherProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  teacherUserId: string;
  teacherName?: string;
  onSuccess?: () => void;
}

export function TeacherProfileModal({
  isOpen,
  onClose,
  teacherUserId,
  teacherName,
  onSuccess,
}: TeacherProfileModalProps) {
  const [profile, setProfile] = useState<AdminTeacherProfile | null>(null);
  const [assignedCourses, setAssignedCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form State
  const [isPublic, setIsPublic] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [slug, setSlug] = useState('');
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [specInput, setSpecInput] = useState('');
  const [bio, setBio] = useState('');
  const [qualifications, setQualifications] = useState<string[]>([]);
  const [qualInput, setQualInput] = useState('');
  const [experienceYears, setExperienceYears] = useState<number>(0);
  const [showContactNumber, setShowContactNumber] = useState(false);
  const [publicContactNumber, setPublicContactNumber] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [website, setWebsite] = useState('');
  const [twitter, setTwitter] = useState('');
  const [facebook, setFacebook] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen || !teacherUserId) return;

    let isMounted = true;
    setLoading(true);
    setError(null);
    setSuccess(null);

    async function loadData() {
      try {
        const [profileRes, coursesRes] = await Promise.all([
          teachersApi.getTeacherProfile(teacherUserId),
          teachersApi.getAssignedCourses(teacherUserId).catch(() => ({ data: [] })),
        ]);

        if (!isMounted) return;

        const p = profileRes.data;
        setProfile(p);
        setIsPublic(p.isPublic || false);
        setIsFeatured(p.isFeatured || false);
        setSlug(p.slug || '');
        setSpecializations(p.specialization || []);
        setBio(p.bio || '');
        setQualifications(p.qualifications || []);
        setExperienceYears(p.experienceYears || 0);
        setShowContactNumber(p.showContactNumber || false);
        setPublicContactNumber(p.publicContactNumber || '');
        setProfileImage(p.profileImage || '');
        setLinkedin(p.socialLinks?.linkedin || '');
        setWebsite(p.socialLinks?.website || '');
        setTwitter(p.socialLinks?.twitter || '');
        setFacebook(p.socialLinks?.facebook || '');

        setAssignedCourses(coursesRes.data || []);
      } catch (err: unknown) {
        if (!isMounted) return;
        setError(err instanceof Error ? err.message : 'Failed to load teacher profile');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, [isOpen, teacherUserId]);

  const handleAddSpecialization = () => {
    const trimmed = specInput.trim();
    if (!trimmed) return;
    if (!specializations.includes(trimmed)) {
      setSpecializations([...specializations, trimmed]);
    }
    setSpecInput('');
  };

  const handleRemoveSpecialization = (index: number) => {
    setSpecializations(specializations.filter((_, i) => i !== index));
  };

  const handleAddQualification = () => {
    const trimmed = qualInput.trim();
    if (!trimmed) return;
    if (!qualifications.includes(trimmed)) {
      setQualifications([...qualifications, trimmed]);
    }
    setQualInput('');
  };

  const handleRemoveQualification = (index: number) => {
    setQualifications(qualifications.filter((_, i) => i !== index));
  };

  const handleAutoSlug = () => {
    const name = profile?.fullName || teacherName || 'teacher';
    const clean = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    setSlug(clean);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError('File size exceeds 5MB. Please upload a compressed photo.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const result = uploadEvent.target?.result as string;
      if (result) {
        setProfileImage(result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      const payload: UpdateTeacherProfilePayload = {
        isPublic,
        isFeatured,
        slug: slug.trim(),
        specialization: specializations,
        bio: bio.trim(),
        qualifications,
        experienceYears: Number(experienceYears) || 0,
        showContactNumber,
        publicContactNumber: publicContactNumber.trim(),
        profileImage: profileImage.trim(),
        socialLinks: {
          linkedin: linkedin.trim() || undefined,
          website: website.trim() || undefined,
          twitter: twitter.trim() || undefined,
          facebook: facebook.trim() || undefined,
        },
      };

      const res = await teachersApi.updateTeacherProfile(teacherUserId, payload);
      setProfile(res.data);
      setSuccess('Teacher public profile updated successfully.');
      if (onSuccess) onSuccess();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save teacher profile');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-[2rem] bg-white shadow-2xl border border-slate-200 overflow-hidden my-8 max-h-[92dvh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 via-white to-blue-50/40 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-blue-50 border border-blue-100/80 flex items-center justify-center text-[#2563eb] shadow-2xs">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900">
                  {profile?.fullName || teacherName || 'Teacher'} – Public Profile
                </h3>
                {isPublic ? (
                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                    Public
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-slate-500 text-[10px] font-bold">
                    Private
                  </Badge>
                )}
                {isFeatured && (
                  <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-bold">
                    Featured
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Manage public visibility, qualifications, bio, and assigned courses shown on the website.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer"
            title="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto flex-1 p-6 space-y-6">
          {error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs font-medium text-rose-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
              <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {success && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs font-medium text-emerald-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>{success}</span>
              </div>
              <button onClick={() => setSuccess(null)} className="text-emerald-500 hover:text-emerald-700">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="py-16 text-center text-slate-400 text-xs flex flex-col items-center gap-3">
              <RefreshCw className="h-6 w-6 animate-spin text-[#2563eb]" />
              <span>Loading teacher public profile...</span>
            </div>
          ) : (
            <form id="teacher-profile-form" onSubmit={handleSave} className="space-y-6">
              {/* 1. Visibility & Featured Toggles Card */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4.5 rounded-2xl bg-slate-50/80 border border-slate-200/80">
                {/* Public Visibility Toggle */}
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="h-4 w-4 rounded text-[#2563eb] border-slate-300 focus:ring-blue-500 mt-0.5 cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-extrabold text-slate-800 block">
                      Public Profile Visibility
                    </span>
                    <span className="text-[11px] text-slate-500 block leading-tight">
                      When enabled, this teacher appears on the website landing page and <code className="font-mono text-blue-600">/teachers</code> directory.
                    </span>
                  </div>
                </label>

                {/* Featured Teacher Toggle */}
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-4 w-4 rounded text-amber-500 border-slate-300 focus:ring-amber-500 mt-0.5 cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-extrabold text-slate-800 block flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                      Featured Teacher
                    </span>
                    <span className="text-[11px] text-slate-500 block leading-tight">
                      Prioritized in the &quot;Meet Our Experienced Teachers&quot; landing page showcase.
                    </span>
                  </div>
                </label>
              </div>

              {/* 2. Photo & Slug Section */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Profile Photo */}
                <div className="md:col-span-1 space-y-2.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Teacher Profile Photo
                  </label>
                  <div className="relative h-44 w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/80 flex items-center justify-center group shadow-2xs">
                    {profileImage ? (
                      <img
                        src={profileImage}
                        alt="Teacher Profile"
                        className="h-full w-full object-cover object-center"
                      />
                    ) : (
                      <div className="text-center p-4 text-slate-400">
                        <Upload className="h-8 w-8 mx-auto mb-1 stroke-1 text-slate-400" />
                        <p className="text-[11px] font-medium">No custom photo uploaded</p>
                      </div>
                    )}

                    {profileImage && (
                      <button
                        type="button"
                        onClick={() => setProfileImage('')}
                        className="absolute top-2 right-2 h-7 w-7 rounded-full bg-rose-600/90 hover:bg-rose-600 text-white flex items-center justify-center shadow-md transition-all cursor-pointer opacity-0 group-hover:opacity-100"
                        title="Remove photo"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full text-xs font-bold rounded-xl gap-1"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Local Photo</span>
                    </Button>
                  </div>

                  <Input
                    value={profileImage}
                    onChange={(e) => setProfileImage(e.target.value)}
                    placeholder="Or enter photo URL..."
                    className="text-xs h-8 rounded-xl font-mono text-[10px]"
                  />
                </div>

                {/* Profile Slug & Experience */}
                <div className="md:col-span-2 space-y-4">
                  {/* Custom URL Slug */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700">
                        Profile URL Slug <span className="text-red-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleAutoSlug}
                        className="text-[11px] font-bold text-[#2563eb] hover:underline"
                      >
                        Auto-generate from Name
                      </button>
                    </div>
                    <div className="flex items-center">
                      <span className="inline-flex items-center px-3 h-10 rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 text-[11px] font-mono text-slate-500">
                        /teachers/
                      </span>
                      <Input
                        value={slug}
                        onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                        placeholder="e.g. sarah-perera"
                        required
                        className="rounded-l-none text-xs font-mono font-bold text-slate-800 h-10"
                      />
                    </div>
                    {slug && isPublic && (
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400">Public link: /teachers/{slug}</span>
                        <Link
                          href={`/teachers/${slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2563eb] hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Preview Live Profile</span>
                        </Link>
                      </div>
                    )}
                  </div>

                  {/* Years of Experience */}
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Teaching Experience (Years)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      max={60}
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(parseInt(e.target.value, 10) || 0)}
                      placeholder="e.g. 8"
                      className="text-xs h-10 rounded-xl"
                    />
                  </div>

                  {/* Public Contact Number Publication */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showContactNumber}
                        onChange={(e) => setShowContactNumber(e.target.checked)}
                        className="h-3.5 w-3.5 rounded text-[#2563eb] border-slate-300 focus:ring-blue-500"
                      />
                      <span className="text-xs font-bold text-slate-700">
                        Display phone number on public profile
                      </span>
                    </label>

                    {showContactNumber && (
                      <Input
                        value={publicContactNumber}
                        onChange={(e) => setPublicContactNumber(e.target.value)}
                        placeholder={`Leave blank to use default phone (${profile?.phoneNumber || 'N/A'})`}
                        className="text-xs h-8.5 rounded-lg font-mono text-[11px]"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* 3. Specializations & Qualifications */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Specializations Tag Builder */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">
                    Specializations & Subjects
                  </label>
                  <div className="flex gap-2">
                    <Input
                      value={specInput}
                      onChange={(e) => setSpecInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSpecialization();
                        }
                      }}
                      placeholder="e.g. IELTS Preparation, Spoken English"
                      className="text-xs h-9 rounded-xl"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleAddSpecialization}
                      className="rounded-xl px-3 text-xs font-bold shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5 mr-0.5" />
                      Add
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 min-h-[36px] p-2 rounded-xl border border-slate-200/80 bg-white">
                    {specializations.length === 0 ? (
                      <span className="text-[11px] text-slate-400 italic">No specializations added yet</span>
                    ) : (
                      specializations.map((spec, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#2563eb] text-[11px] font-bold border border-blue-200/60"
                        >
                          <span>{spec}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSpecialization(i)}
                            className="hover:text-red-600 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>

                {/* Academic Qualifications List */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">
                    Academic Qualifications & Certifications
                  </label>
                  <div className="flex gap-2">
                    <Input
                      value={qualInput}
                      onChange={(e) => setQualInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddQualification();
                        }
                      }}
                      placeholder="e.g. BA in English Literature (Peradeniya)"
                      className="text-xs h-9 rounded-xl"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleAddQualification}
                      className="rounded-xl px-3 text-xs font-bold shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5 mr-0.5" />
                      Add
                    </Button>
                  </div>
                  <div className="space-y-1.5 min-h-[36px] max-h-36 overflow-y-auto p-2 rounded-xl border border-slate-200/80 bg-white">
                    {qualifications.length === 0 ? (
                      <span className="text-[11px] text-slate-400 italic">No qualifications added yet</span>
                    ) : (
                      qualifications.map((qual, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between text-xs bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100"
                        >
                          <span className="truncate">{qual}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveQualification(i)}
                            className="text-slate-400 hover:text-red-600 p-0.5 cursor-pointer ml-2 shrink-0"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* 4. Academic Bio */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Academic Bio / Biography
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Introduce the teacher's background, passion for language education, and teaching philosophy..."
                  rows={4}
                  className="w-full text-xs rounded-xl border border-slate-200 p-3 focus:border-[#2563eb] focus:ring-1 focus:ring-blue-500 outline-none leading-relaxed"
                />
              </div>

              {/* 5. Social & Professional Links */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-2">
                  Social & Professional Links (Optional)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">LinkedIn Profile</span>
                    <Input
                      value={linkedin}
                      onChange={(e) => setLinkedin(e.target.value)}
                      placeholder="https://linkedin.com/in/..."
                      className="text-xs h-9 rounded-xl font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 block mb-0.5">Personal Website / Portfolio</span>
                    <Input
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://..."
                      className="text-xs h-9 rounded-xl font-mono text-[11px]"
                    />
                  </div>
                </div>
              </div>

              {/* 6. Assigned Courses Preview (Live Relationship) */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[#2563eb]" />
                    <span className="text-xs font-extrabold text-slate-800">
                      Courses Assigned to This Teacher ({assignedCourses.length})
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Automatically retrieved from active course assignments
                  </span>
                </div>

                {assignedCourses.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 text-center text-xs text-slate-500">
                    No active courses currently assigned to this teacher.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {assignedCourses.map((c) => (
                      <div
                        key={c.id}
                        className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{c.title}</p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500">
                            <span className="font-mono">{c.code}</span>
                            <span>&bull;</span>
                            <span className="uppercase">{c.deliveryMode}</span>
                          </div>
                        </div>
                        <Badge
                          variant={c.status === 'ACTIVE' ? 'success' : 'secondary'}
                          className="text-[10px] shrink-0"
                        >
                          {c.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            {profile?.slug && isPublic && (
              <Link
                href={`/teachers/${profile.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563eb] hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Open Live Public Page</span>
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="rounded-full text-xs font-bold"
            >
              Cancel
            </Button>
            <Button
              form="teacher-profile-form"
              type="submit"
              size="sm"
              disabled={saving || loading}
              className="rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold shadow-md shadow-blue-500/20"
            >
              {saving ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5 mr-1.5" />
                  <span>Save Public Profile</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
