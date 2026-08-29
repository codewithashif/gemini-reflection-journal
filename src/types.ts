export type PromptCategory = 'reflection' | 'brainstorm' | 'summary' | 'action_plan';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface JournalInteraction {
  id: string;
  userId: string;
  userEmail?: string;
  title: string;
  userEntry: string;
  promptCategory: PromptCategory;
  geminiReply: string;
  suggestedTags: string[];
  modelUsed: string;
  conversationHistory: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

export interface AskJournalSource {
  id: string;
  title: string;
  category: PromptCategory;
  createdAt: number;
  snippet?: string;
  tags?: string[];
}

export interface AskJournalResponse {
  answer: string;
  modelUsed: string;
  sources: AskJournalSource[];
  isGrounded: boolean;
}

export interface GenerationState {
  isLoading: boolean;
  error: string | null;
  step: 'idle' | 'analyzing' | 'saving' | 'completed' | 'error';
}
