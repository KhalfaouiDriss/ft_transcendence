import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContainerLayout } from '@/components/auth/AuthContainerLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const { signup, isLoading } = useAuth();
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

  const [errors, setErrors] = useState<Record<string, string>>({});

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      await signup({
        firstName: formData.firstName,
        lastName: formData.lastName,
        nickname: formData.nickname,
        email: formData.email,
        password: formData.password,
      });
      showToast('Account created successfully! Welcome to Aitquiz.', 'success');
      navigate('/home');
    } catch (err: any) {
      showToast(err.message || 'Failed to create account.', 'error');
    }
  };

  const handle42Login = () => {
    showToast('42 Intra OAuth connection requested. Redirecting...', 'info');
  };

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
        <form onSubmit={handleSubmit} noValidate>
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

          <Button type="submit" variant="primary" fullWidth isLoading={isLoading}>
            Create Aitquiz Account →
          </Button>

          <div className="divider">OR</div>

          <Button
            type="button"
            variant="oauth"
            fullWidth
            onClick={handle42Login}
            leftIcon={<span className="forty-two-logo">42</span>}
          >
            Sign up with 42 Intra
          </Button>
        </form>
      </div>
    </AuthContainerLayout>
  );
};
