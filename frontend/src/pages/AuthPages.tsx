import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/forms/Button';
import { Input } from '../components/forms/Field';
import { Container } from '../components/layout/Container';
import { useStore } from '../context/StoreContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { apiRequest } from '../services/apiClient';
import type { AuthUser } from '../types/ecommerce';

export function LoginPage() {
  useDocumentTitle('Sign In — Heritage Vastra');
  const navigate = useNavigate();
  const { refreshAuth, refreshCart, refreshWishlist, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      await Promise.all([refreshAuth(), refreshCart(), refreshWishlist()]);
      showToast(`Welcome back, ${res.user.name}.`);
      if (res.user.role === 'SUPER_ADMIN') {
        navigate('/super-admin');
      } else if (res.user.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/account');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-14 sm:py-20">
      <Container narrow>
        <div className="mx-auto max-w-md rounded-3xl border border-border bg-paper p-7 shadow-sm sm:p-9">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
            Account Access
          </p>
          <h1 className="hv-display-section mt-1.5 font-medium text-charcoal">Sign In</h1>
          <p className="mt-2 text-xs text-muted">
            Access your orders, tracking timeline, saved addresses, and wishlist.
          </p>

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
            <Input
              label="Email address"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((s) => !s)}
                className="absolute top-[34px] right-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:text-charcoal"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-error/10 p-3 text-xs text-error">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
              Sign In
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted">
            New to Heritage Vastra?{' '}
            <Link to="/register" className="font-semibold text-maroon underline underline-offset-4">
              Create a customer account
            </Link>
          </p>
        </div>
      </Container>
    </section>
  );
}

export function RegisterPage() {
  useDocumentTitle('Create Account — Heritage Vastra');
  const navigate = useNavigate();
  const { refreshAuth, refreshCart, refreshWishlist, showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          phone: phone || undefined,
          password,
        }),
      });
      await Promise.all([refreshAuth(), refreshCart(), refreshWishlist()]);
      showToast('Account created! Welcome to Heritage Vastra.');
      navigate('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-14 sm:py-20">
      <Container narrow>
        <div className="mx-auto max-w-md rounded-3xl border border-border bg-paper p-7 shadow-sm sm:p-9">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
            Join Heritage Vastra
          </p>
          <h1 className="hv-display-section mt-1.5 font-medium text-charcoal">Create Account</h1>

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
            <Input
              label="Full Name"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Email address"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Phone Number (Optional)"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <div className="relative">
              <Input
                label="Password (8+ characters)"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((s) => !s)}
                className="absolute top-[34px] right-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:text-charcoal"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-error/10 p-3 text-xs text-error">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
              Create Account
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-maroon underline underline-offset-4">
              Sign in here
            </Link>
          </p>
        </div>
      </Container>
    </section>
  );
}
