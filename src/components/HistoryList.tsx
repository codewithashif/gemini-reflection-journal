import React, { useState } from 'react';
import {
  Search,
  Layers,
  Sparkles,
  Calendar,
  Trash2,
  ArrowRight,
  Filter,
  MessageSquare,
  Compass,
  Lightbulb,
  FileText,
  CheckSquare,
  Brain,
} from 'lucide-react';
import { JournalInteraction, PromptCategory } from '../types';
import { formatRelativeDate } from '../lib/sanitizer';

interface HistoryListProps {
  interactions: JournalInteraction[];
  onSelectInteraction: (interaction: JournalInteraction) => void;
  onDeleteInteraction: (id: string) => Promise<void>;
  onNewReflection: () => void;
  onOpenDigest: () => void;
  onOpenAskJournal: () => void;
}

const CATEGORY_ICONS: Record<PromptCategory, React.ComponentType<{ className?: string }>> = {
  reflection: Compass,
  brainstorm: Lightbulb,
  summary: FileText,
  action_plan: CheckSquare,
};

export const HistoryList: React.FC<HistoryListProps> = ({
  interactions,
  onSelectInteraction,
  onDeleteInteraction,
  onNewReflection,
  onOpenDigest,
  onOpenAskJournal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filtered = interactions.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      q === '' ||
      (item.title && item.title.toLowerCase().includes(q)) ||
      (item.userEntry && item.userEntry.toLowerCase().includes(q)) ||
      (item.suggestedTags && item.suggestedTags.some((t) => t.toLowerCase().includes(q)));

    const matchesCategory =
      selectedCategory === 'all' || item.promptCategory === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Banner & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#434a35] tracking-tight">Your Reflection Vault</h2>
          <p className="text-sm text-[#6b7355]">
            {interactions.length} isolated journal {interactions.length === 1 ? 'entry' : 'entries'} stored securely in your Cloud Firestore.
          </p>
        </div>

        <div className="flex items-center space-x-2.5 flex-wrap">
          {interactions.length > 0 && (
            <button
              id="btn-history-ask-journal"
              onClick={onOpenAskJournal}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#84a59d] hover:bg-[#72938b] shadow-xs transition-all cursor-pointer"
            >
              <Brain className="w-4 h-4" />
              <span>Ask Your Journal</span>
            </button>
          )}

          {interactions.length > 1 && (
            <button
              id="btn-history-open-digest"
              onClick={onOpenDigest}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#434a35] bg-[#e2e8ce] hover:bg-[#dee2d1] border border-[#dee2d1] transition-colors shadow-xs cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#84a59d]" />
              <span>AI Digest</span>
            </button>
          )}

          <button
            id="btn-history-new-entry"
            onClick={onNewReflection}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-[#434a35] hover:bg-[#343b28] text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
          >
            <span>Write New</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-[#dee2d1] p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-[#84a59d]" />
            <input
              id="input-search-history"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by keyword, theme, or tags..."
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-[#dee2d1] bg-[#f8f9f4]/80 text-[#434a35] placeholder:text-[#959d84] focus:outline-none focus:ring-2 focus:ring-[#84a59d]/25 focus:border-[#84a59d] focus:bg-white transition-all"
            />
          </div>

          {/* Quick Ask Memory Trigger */}
          {interactions.length > 0 && (
            <button
              type="button"
              id="btn-search-ask-journal"
              onClick={onOpenAskJournal}
              className="hidden sm:flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#f0f2e8] hover:bg-[#e2e8ce] text-[#434a35] border border-[#dee2d1] transition-colors cursor-pointer"
              title="Ask natural-language questions to your past reflections"
            >
              <Brain className="w-3.5 h-3.5 text-[#84a59d]" />
              <span className="whitespace-nowrap">Ask Memory</span>
            </button>
          )}

          {/* Category Filter Pills */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 md:pb-0">
            {[
              { id: 'all', label: 'All Entries' },
              { id: 'reflection', label: 'Reflection' },
              { id: 'brainstorm', label: 'Brainstorm' },
              { id: 'summary', label: 'Summary' },
              { id: 'action_plan', label: 'Action Plan' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                id={`filter-tab-${tab.id}`}
                onClick={() => setSelectedCategory(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory === tab.id
                    ? 'bg-[#84a59d] text-white shadow-xs'
                    : 'bg-[#f0f2e8] text-[#6b7355] hover:bg-[#e2e8ce] hover:text-[#434a35]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Entries List / Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 px-4 bg-white rounded-2xl border border-[#dee2d1] shadow-xs space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#f0f2e8] text-[#84a59d] flex items-center justify-center">
            <Layers className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="text-base font-semibold text-[#434a35]">
              {searchQuery || selectedCategory !== 'all' ? 'No matching reflections' : 'No reflections saved yet'}
            </h3>
            <p className="text-xs text-[#7a8368]">
              {searchQuery || selectedCategory !== 'all'
                ? 'Try clearing your filters or searching for different keywords.'
                : 'Write your first journal entry to receive deep philosophical analysis and save it to your Firestore vault.'}
            </p>
          </div>
          {(!searchQuery && selectedCategory === 'all') && (
            <button
              onClick={onNewReflection}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-[#84a59d] hover:bg-[#72938b] text-white font-medium text-xs shadow-md cursor-pointer transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Create First Reflection</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const Icon = CATEGORY_ICONS[item.promptCategory] || Compass;
            return (
              <div
                key={item.id}
                id={`history-card-${item.id}`}
                onClick={() => onSelectInteraction(item)}
                className="group relative bg-white rounded-2xl border border-[#dee2d1] hover:border-[#84a59d] hover:shadow-md hover:shadow-[#84a59d]/10 transition-all p-5 flex flex-col justify-between cursor-pointer"
              >
                <div className="space-y-3">
                  {/* Top Badge & Time */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#f0f2e8] text-[#434a35] border border-[#dee2d1]">
                        <Icon className="w-3 h-3 text-[#84a59d]" />
                        <span className="capitalize">{item.promptCategory.replace('_', ' ')}</span>
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-[#7a8368]">
                        {formatRelativeDate(item.createdAt)}
                      </span>
                      <button
                        type="button"
                        id={`btn-delete-card-${item.id}`}
                        onClick={async (e) => {
                          e.stopPropagation();
                          try {
                            await onDeleteInteraction(item.id);
                          } catch (err: any) {
                            console.error('Delete failed:', err);
                          }
                        }}
                        title="Delete reflection"
                        className="p-1 text-[#959d84] hover:text-[#9e2a2b] rounded-md hover:bg-[#fae1dd] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-bold text-[#434a35] group-hover:text-[#84a59d] transition-colors line-clamp-1">
                    {item.title || 'Untitled Reflection'}
                  </h3>

                  {/* User Entry snippet */}
                  <p className="text-xs text-[#6b7355] line-clamp-3 leading-relaxed">
                    {item.userEntry}
                  </p>

                  {/* Gemini Summary snippet */}
                  <div className="p-2.5 rounded-xl bg-[#f8f9f4] border border-[#dee2d1] flex items-start space-x-2 text-[11px] text-[#434a35]">
                    <Sparkles className="w-3.5 h-3.5 text-[#84a59d] flex-shrink-0 mt-0.5" />
                    <p className="line-clamp-2 italic">{item.geminiReply}</p>
                  </div>
                </div>

                {/* Card Footer: Tags & Conversation Indicator */}
                <div className="flex items-center justify-between pt-3 mt-3 border-t border-[#dee2d1]/60 text-xs">
                  <div className="flex items-center space-x-1.5 flex-wrap">
                    {item.suggestedTags && item.suggestedTags.slice(0, 2).map((t, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] bg-[#f0f2e8] px-1.5 py-0.5 rounded text-[#6b7355] font-medium"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center space-x-1 text-[#84a59d] font-medium text-xs">
                    {item.conversationHistory && item.conversationHistory.length > 0 && (
                      <span className="flex items-center space-x-1 text-[#7a8368] mr-2">
                        <MessageSquare className="w-3 h-3" />
                        <span>{item.conversationHistory.length}</span>
                      </span>
                    )}
                    <span>View & Chat</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
