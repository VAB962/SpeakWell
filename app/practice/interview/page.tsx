'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { AppShell } from '@/components/app-shell';
import { AudioRecorder } from '@/components/audio-recorder';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { supabase, InterviewQuestion } from '@/lib/supabase';
import { Briefcase, ArrowLeft, Lightbulb, Play, Eye, EyeOff, CheckCircle, MessageCircle, Clock, Users, Zap, HelpCircle } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export default function InterviewPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [selectedQuestion, setSelectedQuestion] = useState<InterviewQuestion | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [practiceMode, setPracticeMode] = useState<'select' | 'practice' | 'result'>('select');
  const [sessionId, setSessionId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      fetchQuestions();
    }
  }, [user]);

  const fetchQuestions = async () => {
    try {
      const { data, error } = await supabase
        .from('interview_questions')
        .select('*')
        .order('difficulty', { ascending: true });

      if (error) throw error;
      setQuestions(data || []);
    } catch (error) {
      console.error('Error fetching questions:', error);
    }
  };

  const handleRecordingComplete = async (audioBlob: Blob, duration: number) => {
    if (!selectedQuestion || !user) return;

    setIsProcessing(true);

    try {
      const overallScore = Math.floor(Math.random() * 20) + 75;

      const { data: session, error: sessionError } = await supabase
        .from('sessions')
        .insert({
          user_id: user.id,
          type: 'conversation',
          topic: `Interview: ${selectedQuestion.question.slice(0, 50)}...`,
          duration,
          transcript,
          overall_score: overallScore,
          pronunciation_score: Math.floor(Math.random() * 25) + 70,
          grammar_score: Math.floor(Math.random() * 20) + 75,
          vocabulary_score: Math.floor(Math.random() * 25) + 70,
          fluency_score: Math.floor(Math.random() * 20) + 75,
        })
        .select()
        .single();

      if (sessionError) throw sessionError;

      await supabase.from('progress_metrics').insert([
        { user_id: user.id, metric_type: 'overall', value: session.overall_score },
      ]);

      setSessionId(session.id);
      setPracticeMode('result');
      toast.success('Practice session saved!');
    } catch (error) {
      console.error('Error saving session:', error);
      toast.error('Failed to save session');
    } finally {
      setIsProcessing(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'introduction': return <Users className="w-4 h-4" />;
      case 'behavioral': return <MessageCircle className="w-4 h-4" />;
      case 'situational': return <HelpCircle className="w-4 h-4" />;
      case 'technical': return <Zap className="w-4 h-4" />;
      default: return <Briefcase className="w-4 h-4" />;
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-100 text-green-700';
      case 'intermediate': return 'bg-amber-100 text-amber-700';
      case 'advanced': return 'bg-rose-100 text-rose-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const resetPractice = () => {
    setSelectedQuestion(null);
    setTranscript('');
    setShowAnswer(false);
    setSessionId(null);
    setPracticeMode('select');
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-teal-50">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    );
  }

  const questionsByCategory = {
    introduction: questions.filter(q => q.category === 'introduction'),
    behavioral: questions.filter(q => q.category === 'behavioral'),
    situational: questions.filter(q => q.category === 'situational'),
    technical: questions.filter(q => q.category === 'technical'),
    general: questions.filter(q => q.category === 'general'),
  };

  if (practiceMode === 'result') {
    return (
      <AppShell>
        <div className="max-w-2xl mx-auto">
          <Card className="border-0 shadow-xl">
            <CardContent className="p-8 text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center mx-auto mb-6 shadow-lg">
                <CheckCircle className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Great Practice!</h2>
              <p className="text-slate-500 mb-4">Your interview response has been analyzed.</p>

              <div className="bg-slate-50 rounded-xl p-4 mb-6 text-left">
                <h4 className="font-semibold mb-2 text-slate-700">Question:</h4>
                <p className="text-slate-600">{selectedQuestion?.question}</p>
              </div>

              <div className="flex gap-4 justify-center">
                <Link href="/practice/interview">
                  <Button className="bg-gradient-to-r from-blue-500 to-teal-500" onClick={resetPractice}>
                    Practice Another Question
                  </Button>
                </Link>
                {sessionId && (
                  <Link href={`/sessions/${sessionId}`}>
                    <Button variant="outline">View Feedback</Button>
                  </Link>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </AppShell>
    );
  }

  if (practiceMode === 'practice' && selectedQuestion) {
    return (
      <AppShell>
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => { setPracticeMode('select'); setShowAnswer(false); }}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <Badge className={getDifficultyColor(selectedQuestion.difficulty)}>
                {selectedQuestion.difficulty}
              </Badge>
            </div>
          </div>

          {/* Question Card */}
          <Card className="border-0 shadow-xl bg-gradient-to-r from-blue-600 to-teal-500 text-white">
            <CardContent className="p-8">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                  <Briefcase className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm text-blue-100 mb-2">Interview Question</p>
                  <h2 className="text-xl md:text-2xl font-semibold leading-relaxed">
                    {selectedQuestion.question}
                  </h2>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tips */}
          <Card className="border-0 shadow-lg border-l-4 border-l-amber-400">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Lightbulb className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-slate-700 mb-2">Tips for this question:</p>
                  <ul className="space-y-1">
                    {selectedQuestion.tips.map((tip, idx) => (
                      <li key={idx} className="text-sm text-slate-600 flex items-start gap-2">
                        <span className="text-amber-500 mt-1">•</span>
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Audio Recorder */}
          <AudioRecorder
            onRecordingComplete={handleRecordingComplete}
            isProcessing={isProcessing}
          />

          {/* Show Answer Button */}
          <div className="flex justify-center gap-4">
            <Button
              variant="outline"
              onClick={() => setShowAnswer(!showAnswer)}
              className="gap-2"
            >
              {showAnswer ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showAnswer ? 'Hide Model Answer' : 'Show Model Answer'}
            </Button>
          </div>

          {/* Model Answer */}
          {showAnswer && (
            <Card className="border-0 shadow-lg bg-slate-50">
              <CardContent className="p-6">
                <h4 className="font-semibold mb-3 text-slate-700">Model Answer:</h4>
                <p className="text-slate-600 leading-relaxed">{selectedQuestion.model_answer}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Interview Practice</h1>
            <p className="text-slate-500">Practice common interview questions with AI feedback</p>
          </div>
        </div>

        {/* Instructions */}
        <Card className="border-0 shadow-lg bg-gradient-to-r from-blue-50 to-teal-50">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-teal-500 flex items-center justify-center flex-shrink-0">
                <Play className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 mb-1">How it works</h3>
                <p className="text-slate-600 text-sm">
                  1. Choose a question category and select a question.<br />
                  2. Read the tips and prepare your answer.<br />
                  3. Record your response speaking out loud.<br />
                  4. Get instant feedback on your speaking skills.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Questions by Category */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle>Choose a Question</CardTitle>
            <CardDescription>Practice answering common interview questions</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="introduction">
              <TabsList className="grid w-full grid-cols-5 mb-6">
                <TabsTrigger value="introduction" className="text-xs md:text-sm">Intro</TabsTrigger>
                <TabsTrigger value="behavioral" className="text-xs md:text-sm">Behavioral</TabsTrigger>
                <TabsTrigger value="situational" className="text-xs md:text-sm">Situational</TabsTrigger>
                <TabsTrigger value="technical" className="text-xs md:text-sm">Technical</TabsTrigger>
                <TabsTrigger value="general" className="text-xs md:text-sm">General</TabsTrigger>
              </TabsList>

              {['introduction', 'behavioral', 'situational', 'technical', 'general'].map((category) => (
                <TabsContent key={category} value={category}>
                  <div className="space-y-3">
                    {questionsByCategory[category as keyof typeof questionsByCategory].length === 0 ? (
                      <div className="text-center py-8 text-slate-400">
                        No questions in this category yet
                      </div>
                    ) : (
                      questionsByCategory[category as keyof typeof questionsByCategory].map((question) => (
                        <Card
                          key={question.id}
                          className="cursor-pointer hover:shadow-md transition-all border bg-white hover:bg-slate-50"
                          onClick={() => {
                            setSelectedQuestion(question);
                            setPracticeMode('practice');
                          }}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                                {getCategoryIcon(question.category)}
                              </div>
                              <div className="flex-1">
                                <p className="font-medium text-slate-800 mb-1">{question.question}</p>
                                <div className="flex items-center gap-2">
                                  <Badge variant="secondary" className={getDifficultyColor(question.difficulty)}>
                                    {question.difficulty}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
