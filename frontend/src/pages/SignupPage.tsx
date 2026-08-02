import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContainerLayout } from '@/components/auth/AuthContainerLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginWith42, signup, verifyOTP, resendVerification, isLoading } = useAuth();
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    nickname: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeTerms: false,
  });

  const [step, setStep] = useState<'details' | 'otp'>('details');
  const [otpCode, setOtpCode] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(60);
  const [loadingType, setLoadingType] = useState<'local' | '42' | null>(null);

  useEffect(() => {
    let timerId: ReturnType<typeof setTimeout>;
    if (step === 'otp' && timeLeft > 0) {
      timerId = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
    }
    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [step, timeLeft]);

  const handleResend = async () => {
    if (timeLeft > 0) return;
    try {
      await resendVerification(formData.email);
      setTimeLeft(60);
      showToast('Verification code resent successfully.', 'success');
    } catch (err: any) {
      showToast(err.response?.data?.error?.message || 'Failed to resend code.', 'error');
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [id]: type === 'checkbox' ? checked : value,
    }));
  };

  const validate = () => {
    const errs: Record<string, string> = {};

    if (!formData.firstName.trim()) errs.firstName = 'First name required';
    if (!formData.lastName.trim()) errs.lastName = 'Last name required';
    if (!formData.nickname.trim()) errs.nickname = 'Nickname required';

    if (!formData.email) errs.email = 'Email required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errs.email = 'Valid email required';

    if (!formData.password) errs.password = 'Password required';
    else if (formData.password.length < 8) errs.password = 'Min 8 chars';

    if (formData.password !== formData.confirmPassword) {
      errs.confirmPassword = 'Must match password';
    }

    if (!formData.agreeTerms) {
      errs.agreeTerms = 'You must agree to Privacy & Terms';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleDetailsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;
    setLoadingType('local');

    try {
      console.log("Before signup");

      await signup({
        firstName: formData.firstName,
        lastName: formData.lastName,
        nickname: formData.nickname,
        email: formData.email,
        password: formData.password,
      });

      console.log("Signup success");

      setStep("otp");

      setTimeout(() => {
        console.log("After timeout");
        setStep("otp");
      }, 100);

      console.log("Step changed");

      showToast("Verification code sent to your email.", "success");
    } catch (err: any) {
      console.log(err);

      showToast(
        err.response?.data?.error?.message ||
        err.message ||
        "Signup failed",
        "error"
      );
      setLoadingType(null);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!otpCode.trim()) {
      setErrors((prev) => ({
        ...prev,
        otp: "Verification code is required",
      }));
      return;
    }

    setLoadingType('local');

    try {
      await verifyOTP(formData.email, otpCode.trim());

      showToast(
        "Account verified successfully!",
        "success"
      );
      navigate("/home");
    } catch (err: any) {
      setErrors((prev) => ({
        ...prev,
        otp:
          err.response?.data?.error?.message ||
          "Invalid verification code",
      }));

      showToast(
        err.response?.data?.error?.message ||
        err.message ||
        "Invalid verification code.",
        "error"
      );
      setLoadingType(null);
    }
  };

  const handle42Login = async () => {
    setLoadingType('42');
    await loginWith42();
    showToast('Welcome back to Aitquiz!', 'success');
    navigate('/home');
  };
  console.log("Current step:", step);
  return (
    <AuthContainerLayout mode="signup">
      <div className="auth-tabs">
        <Link to="/login" className="tab-btn">
          Login
        </Link>
        <Link to="/signup" className="tab-btn active">
          Sign Up
        </Link>
      </div>

      <div className="auth-form-container">
        {step === 'details' && (
          <form onSubmit={handleDetailsSubmit} noValidate>
            <div className="form-header">
              <h2>Create your account.</h2>
              <p>Start your journey with Aitquiz.</p>
            </div>

            <div className="name-fields">
              <Input
                label="First Name"
                id="firstName"
                placeholder="Aymane"
                value={formData.firstName}
                onChange={handleChange}
                error={errors.firstName}
                required
              />
              <Input
                label="Last Name"
                id="lastName"
                placeholder="Doe"
                value={formData.lastName}
                onChange={handleChange}
                error={errors.lastName}
                required
              />
            </div>

            <div className="name-fields">
              <Input
                label="Nickname"
                id="nickname"
                placeholder="quizmaster99"
                value={formData.nickname}
                onChange={handleChange}
                error={errors.nickname}
                required
              />
              <Input
                label="Email"
                type="email"
                id="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                error={errors.email}
                required
              />
            </div>

            <div className="name-fields">
              <Input
                label="Password"
                type="password"
                id="password"
                placeholder="Create password"
                value={formData.password}
                onChange={handleChange}
                isPasswordToggleable
                error={errors.password}
                required
              />
              <Input
                label="Confirm Password"
                type="password"
                id="confirmPassword"
                placeholder="Repeat password"
                value={formData.confirmPassword}
                onChange={handleChange}
                isPasswordToggleable
                error={errors.confirmPassword}
                required
              />
            </div>

            <div className="checkbox-wrapper">
              <input
                type="checkbox"
                id="agreeTerms"
                checked={formData.agreeTerms}
                onChange={handleChange}
              />
              <label htmlFor="agreeTerms">
                I agree to the <Link to="/privacy">Privacy Policy</Link> and{' '}
                <Link to="/terms">Terms</Link> of Aitquiz.
              </label>
            </div>
            {errors.agreeTerms && (
              <span style={{ color: 'var(--red)', fontSize: '0.78rem', display: 'block', marginTop: -10, marginBottom: 12 }}>
                {errors.agreeTerms}
              </span>
            )}

            <Button type="submit" variant="primary" fullWidth isLoading={isLoading && loadingType === 'local'}>
              Create Aitquiz Account →
            </Button>

            <div className="divider">OR</div>

            <Button
              type="button"
              variant="oauth"
              fullWidth
              isLoading={isLoading && loadingType === '42'}
              onClick={handle42Login}
              leftIcon={<span className="forty-two-logo">42</span>}
            >
              Sign up with 42 Intra
            </Button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleOtpSubmit} noValidate>
            <div className="form-header">
              <h2>Verify Email</h2>
              <p>Enter the code we just sent to {formData.email}.</p>
            </div>

            <Input
              label="Verification Code"
              type="text"
              id="signupOtp"
              placeholder="Enter code"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              error={errors.otp}
              required
            />

            <div style={{ marginTop: 20 }}>
              <Button type="submit" variant="primary" fullWidth isLoading={isLoading && loadingType === 'local'}>
                Verify & Create Account →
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
            
            <div style={{ marginTop: 15, textAlign: 'center' }}>
              <button
                type="button"
                onClick={() => setStep('details')}
                style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: '0.9rem' }}
              >
                ← Back to details
              </button>
            </div>
          </form>
        )}
      </div>
    </AuthContainerLayout>
  );
};
