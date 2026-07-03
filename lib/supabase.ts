import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Session = {
  id: string;
  user_id: string;
  type: 'conversation' | 'reading';
  topic: string | null;
  passage_id: string | null;
  duration: number;
  transcript: string | null;
  audio_url: string | null;
  overall_score: number;
  pronunciation_score: number;
  grammar_score: number;
  vocabulary_score: number;
  fluency_score: number;
  created_at: string;
};

export type Feedback = {
  id: string;
  session_id: string;
  user_id: string;
  type: 'pronunciation' | 'grammar' | 'vocabulary' | 'fluency';
  text_segment: string | null;
  issue: string | null;
  suggestion: string | null;
  severity: 'low' | 'medium' | 'high';
  created_at: string;
};

export type ReadingPassage = {
  id: string;
  title: string;
  content: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  category: string;
  created_at: string;
};

export type Profile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type ProgressMetric = {
  id: string;
  user_id: string;
  metric_type: 'pronunciation' | 'grammar' | 'vocabulary' | 'fluency' | 'overall';
  value: number;
  recorded_at: string;
};

export type InterviewQuestion = {
  id: string;
  category: 'general' | 'behavioral' | 'technical' | 'situational' | 'introduction';
  question: string;
  model_answer: string;
  tips: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  created_at: string;
};

export type VocabularyWord = {
  id: string;
  word: string;
  definition: string;
  example_sentence: string;
  phonetic: string | null;
  part_of_speech: string | null;
  difficulty: string;
  category: string;
  created_at: string;
};

export type SavedWord = {
  id: string;
  user_id: string;
  word_id: string;
  mastery_level: number;
  notes: string | null;
  created_at: string;
  vocabulary_words?: VocabularyWord;
};

export type CommonPhrase = {
  id: string;
  phrase: string;
  meaning: string;
  example: string;
  category: 'idiom' | 'phrasal_verb' | 'collocation' | 'expression' | 'interview';
  usage_context: string | null;
  created_at: string;
};

export type SpeakingTip = {
  id: string;
  title: string;
  content: string;
  category: 'pronunciation' | 'grammar' | 'fluency' | 'confidence' | 'interview' | 'vocabulary';
  video_url: string | null;
  order_index: number;
  created_at: string;
};
