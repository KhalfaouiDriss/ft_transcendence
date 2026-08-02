import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContainerLayout } from '@/components/auth/AuthContainerLayout';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, loginWith42, isLoading } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loadingType, setLoadingType] = useState<'local' | '42' | null>(null);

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
      await login(email, password);
      showToast('Welcome back to Aitquiz!', 'success');
      navigate('/home');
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
      </div>
    </AuthContainerLayout>
  );
};
