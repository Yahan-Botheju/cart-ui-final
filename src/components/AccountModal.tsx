import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LogOut, RefreshCw, X } from 'lucide-react';
import { api, getApiBaseUrl, setApiBaseUrl } from '../api/client';
import type { CurrentUserResponse } from '../types/api';
import { shortId } from '../utils/format';

interface AccountModalProps {
  open: boolean;
  user: CurrentUserResponse | null;
  onClose: () => void;
  onSignOut: () => void;
  onSessionRefreshed: () => Promise<void>;
}

export function AccountModal({
  open,
  user,
  onClose,
  onSignOut,
  onSessionRefreshed,
}: AccountModalProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [apiBaseInput, setApiBaseInput] = useState(() => getApiBaseUrl());

  const handleRefreshToken = async () => {
    setRefreshing(true);
    setFeedback(null);
    try {
      await api.refreshToken();
      await onSessionRefreshed();
      setFeedback('Session token rotated.');
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : 'Unable to refresh token');
    } finally {
      setRefreshing(false);
    }
  };

  const handleSaveApiBase = (e: React.FormEvent) => {
    e.preventDefault();
    setApiBaseUrl(apiBaseInput);
    setFeedback('API endpoint updated. Reloading data...');
    onSessionRefreshed().catch(() => {});
  };

  return (
    <AnimatePresence>
      {open && user && (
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
            aria-label="Account"
            className="w-full max-w-md rounded-[7px] bg-white p-6 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.24)] sm:p-7"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#141416]">Account</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close account modal"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[7px] text-[#6E6E73] hover:bg-[#F4F4F1] hover:text-[#141416]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3 border-b border-black/[0.06] pb-5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#6E6E73]">Email</span>
                <span className="font-medium text-[#141416]">{user.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6E6E73]">Role</span>
                <span className="font-mono text-xs font-medium text-[#141416]">
                  {user.role || user.roles?.[0] || 'USER'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6E6E73]">User ID</span>
                <span className="font-mono text-xs text-[#6E6E73] tabular-nums">
                  {shortId(user.userId)}
                </span>
              </div>
            </div>

            <form onSubmit={handleSaveApiBase} className="mt-5 space-y-2 border-b border-black/[0.06] pb-5">
              <label className="block text-xs font-medium text-[#6E6E73]">
                Spring API Base URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={apiBaseInput}
                  onChange={(e) => setApiBaseInput(e.target.value)}
                  placeholder="/api/v1"
                  className="h-9 flex-1 rounded-[7px] bg-[#F7F7F5] px-3 font-mono text-xs text-[#141416] ring-1 ring-black/[0.06] focus:bg-white focus:ring-2 focus:ring-[#141416] focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-9 cursor-pointer rounded-[7px] bg-[#F4F4F1] px-3 text-xs font-medium text-[#141416] hover:bg-[#E8E8E4]"
                >
                  Apply
                </button>
              </div>
            </form>

            {feedback && (
              <p className="mt-4 text-xs text-[#0F766E]">{feedback}</p>
            )}

            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={refreshing}
                onClick={handleRefreshToken}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] bg-[#F4F4F1] px-3.5 py-2 text-xs font-medium text-[#141416] transition-colors hover:bg-[#E8E8E4] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh Token</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] bg-[#141416] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#27272B]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
