'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { supabase, Session, ProgressMetric } from '@/lib/supabase';
import { MessageSquare, BookOpen, Clock, TrendingUp, Mic, ArrowRight, BarChart3, Briefcase, GraduationCap } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [metrics, setMetrics] = useState<ProgressMetric[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      const [sessionsRes, metricsRes] = await Promise.all([
        supabase
          .from('sessions')
          .select('*')
          .eq('user_id', user!.id)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('progress_metrics')
          .select('*')
          .eq('user_id', user!.id)
          .order('recorded_at', { ascending: true })
          .limit(30),
      ]);

      if (sessionsRes.data) setSessions(sessionsRes.data);
      if (metricsRes.data) setMetrics(metricsRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-teal-50">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    );
  }

  // Calculate stats
  const totalSessions = sessions.length;
  const totalMinutes = sessions.reduce((acc, s) => acc + (s.duration || 0), 0) / 60;
  const avgOverall = sessions.length > 0
    ? Math.round(sessions.reduce((acc, s) => acc + (s.overall_score || 0), 0) / sessions.length)
    : 0;

  // Prepare chart data
  const chartData = metrics
    .filter(m => m.metric_type === 'overall')
    .slice(-10)
    .map((m, index) => ({
      name: `Day ${index + 1}`,
      score: m.value,
    }));

  // If no metrics, show placeholder data
  const displayData = chartData.length > 0 ? chartData : [
    { name: 'Day 1', score: 65 },
    { name: 'Day 2', score: 68 },
    { name: 'Day 3', score: 70 },
    { name: 'Day 4', score: 72 },
    { name: 'Day 5', score: 75 },
  ];

  // Score cards
  const latestSession = sessions[0];
  const scoreCards = [
    { label: 'Overall', value: latestSession?.overall_score || 0, color: 'from-blue-500 to-blue-600' },
    { label: 'Pronunciation', value: latestSession?.pronunciation_score || 0, color: 'from-teal-500 to-teal-600' },
    { label: 'Grammar', value: latestSession?.grammar_score || 0, color: 'from-amber-500 to-amber-600' },
    { label: 'Vocabulary', value: latestSession?.vocabulary_score || 0, color: 'from-rose-500 to-rose-600' },
    { label: 'Fluency', value: latestSession?.fluency_score || 0, color: 'from-indigo-500 to-indigo-600' },
  ];

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Welcome Header */}
        <div className="bg-gradient-to-r from-blue-600 to-teal-500 rounded-2xl p-6 md:p-8 text-white shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold mb-2">
                Welcome back, {user?.user_metadata?.full_name?.split(' ')[0] || 'Learner'}!
              </h1>
              <p className="text-blue-100">Keep practicing to improve your English speaking skills</p>
            </div>
            <div className="flex gap-3 flex-wrap">
              <Link href="/practice/interview">
                <Button className="bg-white text-blue-600 hover:bg-blue-50 shadow-lg">
                  <Briefcase className="w-4 h-4 mr-2" />
                  Practice Interview
                </Button>
              </Link>
              <Link href="/practice/conversation">
                <Button variant="outline" className="border-white text-white hover:bg-white/20">
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Conversation
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Quick Start Practice Cards */}
        <div className="grid md:grid-cols-3 gap-4">
          <Link href="/practice/interview" className="block">
            <Card className="border-0 shadow-lg hover:shadow-xl transition-all cursor-pointer h-full bg-gradient-to-br from-purple-50 to-blue-50">
              <CardContent className="p-6">
                <div className="flex items-center gap-4 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center shadow-md">
                    <Briefcase className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800">Interview Practice</h3>
                    <p className="text-sm text-slate-500">With model answers</p>
                  </div>
                </div>
                <p className="text-sm text-slate-600">Practice common interview questions and get tips for better responses.</p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/learn" className="block">
            <Card className="border-0 shadow-lg hover:shadow-xl transition-all cursor-pointer h-full bg-gradient-to-br from-amber-50 to-orange-50">
              <CardContent className="p-6">
                <div className="flex items-center gap-4 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-md">
                    <GraduationCap className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800">Learning Center</h3>
                    <p className="text-sm text-slate-500">Vocabulary & Tips</p>
                  </div>
                </div>
                <p className="text-sm text-slate-600">Build vocabulary, learn phrases, and master speaking techniques.</p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/sessions" className="block">
            <Card className="border-0 shadow-lg hover:shadow-xl transition-all cursor-pointer h-full bg-gradient-to-br from-teal-50 to-green-50">
              <CardContent className="p-6">
                <div className="flex items-center gap-4 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-500 to-green-500 flex items-center justify-center shadow-md">
                    <BarChart3 className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800">Session History</h3>
                    <p className="text-sm text-slate-500">Past practice</p>
                  </div>
                </div>
                <p className="text-sm text-slate-600">Review your past sessions with detailed feedback and scores.</p>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-blue-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                  <Mic className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-800">{totalSessions}</p>
                  <p className="text-sm text-slate-500">Sessions</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-teal-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-teal-100 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-teal-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-800">{Math.round(totalMinutes)}</p>
                  <p className="text-sm text-slate-500">Minutes</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-amber-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-800">{avgOverall}%</p>
                  <p className="text-sm text-slate-500">Avg Score</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-rose-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center">
                  <BarChart3 className="w-6 h-6 text-rose-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-800">{scoreCards[0].value}%</p>
                  <p className="text-sm text-slate-500">Current Score</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* Progress Chart */}
          <Card className="md:col-span-2 border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Progress Trend</CardTitle>
              <CardDescription>Your overall speaking score over time</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={displayData}>
                    <defs>
                      <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: 'none',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      fill="url(#colorScore)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Skill Scores */}
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Skill Breakdown</CardTitle>
              <CardDescription>Your latest session scores</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {scoreCards.map((card) => (
                <div key={card.label} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-slate-700">{card.label}</span>
                    <span className="font-bold text-slate-800">{card.value}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${card.color} transition-all duration-500`}
                      style={{ width: `${card.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Recent Sessions */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Sessions</CardTitle>
                <CardDescription>Your latest practice activities</CardDescription>
              </div>
              {sessions.length > 0 && (
                <Link href="/sessions">
                  <Button variant="ghost" size="sm" className="text-blue-600">
                    View All
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {sessions.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                  <Mic className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-slate-500 mb-4">No practice sessions yet</p>
                <Link href="/practice/conversation">
                  <Button className="bg-gradient-to-r from-blue-500 to-teal-500 hover:from-blue-600 hover:to-teal-600">
                    Start Your First Session
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {sessions.slice(0, 5).map((session) => (
                  <Link
                    key={session.id}
                    href={`/sessions/${session.id}`}
                    className="block"
                  >
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        session.type === 'conversation' ? 'bg-blue-100' : 'bg-teal-100'
                      }`}>
                        {session.type === 'conversation' ? (
                          <MessageSquare className="w-5 h-5 text-blue-600" />
                        ) : (
                          <BookOpen className="w-5 h-5 text-teal-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-800 truncate">
                          {session.topic || session.type === 'conversation' ? 'Conversation Practice' : 'Reading Aloud'}
                        </p>
                        <p className="text-sm text-slate-500">
                          {new Date(session.created_at).toLocaleDateString()} • {session.duration}s
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg text-slate-800">{session.overall_score || 0}%</p>
                        <Badge variant="secondary" className="text-xs">
                          {session.type}
                        </Badge>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
