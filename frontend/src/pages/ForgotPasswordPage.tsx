import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContainerLayout } from '@/components/auth/AuthContainerLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/app/providers/AuthProvider';
import { ApiClient, getApiErrorMessage } from '@/services/api';

interface PasswordResetRequestResponse {
  data: boolean;
}

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { logout } = useAuth();

  const [step, setStep] = useState<'email' | 'code' | 'password'>('email');
  const [isLoading, setIsLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(30);

  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout>;
    if (step === 'code' && timeLeft > 0) {
      timerId = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
    }
    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [step, timeLeft]);

  const handleResend = async () => {
    if (timeLeft > 0) return;
    try {
      setIsLoading(true);
      const response = await ApiClient.post<PasswordResetRequestResponse>('/auth/forgot-password', { email });
      if (!response.data) {
        setStep('email');
        setErrors({ email: 'No account was found with this email address.' });
        showToast('No account was found with this email address.', 'error');
        return;
      }
      setTimeLeft(30);
      showToast('Reset code resent successfully.', 'success');
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, 'Failed to resend code.'), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setErrors({ email: 'Email is required' });
      return;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setErrors({ email: 'Enter a valid email address' });
      return;
    }

    setErrors({});
    setIsLoading(true);
    try {
      const response = await ApiClient.post<PasswordResetRequestResponse>('/auth/forgot-password', { email });
      if (!response.data) {
        setErrors({ email: 'No account was found with this email address.' });
        showToast('No account was found with this email address.', 'error');
        return;
      }
      showToast('Verification code sent to your email', 'success');
      setStep('code');
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, 'Failed to send verification code.'), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) {
      setErrors({ code: 'Verification code is required' });
      return;
    } else if (!/^\d{6}$/.test(code)) {
      setErrors({ code: 'Enter the 6-digit verification code' });
      return;
    }

    setErrors({});
    setIsLoading(true);
    try {
      await ApiClient.post('/auth/verify-reset-code', { email, code });
      setStep('password');
      showToast('Code verified! Now create your new password.', 'success');
    } catch (err: unknown) {
      const message = getApiErrorMessage(err, 'Invalid or expired verification code.');
      setErrors({ code: message });
      showToast(message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};
    if (!newPassword) {
      newErrors.newPassword = 'Password is required';
    } else if (newPassword.length < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters';
    }

    if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords must match';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsLoading(true);
    try {
      await ApiClient.post('/auth/reset-password', { email, code, newPassword });
      await logout();
      showToast('Password reset successfully! Please login again.', 'success');
      navigate('/login', { replace: true });
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, 'Failed to reset password.'), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContainerLayout mode="forgot-password">
      <div className="grid grid-cols-1 p-[4px] bg-black/35 rounded-[12px] mb-[22px] border border-white/5">
        <Link
          to="/login"
          className="border-none py-[10px] px-[14px] rounded-[9px] text-[0.92rem] font-bold cursor-pointer transition-all text-center no-underline bg-yellow !text-[#111] shadow-[0_4px_15px_rgba(250,204,21,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow"
        >
          Back to Login
        </Link>
      </div>

      {/* STEP PROGRESS INDICATOR */}
      <div className="flex items-center justify-between gap-[8px] mb-[24px] px-[4px]" aria-label="Password Reset Steps">
        <div className="flex items-center gap-[6px]">
          <span
            className={`w-[22px] h-[22px] rounded-full text-[0.72rem] font-black flex items-center justify-center transition-colors ${
              step === 'email'
                ? 'bg-yellow text-[#111]'
                : 'bg-green/20 text-green border border-green/30'
            }`}
          >
            {step === 'email' ? '1' : '✓'}
          </span>
          <span className={`text-[0.78rem] font-semibold ${step === 'email' ? 'text-white' : 'text-muted'}`}>
            Email
          </span>
        </div>

        <div className="flex-1 h-[1px] bg-border mx-[4px]" />

        <div className="flex items-center gap-[6px]">
          <span
            className={`w-[22px] h-[22px] rounded-full text-[0.72rem] font-black flex items-center justify-center transition-colors ${
              step === 'code'
                ? 'bg-yellow text-[#111]'
                : step === 'password'
                ? 'bg-green/20 text-green border border-green/30'
                : 'bg-white/10 text-muted'
            }`}
          >
            {step === 'password' ? '✓' : '2'}
          </span>
          <span className={`text-[0.78rem] font-semibold ${step === 'code' ? 'text-white' : 'text-muted'}`}>
            Verify
          </span>
        </div>

        <div className="flex-1 h-[1px] bg-border mx-[4px]" />

        <div className="flex items-center gap-[6px]">
          <span
            className={`w-[22px] h-[22px] rounded-full text-[0.72rem] font-black flex items-center justify-center transition-colors ${
              step === 'password'
                ? 'bg-yellow text-[#111]'
                : 'bg-white/10 text-muted'
            }`}
          >
            3
          </span>
          <span className={`text-[0.78rem] font-semibold ${step === 'password' ? 'text-white' : 'text-muted'}`}>
            Password
          </span>
        </div>
      </div>

      <div className="animate-auth-form-fade w-full">
        {/* STEP 1: EMAIL */}
        {step === 'email' && (
          <form onSubmit={handleEmailSubmit} noValidate className="w-full">
            <div className="mb-[20px]">
              <h2 className="text-[1.65rem] max-[500px]:text-[1.4rem] tracking-[-0.04em] mb-[6px] text-white font-bold">
                Forgot Password?
              </h2>
              <p className="text-muted text-[0.88rem] max-[500px]:text-[0.82rem] mb-[20px]">
                Enter your email address to receive a verification code.
              </p>
            </div>

            <Input
              label="Email"
              type="email"
              id="forgotEmail"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              required
            />

            <div className="mt-[20px] max-[480px]:mt-[16px]">
              <Button type="submit" variant="primary" fullWidth isLoading={isLoading}>
                Send Verification Code →
              </Button>
            </div>
          </form>
        )}

        {/* STEP 2: VERIFICATION CODE */}
        {step === 'code' && (
          <form onSubmit={handleCodeSubmit} noValidate className="w-full">
            <div className="mb-[20px]">
              <h2 className="text-[1.65rem] max-[500px]:text-[1.4rem] tracking-[-0.04em] mb-[6px] text-white font-bold">
                Verify Email
              </h2>
              <p className="text-muted text-[0.88rem] max-[500px]:text-[0.82rem] mb-[20px]">
                Enter the code sent to <strong className="text-white">{email}</strong>.
              </p>
            </div>

            <Input
              label="Verification Code"
              type="text"
              id="forgotCode"
              placeholder="Enter 6-digit code"
              autoComplete="one-time-code"
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              error={errors.code}
              required
            />

            <div className="mt-[20px] max-[480px]:mt-[16px]">
              <Button type="submit" variant="primary" fullWidth isLoading={isLoading}>
                Verify Code →
              </Button>
            </div>

            <div className="mt-[20px] flex items-center justify-between text-[0.85rem] max-[480px]:flex-col max-[480px]:gap-[10px]">
              <Button variant="text" size="custom"
                type="button"
                onClick={() => setStep('email')}
                className="text-muted cursor-pointer hover:text-white transition-colors"
              >
                ← Change Email
              </Button>

              {timeLeft > 0 ? (
                <span className="text-muted text-[0.85rem]">
                  Resend in <strong className="text-yellow">{timeLeft}s</strong>
                </span>
              ) : (
                <Button variant="text" size="custom"
                  type="button"
                  onClick={handleResend}
                  className="text-yellow cursor-pointer font-semibold hover:underline focus-visible:rounded"
                  disabled={isLoading}
                >
                  Resend Code
                </Button>
              )}
            </div>
          </form>
        )}

        {/* STEP 3: CREATE NEW PASSWORD (INLINE & FULLY RESPONSIVE) */}
        {step === 'password' && (
          <form onSubmit={handlePasswordSubmit} noValidate className="w-full">
            <div className="mb-[20px]">
              <div className="inline-flex items-center gap-[6px] px-[8px] py-[3px] rounded-full text-[0.72rem] font-bold bg-green/10 text-green border border-green/20 mb-[8px]">
                <span>✓ Code Verified</span>
              </div>
              <h2 className="text-[1.65rem] max-[500px]:text-[1.4rem] tracking-[-0.04em] mb-[6px] text-white font-bold">
                Create New Password
              </h2>
              <p className="text-muted text-[0.88rem] max-[500px]:text-[0.82rem] mb-[20px]">
                Please enter and confirm your new secure password.
              </p>
            </div>

            <Input
              label="New Password"
              type="password"
              id="newPasswordInput"
              placeholder="Enter new password (min. 8 characters)"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              isPasswordToggleable
              error={errors.newPassword}
              required
            />

            <div className="mt-[16px] max-[480px]:mt-[12px]">
              <Input
                label="Confirm Password"
                type="password"
                id="confirmPasswordInput"
                placeholder="Confirm new password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                isPasswordToggleable
                error={errors.confirmPassword}
                required
              />
            </div>

            <div className="mt-[24px] max-[480px]:mt-[18px]">
              <Button type="submit" variant="primary" fullWidth isLoading={isLoading}>
                Confirm Reset & Login →
              </Button>
            </div>
          </form>
        )}
      </div>
    </AuthContainerLayout>
  );
};
