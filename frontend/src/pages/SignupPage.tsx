import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContainerLayout } from '@/components/auth/AuthContainerLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { getApiErrorMessage, getApiErrorStatus } from '@/services/api';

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
  const [timeLeft, setTimeLeft] = useState(30);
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
      setTimeLeft(30);
      showToast('Verification code resent successfully.', 'success');
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, 'Failed to resend code.'), 'error');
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
      await signup({
        firstName: formData.firstName,
        lastName: formData.lastName,
        nickname: formData.nickname,
        email: formData.email,
        password: formData.password,
      });

      setStep("otp");
      showToast("Verification code sent to your email.", "success");
    } catch (err: unknown) {
      const message = getApiErrorMessage(err, "Signup failed");

      if (getApiErrorStatus(err) === 409) {
        const lowerMessage = message.toLowerCase();
        if (lowerMessage.includes("email")) {
          setErrors((prev) => ({ ...prev, email: message }));
        } else if (lowerMessage.includes("nickname")) {
          setErrors((prev) => ({ ...prev, nickname: message }));
        }
      }

      showToast(message, "error");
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
    } catch (err: unknown) {
      const message = getApiErrorMessage(err, "Invalid verification code.");

      setErrors((prev) => ({
        ...prev,
        otp: message,
      }));

      showToast(message, "error");
      setLoadingType(null);
    }
  };

  const handle42Login = () => {
    setLoadingType('42');
    loginWith42();
  };

  return (
    <AuthContainerLayout mode="signup">
      <div className="grid grid-cols-2 p-[4px] bg-black/35 rounded-[12px] mb-[22px] border border-white/5">
        <Link to="/login" className="border-none bg-transparent text-muted py-[10px] px-[14px] rounded-[9px] text-[0.92rem] font-bold cursor-pointer transition-all duration-250 ease-in-out text-center no-underline">
          Login
        </Link>
        <Link to="/signup" className="border-none text-muted py-[10px] px-[14px] rounded-[9px] text-[0.92rem] font-bold cursor-pointer transition-all duration-250 ease-in-out text-center no-underline bg-yellow !text-[#111] shadow-[0_4px_15px_rgba(250,204,21,0.25)]">
          Sign Up
        </Link>
      </div>

      <div className="animate-auth-form-fade">
        {step === 'details' && (
          <form onSubmit={handleDetailsSubmit} noValidate>
            <div className="mb-[20px]">
              <h2 className="text-[1.65rem] tracking-[-0.04em] mb-[6px] text-white">Create your account.</h2>
              <p className="text-muted text-[0.88rem] mb-[20px]">Start your journey with Aitquiz.</p>
            </div>

            <div className="grid grid-cols-2 gap-[12px] max-[500px]:grid-cols-1 max-[500px]:gap-0">
              <Input
                label="First Name"
                id="firstName"
                placeholder="Aymane"
                maxLength={50}
                value={formData.firstName}
                onChange={handleChange}
                error={errors.firstName}
                required
              />
              <Input
                label="Last Name"
                id="lastName"
                placeholder="Doe"
                maxLength={50}
                value={formData.lastName}
                onChange={handleChange}
                error={errors.lastName}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-[12px] max-[500px]:grid-cols-1 max-[500px]:gap-0">
              <Input
                label="Nickname"
                id="nickname"
                placeholder="quizmaster99"
                maxLength={10}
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

            <div className="grid grid-cols-2 gap-[12px] max-[500px]:grid-cols-1 max-[500px]:gap-0">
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

            <div className="flex gap-[10px] items-start my-[14px] text-muted text-[0.8rem] leading-[1.4]">
              <input
                type="checkbox"
                id="agreeTerms"
                className="mt-[2px] accent-yellow cursor-pointer"
                checked={formData.agreeTerms}
                onChange={handleChange}
              />
              <label htmlFor="agreeTerms">
                I agree to the <Link to="/privacy" className="text-yellow no-underline hover:underline">Privacy Policy</Link> and{' '}
                <Link to="/terms" className="text-yellow no-underline hover:underline">Terms</Link> of Aitquiz.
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

            <div className="flex items-center gap-[15px] my-[18px] text-zinc-500 text-[0.75rem] font-bold before:content-[''] before:flex-1 before:h-[1px] before:bg-border after:content-[''] after:flex-1 after:h-[1px] after:bg-border">OR</div>

            <Button
              type="button"
              variant="oauth"
              fullWidth
              isLoading={isLoading && loadingType === '42'}
              onClick={handle42Login}
              leftIcon={<span className="w-[25px] h-[25px] rounded-full bg-white text-black flex items-center justify-center text-[0.7rem] font-black">42</span>}
            >
              Sign up with 42 Intra
            </Button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleOtpSubmit} noValidate>
            <div className="mb-[20px]">
              <h2 className="text-[1.65rem] tracking-[-0.04em] mb-[6px] text-white">Verify Email</h2>
              <p className="text-muted text-[0.88rem] mb-[20px]">Enter the code we just sent to {formData.email}.</p>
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
