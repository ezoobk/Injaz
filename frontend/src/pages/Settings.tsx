import React, { useState, useEffect } from 'react';
import { User, Shield, Save, Key } from 'lucide-react';
import { getMyProfile, updateProfile, changePassword, type UserProfileDto } from '../api/account';
import { useTranslation } from 'react-i18next';

const Settings: React.FC = () => {
  const { t } = useTranslation();
  
  const [profile, setProfile] = useState<UserProfileDto | null>(null);
  const [profileForm, setProfileForm] = useState({ name: '', phoneNumber: '' });
  
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await getMyProfile();
        setProfile(data);
        setProfileForm({ name: data.name || '', phoneNumber: data.phoneNumber || '' });
      } catch (error) {
        console.error('Failed to load profile', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile(profileForm);
      alert(t('profileUpdatedSuccess', 'Profile updated successfully!'));
      
      // Update local state
      if (profile) {
        setProfile({ ...profile, name: profileForm.name, phoneNumber: profileForm.phoneNumber });
      }
    } catch (error) {
      console.error('Failed to update profile', error);
      alert(t('profileUpdateFailed', 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      alert(t('passwordsDoNotMatch', 'New passwords do not match.'));
      return;
    }
    
    setSavingPassword(true);
    try {
      await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      alert(t('passwordUpdatedSuccess', 'Password updated successfully!'));
      
      // Clear form
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error: any) {
      console.error('Failed to update password', error);
      alert(error.response?.data?.Message || t('passwordUpdateFailed', 'Failed to update password. Please check your current password.'));
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">{t('loadingProfile', 'Loading profile...')}</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center">
          <User className="me-2 text-indigo-600" /> {t('settings')}
        </h1>
      </div>

      {/* Profile Information Card */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center">
          <User size={20} className="text-indigo-600 me-2" />
          <h2 className="text-lg font-bold text-slate-800">{t('profileInformation', 'Profile Information')}</h2>
        </div>
        <div className="p-6">
          <form onSubmit={handleSaveProfile} className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">{t('fullNameLabel')}</label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">{t('phoneNumber')}</label>
                <input
                  type="text"
                  value={profileForm.phoneNumber}
                  onChange={(e) => setProfileForm({ ...profileForm, phoneNumber: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="+1234567890"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">{t('emailAddressLabel')}</label>
                <input
                  type="email"
                  disabled
                  value={profile?.email || ''}
                  className="w-full px-4 py-2 border border-slate-200 bg-slate-50 rounded-lg text-slate-500 cursor-not-allowed"
                />
                <p className="text-xs text-slate-400 mt-1">{t('emailCannotBeChanged', 'Email cannot be changed.')}</p>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">{t('systemRole')}</label>
                <input
                  type="text"
                  disabled
                  value={profile?.role || ''}
                  className="w-full px-4 py-2 border border-slate-200 bg-slate-50 rounded-lg text-slate-500 cursor-not-allowed uppercase text-sm font-bold tracking-wider"
                />
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-indigo-700 transition-colors flex items-center disabled:opacity-50"
              >
                <Save size={18} className="me-2" />
                {savingProfile ? t('saving', 'Saving...') : t('saveProfile', 'Save Profile')}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Security Card */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center">
          <Shield size={20} className="text-red-500 me-2" />
          <h2 className="text-lg font-bold text-slate-800">{t('security', 'Security')}</h2>
        </div>
        <div className="p-6">
          <form onSubmit={handleUpdatePassword} className="space-y-4 max-w-xl">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">{t('currentPassword', 'Current Password')}</label>
              <input
                type="password"
                required
                value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">{t('newPassword', 'New Password')}</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">{t('confirmPassword', 'Confirm Password')}</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <button
                type="submit"
                disabled={savingPassword}
                className="bg-red-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-red-700 transition-colors flex items-center disabled:opacity-50"
              >
                <Key size={18} className="me-2" />
                {savingPassword ? t('updating', 'Updating...') : t('updatePassword', 'Update Password')}
              </button>
            </div>
          </form>
        </div>
      </div>

    </div>
  );
};

export default Settings;
