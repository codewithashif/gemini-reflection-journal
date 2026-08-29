import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
} from 'firebase/firestore';
import { auth, db, logoutUser } from './lib/firebase';
import { JournalInteraction, UserProfile } from './types';
import { sanitizePayload } from './lib/sanitizer';
import { Navbar } from './components/Navbar';
import { AuthScreen } from './components/AuthScreen';
import { JournalEditor } from './components/JournalEditor';
import { HistoryList } from './components/HistoryList';
import { ReflectionDetailModal } from './components/ReflectionDetailModal';
import { ExecutiveDigestModal } from './components/ExecutiveDigestModal';
import { AskJournalModal } from './components/AskJournalModal';
import { ToastContainer, ToastMessage } from './components/Toast';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'write' | 'history'>('write');
  const [interactions, setInteractions] = useState<JournalInteraction[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [selectedInteraction, setSelectedInteraction] = useState<JournalInteraction | null>(null);
  const [isDigestModalOpen, setIsDigestModalOpen] = useState(false);
  const [isAskJournalOpen, setIsAskJournalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (type: 'success' | 'error' | 'info', message: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // 1. Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser: FirebaseUser | null) => {
      if (fbUser) {
        setUser({
          uid: fbUser.uid,
          displayName: fbUser.displayName,
          email: fbUser.email,
          photoURL: fbUser.photoURL,
        });
      } else {
        setUser(null);
        setInteractions([]);
      }
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 2. Real-Time Firestore Sync isolated to genuine authenticated user
  useEffect(() => {
    if (!user) {
      setInteractions([]);
      setIsDataLoading(false);
      return;
    }

    // Constraint: Only attach onSnapshot when Firebase Auth has a genuinely authenticated currentUser
    const isRealAuthUser = auth.currentUser && auth.currentUser.uid === user.uid;

    if (!isRealAuthUser) {
      // In Demo mode, interactions are kept in local state without making unauthenticated Firestore RPC calls
      setIsDataLoading(false);
      return;
    }

    setIsDataLoading(true);

    // Isolated subcollection path: users/{userId}/interactions
    const interactionsRef = collection(db, 'users', user.uid, 'interactions');
    const q = query(interactionsRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const loaded: JournalInteraction[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          loaded.push({
            id: docSnap.id,
            userId: data.userId || user.uid,
            userEmail: data.userEmail,
            title: data.title || 'Untitled Reflection',
            userEntry: data.userEntry || '',
            promptCategory: data.promptCategory || 'reflection',
            geminiReply: data.geminiReply || '',
            suggestedTags: Array.isArray(data.suggestedTags) ? data.suggestedTags : [],
            modelUsed: data.modelUsed || 'gemini-3.6-flash',
            conversationHistory: Array.isArray(data.conversationHistory)
              ? data.conversationHistory
              : [],
            createdAt: Number(data.createdAt) || Date.now(),
            updatedAt: Number(data.updatedAt) || Date.now(),
          });
        });

        setInteractions(loaded);
        setIsDataLoading(false);
      },
      (error) => {
        console.error('Firestore snapshot listener error:', error);
        setIsDataLoading(false);
        addToast(
          'error',
          `Firestore Sync Error: ${error.message || 'Check connection'}`
        );
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // Keep modal in sync with live updates
  useEffect(() => {
    if (selectedInteraction) {
      const current = interactions.find((i) => i.id === selectedInteraction.id);
      if (current) {
        setSelectedInteraction(current);
      }
    }
  }, [interactions]);

  // Firestore Save Operation with strict Undefined-Stripping
  const handleSaveInteraction = async (newInteraction: JournalInteraction) => {
    if (!user) throw new Error('You must be signed in to save reflections.');

    const cleanData = sanitizePayload(newInteraction);
    const isRealAuthUser = auth.currentUser && auth.currentUser.uid === user.uid;

    if (isRealAuthUser) {
      const docRef = doc(db, 'users', user.uid, 'interactions', cleanData.id);
      await setDoc(docRef, cleanData);
      addToast('success', 'Reflection safely persisted to Cloud Firestore');
    } else {
      // Demo mode local storage
      setInteractions((prev) => [cleanData, ...prev]);
      addToast('success', 'Reflection saved to demo session');
    }
  };

  // Firestore Update Operation
  const handleUpdateInteraction = async (updated: JournalInteraction) => {
    if (!user) throw new Error('You must be signed in to update reflections.');

    const cleanData = sanitizePayload(updated);
    const isRealAuthUser = auth.currentUser && auth.currentUser.uid === user.uid;

    if (isRealAuthUser) {
      const docRef = doc(db, 'users', user.uid, 'interactions', cleanData.id);
      await setDoc(docRef, cleanData, { merge: true });
      addToast('success', 'Follow-up saved to Firestore');
    } else {
      // Demo mode local update
      setInteractions((prev) =>
        prev.map((item) => (item.id === cleanData.id ? cleanData : item))
      );
      addToast('success', 'Follow-up saved in demo session');
    }
  };

  // Firestore Delete Operation
  const handleDeleteInteraction = async (interactionId: string) => {
    if (!user) {
      addToast('error', 'You must be signed in to delete reflections.');
      throw new Error('You must be signed in to delete reflections.');
    }

    const isRealAuthUser = auth.currentUser && auth.currentUser.uid === user.uid;

    try {
      if (isRealAuthUser) {
        const docRef = doc(db, 'users', user.uid, 'interactions', interactionId);
        await deleteDoc(docRef);
        // Optimistically ensure state is updated immediately alongside onSnapshot
        setInteractions((prev) => prev.filter((item) => item.id !== interactionId));
        addToast('info', 'Reflection removed from Firestore vault');
      } else {
        // Demo mode local delete
        setInteractions((prev) => prev.filter((item) => item.id !== interactionId));
        addToast('info', 'Reflection removed from demo session');
      }

      if (selectedInteraction?.id === interactionId) {
        setSelectedInteraction(null);
      }
    } catch (err: any) {
      console.error('Delete error:', err);
      addToast('error', err?.message || 'Failed to delete reflection from Firestore.');
      throw err;
    }
  };

  // Demo Login helper for previewing
  const handleDemoLogin = () => {
    setUser({
      uid: 'demo_user_12345',
      displayName: 'Demo Explorer',
      email: 'demo.explorer@example.com',
      photoURL: null,
    });
    addToast('info', 'Signed in as Demo Explorer (Local test session)');
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      setUser(null);
      addToast('info', 'Signed out successfully');
    } catch (err: any) {
      setUser(null);
    }
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#f8f9f4] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 mx-auto border-3 border-[#dee2d1] border-t-[#84a59d] rounded-full animate-spin" />
          <p className="text-xs text-[#6b7355] font-medium tracking-wide">
            Initializing Secure Firebase Session...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9f4] text-[#434a35] flex flex-col font-sans selection:bg-[#84a59d]/20 selection:text-[#434a35]">
      <Navbar
        user={user}
        onLogout={handleLogout}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        entryCount={interactions.length}
        onOpenDigest={() => setIsDigestModalOpen(true)}
        onOpenAskJournal={() => setIsAskJournalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {!user ? (
          <AuthScreen onDemoLogin={handleDemoLogin} />
        ) : (
          <div className="space-y-6">
            {activeTab === 'write' ? (
              <JournalEditor
                user={user}
                onSaveInteraction={handleSaveInteraction}
                onSuccessView={(item) => setSelectedInteraction(item)}
              />
            ) : (
              <HistoryList
                interactions={interactions}
                onSelectInteraction={(item) => setSelectedInteraction(item)}
                onDeleteInteraction={handleDeleteInteraction}
                onNewReflection={() => setActiveTab('write')}
                onOpenDigest={() => setIsDigestModalOpen(true)}
                onOpenAskJournal={() => setIsAskJournalOpen(true)}
              />
            )}
          </div>
        )}
      </main>

      {/* Modals */}
      <ReflectionDetailModal
        interaction={selectedInteraction}
        onClose={() => setSelectedInteraction(null)}
        onUpdateInteraction={handleUpdateInteraction}
        onDeleteInteraction={handleDeleteInteraction}
      />

      <ExecutiveDigestModal
        isOpen={isDigestModalOpen}
        onClose={() => setIsDigestModalOpen(false)}
        interactions={interactions}
      />

      <AskJournalModal
        isOpen={isAskJournalOpen}
        onClose={() => setIsAskJournalOpen(false)}
        interactions={interactions}
        onSelectInteraction={(item) => setSelectedInteraction(item)}
      />

      {/* Notifications */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}
