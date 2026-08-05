import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContainerLayout } from '@/components/auth/AuthContainerLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';

const ShieldIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
    <path d="m9 12 2 2 4-4"></path>
  </svg>
);

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, loginWith42, verify2FALogin, isLoading } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; twoFactorCode?: string }>({});
  const [loadingType, setLoadingType] = useState<'local' | '42' | null>(null);
  
  const [step, setStep] = useState<'credentials' | '2fa'>('credentials');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [preAuthToken, setPreAuthToken] = useState('');
  
  const location = useLocation();

  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('requires2fa') === 'true') {
      const token = params.get('preAuthToken');
      if (token) {
        setPreAuthToken(token);
        setStep('2fa');
        // Only show toast if we haven't already (simple check to avoid spam on re-renders)
        if (step !== '2fa') {
          showToast('Two-Factor Authentication required for Intra login.', 'info');
        }
      }
    }
  }, [location.search]);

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
        setPreAuthToken(res.preAuthToken!);
        setStep('2fa');
        showToast('Two-Factor Authentication required.', 'info');
      } else {
        showToast('Welcome back to Aitquiz!', 'success');
        navigate('/home');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to sign in. Check your credentials.', 'error');
      setLoadingType(null);
    }
  };

  const handle42Login = async () => {
    setLoadingType('42');
    await loginWith42();
    showToast('Welcome back to Aitquiz!', 'success');
    navigate('/home');
  };

  return (
    <AuthContainerLayout mode="login">
      <div className="auth-tabs">
        <Link to="/login" className="tab-btn active">
          Login
        </Link>
        <Link to="/signup" className="tab-btn">
          Sign Up
        </Link>
      </div>

      <div className="auth-form-container">
        {step === 'credentials' ? (
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-header">
              <h2>Welcome back.</h2>
              <p>Continue your journey on Aitquiz.</p>
            </div>

            <Input
              label="Email"
              type="email"
              id="loginEmail"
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
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                isPasswordToggleable
                error={errors.password}
                required
              />
              <Link to="/forgot-password" className="forgot-password">
                Forgot password?
              </Link>
            </div>

            <div style={{ marginTop: 20 }}>
              <Button type="submit" variant="primary" fullWidth isLoading={isLoading && loadingType === 'local'}>
                Login to Aitquiz →
              </Button>
            </div>

            <div className="divider">OR CONTINUE WITH</div>

            <Button
              type="button"
              variant="oauth"
              fullWidth
              isLoading={isLoading && loadingType === '42'}
              onClick={handle42Login}
              leftIcon={<span className="forty-two-logo">42</span>}
            >
              Continue with 42 Intra
            </Button>
          </form>
        ) : (
          <div className="two-factor-auth-container">
            <div className="two-factor-auth-icon-wrapper">
              <ShieldIcon />
            </div>
            <h2>Two-Factor Authentication</h2>
            <p>Enter the 6-digit code from your authenticator app.</p>
            
            <form style={{ width: '100%', marginTop: '10px' }} onSubmit={async (e) => {
              e.preventDefault();
              if (twoFactorCode.trim().length === 6) {
                setLoadingType('local');
                try {
                  await verify2FALogin(preAuthToken, twoFactorCode.trim());
                  showToast('2FA verified. Welcome back!', 'success');
                  navigate('/home');
                } catch (err: any) {
                  setErrors({ twoFactorCode: err.message || 'Invalid code' });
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
                placeholder="123456"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                error={errors.twoFactorCode}
                required
              />
              <div style={{ marginTop: 20 }}>
                <Button type="submit" variant="primary" fullWidth disabled={twoFactorCode.length !== 6}>
                  Verify Code & Login →
                </Button>
              </div>
            </form>
            
            <button type="button" className="two-factor-back-link" onClick={() => setStep('credentials')} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
              ← Back to Login
            </button>
          </div>
        )}
      </div>
    </AuthContainerLayout>
  );
};
