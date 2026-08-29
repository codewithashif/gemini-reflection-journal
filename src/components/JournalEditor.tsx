import React, { useState } from 'react';
import {
  Sparkles,
  Send,
  Lightbulb,
  Compass,
  FileText,
  CheckSquare,
  AlertTriangle,
  RotateCcw,
  Tag,
  Clock,
} from 'lucide-react';
import { PromptCategory, UserProfile, JournalInteraction } from '../types';
import { sanitizePayload } from '../lib/sanitizer';
import { auth } from '../lib/firebase';

interface JournalEditorProps {
  user: UserProfile;
  onSaveInteraction: (interaction: JournalInteraction) => Promise<void>;
  onSuccessView: (interaction: JournalInteraction) => void;
}

const CATEGORY_CONFIG: Record<
  PromptCategory,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    description: string;
    placeholder: string;
    color: string;
    badge: string;
  }
> = {
  reflection: {
    label: 'Deep Reflection',
    icon: Compass,
    description: 'Socratic inquiry, cognitive reframing, and emotional perspective.',
    placeholder:
      'What is on your mind today? Reflect on a challenge, a feeling, or a recurring pattern in your work or life...',
    color: 'border-[#84a59d] bg-[#84a59d]/10 text-[#434a35]',
    badge: 'bg-[#e2e8ce] text-[#434a35] border-[#dee2d1]',
  },
  brainstorm: {
    label: 'Creative Brainstorm',
    icon: Lightbulb,
    description: 'Generate divergent ideas, alternative angles, and explore possibilities.',
    placeholder:
      'Describe a project, problem, or vision you want to brainstorm. What constraints or aspirations exist?',
    color: 'border-[#d4a373] bg-[#d4a373]/10 text-[#5c4033]',
    badge: 'bg-[#faedcd] text-[#5c4033] border-[#e9d8a6]',
  },
  summary: {
    label: 'Structured Summary',
    icon: FileText,
    description: 'Distill thoughts into core themes, takeaways, and key signals.',
    placeholder:
      'Paste rough notes, meeting takeaways, or stream-of-consciousness thoughts you want synthesized cleanly...',
    color: 'border-[#588157] bg-[#588157]/10 text-[#344e41]',
    badge: 'bg-[#e9edc9] text-[#344e41] border-[#ccd5ae]',
  },
  action_plan: {
    label: 'Action Plan',
    icon: CheckSquare,
    description: 'Transform reflections into concrete, prioritized next steps and milestones.',
    placeholder:
      'What goal or decision are you working through? Detail your current status and desired outcome...',
    color: 'border-[#cb997e] bg-[#cb997e]/10 text-[#6b3e26]',
    badge: 'bg-[#fae1dd] text-[#6b3e26] border-[#fcd5ce]',
  },
};

export const JournalEditor: React.FC<JournalEditorProps> = ({
  user,
  onSaveInteraction,
  onSuccessView,
}) => {
  const [title, setTitle] = useState('');
  const [entry, setEntry] = useState('');
  const [category, setCategory] = useState<PromptCategory>('reflection');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStep, setProcessStep] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entry.trim() || isProcessing) return;

    setIsProcessing(true);
    setErrorMessage(null);
    setProcessStep('Consulting Gemini 3.6 Flash...');

    try {
      // 1. Obtain verified Firebase ID token
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Please sign in with Google to reflect with Gemini.');
      }
      const idToken = await currentUser.getIdToken(false);
      if (!idToken) {
        throw new Error('Authentication token could not be retrieved. Please sign in again.');
      }

      // 2. Call server-side Gemini reflection endpoint
      const response = await fetch('/api/gemini/reflect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          entry: entry.trim(),
          title: title.trim(),
          promptCategory: category,
        }),
      });

      if (!response.ok) {
        let errMessage = `Server error (${response.status})`;
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const errData = await response.json().catch(() => ({}));
          if (errData?.error) errMessage = errData.error;
        } else {
          const text = await response.text().catch(() => '');
          if (text) errMessage = `${errMessage}: ${text.slice(0, 100)}`;
        }
        throw new Error(errMessage);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server returned non-JSON response.');
      }

      const data = await response.json();
      setProcessStep('Securing in Cloud Firestore...');

      const now = Date.now();
      const newInteraction: JournalInteraction = {
        id: `entry_${now}_${Math.random().toString(36).substring(2, 9)}`,
        userId: user.uid,
        userEmail: user.email || undefined,
        title: title.trim() || data.suggestedTitle || 'Reflection Entry',
        userEntry: entry.trim(),
        promptCategory: category,
        geminiReply: data.reply || 'Reflection generated successfully.',
        suggestedTags: Array.isArray(data.suggestedTags) ? data.suggestedTags : ['Reflection'],
        modelUsed: data.modelUsed || 'gemini-3.6-flash',
        conversationHistory: [],
        createdAt: now,
        updatedAt: now,
      };

      // 2. Strict Undefined-Stripping & Transaction Verification to Firestore
      const sanitized = sanitizePayload(newInteraction);
      await onSaveInteraction(sanitized);

      // Reset form upon verified transaction
      setTitle('');
      setEntry('');
      setIsProcessing(false);
      setProcessStep('');

      // Open detailed view immediately
      onSuccessView(sanitized);
    } catch (err: any) {
      console.error('Submission error:', err);
      setIsProcessing(false);
      setProcessStep('');
      setErrorMessage(
        err?.message ||
          'Failed to process or persist your entry. Your text has been preserved. Please retry.'
      );
    }
  };

  const currentConfig = CATEGORY_CONFIG[category];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#434a35] tracking-tight">New Reflection</h2>
          <p className="text-sm text-[#6b7355]">
            Express your thoughts freely. Gemini will provide thoughtful guidance, structure, and insights.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs font-medium text-[#6b7355] bg-[#f0f2e8] px-3 py-1.5 rounded-lg border border-[#dee2d1] w-fit">
          <Clock className="w-3.5 h-3.5 text-[#84a59d]" />
          <span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</span>
        </div>
      </div>

      {/* Mode Selector Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(Object.keys(CATEGORY_CONFIG) as PromptCategory[]).map((catKey) => {
          const cfg = CATEGORY_CONFIG[catKey];
          const Icon = cfg.icon;
          const isSelected = category === catKey;

          return (
            <button
              key={catKey}
              type="button"
              id={`cat-btn-${catKey}`}
              onClick={() => setCategory(catKey)}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                isSelected
                  ? `${cfg.color} ring-2 ring-[#84a59d]/40 shadow-xs`
                  : 'border-[#dee2d1] bg-white hover:bg-[#f8f9f4] text-[#434a35]'
              }`}
            >
              <div className="flex items-center space-x-2 mb-1">
                <Icon className={`w-4 h-4 ${isSelected ? 'text-current' : 'text-[#6b7355]'}`} />
                <span className="font-semibold text-xs leading-none">{cfg.label}</span>
              </div>
              <p className="text-[11px] text-[#7a8368] line-clamp-2 leading-relaxed">
                {cfg.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Editor Form Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-[#dee2d1] shadow-sm p-5 sm:p-7 space-y-5"
      >
        {/* Error Escalation Banner with Retry */}
        {errorMessage && (
          <div className="p-4 rounded-xl bg-[#fae1dd] border border-[#fcd5ce] text-[#9e2a2b] text-sm flex items-start justify-between space-x-3">
            <div className="flex items-start space-x-2.5">
              <AlertTriangle className="w-5 h-5 text-[#9e2a2b] flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-xs uppercase tracking-wider text-[#9e2a2b]">
                  Interaction Error
                </p>
                <p className="text-xs mt-0.5 leading-relaxed">{errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSubmit}
              className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-[#9e2a2b] hover:bg-[#801b1c] text-white text-xs font-semibold flex-shrink-0 transition-colors shadow-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Title Input (Optional) */}
        <div>
          <label htmlFor="journal-title" className="block text-xs font-semibold text-[#434a35] mb-1.5">
            Title (Optional)
          </label>
          <div className="relative">
            <input
              id="journal-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="e.g. Navigating Team Feedback, Exploring New Ideas (or leave blank for AI title)..."
              disabled={isProcessing}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#dee2d1] bg-[#f8f9f4]/60 text-[#434a35] placeholder:text-[#959d84] text-sm focus:outline-none focus:ring-2 focus:ring-[#84a59d]/30 focus:border-[#84a59d] focus:bg-white transition-all disabled:opacity-60"
            />
            <div className="absolute right-3 top-2.5 text-xs text-[#84a59d]">
              <Tag className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Text Entry Field */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="journal-entry" className="block text-xs font-semibold text-[#434a35]">
              Your Reflection / Notes <span className="text-[#cb997e]">*</span>
            </label>
            <span className="text-[11px] text-[#7a8368] font-mono">
              {entry.length} chars
            </span>
          </div>
          <textarea
            id="journal-entry"
            rows={8}
            value={entry}
            onChange={(e) => setEntry(e.target.value)}
            disabled={isProcessing}
            placeholder={currentConfig.placeholder}
            className="w-full p-4 rounded-xl border border-[#dee2d1] bg-[#f8f9f4]/60 text-[#434a35] placeholder:text-[#959d84] text-sm focus:outline-none focus:ring-2 focus:ring-[#84a59d]/30 focus:border-[#84a59d] focus:bg-white transition-all resize-y leading-relaxed disabled:opacity-60 font-sans"
          />
        </div>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#dee2d1]/60">
          <div className="flex items-center space-x-2 text-xs text-[#6b7355]">
            <span className={`inline-block w-2 h-2 rounded-full ${isProcessing ? 'bg-[#d4a373] animate-ping' : 'bg-[#84a59d]'}`} />
            <span>
              {isProcessing ? processStep : 'Ready to analyze & persist in Firestore'}
            </span>
          </div>

          <div className="flex items-center space-x-3">
            {entry.length > 0 && !isProcessing && (
              <button
                type="button"
                id="btn-clear-entry"
                onClick={() => {
                  setEntry('');
                  setTitle('');
                }}
                className="px-3 py-2 text-xs font-medium text-[#6b7355] hover:text-[#434a35] transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}

            <button
              id="btn-submit-reflection"
              type="submit"
              disabled={isProcessing || !entry.trim()}
              className="flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl bg-[#84a59d] hover:bg-[#72938b] text-white font-semibold text-sm shadow-md shadow-[#84a59d]/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>{processStep || 'Processing...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Insight & Save</span>
                  <Send className="w-3.5 h-3.5 ml-0.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
