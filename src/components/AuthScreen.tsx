import React, { useState } from 'react';
import { Sparkles, Shield, Lock, Brain, Compass, Key, CheckCircle, AlertCircle, ArrowRight } from 'lucide-react';
import { loginWithGoogle } from '../lib/firebase';

interface AuthScreenProps {
  onDemoLogin?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onDemoLogin }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      console.error('Sign-in failed:', err);
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Sign-in was cancelled. Please try again.');
      } else if (code === 'auth/popup-blocked') {
        setError('The authentication popup was blocked by your browser. Please allow popups or use demo mode.');
      } else {
        setError(err?.message || 'Failed to sign in with Google. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Column: Value Proposition & Security Proof */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#e2e8ce] text-[#434a35] border border-[#dee2d1]">
            <Sparkles className="w-3.5 h-3.5 text-[#84a59d]" />
            <span>AI Thinking & Reflection Partner</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#434a35] leading-tight">
              Deep personal reflections backed by <span className="text-[#84a59d]">Gemini 3.6 Flash</span>
            </h1>
            <p className="text-base text-[#6b7355] leading-relaxed">
              Write your stream-of-consciousness thoughts, challenges, or creative ideas. Receive nuanced philosophical feedback, structured summaries, and creative brainstorming — strictly isolated in your personal Cloud Firestore.
            </p>
          </div>

          {/* Key Pillars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-white border border-[#dee2d1] space-y-2 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-[#84a59d]/15 text-[#84a59d] flex items-center justify-center">
                <Brain className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-sm text-[#434a35]">Multi-Turn Thinking</h3>
              <p className="text-xs text-[#6b7355] leading-normal">
                Converse dynamically with Gemini across multiple iterations to refine insights and uncover blind spots.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white border border-[#dee2d1] space-y-2 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-[#588157]/15 text-[#588157] flex items-center justify-center">
                <Lock className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-sm text-[#434a35]">User Data Isolation</h3>
              <p className="text-xs text-[#6b7355] leading-normal">
                Strict Firestore security rules guarantee your reflections are readable and writable solely by your authenticated UID.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white border border-[#dee2d1] space-y-2 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-[#d4a373]/20 text-[#d4a373] flex items-center justify-center">
                <Compass className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-sm text-[#434a35]">4 Reflection Modes</h3>
              <p className="text-xs text-[#6b7355] leading-normal">
                Switch seamlessly between Socratic Reflection, Creative Brainstorming, Structured Summary, and Action Planning.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white border border-[#dee2d1] space-y-2 shadow-xs">
              <div className="w-8 h-8 rounded-lg bg-[#cb997e]/20 text-[#cb997e] flex items-center justify-center">
                <Shield className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-sm text-[#434a35]">Resilient Model Fallbacks</h3>
              <p className="text-xs text-[#6b7355] leading-normal">
                Production-grade fallback matrix protects against API disruptions with automatic model retry ladders.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Authentication Card */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-[#dee2d1] shadow-lg shadow-[#434a35]/5 p-6 sm:p-8 space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#f0f2e8] border border-[#dee2d1] flex items-center justify-center text-[#84a59d] shadow-xs">
                <Key className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-[#434a35]">Sign In to Your Journal</h2>
              <p className="text-xs text-[#7a8368]">
                Secure federated authentication via Firebase & Google Identity
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-[#fae1dd] border border-[#fcd5ce] flex items-start space-x-2 text-[#9e2a2b] text-xs leading-relaxed">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-[#9e2a2b] mt-0.5" />
                <div className="flex-1">{error}</div>
              </div>
            )}

            <div className="space-y-3">
              <button
                id="btn-google-signin"
                onClick={handleSignIn}
                disabled={loading}
                className="w-full flex items-center justify-center space-x-3 py-3 px-4 rounded-xl bg-[#434a35] hover:bg-[#343b28] text-white font-medium text-sm transition-all shadow-md shadow-[#434a35]/15 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              {onDemoLogin && (
                <button
                  id="btn-demo-signin"
                  type="button"
                  onClick={onDemoLogin}
                  className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl bg-[#f0f2e8] hover:bg-[#e2e8ce] text-[#434a35] font-medium text-xs transition-colors cursor-pointer border border-[#dee2d1]"
                >
                  <span>Quick Test with Demo Profile</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#84a59d]" />
                </button>
              )}
            </div>

            <div className="pt-4 border-t border-[#dee2d1]/60 space-y-2">
              <div className="flex items-center space-x-2 text-[11px] text-[#6b7355]">
                <CheckCircle className="w-3.5 h-3.5 text-[#588157] flex-shrink-0" />
                <span>Zero stored passwords (Federated OAuth2)</span>
              </div>
              <div className="flex items-center space-x-2 text-[11px] text-[#6b7355]">
                <CheckCircle className="w-3.5 h-3.5 text-[#588157] flex-shrink-0" />
                <span>Encrypted in transit & at rest in Cloud Firestore</span>
              </div>
              <div className="flex items-center space-x-2 text-[11px] text-[#6b7355]">
                <CheckCircle className="w-3.5 h-3.5 text-[#588157] flex-shrink-0" />
                <span>Server-side protected Gemini 3.6 Flash engine</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
