'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase, Session } from '@/lib/supabase';
import { MessageSquare, BookOpen, ArrowRight, Clock, Calendar, Mic, Briefcase } from 'lucide-react';
import Link from 'next/link';

export default function SessionsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      fetchSessions();
    }
  }, [user]);

  const fetchSessions = async () => {
    try {
      const { data, error } = await supabase
        .from('sessions')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSessions(data || []);
    } catch (error) {
      console.error('Error fetching sessions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (loading || isLoading) {
    return (
      <AppShell>
        <div className="max-w-4xl mx-auto flex items-center justify-center py-20">
          <div className="animate-pulse text-slate-400">Loading sessions...</div>
        </div>
      </AppShell>
    );
  }

  const sessionsByType = {
    conversation: sessions.filter(s => s.type === 'conversation' && !s.topic?.includes('Interview')),
    interview: sessions.filter(s => s.topic?.includes('Interview')),
    reading: sessions.filter(s => s.type === 'reading'),
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const SessionCard = ({ session }: { session: Session }) => (
    <Link href={`/sessions/${session.id}`} className="block">
      <Card className="border-0 shadow-lg hover:shadow-xl transition-all cursor-pointer group">
        <CardContent className="p-5">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              session.topic?.includes('Interview')
                ? 'bg-purple-100'
                : session.type === 'conversation'
                  ? 'bg-blue-100'
                  : 'bg-teal-100'
            }`}>
              {session.topic?.includes('Interview') ? (
                <Briefcase className="w-6 h-6 text-purple-600" />
              ) : session.type === 'conversation' ? (
                <MessageSquare className="w-6 h-6 text-blue-600" />
              ) : (
                <BookOpen className="w-6 h-6 text-teal-600" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-slate-800 truncate group-hover:text-blue-600 transition-colors">
                {session.topic || (session.type === 'conversation' ? 'Conversation Practice' : 'Reading Practice')}
              </h3>
              <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDate(session.created_at)}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDuration(session.duration)}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-slate-800">{session.overall_score || 0}%</div>
              <Badge variant="secondary" className="text-xs mt-1">
                {session.topic?.includes('Interview') ? 'Interview' : session.type}
              </Badge>
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-blue-500 transition-colors" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Session History</h1>
          <p className="text-slate-500">Review your past practice sessions and feedback</p>
        </div>

        {sessions.length === 0 ? (
          <Card className="border-0 shadow-lg">
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                <Mic className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="font-semibold text-slate-800 mb-2">No practice sessions yet</h3>
              <p className="text-slate-500 mb-6">Start practicing to track your progress</p>
              <div className="flex gap-4 justify-center">
                <Link href="/practice/conversation">
                  <Button className="bg-gradient-to-r from-blue-500 to-teal-500">
                    Start Conversation
                  </Button>
                </Link>
                <Link href="/practice/interview">
                  <Button variant="outline">Practice Interview</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue="all">
            <TabsList className="grid w-full grid-cols-4 mb-6">
              <TabsTrigger value="all">
                All ({sessions.length})
              </TabsTrigger>
              <TabsTrigger value="conversation">
                Conversation ({sessionsByType.conversation.length})
              </TabsTrigger>
              <TabsTrigger value="interview">
                Interview ({sessionsByType.interview.length})
              </TabsTrigger>
              <TabsTrigger value="reading">
                Reading ({sessionsByType.reading.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all">
              <div className="space-y-3">
                {sessions.map((session) => (
                  <SessionCard key={session.id} session={session} />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="conversation">
              {sessionsByType.conversation.length === 0 ? (
                <div className="text-center py-12 text-slate-400">No conversation sessions yet</div>
              ) : (
                <div className="space-y-3">
                  {sessionsByType.conversation.map((session) => (
                    <SessionCard key={session.id} session={session} />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="interview">
              {sessionsByType.interview.length === 0 ? (
                <div className="text-center py-12 text-slate-400">No interview sessions yet</div>
              ) : (
                <div className="space-y-3">
                  {sessionsByType.interview.map((session) => (
                    <SessionCard key={session.id} session={session} />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="reading">
              {sessionsByType.reading.length === 0 ? (
                <div className="text-center py-12 text-slate-400">No reading sessions yet</div>
              ) : (
                <div className="space-y-3">
                  {sessionsByType.reading.map((session) => (
                    <SessionCard key={session.id} session={session} />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AppShell>
  );
}
