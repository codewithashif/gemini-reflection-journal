import React from 'react';
import { Sparkles, LogOut, User, ShieldCheck, BookOpen, Layers } from 'lucide-react';
import { UserProfile } from '../types';

interface NavbarProps {
  user: UserProfile | null;
  onLogout: () => void;
  activeTab: 'write' | 'history';
  setActiveTab: (tab: 'write' | 'history') => void;
  entryCount: number;
  onOpenDigest: () => void;
  onOpenAskJournal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  onLogout,
  activeTab,
  setActiveTab,
  entryCount,
  onOpenDigest,
  onOpenAskJournal,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#f8f9f4]/90 backdrop-blur-md border-b border-[#dee2d1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">
          {/* Brand Logo & Name */}
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#84a59d] flex-shrink-0 flex items-center justify-center shadow-md shadow-[#84a59d]/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2 flex-wrap">
                <span className="font-semibold text-base sm:text-lg text-[#434a35] tracking-tight truncate">
                  Gemini Reflection Journal
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#e2e8ce] text-[#434a35] border border-[#dee2d1] whitespace-nowrap">
                  <ShieldCheck className="w-3 h-3 mr-1 text-[#6d8a83]" />
                  Firestore Isolated
                </span>
              </div>
              <p className="text-xs text-[#7a8368] hidden md:block">
                Powered by Gemini 3.6 Flash & Cloud Firestore
              </p>
            </div>
          </div>

          {/* Navigation Controls */}
          {user && (
            <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
              <nav className="flex items-center p-1 bg-[#f0f2e8] rounded-xl border border-[#dee2d1]">
                <button
                  id="tab-write"
                  onClick={() => setActiveTab('write')}
                  className={`flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                    activeTab === 'write'
                      ? 'bg-white text-[#434a35] shadow-xs'
                      : 'text-[#6b7355] hover:text-[#434a35] hover:bg-white/50'
                  }`}
                >
                  <BookOpen className="w-4 h-4 text-[#84a59d]" />
                  <span>New Reflection</span>
                </button>

                <button
                  id="tab-history"
                  onClick={() => setActiveTab('history')}
                  className={`flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                    activeTab === 'history'
                      ? 'bg-white text-[#434a35] shadow-xs'
                      : 'text-[#6b7355] hover:text-[#434a35] hover:bg-white/50'
                  }`}
                >
                  <Layers className="w-4 h-4 text-[#84a59d]" />
                  <span>History</span>
                  {entryCount > 0 && (
                    <span className="ml-1 px-1.5 py-0.2 rounded-full text-xs bg-[#dee2d1] text-[#434a35] font-semibold">
                      {entryCount}
                    </span>
                  )}
                </button>
              </nav>

              {/* Ask Your Journal Header Action */}
              <button
                id="btn-nav-ask-journal"
                onClick={onOpenAskJournal}
                className="flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold text-white bg-[#84a59d] hover:bg-[#72938b] shadow-xs transition-all cursor-pointer"
                title="Ask questions grounded in your private journal memories"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Ask Journal</span>
                <span className="hidden lg:inline-flex text-[10px] px-1.5 py-0.2 rounded-full bg-white/25 font-normal tracking-wide">
                  Grounded Memory
                </span>
              </button>

              {entryCount > 1 && (
                <button
                  id="btn-open-digest"
                  onClick={onOpenDigest}
                  className="hidden md:flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium text-[#434a35] bg-[#e2e8ce] hover:bg-[#dee2d1] border border-[#dee2d1] transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#84a59d]" />
                  <span>AI Digest</span>
                </button>
              )}

              {/* User Profile and Logout */}
              <div className="flex items-center pl-2 sm:pl-3 border-l border-[#dee2d1] space-x-3">
                <div className="flex items-center space-x-2">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full ring-2 ring-[#84a59d]/40 object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-[#e2e8ce] text-[#434a35] flex items-center justify-center font-medium text-xs">
                      <User className="w-4 h-4 text-[#6d8a83]" />
                    </div>
                  )}
                  <div className="hidden lg:block text-left">
                    <p className="text-xs font-semibold text-[#434a35] leading-tight truncate max-w-[120px]">
                      {user.displayName || 'Authenticated User'}
                    </p>
                    <p className="text-[11px] text-[#7a8368] truncate max-w-[120px]">
                      {user.email || 'Private Account'}
                    </p>
                  </div>
                </div>

                <button
                  id="btn-logout"
                  onClick={onLogout}
                  title="Sign Out"
                  className="p-2 rounded-lg text-[#6b7355] hover:text-[#9e2a2b] hover:bg-[#fae1dd] transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
