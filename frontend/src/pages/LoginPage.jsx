import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { RETURN_TO_KEY, useAuth } from '../context/AuthContext';

// Screen 02 - see docs/design/screens/02_Login_Account_Access.png
// Everyone signs up as a customer; becoming a provider is a separate onboarding step (api: provider/onboard).
// "Continue with Google" works for both logging in and signing up (the profile is created by a database trigger).
const readStoredReturnTo = () => {
  try { return sessionStorage.getItem(RETURN_TO_KEY); } catch { return null; }
};

// After a failed Google sign-in Supabase sends the person back with ?error_description=... (or in the # part).
function readOAuthError() {
  const fromHash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const fromQuery = new URLSearchParams(window.location.search);
  return fromHash.get('error_description') ?? fromQuery.get('error_description') ?? '';
}

const GoogleLogo = () => (
  <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

export default function LoginPage() {
  const { user, loading, signIn, signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.from ?? readStoredReturnTo() ?? '/';

  const [mode, setMode] = useState('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(readOAuthError);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  // Forget the remembered page once someone is signed in, so it can't redirect a later login.
  useEffect(() => {
    if (user) {
      try { sessionStorage.removeItem(RETURN_TO_KEY); } catch { /* ignore */ }
    }
  }, [user]);

  if (!loading && user) return <Navigate to={returnTo} replace />;

  async function handleGoogle() {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await signInWithGoogle(location.state?.from ?? '/');
      // The browser is now leaving for Google, so there is nothing more to do here.
    } catch (err) {
      setError(err.message || 'Could not start Google sign-in. Please try again.');
      setBusy(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password);
        navigate(returnTo, { replace: true });
      } else {
        const signedIn = await signUp(email.trim(), password, displayName.trim());
        if (signedIn) navigate(returnTo, { replace: true });
        else setNotice('Account created. Check your email to confirm your address, then log in.');
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const isSignUp = mode === 'signup';

  return (
    <section className="card form-card">
      <h1>{isSignUp ? 'Create an account' : 'Log in'}</h1>
      <button type="button" className="btn btn--google" onClick={handleGoogle} disabled={busy}>
        <GoogleLogo /> Continue with Google
      </button>
      <p className="auth-divider"><span>or use your email</span></p>
      <form onSubmit={handleSubmit} className="form">
        {isSignUp && (
          <label>
            Your name
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={80} required />
          </label>
        )}
        <label>
          Email
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p role="alert" className="form__error">{error}</p>}
        {notice && <p role="status" className="form__notice">{notice}</p>}
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? 'Please wait...' : isSignUp ? 'Sign up' : 'Log in'}
        </button>
      </form>
      <p>
        {isSignUp ? 'Already have an account?' : 'New to Kasi24?'}{' '}
        <button type="button" className="link-button" onClick={() => { setMode(isSignUp ? 'login' : 'signup'); setError(''); setNotice(''); }}>
          {isSignUp ? 'Log in' : 'Create an account'}
        </button>
      </p>
    </section>
  );
}
