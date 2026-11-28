import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import {
  Mail,
  Phone,
  Building,
  Briefcase,
  Calendar,
  Save,
  CheckCircle2,
  AlertCircle,
  MapPin,
  PhoneCall,
  ShieldCheck,
  UserCheck,
  X,
  BadgeInfo,
  Camera,
  Trash2,
  UserCircle,
  Check,
} from 'lucide-react';
import { PRESET_AVATARS } from '../constants/avatars';

export const Profile: React.FC = () => {
  const { user, refreshUser } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Profile Image State (backed by PostgreSQL via user.profile.avatar)
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [isPresetModalOpen, setIsPresetModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const avatarUrl = user?.profile?.avatar || null;

  useEffect(() => {
    if (user) {
      setFirstName(user.first_name || '');
      setLastName(user.last_name || '');
      setPhoneNumber(user.profile?.phone_number || '');
      setAddress(user.profile?.address || '');
      setEmergencyContact(user.profile?.emergency_contact || '');
    }
  }, [user]);

  // Lock background page scroll while avatar modal is open
  useEffect(() => {
    if (!isPresetModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPresetModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPresetModalOpen]);

  const persistAvatar = async (nextAvatar: string, successText: string) => {
    if (!user) return;
    setAvatarSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);
    try {
      await apiClient.patch('/employees/me/', { avatar: nextAvatar });
      localStorage.removeItem(`avatar_${user.id}`);
      await refreshUser();
      setSuccessMsg(successText);
    } catch (err: any) {
      const detail = err.response?.data?.avatar?.[0] || err.response?.data?.detail;
      setErrorMsg(detail || 'Failed to save profile picture.');
    } finally {
      setAvatarSaving(false);
    }
  };

  // Profile Picture Upload Handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Image file size exceeds the 2MB limit. Please choose a smaller photo.');
      return;
    }

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please upload a valid image file (PNG, JPG, WEBP).');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      await persistAvatar(base64String, 'Profile picture updated successfully!');
    };
    reader.readAsDataURL(file);
    // Reset input so re-uploading same file triggers change
    if (e.target) e.target.value = '';
  };

  // Preset Avatar Selection Handler
  const handleSelectPreset = async (url: string) => {
    if (!user) return;
    setIsPresetModalOpen(false);
    await persistAvatar(url, 'Profile avatar updated successfully!');
  };

  // Remove Profile Picture Handler
  const handleRemoveAvatar = async () => {
    if (!user) return;
    await persistAvatar('', 'Profile picture removed. Initials will be displayed.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      await apiClient.patch('/employees/me/', {
        first_name: firstName,
        last_name: lastName,
        phone_number: phoneNumber,
        address: address,
        emergency_contact: emergencyContact,
      });
      await refreshUser();
      setSuccessMsg('Your profile contact details have been successfully updated.');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Failed to update profile information.');
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  const initials =
    user.first_name && user.last_name
      ? `${user.first_name[0]}${user.last_name[0]}`
      : user.email[0].toUpperCase();

  return (
    <div className="space-y-6 w-full">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Account & Employee Profile</h1>
          <p className="text-sm text-slate-500 mt-1">
            Review your organizational hierarchy, corporate role, and personal emergency contacts.
          </p>
        </div>
      </div>

      {/* Action Alerts */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-2xl text-sm flex items-center justify-between shadow-2xs animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-medium">{successMsg}</span>
          </div>
          <button
            onClick={() => setSuccessMsg(null)}
            className="text-emerald-700 hover:text-emerald-900 font-bold ml-4 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 text-rose-900 border border-rose-200 rounded-2xl text-sm flex items-center justify-between shadow-2xs animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span className="font-medium">{errorMsg}</span>
          </div>
          <button
            onClick={() => setErrorMsg(null)}
            className="text-rose-700 hover:text-rose-900 font-bold ml-4 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Overview Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-2xs flex flex-col sm:flex-row items-center sm:items-start gap-6">
        {/* Profile Avatar with Photo Management */}
        <div className="relative group shrink-0">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-linear-to-br from-indigo-600 to-indigo-700 text-white flex items-center justify-center font-black text-2xl tracking-tight shadow-md border-2 border-indigo-100">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={user.full_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{initials}</span>
            )}
          </div>
          {/* Quick Hover Overlay */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Upload new photo"
            className="absolute inset-0 bg-slate-900/50 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-xs font-bold gap-1 cursor-pointer backdrop-blur-2xs"
          >
            <Camera className="w-5 h-5" />
            <span>Change</span>
          </button>
        </div>

        {/* User Info & Image Action Buttons */}
        <div className="flex-1 min-w-0 text-center sm:text-left space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              {/* Name (Role and Active Member badges removed as requested) */}
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {user.full_name}
              </h2>
            </div>

            {/* Avatar Action Controls */}
            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
              />

              <button
                type="button"
                disabled={avatarSaving}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:scale-98 text-slate-700 text-xs font-bold shadow-2xs transition cursor-pointer disabled:opacity-50"
              >
                <Camera className="w-3.5 h-3.5 text-indigo-600" />
                <span>{avatarUrl ? 'Update Photo' : 'Add Photo'}</span>
              </button>

              <button
                type="button"
                disabled={avatarSaving}
                onClick={() => setIsPresetModalOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 active:scale-98 text-slate-700 text-xs font-bold shadow-2xs transition cursor-pointer disabled:opacity-50"
              >
                <UserCircle className="w-3.5 h-3.5 text-indigo-600" />
                <span>Choose Avatar</span>
              </button>

              {avatarUrl && (
                <button
                  type="button"
                  disabled={avatarSaving}
                  onClick={handleRemoveAvatar}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50/60 hover:bg-rose-100/80 active:scale-98 text-rose-700 text-xs font-bold shadow-2xs transition cursor-pointer disabled:opacity-50"
                  title="Remove custom photo and restore initials"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>Remove Photo</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 sm:gap-6 text-sm text-slate-600 pt-2 border-t border-slate-100">
            <span className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="font-semibold text-slate-800">{user.email}</span>
            </span>
            <span className="flex items-center gap-2">
              <Building className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="font-semibold text-slate-800">
                {user.profile?.department_name || 'General Department'}
              </span>
            </span>
            <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
              ID: {user.profile?.employee_code || `EMP-${user.id.toString().padStart(4, '0')}`}
            </span>
          </div>
        </div>
      </div>

      {/* Preset Avatars Selection Modal */}
      {isPresetModalOpen &&
        createPortal(
          <>
            {/* Solid Dimming Backdrop */}
            <div
              className="modal-backdrop"
              style={{ position: 'fixed', inset: 0, zIndex: 9998 }}
              onClick={() => setIsPresetModalOpen(false)}
            />

            {/* Strictly Viewport-Centered Dialog Wrapper */}
            <div
              style={{
                position: 'fixed',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                zIndex: 9999,
                width: 'min(48rem, calc(100vw - 2rem))',
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="choose-avatar-title"
                className="modal-card bg-white dark:bg-slate-900 rounded-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[85vh]"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                      <UserCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 id="choose-avatar-title" className="text-base font-bold text-slate-900 dark:text-white">
                        Choose Profile Avatar
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Select an avatar from your library or upload a custom image.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPresetModalOpen(false)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                    title="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto min-h-0 py-4 pr-1">
                  <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-7 gap-3 sm:gap-3.5">
                    {PRESET_AVATARS.map((av, idx) => {
                      const isSelected = avatarUrl === av;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectPreset(av)}
                          className={`relative rounded-xl overflow-hidden cursor-pointer border-2 transition-all duration-150 aspect-square group shadow-2xs focus:outline-hidden ${isSelected
                            ? 'border-indigo-600 ring-2 ring-indigo-500/30 scale-98'
                            : 'border-slate-200 dark:border-slate-700 hover:border-indigo-400 hover:shadow-md hover:scale-102'
                            }`}
                        >
                          <img
                            src={av}
                            alt={`Avatar option ${idx + 1}`}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                          {isSelected && (
                            <div className="absolute inset-0 bg-indigo-600/30 flex items-center justify-center">
                              <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-md">
                                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                              </div>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs sm:text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950 transition cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Upload custom photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPresetModalOpen(false)}
                    className="px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </>,
          document.body
        )}

      {/* Two Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Employment Details Card (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-2xs space-y-6 h-fit">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Employment Details
            </h3>
          </div>

          <div className="space-y-5">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Department
              </span>
              <p className="mt-1.5 text-sm sm:text-base text-slate-900 font-semibold flex items-center gap-2.5">
                <Building className="w-4 h-4 text-slate-400 shrink-0" />
                {user.profile?.department_name || 'Unassigned'}
              </p>
            </div>

            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Job Designation
              </span>
              <p className="mt-1.5 text-sm sm:text-base text-slate-900 font-semibold flex items-center gap-2.5">
                <Briefcase className="w-4 h-4 text-slate-400 shrink-0" />
                {user.profile?.designation || 'Staff Associate'}
              </p>
            </div>

            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Reporting Manager
              </span>
              <div className="mt-1.5 text-sm sm:text-base text-slate-900 font-semibold">
                <p className="flex items-center gap-2.5">
                  <UserCheck className="w-4 h-4 text-slate-400 shrink-0" />
                  {user.profile?.manager_name || 'Direct Executive Report'}
                </p>
                {user.profile?.manager_email && (
                  <p className="text-xs text-slate-500 font-normal pl-6.5 mt-0.5">
                    {user.profile.manager_email}
                  </p>
                )}
              </div>
            </div>

            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Official Joining Date
              </span>
              <p className="mt-1.5 text-sm sm:text-base text-slate-900 font-semibold flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                {user.profile?.joining_date
                  ? new Date(user.profile.joining_date).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })
                  : 'Recorded upon onboarding'}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 bg-slate-50/80 p-4 rounded-xl border border-slate-200/70 flex items-start gap-3">
            <BadgeInfo className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-600 leading-relaxed">
              Organizational hierarchy, reporting lines, and employee IDs are managed centrally by HR Administration.
            </p>
          </div>
        </div>

        {/* Right Column: Personal & Emergency Contact Form Card (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-2xs space-y-7">
          <div className="border-b border-slate-100 pb-3.5">
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              Personal & Emergency Contact Information
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Update your direct phone contact and urgent notification channels.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* First & Last Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider mb-2">
                  First Name
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-4 py-3 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-600 bg-white text-slate-900 shadow-2xs transition"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Last Name
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-4 py-3 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-600 bg-white text-slate-900 shadow-2xs transition"
                />
              </div>
            </div>

            {/* Direct Phone & Emergency Contact */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Direct Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 sm:top-4" />
                  <input
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-600 bg-white text-slate-900 shadow-2xs transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Emergency Contact
                </label>
                <div className="relative">
                  <PhoneCall className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 sm:top-4" />
                  <input
                    type="text"
                    placeholder="Name & Relationship (e.g. Spouse / +1...)"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-600 bg-white text-slate-900 shadow-2xs transition"
                  />
                </div>
              </div>
            </div>

            {/* Residential Address */}
            <div>
              <label className="block text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider mb-2">
                Residential Address
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <textarea
                  rows={3}
                  placeholder="Street address, Suite / Apt, City, State, Postal Code"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-600 bg-white text-slate-900 shadow-2xs resize-none transition"
                />
              </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white text-sm font-bold shadow-xs transition disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Contact Info</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Change Password Card */}
          <div className="pt-6 border-t border-slate-100 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h4 className="text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wider">
                Account Security & Password
              </h4>
            </div>
            <p className="text-xs sm:text-sm text-slate-500">
              Regularly update your login credentials to protect your employee account and time-off records.
            </p>

            <ProfilePasswordSection />
          </div>
        </div>
      </div>
    </div>
  );
};

const ProfilePasswordSection: React.FC = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(null);
    setError(null);

    if (newPassword !== confirmPassword) {
      setError('New password and confirm password do not match.');
      setLoading(false);
      return;
    }

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      setLoading(false);
      return;
    }

    try {
      await apiClient.post('/auth/change-password/', {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setSuccess('Your password has been changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to change password. Please check your current password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-slate-50/80 p-5 rounded-2xl border border-slate-200/80">
      {success && (
        <div className="p-3.5 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 bg-rose-50 text-rose-900 border border-rose-200 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Current Password</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="w-full px-4 py-2.5 sm:py-3 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-600 bg-white text-slate-900 shadow-2xs transition"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">New Password</label>
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Min 8 characters"
            className="w-full px-4 py-2.5 sm:py-3 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-600 bg-white text-slate-900 shadow-2xs transition"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Confirm New Password</label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-type new password"
            className="w-full px-4 py-2.5 sm:py-3 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-600 bg-white text-slate-900 shadow-2xs transition"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-xs transition active:scale-98 disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Updating...' : 'Update Password'}
        </button>
      </div>
    </form>
  );
};
