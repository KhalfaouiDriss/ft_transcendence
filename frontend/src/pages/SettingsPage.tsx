import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { EnableTwoFactorModal } from '@/components/profile/EnableTwoFactorModal';
import { DisableTwoFactorModal } from '@/components/profile/DisableTwoFactorModal';
import { DeleteAccountModal } from '@/components/profile/DeleteAccountModal';
import { UserService } from '@/services/user.service';
import { stompService } from '@/services/stomp.service';
import { getApiErrorMessage } from '@/services/api';

export const SettingsPage: React.FC = () => {
  const { user, updateUser, logout, enable2FA, disable2FA, addNotification } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const is42User = Boolean(user?.oauthProvider);
  const isTwoFactorActive = Boolean(user?.is2faEnabled);
  const [nickname, setNickname] = useState(user?.nickname || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [is2FAModalOpen, setIs2FAModalOpen] = useState(false);
  const [isDisable2FAModalOpen, setIsDisable2FAModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [twoFactorError, setTwoFactorError] = useState('');

  useEffect(() => {
    setNickname(user?.nickname || '');
    setEmail(user?.email || '');
  }, [user?.nickname, user?.email]);

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountError('');
    if (is42User) {
      showToast('42 Intra accounts cannot change nickname or email.', 'warning');
      return;
    }
    try {
      const updatedUser = await UserService.updateMe({ nickname, email });
      updateUser(updatedUser);
      showToast('Account information updated successfully!', 'success');
      addNotification('Your account information was updated.', 'security');
    } catch (e: unknown) {
      const message = getApiErrorMessage(e, 'Failed to update profile');
      setAccountError(message);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordErrors({});
    if (is42User) {
      showToast('42 Intra accounts cannot change password on Aitquiz.', 'warning');
      return;
    }

    if (!currentPassword.trim()) {
      setPasswordErrors({ currentPassword: 'Please enter your current password' });
      return;
    }

    if (!newPassword.trim()) {
      setPasswordErrors({ newPassword: 'Please enter a new password' });
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      setPasswordErrors({ newPassword: 'New password must be between 8 and 128 characters' });
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordErrors({ newPassword: 'New password cannot be the same as current password.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordErrors({ confirmPassword: 'New password and confirmation do not match' });
      return;
    }

    try {
      await UserService.changePassword({ currentPassword, newPassword });
      showToast('Password updated successfully.', 'success');
      addNotification('Your password was changed successfully.', 'security');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (e: unknown) {
      const message = getApiErrorMessage(e, 'Failed to update password');
      setPasswordErrors({ form: message });
    }
  };

  const handleToggle2FA = () => {
    setTwoFactorError('');
    if (!isTwoFactorActive) {
      setIs2FAModalOpen(true);
    } else {
      setIsDisable2FAModalOpen(true);
    }
  };

  const handleConfirmDisable2FA = async (code: string) => {
    setTwoFactorError('');
    try {
      await disable2FA(code);
      setIsDisable2FAModalOpen(false);
      showToast('Two-Factor Authentication disabled.', 'success');
      addNotification('Two-factor authentication was disabled.', 'security');
    } catch (e: unknown) {
      setTwoFactorError(getApiErrorMessage(e, 'Failed to disable 2FA. Incorrect code.'));
    }
  };

  const handleVerify2FA = async (code: string) => {
    setTwoFactorError('');
    try {
      await enable2FA(code);
      setIs2FAModalOpen(false);
      showToast('Two-Factor Authentication enabled successfully!', 'success');
      addNotification('Two-factor authentication is now enabled on your account.', 'security');
    } catch (e: unknown) {
      setTwoFactorError(getApiErrorMessage(e, 'Failed to verify code'));
    }
  };

  const handleOpenDeleteModal = () => {
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDeleteAccount = async () => {
    try {
      setIsDeletingAccount(true);
      // Disconnect active WebSocket subscriptions before the backend session is invalidated
      stompService.disconnect();
      await UserService.deleteMe();
      showToast('Account deleted successfully.', 'info');
      await logout();
      navigate('/login');
    } catch (e: unknown) {
      showToast(getApiErrorMessage(e, 'Failed to delete account'), 'error');
    } finally {
      setIsDeletingAccount(false);
      setIsDeleteModalOpen(false);
    }
  };

  return (
    <>
      <section id="settings">
        <div className="grid grid-cols-2 gap-[20px] max-[900px]:grid-cols-1">
          {/* ACCOUNT INFORMATION */}
          <Card variant="settings" hoverable={false}>
            <div className="flex items-center justify-between gap-[10px] mb-[5px]">
              <h2 className="text-[1rem] text-white font-[850]">Account Information</h2>
              {is42User && (
                <Badge variant="yellow" appearance="subtle" shape="pill" size="custom" uppercase={false} className="px-[10px] py-[3px] text-[0.68rem] shadow-[0_0_12px_rgba(250,204,21,0.12)]">
                  <span aria-hidden="true" className="w-[6px] h-[6px] rounded-full bg-yellow animate-pulse" />
                  42 Intra Linked
                </Badge>
              )}
            </div>
            <p className="mb-[20px] text-muted text-[0.75rem] leading-[1.5]">
              {is42User
                ? 'Your account is authenticated via 42 Intra. Nickname, email, and avatar modifications are locked.'
                : 'Update the information associated with your Aitquiz account.'}
            </p>

            {is42User && (
              <div className="mb-[18px] p-[12px_14px] rounded-[12px] border border-yellow/20 bg-yellow/5 flex items-start gap-[10px]">
                <span className="text-[0.95rem] leading-none shrink-0 mt-[2px]">🔒</span>
                <div className="text-[0.72rem] text-muted leading-[1.45]">
                  <strong className="text-white font-[750]">Managed upstream by 42 School:</strong> Nickname, email, and profile avatar are bound to your intra account to preserve tournament identity and ranking records.
                </div>
              </div>
            )}

            <form onSubmit={handleSaveAccount}>
              {accountError && <p role="alert" className="text-red mb-[16px]">{accountError}</p>}
              <div className="mb-[17px]">
                <div className="flex items-center justify-between mb-[7px]">
                  <label htmlFor="profile-nickname" className="text-muted text-[0.72rem] font-[750]">Nickname</label>
                  {is42User && (
                    <span className="text-[0.65rem] text-muted/80 font-[600]">
                      Locked by 42 Intra
                    </span>
                  )}
                </div>
                <Input variant="compact" id="profile-nickname"
                  inputClassName={is42User ? 'select-none' : ''}
                  autoComplete="nickname"
                  type="text"
                  maxLength={10}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  disabled={is42User}
                  title={is42User ? 'Nickname cannot be changed for 42 Intra accounts' : undefined}
                />
              </div>

              <div className="mb-[17px]">
                <div className="flex items-center justify-between mb-[7px]">
                  <label htmlFor="profile-email" className="text-muted text-[0.72rem] font-[750]">Email Address</label>
                  {is42User && (
                    <span className="text-[0.65rem] text-muted/80 font-[600]">
                      Locked by 42 Intra
                    </span>
                  )}
                </div>
                <Input variant="compact" id="profile-email"
                  inputClassName={is42User ? 'select-none' : ''}
                  autoComplete="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={is42User}
                  title={is42User ? 'Email cannot be changed for 42 Intra accounts' : undefined}
                />
              </div>

              <Button variant="unstyled" size="custom"
                className={`p-[12px_20px] rounded-[10px] border-none text-[0.8rem] font-[900] transition-colors duration-200 ${
                  is42User
                    ? 'bg-white/10 text-muted/60 cursor-not-allowed border border-white/5 opacity-60'
                    : 'bg-yellow text-[#111] cursor-pointer hover:bg-[#fde047]'
                }`}
                type="submit"
                disabled={is42User}
              >
                {is42User ? 'Profile Locked by 42 Intra' : 'Save Changes'}
              </Button>
            </form>
          </Card>

          {/* CHANGE PASSWORD */}
          <Card variant="settings" hoverable={false}>
            <div className="flex items-center justify-between gap-[10px] mb-[5px]">
              <h2 className="text-[1rem] text-white font-[850]">Change Password</h2>
              {is42User && (
                <Badge variant="yellow" appearance="subtle" shape="pill" size="custom" uppercase={false} className="!gap-[5px] px-[10px] py-[3px] text-[0.68rem]">
                  OAuth 2.0
                </Badge>
              )}
            </div>
            <p className="mb-[20px] text-muted text-[0.75rem] leading-[1.5]">
              {is42User
                ? 'Password management is disabled because your account authenticates through 42 Intra.'
                : 'Use a strong password that you do not use on other websites.'}
            </p>

            {is42User ? (
              <div className="flex flex-col gap-[16px]">
                <div className="p-[16px] rounded-[14px] border border-yellow/25 bg-gradient-to-br from-yellow/10 via-yellow/5 to-transparent flex flex-col gap-[10px]">
                  <div className="flex items-center gap-[10px]">
                    <div className="w-[34px] h-[34px] rounded-[10px] bg-yellow/15 border border-yellow/30 flex items-center justify-center text-yellow text-[1rem]">
                      🛡️
                    </div>
                    <div>
                      <div className="text-[0.82rem] font-[850] text-white">42 Single Sign-On Active</div>
                      <div className="text-[0.68rem] text-yellow/90 font-[700]">No local Aitquiz password required</div>
                    </div>
                  </div>
                  <p className="text-muted text-[0.72rem] leading-[1.5]">
                    You are authenticated via <strong className="text-white">42 Intra OAuth</strong>. Your login credentials are protected by 42 School. No password is stored on this platform.
                  </p>
                  <div className="pt-[2px]">
                    <a
                      href="https://profile.intra.42.fr"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-[6px] text-yellow hover:text-white text-[0.74rem] font-[800] transition-colors duration-200 no-underline group"
                    >
                      Manage 42 credentials at profile.intra.42.fr
                      <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
                    </a>
                  </div>
                </div>

                <div className="space-y-[14px] opacity-40 select-none pointer-events-none">
                  <div>
                    <label htmlFor="profile-managed-current-password" className="block mb-[7px] text-muted text-[0.72rem] font-[750]">Current Password</label>
                    <Input variant="compact" id="profile-managed-current-password" inputClassName="disabled:!text-muted"
                      type="password"
                      value="••••••••••••"
                      disabled
                      readOnly
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-managed-new-password" className="block mb-[7px] text-muted text-[0.72rem] font-[750]">New Password</label>
                    <Input variant="compact" id="profile-managed-new-password" inputClassName="disabled:!text-muted"
                      type="password"
                      value="••••••••••••"
                      disabled
                      readOnly
                    />
                  </div>
                </div>

                <Button variant="unstyled" size="custom"
                  className="p-[12px_20px] rounded-[10px] border border-white/10 bg-white/5 text-muted/60 text-[0.8rem] font-[900] cursor-not-allowed opacity-50"
                  type="button"
                  disabled
                >
                  Password Disabled for 42 Intra
                </Button>
              </div>
            ) : (
              <form onSubmit={handleUpdatePassword}>
                {passwordErrors.form && <p role="alert" className="text-red mb-[16px]">{passwordErrors.form}</p>}
                <div className="mb-[17px]">
                  <label htmlFor="profile-current-password" className="block mb-[7px] text-muted text-[0.72rem] font-[750]">Current Password</label>
                  <Input variant="compact" id="profile-current-password" autoComplete="current-password"
                    error={passwordErrors.currentPassword}
                    type="password"
                    placeholder="Current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </div>

                <div className="mb-[17px]">
                  <label htmlFor="profile-new-password" className="block mb-[7px] text-muted text-[0.72rem] font-[750]">New Password</label>
                  <Input variant="compact" id="profile-new-password" autoComplete="new-password"
                    error={passwordErrors.newPassword}
                    type="password"
                    placeholder="New password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>

                <div className="mb-[17px]">
                  <label htmlFor="profile-confirm-password" className="block mb-[7px] text-muted text-[0.72rem] font-[750]">Confirm New Password</label>
                  <Input variant="compact" id="profile-confirm-password" autoComplete="new-password"
                    error={passwordErrors.confirmPassword}
                    type="password"
                    placeholder="Confirm password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>

                <Button variant="unstyled" size="custom" className="p-[12px_20px] rounded-[10px] border-none bg-yellow text-[#111] text-[0.8rem] font-[900] cursor-pointer transition-colors duration-200 hover:bg-[#fde047]" type="submit">
                  Update Password
                </Button>
              </form>
            )}
          </Card>

          {/* SECURITY OPTIONS */}
          <Card variant="settings" hoverable={false}>
            <h2 className="mb-[5px] text-[1rem] text-white font-[850]">Security</h2>
            <p className="mb-[22px] text-muted text-[0.75rem] leading-[1.5]">
              Protect your account with additional security features.
            </p>

            <div className="flex items-center justify-between gap-[15px] py-[16px] border-b border-border last:border-b-0">
              <div>
                <div className="text-[0.82rem] font-[850] text-white">Two-Factor Authentication</div>
                <div className="mt-[4px] text-muted text-[0.7rem]">
                  Add another layer of security to your account.
                </div>
              </div>
              <Button variant="unstyled" size="custom"
                type="button"
                className={`relative shrink-0 w-[44px] h-[24px] rounded-[20px] border-none cursor-pointer transition-colors duration-300 ${isTwoFactorActive ? 'bg-yellow' : 'bg-white/15'}`}
                onClick={handleToggle2FA}
                role="switch"
                aria-label="Two-factor authentication"
                aria-checked={isTwoFactorActive}
              >
                <span className={`absolute top-[4px] w-[16px] h-[16px] rounded-full transition-all duration-300 ${isTwoFactorActive ? 'left-[24px] bg-[#111]' : 'left-[4px] bg-white'}`} />
              </Button>
            </div>
          </Card>

          {/* ACCOUNT DANGER ZONE */}
          <Card variant="settings" hoverable={false}>
            <h2 className="mb-[5px] text-[1rem] text-white font-[850]">Account Management</h2>
            <p className="mb-[22px] text-muted text-[0.75rem] leading-[1.5]">
              Manage your account data and account deletion.
            </p>

            <div className="mt-[20px] p-[22px] rounded-[18px] border border-red-500/30 bg-red-500/5">
              <h2 className="text-red-500 text-[0.95rem] mb-0">Delete Account</h2>
              <p className="mt-[7px] text-muted text-[0.72rem] leading-[1.5] mb-0">
                Deleting your account is permanent. Your profile, statistics, ranking
                history, and personal data will be permanently removed.
              </p>
              <Button variant="unstyled" size="custom"
                type="button"
                className="mt-[15px] p-[11px_16px] rounded-[9px] border border-red-500 bg-transparent text-red-500 text-[0.75rem] font-[900] cursor-pointer transition-colors duration-200 hover:bg-red-500 hover:text-[#111]"
                onClick={handleOpenDeleteModal}
              >
                Delete My Account
              </Button>
            </div>
          </Card>
        </div>
      </section>

      <EnableTwoFactorModal
        isOpen={is2FAModalOpen}
        onClose={() => setIs2FAModalOpen(false)}
        onVerify={handleVerify2FA}
        error={twoFactorError}
      />

      <DisableTwoFactorModal
        isOpen={isDisable2FAModalOpen}
        onClose={() => setIsDisable2FAModalOpen(false)}
        onConfirm={handleConfirmDisable2FA}
        error={twoFactorError}
      />

      <DeleteAccountModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDeleteAccount}
        isLoading={isDeletingAccount}
      />

    </>
  );
};
