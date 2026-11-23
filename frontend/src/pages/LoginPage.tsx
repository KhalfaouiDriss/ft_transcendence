import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContainerLayout } from '@/components/auth/AuthContainerLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { getApiErrorCode, getApiErrorMessage } from '@/services/api';
import { shieldIcon } from '@/assets/shield.svg'

const ShieldIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
    <path d="m9 12 2 2 4-4"></path>
  </svg>
);

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, loginWith42, verify2FALogin, verifyOTP, resendVerification, isLoading } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
    twoFactorCode?: string;
    emailVerificationCode?: string;
  }>({});
  const [loadingType, setLoadingType] = useState<'local' | '42' | null>(null);
  
  const [step, setStep] = useState<'credentials' | '2fa' | 'emailVerification'>('credentials');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [emailVerificationCode, setEmailVerificationCode] = useState('');
  const [verificationResendCooldown, setVerificationResendCooldown] = useState(0);
  
  const location = useLocation();

  React.useEffect(() => {
    const oauthError = new URLSearchParams(location.search).get('oauth_error');
    if (!oauthError) return;

    const messages: Record<string, string> = {
      email_conflict: 'This email is already registered. Log in with your email and password instead.',
      identity_conflict: 'This 42 account could not be linked because its email or nickname is already in use.',
      missing_email: '42 did not provide an email address, so the account could not be created.',
      invalid_identity: 'This 42 account has a name or nickname that is too long to create an account.',
    };
    showToast(messages[oauthError] || '42 login could not be completed.', 'error');
    navigate('/login', { replace: true });
  }, [location.search, navigate, showToast]);

  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('requires2fa') === 'true') {
      setStep('2fa');
      if (step !== '2fa') {
        showToast('Two-Factor Authentication required for Intra login.', 'info');
      }
    }
  }, [location.search]);

  React.useEffect(() => {
    if (step !== 'emailVerification' || verificationResendCooldown <= 0) return;

    const timerId = window.setTimeout(() => {
      setVerificationResendCooldown((current) => current - 1);
    }, 1000);

    return () => window.clearTimeout(timerId);
  }, [step, verificationResendCooldown]);

  const validate = () => {
    const errs: { email?: string; password?: string } = {};
    if (!email) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Enter a valid email address';

    if (!password) errs.password = 'Password is required';
    else if (password.length < 6) errs.password = 'Password must be at least 6 characters';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoadingType('local');

    try {
      const res = await login(email, password);
      if (res.requires2fa) {
        setStep('2fa');
        showToast('Two-Factor Authentication required.', 'info');
      } else {
        showToast('Welcome back to Aitquiz!', 'success');
        navigate('/home');
      }
    } catch (err: any) {
      if (getApiErrorCode(err) === 'EMAIL_NOT_VERIFIED') {
        setEmailVerificationCode('');
        setVerificationResendCooldown(30);
        setErrors({});
        setStep('emailVerification');
        showToast('Please verify your email address to finish signing in.', 'info');
      } else {
        showToast(getApiErrorMessage(err, 'Failed to sign in. Check your credentials.'), 'error');
      }
      setLoadingType(null);
    }
  };

  const handleEmailVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = emailVerificationCode.trim();
    if (code.length !== 6) {
      setErrors({ emailVerificationCode: 'Enter the 6-digit verification code' });
      return;
    }

    setLoadingType('local');
    try {
      await verifyOTP(email, code);
      showToast('Email verified. Welcome back!', 'success');
      navigate('/home');
    } catch (err: any) {
      const message = getApiErrorMessage(err, 'Invalid or expired verification code.');
      setErrors({ emailVerificationCode: message });
      showToast(message, 'error');
      setLoadingType(null);
    }
  };

  const handleResendVerification = async () => {
    if (verificationResendCooldown > 0) return;

    try {
      await resendVerification(email);
      setVerificationResendCooldown(30);
      showToast('Verification code resent successfully.', 'success');
    } catch (err: any) {
      showToast(getApiErrorMessage(err, 'Failed to resend verification code.'), 'error');
    }
  };

  const handle42Login = () => {
    setLoadingType('42');
    loginWith42();
  };

  return (
    <AuthContainerLayout mode="login">
      <div className="grid grid-cols-2 p-[4px] bg-black/35 rounded-[12px] mb-[22px] border border-white/5">
        <Link to="/login" className="border-none py-[10px] px-[14px] rounded-[9px] text-[0.92rem] font-bold cursor-pointer transition-all text-center no-underline bg-yellow !text-[#111] shadow-[0_4px_15px_rgba(250,204,21,0.25)]">
          Login
        </Link>
        <Link to="/signup" className="border-none bg-transparent text-muted py-[10px] px-[14px] rounded-[9px] text-[0.92rem] font-bold cursor-pointer transition-all text-center no-underline">
          Sign Up
        </Link>
      </div>

      <div className="animate-auth-form-fade">
        {step === 'credentials' ? (
          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-[20px]">
              <h2 className="text-[1.65rem] tracking-[-0.04em] mb-[6px] text-white">Welcome back.</h2>
              <p className="text-muted text-[0.88rem] mb-[20px]">Continue your journey on Aitquiz.</p>
            </div>

            <Input
              label="Email"
              type="email"
              id="loginEmail"
              autoComplete="username"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              required
            />

            <div style={{ position: 'relative' }}>
              <Input
                label="Password"
                type="password"
                id="loginPassword"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                isPasswordToggleable
                error={errors.password}
                required
              />
              <Link to="/forgot-password" className="block text-right mt-[5px] text-yellow text-[0.78rem] no-underline hover:underline">
                Forgot password?
              </Link>
            </div>

            <div style={{ marginTop: 20 }}>
              <Button type="submit" variant="primary" fullWidth isLoading={isLoading && loadingType === 'local'}>
                Login to Aitquiz →
              </Button>
            </div>

            <div className="flex items-center gap-[15px] my-[18px] text-zinc-500 text-[0.75rem] font-bold before:content-[''] before:flex-1 before:h-[1px] before:bg-border after:content-[''] after:flex-1 after:h-[1px] after:bg-border">OR CONTINUE WITH</div>

            <Button
              type="button"
              variant="oauth"
              fullWidth
              isLoading={isLoading && loadingType === '42'}
              onClick={handle42Login}
              leftIcon={<span className="w-[25px] h-[25px] rounded-full bg-white text-black flex items-center justify-center text-[0.7rem] font-black">42</span>}
            >
              Continue with 42 Intra
            </Button>
          </form>
        ) : step === '2fa' ? (
          <div className="flex flex-col">
            <div className="w-[48px] h-[48px] bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto mb-[16px] text-indigo-400 text-[1.5rem]">
              <img src={shieldIcon} alt="" />
            </div>
            <h2 className="text-[1.35rem] font-bold mb-[8px] text-white text-center">Two-Factor Authentication</h2>
            <p className="text-muted text-[0.95rem] mb-[24px] text-center">Enter the 6-digit code from your authenticator app.</p>
            
            <form style={{ width: '100%', marginTop: '10px' }} onSubmit={async (e) => {
              e.preventDefault();
              if (twoFactorCode.trim().length === 6) {
                setLoadingType('local');
                try {
                  await verify2FALogin(twoFactorCode.trim());
                  showToast('2FA verified. Welcome back!', 'success');
                  navigate('/home');
                } catch (err: any) {
                  const message = err.message || 'Invalid 2FA code';
                  setErrors({ twoFactorCode: message });
                  showToast(message, 'error');
                  setLoadingType(null);
                }
              } else {
                setErrors({ twoFactorCode: 'Enter 6-digit code' });
              }
            }}>
              <Input
                label="6-Digit Verification Code"
                type="text"
                id="verifyCode"
                autoComplete="one-time-code"
                inputMode="numeric"
                placeholder="123456"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                error={errors.twoFactorCode}
                required
              />
              <div style={{ marginTop: 20 }}>
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  isLoading={isLoading && loadingType === 'local'}
                  disabled={isLoading || twoFactorCode.length !== 6}
                >
                  Verify Code & Login →
                </Button>
              </div>
            </form>
            
            <Button variant="text" size="custom" type="button" className="inline-block mt-[16px] text-primary no-underline text-[0.85rem] font-medium transition-opacity duration-200 self-start hover:opacity-80" onClick={() => setStep('credentials')} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
              ← Back to Login
            </Button>
          </div>
        ) : (
          <div className="flex flex-col">
            <div className="w-[48px] h-[48px] bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto mb-[16px] text-indigo-400 text-[1.5rem]">
              <ShieldIcon />
            </div>
            <h2 className="text-[1.35rem] font-bold mb-[8px] text-white text-center">Verify your email</h2>
            <p className="text-muted text-[0.95rem] mb-[24px] text-center">
              Enter the 6-digit code sent to {email} to finish signing in.
            </p>

            <form style={{ width: '100%', marginTop: '10px' }} onSubmit={handleEmailVerification} noValidate>
              <Input
                label="6-Digit Verification Code"
                type="text"
                id="emailVerificationCode"
                autoComplete="one-time-code"
                inputMode="numeric"
                placeholder="123456"
                value={emailVerificationCode}
                onChange={(e) => setEmailVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                error={errors.emailVerificationCode}
                required
              />
              <div style={{ marginTop: 20 }}>
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  isLoading={isLoading && loadingType === 'local'}
                  disabled={emailVerificationCode.length !== 6}
                >
                  Verify Email & Login →
                </Button>
              </div>
            </form>

            <div style={{ marginTop: 20, textAlign: 'center' }}>
              {verificationResendCooldown > 0 ? (
                <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                  Resend code in {verificationResendCooldown}s
                </span>
              ) : (
                <Button variant="text" size="custom"
                  type="button"
                  onClick={handleResendVerification}
                  style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}
                  disabled={isLoading}
                >
                  Resend Code
                </Button>
              )}
            </div>

            <Button variant="text" size="custom"
              type="button"
              className="inline-block mt-[16px] text-primary no-underline text-[0.85rem] font-medium transition-opacity duration-200 self-start hover:opacity-80"
              onClick={() => setStep('credentials')}
              style={{ background: 'none', border: 'none', cursor: 'pointer' }}
            >
              ← Back to Login
            </Button>
          </div>
        )}
      </div>
    </AuthContainerLayout>
  );
};
