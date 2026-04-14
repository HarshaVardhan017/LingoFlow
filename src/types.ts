export type LanguageCode = 'es' | 'fr' | 'de' | 'it' | 'pt' | 'ja' | 'ko' | 'zh';

export interface Language {
  code: LanguageCode;
  name: string;
  flag: string;
}

export interface VocabItem {
  word: string;
  translation: string;
  pronunciation?: string;
  example: string;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  vocab: VocabItem[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

export interface UserProgress {
  currentLanguage: LanguageCode;
  points: number;
  completedLessons: string[];
}
