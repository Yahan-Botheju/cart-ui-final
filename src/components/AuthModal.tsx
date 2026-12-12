import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { api, getApiBaseUrl, setApiBaseUrl } from '../api/client';

interface AuthModalProps {
  open: boolean;
  initialMode: 'login' | 'register';
  contextMessage?: string | null;
  onClose: () => void;
  onSuccess: () => Promise<void>;
  onApiBaseChanged?: () => void;
}

export function AuthModal({
  open,
  initialMode,
  contextMessage,
  onClose,
  onSuccess,
  onApiBaseChanged,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showBackendConfig, setShowBackendConfig] = useState(false);
  const [apiBaseInput, setApiBaseInput] = useState(() => getApiBaseUrl());

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
      setNotice(null);
    }
  }, [open, initialMode]);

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
        await api.login({ email: email.trim(), password });
      } else {
        await api.login({ email: email.trim(), password });
      }
      await onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={mode === 'login' ? 'Sign In' : 'Register'}
            className="w-full max-w-md rounded-[7px] bg-white p-6 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.24)] sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-[#141416]">
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                </h2>
                {contextMessage && (
                  <p className="mt-1 text-xs text-[#6E6E73]">{contextMessage}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sign in dialog"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[7px] text-[#6E6E73] hover:bg-[#F4F4F1] hover:text-[#141416]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Segmented Mode Switch */}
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

            {/* Optional Spring Backend URL */}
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
