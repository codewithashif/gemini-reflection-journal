import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Search,
  BookOpen,
  Calendar,
  Layers,
  ArrowRight,
  AlertCircle,
  HelpCircle,
  Cpu,
  Compass,
  Lightbulb,
  FileText,
  CheckSquare,
  Copy,
  Check,
  Brain,
} from 'lucide-react';
import { JournalInteraction, PromptCategory, AskJournalResponse } from '../types';
import { formatRelativeDate } from '../lib/sanitizer';
import { auth } from '../lib/firebase';

interface AskJournalModalProps {
  isOpen: boolean;
  onClose: () => void;
  interactions: JournalInteraction[];
  onSelectInteraction: (interaction: JournalInteraction) => void;
}

const CATEGORY_ICONS: Record<PromptCategory, React.ComponentType<{ className?: string }>> = {
  reflection: Compass,
  brainstorm: Lightbulb,
  summary: FileText,
  action_plan: CheckSquare,
};

const STARTER_PROMPTS = [
  'What have I learned recently?',
  'What challenges keep coming up?',
  'What progress have I made on my goals?',
];

export const AskJournalModal: React.FC<AskJournalModalProps> = ({
  isOpen,
  onClose,
  interactions,
  onSelectInteraction,
}) => {
  if (!isOpen) return null;

  const [question, setQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AskJournalResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopyAnswer = () => {
    if (!result?.answer) return;
    navigator.clipboard.writeText(result.answer);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAsk = async () => {
    const q = question.trim();
    if (!q || interactions.length === 0) return;

    setIsLoading(true);
    setError(null);

    try {
      // 1. Verify that we have an authenticated Firebase user
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error(
          'Ask Your Journal requires an authenticated Google session. Demo profiles operate strictly locally and cannot invoke protected backend endpoints.'
        );
      }

      // 2. Obtain fresh Firebase ID Token
      const idToken = await currentUser.getIdToken(false);
      if (!idToken) {
        throw new Error('Could not retrieve a valid Firebase authentication token. Please sign in again.');
      }

      // 3. Send query with Bearer ID Token in Authorization header (authoritative backend retrieval)
      const res = await fetch('/api/gemini/ask-journal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          question: q,
        }),
      });

      if (!res.ok) {
        let errMessage = `Server error (${res.status})`;
        if (res.status === 401) {
          errMessage = 'Session unauthorized or token expired. Please sign in again.';
        } else {
          const contentType = res.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const data = await res.json().catch(() => ({}));
            if (data?.error) errMessage = data.error;
          } else {
            const text = await res.text().catch(() => '');
            if (text) errMessage = `${errMessage}: ${text.slice(0, 100)}`;
          }
        }
        throw new Error(errMessage);
      }

      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server returned non-JSON response.');
      }

      const data: AskJournalResponse = await res.json();
      setResult(data);
    } catch (err: any) {
      console.error('Ask Journal error:', err);
      setError(err?.message || 'Failed to search your journal memories. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSourceClick = (sourceId: string) => {
    const item = interactions.find((i) => i.id === sourceId);
    if (item) {
      onClose();
      onSelectInteraction(item);
    }
  };

  const hasEntries = interactions.length > 0;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#434a35]/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div
        id="modal-ask-journal"
        className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-[#dee2d1] flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#dee2d1] bg-[#f8f9f4] flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#84a59d] text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-[#434a35]">Ask Your Journal</h2>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#84a59d]/15 text-[#434a35] border border-[#84a59d]/30">
                  Grounded Memory
                </span>
              </div>
              <p className="text-xs text-[#7a8368]">
                Private AI Memory Recall with source citations
              </p>
            </div>
          </div>

          <button
            id="btn-close-ask-journal"
            onClick={onClose}
            className="p-1.5 text-[#959d84] hover:text-[#434a35] hover:bg-[#dee2d1]/50 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!hasEntries ? (
            /* Empty Vault State */
            <div className="py-10 px-4 text-center bg-[#f8f9f4] rounded-2xl border border-[#dee2d1] space-y-3">
              <div className="w-10 h-10 mx-auto rounded-xl bg-[#e2e8ce] text-[#84a59d] flex items-center justify-center">
                <Brain className="w-5 h-5" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h3 className="text-sm font-bold text-[#434a35]">Your private journal is ready</h3>
                <p className="text-xs text-[#6b7355] leading-relaxed">
                  Your private journal is ready. Add your first reflection, then Ask Your Journal can help you recall patterns, decisions, and progress from your own entries.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Query Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAsk();
                }}
                className="space-y-3"
              >
                <div className="relative">
                  <input
                    id="input-ask-journal-question"
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask a question about your past reflections..."
                    disabled={isLoading}
                    className="w-full pl-4 pr-24 py-3 text-sm rounded-2xl border border-[#dee2d1] bg-[#f8f9f4] text-[#434a35] placeholder:text-[#959d84] focus:outline-none focus:ring-2 focus:ring-[#84a59d]/30 focus:border-[#84a59d] focus:bg-white transition-all disabled:opacity-60"
                  />
                  <button
                    id="btn-submit-ask-journal"
                    type="submit"
                    disabled={isLoading || !question.trim()}
                    className="absolute right-2 top-2 bottom-2 px-4 rounded-xl bg-[#434a35] hover:bg-[#343b28] text-white text-xs font-semibold shadow-xs disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center space-x-1.5 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Searching...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-[#84a59d]" />
                        <span>Ask</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Quick Starter Question Chips (Populate Input Only, 0 Gemini Calls) */}
                {!result && !isLoading && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-[#7a8368] flex items-center space-x-1">
                      <HelpCircle className="w-3 h-3" />
                      <span>Suggested questions:</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {STARTER_PROMPTS.map((prompt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          id={`btn-starter-prompt-${idx}`}
                          onClick={() => setQuestion(prompt)}
                          className="text-xs px-2.5 py-1 rounded-lg bg-[#f0f2e8] hover:bg-[#e2e8ce] text-[#434a35] border border-[#dee2d1]/60 transition-colors text-left cursor-pointer active:scale-98"
                        >
                          "{prompt}"
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </form>

              {/* Loading Indicator */}
              {isLoading && (
                <div className="py-12 flex flex-col items-center justify-center space-y-3 bg-[#f8f9f4] rounded-2xl border border-[#dee2d1]">
                  <div className="w-8 h-8 border-3 border-[#dee2d1] border-t-[#84a59d] rounded-full animate-spin" />
                  <div className="text-center space-y-1">
                    <p className="text-xs font-semibold text-[#434a35]">Recalling Memories with Gemini...</p>
                    <p className="text-[11px] text-[#7a8368]">
                      Grounded answers with source citations from your private reflections
                    </p>
                  </div>
                </div>
              )}

              {/* Error Banner */}
              {error && (
                <div className="p-4 rounded-2xl bg-[#fae1dd] border border-[#f3a69a] flex items-start space-x-3 text-xs text-[#9e2a2b]">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 space-y-1">
                    <p className="font-semibold">Memory Search Failed</p>
                    <p>{error}</p>
                    <button
                      type="button"
                      onClick={() => handleAsk()}
                      className="mt-1 font-semibold underline hover:no-underline cursor-pointer"
                    >
                      Retry Search
                    </button>
                  </div>
                </div>
              )}

              {/* Result Display */}
              {result && !isLoading && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  {/* Answer Card */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#f8f9f4] border border-[#dee2d1] space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#e2e8ce] text-[#434a35]">
                          <Sparkles className="w-3 h-3 text-[#84a59d]" />
                          <span>Grounded Memory Answer</span>
                        </span>
                        {result.modelUsed && result.modelUsed !== 'none' && (
                          <span className="inline-flex items-center space-x-1 text-[10px] text-[#7a8368]">
                            <Cpu className="w-3 h-3" />
                            <span>{result.modelUsed}</span>
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        id="btn-copy-ask-journal-answer"
                        onClick={handleCopyAnswer}
                        className="flex items-center space-x-1 text-xs text-[#6b7355] hover:text-[#434a35] font-medium transition-colors cursor-pointer"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#588157]" />
                            <span className="text-[#588157]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="text-xs sm:text-sm text-[#434a35] leading-relaxed whitespace-pre-wrap font-sans">
                      {result.answer}
                    </div>
                  </div>

                  {/* Source Reflections */}
                  {result.sources && result.sources.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-[#434a35] uppercase tracking-wider flex items-center space-x-1">
                        <BookOpen className="w-3.5 h-3.5 text-[#84a59d]" />
                        <span>Referenced Journal Sources ({result.sources.length})</span>
                      </h4>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {result.sources.map((src) => {
                          const Icon = CATEGORY_ICONS[src.category] || Compass;
                          return (
                            <div
                              key={src.id}
                              id={`source-card-${src.id}`}
                              onClick={() => handleSourceClick(src.id)}
                              className="p-3 rounded-xl bg-white border border-[#dee2d1] hover:border-[#84a59d] hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between space-y-2 group"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[10px] text-[#7a8368]">
                                  <span className="inline-flex items-center space-x-1 font-medium capitalize">
                                    <Icon className="w-3 h-3 text-[#84a59d]" />
                                    <span>{src.category.replace('_', ' ')}</span>
                                  </span>
                                  <span>{formatRelativeDate(src.createdAt)}</span>
                                </div>
                                <h5 className="text-xs font-bold text-[#434a35] group-hover:text-[#84a59d] transition-colors line-clamp-1">
                                  {src.title}
                                </h5>
                              </div>

                              <div className="flex items-center justify-between pt-2 border-t border-[#dee2d1]/50 text-[11px] text-[#84a59d]">
                                <span className="text-[10px] text-[#7a8368]">
                                  {src.tags && src.tags.length > 0 ? `#${src.tags[0]}` : 'Reflection'}
                                </span>
                                <span className="flex items-center space-x-0.5 font-medium group-hover:translate-x-0.5 transition-transform">
                                  <span>Open Entry</span>
                                  <ArrowRight className="w-3 h-3" />
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* No Sources / Ungrounded Warning if applicable */}
                  {(!result.sources || result.sources.length === 0) && (
                    <div className="p-3 rounded-xl bg-[#f0f2e8] border border-[#dee2d1] text-xs text-[#6b7355] flex items-center space-x-2">
                      <HelpCircle className="w-4 h-4 text-[#84a59d] flex-shrink-0" />
                      <span>
                        No specific journal reflections contained matching details for this query.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-[#dee2d1] bg-[#f8f9f4] flex items-center justify-between text-xs text-[#7a8368]">
          <span className="text-[11px]">
            Protected by Cloud Firestore User Isolation
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl border border-[#dee2d1] bg-white hover:bg-[#f0f2e8] text-[#434a35] font-semibold text-xs transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
