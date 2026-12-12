import { useState } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import { api, getApiBaseUrl, setApiBaseUrl } from '../api/client';
import type { AppRoute } from '../routing/router';

interface LoginViewProps {
  contextMessage?: string | null;
  onSuccess: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
  onApiBaseChanged?: () => void;
}

export function LoginView({
  contextMessage,
  onSuccess,
  onNavigate,
  onApiBaseChanged,
}: LoginViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showBackendConfig, setShowBackendConfig] = useState(false);
  const [apiBaseInput, setApiBaseInput] = useState(() => getApiBaseUrl());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    if (mode === 'register' && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await api.register({ email: email.trim(), password });
      }
      await api.login({ email: email.trim(), password });
      await onSuccess();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F7F5] px-4 py-12 text-[#141416]">
      <div className="w-full max-w-md rounded-[7px] bg-white p-7 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.14)]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[7px] bg-[#ECECE8] text-[#141416]">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight text-[#141416]">
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </h1>
              <p className="text-xs text-[#6E6E73]">
                Karto Account Access
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] px-2.5 py-1.5 text-xs font-medium text-[#6E6E73] transition-colors hover:bg-[#F4F4F1] hover:text-[#141416]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Storefront</span>
          </button>
        </div>

        {contextMessage && (
          <p className="mt-4 rounded-[7px] bg-[#F7F7F5] px-3.5 py-2.5 text-xs text-[#6E6E73]">
            {contextMessage}
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-[7px] bg-[#ECECE8] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`cursor-pointer rounded-[5px] py-2 text-xs font-medium transition-all ${
              mode === 'login'
                ? 'bg-white text-[#141416] shadow-sm'
                : 'text-[#6E6E73] hover:text-[#141416]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`cursor-pointer rounded-[5px] py-2 text-xs font-medium transition-all ${
              mode === 'register'
                ? 'bg-white text-[#141416] shadow-sm'
                : 'text-[#6E6E73] hover:text-[#141416]'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#141416]">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-10 w-full rounded-[7px] bg-[#F7F7F5] px-3.5 text-sm text-[#141416] ring-1 ring-black/[0.06] focus:bg-white focus:ring-2 focus:ring-[#141416] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#141416]">
              Password
            </label>
            <input
              type="password"
              required
              minLength={mode === 'register' ? 8 : 1}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter password'}
              className="h-10 w-full rounded-[7px] bg-[#F7F7F5] px-3.5 text-sm text-[#141416] ring-1 ring-black/[0.06] focus:bg-white focus:ring-2 focus:ring-[#141416] focus:outline-none"
            />
          </div>

          {error && <p className="text-xs text-[#BE123C]">{error}</p>}
          {notice && <p className="text-xs text-[#0F766E]">{notice}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-[7px] bg-[#141416] py-2.5 text-sm font-medium text-white shadow-[0_4px_14px_-2px_rgba(20,20,22,0.3)] transition-all hover:bg-[#27272B] disabled:opacity-50"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Register & Continue'}
          </button>
        </form>

        <div className="mt-5 border-t border-black/[0.06] pt-4 text-xs text-[#6E6E73]">
          <button
            type="button"
            onClick={() => setShowBackendConfig((prev) => !prev)}
            className="cursor-pointer font-medium text-[#6E6E73] underline-offset-4 hover:text-[#141416] hover:underline"
          >
            {showBackendConfig ? 'Hide API URL' : 'Spring API URL'}
          </button>

          {showBackendConfig && (
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={apiBaseInput}
                onChange={(e) => setApiBaseInput(e.target.value)}
                placeholder="http://localhost:5000/api/v1"
                className="h-8 flex-1 rounded-[7px] bg-[#F7F7F5] px-2.5 font-mono text-xs text-[#141416] ring-1 ring-black/[0.06] focus:bg-white focus:ring-2 focus:ring-[#141416] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setApiBaseUrl(apiBaseInput);
                  setApiBaseInput(getApiBaseUrl());
                  setNotice(`API URL set to ${getApiBaseUrl()}`);
                  setError(null);
                  onApiBaseChanged?.();
                }}
                className="h-8 cursor-pointer rounded-[7px] bg-[#F4F4F1] px-3 text-xs font-medium text-[#141416] hover:bg-[#E8E8E4]"
              >
                Apply
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
