'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { supabase, VocabularyWord, SavedWord, CommonPhrase, SpeakingTip } from '@/lib/supabase';
import { BookOpen, ArrowLeft, Volume2, Bookmark, BookmarkCheck, Star, Lightbulb, MessageSquare, Sparkles, GraduationCap, Target, Zap } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export default function LearnPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [vocabulary, setVocabulary] = useState<VocabularyWord[]>([]);
  const [savedWords, setSavedWords] = useState<SavedWord[]>([]);
  const [phrases, setPhrases] = useState<CommonPhrase[]>([]);
  const [tips, setTips] = useState<SpeakingTip[]>([]);
  const [activeTab, setActiveTab] = useState('vocabulary');
  const [selectedWord, setSelectedWord] = useState<VocabularyWord | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      fetchLearningData();
    }
  }, [user]);

  const fetchLearningData = async () => {
    try {
      const [vocabRes, savedRes, phrasesRes, tipsRes] = await Promise.all([
        supabase.from('vocabulary_words').select('*').order('word'),
        supabase.from('saved_words').select('*, vocabulary_words(*)').eq('user_id', user!.id),
        supabase.from('common_phrases').select('*').order('phrase'),
        supabase.from('speaking_tips').select('*').order('order_index'),
      ]);

      if (vocabRes.data) setVocabulary(vocabRes.data);
      if (savedRes.data) setSavedWords(savedRes.data);
      if (phrasesRes.data) setPhrases(phrasesRes.data);
      if (tipsRes.data) setTips(tipsRes.data);
    } catch (error) {
      console.error('Error fetching learning data:', error);
    }
  };

  const isWordSaved = (wordId: string) => {
    return savedWords.some(sw => sw.word_id === wordId);
  };

  const toggleSaveWord = async (word: VocabularyWord) => {
    try {
      const existing = savedWords.find(sw => sw.word_id === word.id);

      if (existing) {
        await supabase.from('saved_words').delete().eq('id', existing.id);
        setSavedWords(prev => prev.filter(sw => sw.word_id !== word.id));
        toast.success('Word removed from your list');
      } else {
        const { data, error } = await supabase
          .from('saved_words')
          .insert({ user_id: user!.id, word_id: word.id })
          .select('*, vocabulary_words(*)')
          .single();

        if (error) throw error;
        if (data) {
          setSavedWords(prev => [...prev, data]);
          toast.success('Word added to your list');
        }
      }
    } catch (error) {
      console.error('Error saving word:', error);
      toast.error('Failed to save word');
    }
  };

  const updateMastery = async (wordId: string, newLevel: number) => {
    try {
      const { error } = await supabase
        .from('saved_words')
        .update({ mastery_level: newLevel })
        .eq('user_id', user!.id)
        .eq('word_id', wordId);

      if (error) throw error;
      setSavedWords(prev =>
        prev.map(sw => (sw.word_id === wordId ? { ...sw, mastery_level: newLevel } : sw))
      );
      toast.success('Progress updated!');
    } catch (error) {
      console.error('Error updating mastery:', error);
    }
  };

  const speakWord = (word: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(word);
      utterance.lang = 'en-US';
      utterance.rate = 0.8;
      speechSynthesis.speak(utterance);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-teal-50">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    );
  }

  const categoryIcons: Record<string, React.ReactNode> = {
    pronunciation: <Volume2 className="w-5 h-5" />,
    grammar: <MessageSquare className="w-5 h-5" />,
    fluency: <Zap className="w-5 h-5" />,
    confidence: <Sparkles className="w-5 h-5" />,
    interview: <Target className="w-5 h-5" />,
    vocabulary: <BookOpen className="w-5 h-5" />,
  };

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Learning Center</h1>
            <p className="text-slate-500">Build vocabulary, learn phrases, and master speaking skills</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="border-0 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-800">{vocabulary.length}</p>
                  <p className="text-xs text-slate-500">Vocab Words</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-teal-100 flex items-center justify-center">
                  <Bookmark className="w-5 h-5 text-teal-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-800">{savedWords.length}</p>
                  <p className="text-xs text-slate-500">Saved Words</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-800">{phrases.length}</p>
                  <p className="text-xs text-slate-500">Phrases</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-rose-100 flex items-center justify-center">
                  <Lightbulb className="w-5 h-5 text-rose-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-800">{tips.length}</p>
                  <p className="text-xs text-slate-500">Tips</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4 mb-6">
            <TabsTrigger value="vocabulary">Vocabulary</TabsTrigger>
            <TabsTrigger value="saved">My Words</TabsTrigger>
            <TabsTrigger value="phrases">Phrases</TabsTrigger>
            <TabsTrigger value="tips">Tips</TabsTrigger>
          </TabsList>

          {/* Vocabulary Tab */}
          <TabsContent value="vocabulary">
            <div className="grid md:grid-cols-2 gap-4">
              {vocabulary.map((word) => (
                <Card key={word.id} className="border-0 shadow-lg hover:shadow-xl transition-all">
                  <CardContent className="p-5">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-lg font-bold text-slate-800">{word.word}</h3>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => speakWord(word.word)}
                          >
                            <Volume2 className="w-4 h-4 text-blue-500" />
                          </Button>
                        </div>
                        {word.phonetic && (
                          <p className="text-xs text-slate-400 font-mono">{word.phonetic}</p>
                        )}
                      </div>
                      <div className="flex gap-1">
                        {word.part_of_speech && (
                          <Badge variant="secondary" className="text-xs">{word.part_of_speech}</Badge>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => toggleSaveWord(word)}
                        >
                          {isWordSaved(word.id) ? (
                            <BookmarkCheck className="w-5 h-5 text-teal-500" />
                          ) : (
                            <Bookmark className="w-5 h-5 text-slate-400" />
                          )}
                        </Button>
                      </div>
                    </div>
                    <p className="text-slate-600 text-sm mb-2">{word.definition}</p>
                    <div className="p-3 bg-slate-50 rounded-lg">
                      <p className="text-slate-700 text-sm italic">"{word.example_sentence}"</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Saved Words Tab */}
          <TabsContent value="saved">
            {savedWords.length === 0 ? (
              <Card className="border-0 shadow-lg">
                <CardContent className="p-12 text-center">
                  <Bookmark className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <h3 className="font-semibold text-slate-800 mb-2">No saved words yet</h3>
                  <p className="text-slate-500 mb-4">Start saving vocabulary words to track your learning</p>
                  <Button onClick={() => setActiveTab('vocabulary')}>Browse Vocabulary</Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {savedWords.map((sw) => (
                  <Card key={sw.id} className="border-0 shadow-lg">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9"
                            onClick={() => sw.vocabulary_words && speakWord(sw.vocabulary_words.word)}
                          >
                            <Volume2 className="w-5 h-5 text-blue-500" />
                          </Button>
                          <div>
                            <h4 className="font-semibold text-slate-800">
                              {sw.vocabulary_words?.word}
                            </h4>
                            <p className="text-sm text-slate-500 truncate max-w-md">
                              {sw.vocabulary_words?.definition}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1 text-xs text-slate-500">
                            {[1, 2, 3, 4, 5].map((level) => (
                              <button
                                key={level}
                                onClick={() => updateMastery(sw.word_id, level)}
                                className={`w-6 h-6 rounded border flex items-center justify-center transition-all ${
                                  sw.mastery_level >= level
                                    ? 'bg-amber-400 border-amber-500 text-white'
                                    : 'bg-white border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                <Star className="w-3 h-3" />
                              </button>
                            ))}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-400 hover:text-red-500"
                            onClick={() => sw.vocabulary_words && toggleSaveWord(sw.vocabulary_words)}
                          >
                            <BookmarkCheck className="w-5 h-5" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Phrases Tab */}
          <TabsContent value="phrases">
            <div className="grid md:grid-cols-2 gap-4">
              {phrases.map((phrase) => (
                <Card key={phrase.id} className="border-0 shadow-lg hover:shadow-xl transition-all">
                  <CardContent className="p-5">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="text-lg font-bold text-slate-800">{phrase.phrase}</h3>
                      <Badge variant="outline">{phrase.category}</Badge>
                    </div>
                    <p className="text-slate-600 text-sm mb-2">{phrase.meaning}</p>
                    <p className="text-sm text-slate-400">Example: "{phrase.example}"</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Tips Tab */}
          <TabsContent value="tips">
            <div className="grid gap-4">
              {tips.map((tip) => (
                <Card key={tip.id} className="border-0 shadow-lg hover:shadow-xl transition-all">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-teal-500 flex items-center justify-center flex-shrink-0 text-white">
                        {categoryIcons[tip.category] || <Lightbulb className="w-5 h-5" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold text-slate-800">{tip.title}</h3>
                          <Badge variant="secondary">{tip.category}</Badge>
                        </div>
                        <p className="text-slate-600 leading-relaxed">{tip.content}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
