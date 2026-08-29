import React, { useState } from 'react';
import { X, Sparkles, Brain, Cpu, AlertCircle, Copy, Check } from 'lucide-react';
import { JournalInteraction } from '../types';
import { auth } from '../lib/firebase';

interface ExecutiveDigestModalProps {
  isOpen: boolean;
  onClose: () => void;
  interactions: JournalInteraction[];
}

export const ExecutiveDigestModal: React.FC<ExecutiveDigestModalProps> = ({
  isOpen,
  onClose,
  interactions,
}) => {
  if (!isOpen) return null;

  const [isLoading, setIsLoading] = useState(false);
  const [digest, setDigest] = useState<string | null>(null);
  const [modelUsed, setModelUsed] = useState<string>('gemini-3.6-flash');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerateDigest = async () => {
    if (interactions.length === 0) return;
    setIsLoading(true);
    setError(null);

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Please sign in with Google to generate an Executive Digest.');
      }
      const idToken = await currentUser.getIdToken(false);
      if (!idToken) {
        throw new Error('Authentication token could not be retrieved. Please sign in again.');
      }

      const res = await fetch('/api/gemini/summarize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          entries: interactions.slice(0, 10),
        }),
      });

      if (!res.ok) {
        let errMessage = `Server error (${res.status})`;
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await res.json().catch(() => ({}));
          if (data?.error) errMessage = data.error;
        } else {
          const text = await res.text().catch(() => '');
          if (text) errMessage = `${errMessage}: ${text.slice(0, 100)}`;
        }
        throw new Error(errMessage);
      }

      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server returned non-JSON response.');
      }

      const result = await res.json();
      setDigest(result.summary);
      setModelUsed(result.modelUsed || 'gemini-3.6-flash');
    } catch (err: any) {
      console.error('Digest error:', err);
      setError(err?.message || 'Failed to synthesize reflections.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!digest) return;
    navigator.clipboard.writeText(digest);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#434a35]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div
        className="bg-white rounded-2xl border border-[#dee2d1] shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#dee2d1] bg-[#f8f9f4]">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-[#84a59d] text-white flex items-center justify-center shadow-xs">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#434a35] leading-tight">
                AI Executive Reflection Digest
              </h2>
              <p className="text-xs text-[#7a8368]">
                Synthesizing patterns across your latest {Math.min(interactions.length, 10)} reflections
              </p>
            </div>
          </div>

          <button
            type="button"
            id="btn-close-digest-modal"
            onClick={onClose}
            className="p-2 text-[#959d84] hover:text-[#434a35] hover:bg-[#f0f2e8] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-[#fae1dd] border border-[#fcd5ce] text-[#9e2a2b] text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-[#9e2a2b] flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!digest && !isLoading && (
            <div className="text-center py-10 space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#e2e8ce] text-[#84a59d] flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-base font-semibold text-[#434a35]">
                  Ready to uncover deeper cognitive patterns?
                </h3>
                <p className="text-xs text-[#6b7355] leading-relaxed">
                  Gemini 3.6 Flash will evaluate recurring themes, emotional evolution, and key breakthroughs across your recent entries to produce an executive synthesis.
                </p>
              </div>

              <button
                type="button"
                id="btn-trigger-digest-generation"
                onClick={handleGenerateDigest}
                disabled={interactions.length === 0}
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#84a59d] hover:bg-[#72938b] text-white font-medium text-xs sm:text-sm shadow-md shadow-[#84a59d]/25 transition-all cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>Synthesize Reflections</span>
              </button>
            </div>
          )}

          {isLoading && (
            <div className="text-center py-12 space-y-4">
              <div className="w-10 h-10 mx-auto border-3 border-[#dee2d1] border-t-[#84a59d] rounded-full animate-spin" />
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-[#434a35]">Synthesizing Journal Entries...</h4>
                <p className="text-xs text-[#7a8368]">
                  Consulting Gemini 3.6 Flash model fallback ladder
                </p>
              </div>
            </div>
          )}

          {digest && !isLoading && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center space-x-1.5 font-mono text-[#434a35] bg-[#f0f2e8] px-2.5 py-1 rounded-md border border-[#dee2d1]">
                  <Cpu className="w-3.5 h-3.5 text-[#84a59d]" />
                  <span>Synthesized via {modelUsed}</span>
                </span>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex items-center space-x-1 text-[#434a35] hover:text-[#2d3224] bg-[#f0f2e8] hover:bg-[#e2e8ce] px-3 py-1 rounded-lg transition-colors font-medium cursor-pointer border border-[#dee2d1]"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#588157]" />
                        <span className="text-[#588157]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Digest</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleGenerateDigest}
                    className="flex items-center space-x-1 text-[#434a35] bg-[#e2e8ce] hover:bg-[#dee2d1] px-3 py-1 rounded-lg transition-colors font-medium cursor-pointer border border-[#dee2d1]"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#84a59d]" />
                    <span>Re-synthesize</span>
                  </button>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#f8f9f4] border border-[#dee2d1] text-[#434a35] text-sm whitespace-pre-wrap leading-relaxed">
                {digest}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[#dee2d1] bg-[#f8f9f4] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white border border-[#dee2d1] text-[#434a35] hover:bg-[#f0f2e8] text-xs font-medium transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
