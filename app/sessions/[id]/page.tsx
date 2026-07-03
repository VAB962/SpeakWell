'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase, Session, Feedback } from '@/lib/supabase';
import { ArrowLeft, MessageSquare, BookOpen, Clock, Volume2, AlertTriangle, Lightbulb, Mic, TrendingUp } from 'lucide-react';
import Link from 'next/link';

export default function SessionDetailsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const sessionId = params.id as string;

  const [session, setSession] = useState<Session | null>(null);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user && sessionId) {
      fetchSessionData();
    }
  }, [user, sessionId]);

  const fetchSessionData = async () => {
    try {
      const [sessionRes, feedbackRes] = await Promise.all([
        supabase
          .from('sessions')
          .select('*')
          .eq('id', sessionId)
          .eq('user_id', user!.id)
          .maybeSingle(),
        supabase
          .from('feedback')
          .select('*')
          .eq('session_id', sessionId)
          .eq('user_id', user!.id)
          .order('created_at', { ascending: true }),
      ]);

      if (sessionRes.data) setSession(sessionRes.data);
      if (feedbackRes.data) setFeedback(feedbackRes.data);
    } catch (error) {
      console.error('Error fetching session:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (loading || isLoading) {
    return (
      <AppShell>
        <div className="max-w-4xl mx-auto flex items-center justify-center py-20">
          <div className="animate-pulse text-slate-400">Loading session...</div>
        </div>
      </AppShell>
    );
  }

  if (!session) {
    return (
      <AppShell>
        <div className="max-w-4xl mx-auto text-center py-20">
          <h2 className="text-xl font-semibold text-slate-800 mb-4">Session not found</h2>
          <Link href="/dashboard">
            <Button>Go to Dashboard</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  const scoreCards = [
    { label: 'Overall', value: session.overall_score, color: 'from-blue-500 to-blue-600' },
    { label: 'Pronunciation', value: session.pronunciation_score, color: 'from-teal-500 to-teal-600' },
    { label: 'Grammar', value: session.grammar_score, color: 'from-amber-500 to-amber-600' },
    { label: 'Vocabulary', value: session.vocabulary_score, color: 'from-rose-500 to-rose-600' },
    { label: 'Fluency', value: session.fluency_score, color: 'from-indigo-500 to-indigo-600' },
  ];

  const feedbackByType = {
    pronunciation: feedback.filter(f => f.type === 'pronunciation'),
    grammar: feedback.filter(f => f.type === 'grammar'),
    vocabulary: feedback.filter(f => f.type === 'vocabulary'),
    fluency: feedback.filter(f => f.type === 'fluency'),
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'bg-red-100 text-red-700 border-red-200';
      case 'medium': return 'bg-amber-100 text-amber-700 border-amber-200';
      default: return 'bg-green-100 text-green-700 border-green-200';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'pronunciation': return <Volume2 className="w-4 h-4" />;
      case 'grammar': return <MessageSquare className="w-4 h-4" />;
      case 'vocabulary': return <BookOpen className="w-4 h-4" />;
      case 'fluency': return <TrendingUp className="w-4 h-4" />;
      default: return <Mic className="w-4 h-4" />;
    }
  };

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
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-800">
                {session.type === 'conversation' ? 'Conversation Practice' : 'Reading Practice'}
              </h1>
              <Badge variant="secondary">
                {session.topic}
              </Badge>
            </div>
            <p className="text-slate-500 mt-1">
              {new Date(session.created_at).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-1 text-slate-500 text-sm">
              <Clock className="w-4 h-4" />
              {Math.floor(session.duration / 60)}:{(session.duration % 60).toString().padStart(2, '0')}
            </div>
          </div>
        </div>

        {/* Score Overview */}
        <Card className="border-0 shadow-xl bg-gradient-to-r from-slate-900 to-slate-800 text-white">
          <CardContent className="p-6">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {scoreCards.map((card) => (
                <div key={card.label} className="text-center">
                  <div className="text-3xl font-bold mb-1">{card.value}%</div>
                  <div className="text-sm text-slate-400">{card.label}</div>
                  <div className="mt-2 h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${card.color}`}
                      style={{ width: `${card.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Transcript */}
        {session.transcript && (
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Transcript</CardTitle>
              <CardDescription>What was said during the session</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-4 rounded-xl bg-slate-50 border">
                <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {session.transcript}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Detailed Feedback */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle>Detailed Feedback</CardTitle>
            <CardDescription>Areas for improvement and suggestions</CardDescription>
          </CardHeader>
          <CardContent>
            {feedback.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                No detailed feedback available for this session
              </div>
            ) : (
              <Tabs defaultValue="pronunciation">
                <TabsList className="grid w-full grid-cols-4 mb-6">
                  <TabsTrigger value="pronunciation" className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4" />
                    Pronunciation
                    <Badge variant="secondary" className="ml-1">
                      {feedbackByType.pronunciation.length}
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="grammar" className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" />
                    Grammar
                    <Badge variant="secondary" className="ml-1">
                      {feedbackByType.grammar.length}
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="vocabulary" className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4" />
                    Vocabulary
                    <Badge variant="secondary" className="ml-1">
                      {feedbackByType.vocabulary.length}
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="fluency" className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" />
                    Fluency
                    <Badge variant="secondary" className="ml-1">
                      {feedbackByType.fluency.length}
                    </Badge>
                  </TabsTrigger>
                </TabsList>

                {['pronunciation', 'grammar', 'vocabulary', 'fluency'].map((type) => (
                  <TabsContent key={type} value={type}>
                    <div className="space-y-4">
                      {feedbackByType[type as keyof typeof feedbackByType].length === 0 ? (
                        <div className="text-center py-8 text-slate-400">
                          Great job! No {type} issues detected.
                        </div>
                      ) : (
                        feedbackByType[type as keyof typeof feedbackByType].map((item) => (
                          <Card key={item.id} className="border bg-slate-50">
                            <CardContent className="p-4">
                              <div className="flex items-start gap-4">
                                <div className="w-10 h-10 rounded-lg bg-white shadow-sm flex items-center justify-center flex-shrink-0">
                                  {getTypeIcon(item.type)}
                                </div>
                                <div className="flex-1">
                                  {item.text_segment && (
                                    <div className="mb-2 p-2 rounded bg-white border text-sm italic text-slate-600">
                                      "\"{item.text_segment}\""
                                    </div>
                                  )}
                                  <div className="flex items-center gap-2 mb-2">
                                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                                    <span className="font-medium text-slate-800">{item.issue}</span>
                                    <Badge className={getSeverityColor(item.severity)}>
                                      {item.severity}
                                    </Badge>
                                  </div>
                                  <div className="flex items-start gap-2">
                                    <Lightbulb className="w-4 h-4 text-green-500 mt-0.5" />
                                    <span className="text-slate-600">{item.suggestion}</span>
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
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-center gap-4">
          <Link href={session.type === 'conversation' ? '/practice/conversation' : '/practice/reading'}>
            <Button className="bg-gradient-to-r from-blue-500 to-teal-500 hover:from-blue-600 hover:to-teal-600">
              Practice Again
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button variant="outline">Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
