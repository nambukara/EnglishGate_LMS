'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Plus,
  Trash2,
  Edit2,
  ExternalLink,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Upload,
  Link as LinkIcon,
  RefreshCw,
  X,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/common/protected-route';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { welcomePopupApi, WelcomePopupSlide, CreatePopupSlideInput } from '@/services/welcome-popup';
import { sanitizeUrl } from '@/lib/utils';

export default function WelcomePopupManagerPage() {
  const [slides, setSlides] = useState<WelcomePopupSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState<WelcomePopupSlide | null>(null);
  const [previewModalSlide, setPreviewModalSlide] = useState<WelcomePopupSlide | null>(null);

  // Simplified Form State: Image + Clickable Target Link URL + Active Status
  const [formData, setFormData] = useState<CreatePopupSlideInput>({
    imageUrl: '',
    targetUrl: '/courses',
    isActive: true,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadSlides = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await welcomePopupApi.getAllSlides();
      setSlides(res.data || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load popup slides');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSlides();
  }, [loadSlides]);

  const handleOpenCreate = () => {
    setEditingSlide(null);
    setFormData({
      imageUrl: '',
      targetUrl: '/courses',
      isActive: true,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (slide: WelcomePopupSlide) => {
    setEditingSlide(slide);
    setFormData({
      imageUrl: slide.imageUrl,
      targetUrl: slide.targetUrl,
      isActive: slide.isActive,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setFormError('Invalid image format. Only PNG, JPEG, and WebP images are permitted.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormError('Image size exceeds 5MB. Please upload a compressed image.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const result = uploadEvent.target?.result as string;
      if (result) {
        setFormData((prev) => ({ ...prev, imageUrl: result }));
        setFormError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleToggleActive = async (slide: WelcomePopupSlide) => {
    setActionLoading(true);
    try {
      await welcomePopupApi.updateSlide(slide.id, { isActive: !slide.isActive });
      setSuccess(`Slide ${!slide.isActive ? 'activated' : 'deactivated'}.`);
      await loadSlides();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to toggle slide status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (slide: WelcomePopupSlide) => {
    if (!confirm('Are you sure you want to delete this welcome slide?')) return;

    setActionLoading(true);
    try {
      await welcomePopupApi.deleteSlide(slide.id);
      setSuccess('Slide deleted.');
      await loadSlides();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete slide');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.imageUrl.trim() || !sanitizeUrl(formData.imageUrl.trim(), { allowRelative: true, allowDataImage: true })) {
      setFormError('Please provide a valid image URL (https://, /path, or uploaded PNG/JPEG/WebP).');
      return;
    }
    if (!formData.targetUrl.trim() || !sanitizeUrl(formData.targetUrl.trim(), { allowRelative: true })) {
      setFormError('Please provide a valid target link URL (e.g. /courses or https://yourlink.com).');
      return;
    }

    setActionLoading(true);
    try {
      if (editingSlide) {
        await welcomePopupApi.updateSlide(editingSlide.id, formData);
        setSuccess('Slide updated successfully.');
      } else {
        await welcomePopupApi.createSlide(formData);
        setSuccess('Slide added to welcome popup.');
      }
      setIsModalOpen(false);
      await loadSlides();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save slide');
    } finally {
      setActionLoading(false);
    }
  };

  const activeCount = slides.filter((s) => s.isActive).length;

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <DashboardLayout
        currentRole="ADMIN"
        title="Welcome Popup Manager"
        subtitle="Manage promotional images shown in the landing page welcome popup. Visitors click the image to navigate directly to your link."
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadSlides}
              disabled={loading || actionLoading}
              className="rounded-full gap-1.5 text-xs font-bold"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </Button>
            <Button
              size="sm"
              onClick={handleOpenCreate}
              className="rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white hover:shadow-md hover:shadow-blue-500/20 text-xs font-bold gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Add New Image Slide</span>
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          {/* Notification Messages */}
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

          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="rounded-[1.75rem] border-slate-200/80 bg-white shadow-xs p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Slides</p>
                  <p className="text-2xl font-black text-slate-900 mt-1">{slides.length}</p>
                </div>
                <div className="h-11 w-11 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[#2563eb]">
                  <Layers className="h-5 w-5" />
                </div>
              </div>
            </Card>

            <Card className="rounded-[1.75rem] border-slate-200/80 bg-white shadow-xs p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active in Popup</p>
                  <p className="text-2xl font-black text-emerald-600 mt-1">{activeCount}</p>
                </div>
                <div className="h-11 w-11 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </div>
            </Card>

            <Card className="rounded-[1.75rem] border-slate-200/80 bg-white shadow-xs p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Landing Page Status</p>
                  <p className="text-sm font-extrabold text-slate-900 mt-1">
                    {activeCount > 0 ? (
                      <span className="text-emerald-600 inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        Live ({activeCount} Slide{activeCount !== 1 ? 's' : ''})
                      </span>
                    ) : (
                      <span className="text-slate-400">Hidden (No active slides)</span>
                    )}
                  </p>
                </div>
                <div className="h-11 w-11 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600">
                  <Sparkles className="h-5 w-5" />
                </div>
              </div>
            </Card>
          </div>

          {/* Slides List Card */}
          <Card className="rounded-[1.75rem] border-slate-200/80 bg-white shadow-xs overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-extrabold text-slate-900">
                    Welcome Slides Catalog
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    Visitors see these promotional flyers on the landing page. Clicking an image directly navigates to the assigned URL.
                  </CardDescription>
                </div>
                <Link
                  href="/"
                  target="_blank"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563eb] hover:underline shrink-0"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Preview Landing Page</span>
                </Link>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {loading ? (
                <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-3">
                  <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
                  <span>Loading welcome slides...</span>
                </div>
              ) : slides.length === 0 ? (
                <div className="p-12 text-center text-slate-500 space-y-3">
                  <Sparkles className="h-10 w-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">No Welcome Slides Created Yet</p>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Add your first image and clickable link to create an interactive promotional popup for visitors.
                  </p>
                  <Button
                    size="sm"
                    onClick={handleOpenCreate}
                    className="rounded-full bg-[#2563eb] text-white text-xs font-bold"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Add First Slide
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {slides.map((slide, index) => (
                    <div
                      key={slide.id || index}
                      className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                    >
                      {/* Left: Thumbnail & Link Details */}
                      <div className="flex items-center gap-4 min-w-0">
                        {/* Slide Thumbnail */}
                        <div
                          className="relative h-20 w-32 sm:h-24 sm:w-44 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/80 shrink-0 shadow-2xs group cursor-pointer"
                          onClick={() => setPreviewModalSlide(slide)}
                          title="Click to view full preview"
                        >
                          <img
                            src={slide.imageUrl}
                            alt="Welcome Popup Slide"
                            className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-200"
                          />
                          <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <Eye className="h-5 w-5 drop-shadow" />
                          </div>
                        </div>

                        {/* Slide Link Info & Active Badge */}
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="outline"
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${slide.isActive
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                                }`}
                            >
                              {slide.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </div>

                          {/* Target Link */}
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1 shrink-0">
                              <LinkIcon className="h-3 w-3 text-[#2563eb]" />
                              Clickable Link:
                            </span>
                            <a
                              href={slide.targetUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-mono font-bold text-[#2563eb] hover:underline flex items-center gap-1 truncate max-w-xs sm:max-w-md"
                            >
                              <span className="truncate">{slide.targetUrl}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                          </div>

                          <p className="text-[11px] text-slate-400">
                            Clicking image in modal navigates directly to this destination.
                          </p>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleActive(slide)}
                          disabled={actionLoading}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold gap-1 text-slate-700"
                          title={slide.isActive ? 'Deactivate Slide' : 'Activate Slide'}
                        >
                          {slide.isActive ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                              <span>Deactivate</span>
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5 text-emerald-600" />
                              <span>Activate</span>
                            </>
                          )}
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenEdit(slide)}
                          disabled={actionLoading}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold gap-1 text-blue-700 border-blue-200 hover:bg-blue-50"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(slide)}
                          disabled={actionLoading}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold gap-1 text-rose-700 border-rose-200 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ========================================================
            MODAL 1: ADD / EDIT WELCOME POPUP SLIDE (IMAGE + LINK)
        ======================================================== */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
            <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-blue-50 text-[#2563eb] flex items-center justify-center">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      {editingSlide ? 'Edit Welcome Slide' : 'Add New Welcome Slide'}
                    </h3>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Set up the image and clickable URL destination.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleSaveSlide} className="p-6 space-y-4">
                {formError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-700 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Photo / Image URL & File Upload */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Photo / Banner Image <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-[11px] font-bold text-[#2563eb] hover:underline flex items-center gap-1"
                    >
                      <Upload className="h-3 w-3" />
                      <span>Upload Local Photo</span>
                    </button>
                  </div>

                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageFileUpload}
                    className="hidden"
                  />

                  <Input
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="Enter image URL or upload photo above..."
                    required
                    className="text-xs h-10 rounded-xl font-mono text-[11px]"
                  />

                  {/* Photo Preview */}
                  {formData.imageUrl && (
                    <div className="mt-3 relative h-48 w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center">
                      <img
                        src={formData.imageUrl}
                        alt="Preview"
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* Clickable Target Link URL */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Clickable Link URL <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={formData.targetUrl}
                    onChange={(e) => setFormData({ ...formData, targetUrl: e.target.value })}
                    placeholder="e.g. /courses or /register or https://yourlink.com"
                    required
                    className="text-xs h-10 rounded-xl font-mono text-[11px]"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    When visitors click this image in the welcome popup, they will be navigated to this URL.
                  </p>
                </div>

                {/* Active Checkbox */}
                <div className="pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="h-4 w-4 rounded text-[#2563eb] focus:ring-blue-500 border-slate-300"
                    />
                    <span>Active (Display in Welcome Popup)</span>
                  </label>
                </div>

                {/* Form Footer Buttons */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsModalOpen(false)}
                    className="rounded-full text-xs font-bold"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={actionLoading}
                    className="rounded-full bg-gradient-to-r from-[#2563eb] to-[#3b82f6] text-white text-xs font-bold shadow-md shadow-blue-500/20"
                  >
                    {actionLoading ? 'Saving...' : editingSlide ? 'Update Slide' : 'Save Slide'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================
            MODAL 2: FULL PREVIEW POPUP (MIRRORS LIVE EXPERIENCE)
        ======================================================== */}
        {previewModalSlide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => setPreviewModalSlide(null)}
          >
            <div
              className="relative w-full max-w-lg sm:max-w-xl rounded-[2rem] bg-white shadow-2xl border border-slate-100 overflow-hidden transform animate-in zoom-in-95 duration-200 max-h-[90dvh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 via-white to-blue-50/40 shrink-0">

                <button
                  type="button"
                  onClick={() => setPreviewModalSlide(null)}
                  className="h-8 w-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-all cursor-pointer"
                  title="Close Preview"
                >
                  <X className="h-4 w-4 stroke-[2.5]" />
                </button>
              </div>

              {/* Body: Pure Clickable Image Banner */}
              <div className="overflow-y-auto flex-1 p-4 sm:p-5">
                <a
                  href={sanitizeUrl(previewModalSlide.targetUrl, { allowRelative: true }) || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative block w-full rounded-2xl overflow-hidden bg-slate-900 shadow-sm select-none border border-slate-200/80 min-h-[220px] max-h-[420px] cursor-pointer"
                  title={`Click to open: ${previewModalSlide.targetUrl}`}
                >
                  {sanitizeUrl(previewModalSlide.imageUrl, { allowRelative: true, allowDataImage: true }) && (
                    <img
                      src={sanitizeUrl(previewModalSlide.imageUrl, { allowRelative: true, allowDataImage: true })!}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover filter blur-lg opacity-35 scale-110 pointer-events-none"
                    />
                  )}
                  <img
                    src={sanitizeUrl(previewModalSlide.imageUrl, { allowRelative: true, allowDataImage: true }) || ''}
                    alt="Welcome Banner Preview"
                    className="relative z-10 max-h-[380px] w-auto max-w-full object-contain mx-auto group-hover:scale-[1.01] transition-transform duration-200"
                  />
                  <div className="absolute bottom-3 right-3 z-20 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900/85 backdrop-blur-md text-white text-[11px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-md">
                    <span>Click to open link</span>
                    <ArrowRight className="h-3 w-3" />
                  </div>
                </a>
              </div>


            </div>
          </div>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
