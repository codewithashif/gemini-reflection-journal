import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Bot,
  User,
  Send,
  Trash2,
  Copy,
  Check,
  Tag,
  Clock,
  Cpu,
  AlertCircle,
  MessageSquare,
  Share2,
} from 'lucide-react';
import { JournalInteraction, ChatMessage } from '../types';
import { formatRelativeDate, sanitizePayload } from '../lib/sanitizer';
import { auth } from '../lib/firebase';

interface ReflectionDetailModalProps {
  interaction: JournalInteraction | null;
  onClose: () => void;
  onUpdateInteraction: (updated: JournalInteraction) => Promise<void>;
  onDeleteInteraction: (id: string) => Promise<void>;
}

export const ReflectionDetailModal: React.FC<ReflectionDetailModalProps> = ({
  interaction,
  onClose,
  onUpdateInteraction,
  onDeleteInteraction,
}) => {
  if (!interaction) return null;

  const [chatInput, setChatInput] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const handleCopyReply = () => {
    navigator.clipboard.writeText(interaction.geminiReply);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isSendingChat) return;

    const userMessageText = chatInput.trim();
    setChatInput('');
    setIsSendingChat(true);
    setErrorBanner(null);

    const now = Date.now();
    const newHistory: ChatMessage[] = [
      ...(interaction.conversationHistory || []),
      {
        id: `msg_${now}`,
        role: 'user',
        content: userMessageText,
        timestamp: now,
      },
    ];

    try {
      // 1. Obtain verified Firebase ID token
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Please sign in with Google to continue the conversation.');
      }
      const idToken = await currentUser.getIdToken(false);
      if (!idToken) {
        throw new Error('Authentication token could not be retrieved. Please sign in again.');
      }

      // 2. Call Gemini Chat endpoint
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          message: userMessageText,
          journalContext: `Title: ${interaction.title}\nCategory: ${interaction.promptCategory}\nEntry: ${interaction.userEntry}\nOriginal AI Insight: ${interaction.geminiReply}`,
          history: newHistory,
        }),
      });

      if (!res.ok) {
        let errMessage = `Server error (${res.status})`;
        const contentType = res.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const errJson = await res.json().catch(() => ({}));
          if (errJson?.error) errMessage = errJson.error;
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

      const data = await res.json();
      const assistantMessage: ChatMessage = {
        id: `msg_ai_${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: Date.now(),
      };

      const updatedInteraction: JournalInteraction = {
        ...interaction,
        conversationHistory: [...newHistory, assistantMessage],
        updatedAt: Date.now(),
      };

      // 2. Persist updated multi-turn conversation in Firestore
      await onUpdateInteraction(sanitizePayload(updatedInteraction));
    } catch (err: any) {
      console.error('Chat follow-up error:', err);
      setErrorBanner(err?.message || 'Failed to send follow-up message. Please retry.');
      // Restore input on failure
      setChatInput(userMessageText);
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleDelete = async () => {
    try {
      await onDeleteInteraction(interaction.id);
      onClose();
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to delete entry from Firestore.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#434a35]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div
        className="bg-white rounded-2xl border border-[#dee2d1] shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#dee2d1] bg-[#f8f9f4]">
          <div className="space-y-1">
            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#e2e8ce] text-[#434a35] border border-[#dee2d1] uppercase tracking-wide">
                {interaction.promptCategory.replace('_', ' ')}
              </span>
              <span className="flex items-center space-x-1 text-xs text-[#7a8368] font-medium">
                <Clock className="w-3.5 h-3.5 text-[#84a59d]" />
                <span>{new Date(interaction.createdAt).toLocaleString()}</span>
              </span>
              <span className="flex items-center space-x-1 text-[11px] font-mono text-[#434a35] bg-[#f0f2e8] px-2 py-0.5 rounded-md border border-[#dee2d1]">
                <Cpu className="w-3 h-3 text-[#84a59d]" />
                <span>{interaction.modelUsed || 'gemini-3.6-flash'}</span>
              </span>
            </div>
            <h2 className="text-xl font-bold text-[#434a35] leading-tight">
              {interaction.title || 'Untitled Reflection'}
            </h2>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              id="btn-delete-modal-entry"
              onClick={handleDelete}
              title="Delete from Firestore"
              className="p-2 text-[#959d84] hover:text-[#9e2a2b] hover:bg-[#fae1dd] rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              id="btn-close-modal"
              onClick={onClose}
              className="p-2 text-[#959d84] hover:text-[#434a35] hover:bg-[#f0f2e8] rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorBanner && (
            <div className="p-3.5 rounded-xl bg-[#fae1dd] border border-[#fcd5ce] text-[#9e2a2b] text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-[#9e2a2b] flex-shrink-0" />
              <span>{errorBanner}</span>
            </div>
          )}

          {/* User Entry Block */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-xs font-semibold text-[#6b7355] uppercase tracking-wider">
              <User className="w-3.5 h-3.5 text-[#84a59d]" />
              <span>Your Written Reflection</span>
            </div>
            <div className="p-4 rounded-xl bg-[#f8f9f4] border border-[#dee2d1] text-[#434a35] text-sm whitespace-pre-wrap leading-relaxed">
              {interaction.userEntry}
            </div>
          </div>

          {/* Gemini AI Insight Card */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs font-semibold text-[#84a59d] uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-[#84a59d]" />
                <span>Gemini Analysis & Reflection</span>
              </div>
              <button
                type="button"
                id="btn-copy-gemini-reply"
                onClick={handleCopyReply}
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
                    <span>Copy Insight</span>
                  </>
                )}
              </button>
            </div>

            <div className="p-5 rounded-xl bg-[#f8f9f4] border border-[#dee2d1] text-[#434a35] text-sm whitespace-pre-wrap leading-relaxed shadow-xs">
              {interaction.geminiReply}
            </div>
          </div>

          {/* Tags */}
          {interaction.suggestedTags && interaction.suggestedTags.length > 0 && (
            <div className="flex items-center space-x-2 flex-wrap gap-y-1">
              <Tag className="w-3.5 h-3.5 text-[#84a59d]" />
              {interaction.suggestedTags.map((tag, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded-md text-xs font-medium bg-[#f0f2e8] text-[#434a35] border border-[#dee2d1]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Multi-Turn Follow-Up Dialogue Section */}
          <div className="border-t border-[#dee2d1] pt-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs font-semibold text-[#434a35] uppercase tracking-wider">
                <MessageSquare className="w-3.5 h-3.5 text-[#84a59d]" />
                <span>Follow-Up Conversation with Gemini</span>
              </div>
              <span className="text-[11px] text-[#7a8368]">
                {interaction.conversationHistory?.length || 0} messages
              </span>
            </div>

            {/* Conversation Log */}
            {interaction.conversationHistory && interaction.conversationHistory.length > 0 ? (
              <div className="space-y-3 max-h-80 overflow-y-auto p-1">
                {interaction.conversationHistory.map((msg) => {
                  const isAssistant = msg.role === 'assistant';
                  return (
                    <div
                      key={msg.id}
                      className={`flex items-start space-x-2.5 ${
                        isAssistant ? 'justify-start' : 'justify-end'
                      }`}
                    >
                      {isAssistant && (
                        <div className="w-7 h-7 rounded-lg bg-[#e2e8ce] text-[#434a35] flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Bot className="w-4 h-4 text-[#84a59d]" />
                        </div>
                      )}
                      <div
                        className={`p-3 rounded-2xl text-xs sm:text-sm max-w-[85%] whitespace-pre-wrap leading-relaxed ${
                          isAssistant
                            ? 'bg-[#f0f2e8] text-[#434a35] border border-[#dee2d1] rounded-tl-xs'
                            : 'bg-[#84a59d] text-white rounded-tr-xs shadow-xs'
                        }`}
                      >
                        {msg.content}
                      </div>
                      {!isAssistant && (
                        <div className="w-7 h-7 rounded-lg bg-[#434a35] text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                          <User className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#7a8368] italic">
                Ask follow-up questions to dive deeper into this reflection, request actionable steps, or challenge assumptions.
              </p>
            )}

            {/* Follow-up input form */}
            <form onSubmit={handleSendFollowUp} className="flex items-center space-x-2 pt-2">
              <input
                id="input-follow-up-chat"
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={isSendingChat}
                placeholder="Ask Gemini a follow-up question about this reflection..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-[#dee2d1] bg-[#f8f9f4]/80 text-[#434a35] placeholder:text-[#959d84] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#84a59d]/25 focus:border-[#84a59d] focus:bg-white transition-all disabled:opacity-60"
              />
              <button
                type="submit"
                id="btn-send-follow-up"
                disabled={isSendingChat || !chatInput.trim()}
                className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-[#84a59d] hover:bg-[#72938b] text-white font-medium text-xs sm:text-sm shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSendingChat ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Send</span>
                    <Send className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-[#dee2d1] bg-[#f8f9f4] flex items-center justify-between text-xs text-[#6b7355]">
          <span>Protected by User-Isolated Firestore Rules</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white border border-[#dee2d1] text-[#434a35] hover:bg-[#f0f2e8] font-medium transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
