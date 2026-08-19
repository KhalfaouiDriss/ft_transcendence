import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContainerLayout } from '@/components/auth/AuthContainerLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/app/providers/AuthProvider';
import { ApiClient, getApiErrorMessage } from '@/services/api';

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const { logout } = useAuth();
  
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(60);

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
      await ApiClient.post('/auth/forgot-password', { email });
      setTimeLeft(60);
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
    // Simulate API call to check email and send code
    await new Promise((resolve) => setTimeout(resolve, 800));
    setIsLoading(false);
    
    showToast('Verification code sent to your email', 'success');
    setStep('code');
  };

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) {
      setErrors({ code: 'Verification code is required' });
      return;
    } else if (code.length < 4) {
      setErrors({ code: 'Enter a valid verification code' });
      return;
    }

    setErrors({});
    setIsLoading(true);
    // Simulate code verification
    await new Promise((resolve) => setTimeout(resolve, 800));
    setIsLoading(false);
    
    showToast('Code verified successfully', 'success');
    setIsResetModalOpen(true);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: any = {};
    if (!newPassword) {
      newErrors.newPassword = 'Password is required';
    } else if (newPassword.length < 6) {
      newErrors.newPassword = 'Password must be at least 6 characters';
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
    // Simulate password update
    await new Promise((resolve) => setTimeout(resolve, 800));
    setIsLoading(false);
    
    setIsResetModalOpen(false);
    await logout(); // Log the user out as requested
    showToast('Password reset successfully! Please login again.', 'success');
    navigate('/login', { replace: true });
  };

  return (
    <AuthContainerLayout mode="forgot-password">
      <div className="auth-tabs" style={{ gridTemplateColumns: '1fr' }}>
        <Link to="/login" className="tab-btn active">
          Back to Login
        </Link>
      </div>

      <div className="auth-form-container">
        {step === 'email' && (
          <form onSubmit={handleEmailSubmit} noValidate>
            <div className="form-header">
              <h2>Forgot Password?</h2>
              <p>Enter your email address to receive a verification code.</p>
            </div>

            <Input
              label="Email"
              type="email"
              id="forgotEmail"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              required
            />

            <div style={{ marginTop: 20 }}>
              <Button type="submit" variant="primary" fullWidth isLoading={isLoading}>
                Send Verification Code →
              </Button>
            </div>
          </form>
        )}

        {step === 'code' && (
          <form onSubmit={handleCodeSubmit} noValidate>
            <div className="form-header">
              <h2>Verify Email</h2>
              <p>Enter the code we just sent to {email}.</p>
            </div>

            <Input
              label="Verification Code"
              type="text"
              id="forgotCode"
              placeholder="Enter code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              error={errors.code}
              required
            />

            <div style={{ marginTop: 20 }}>
              <Button type="submit" variant="primary" fullWidth isLoading={isLoading}>
                Verify Code →
              </Button>
            </div>

            <div style={{ marginTop: 20, textAlign: 'center' }}>
              {timeLeft > 0 ? (
                <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                  Resend code in {timeLeft}s
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResend}
                  style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}
                  disabled={isLoading}
                >
                  Resend Code
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      <Modal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        title="Create New Password"
        subtitle="Please enter and confirm your new secure password."
      >
        <form onSubmit={handlePasswordSubmit} noValidate>
          <Input
            label="New Password"
            type="password"
            id="forgotNewPassword"
            placeholder="Enter new password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            isPasswordToggleable
            error={errors.newPassword}
            required
          />

          <div style={{ marginTop: 15 }}>
            <Input
              label="Confirm Password"
              type="password"
              id="forgotConfirmPassword"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              isPasswordToggleable
              error={errors.confirmPassword}
              required
            />
          </div>

          <div style={{ marginTop: 25 }}>
            <Button type="submit" variant="primary" fullWidth isLoading={isLoading}>
              Confirm Reset & Logout →
            </Button>
          </div>
        </form>
      </Modal>
    </AuthContainerLayout>
  );
};
