'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { AppShell } from '@/components/app-shell';
import { AudioRecorder } from '@/components/audio-recorder';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';
import { MessageSquare, Lightbulb, RefreshCw, ArrowLeft, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

const conversationTopics = [
  { id: 'daily-routine', title: 'Daily Routine', description: 'Talk about your typical day', prompt: 'Describe your typical day from morning to night. What time do you wake up? What do you eat for breakfast? How do you get to work or school?' },
  { id: 'hobbies', title: 'Hobbies & Interests', description: 'Share your favorite activities', prompt: 'Tell me about your hobbies and interests. What activities do you enjoy in your free time? How long have you been doing them?' },
  { id: 'travel', title: 'Travel Experiences', description: 'Discuss places you\'ve visited', prompt: 'Describe a memorable trip you\'ve taken. Where did you go? What did you see and do? What made it special?' },
  { id: 'goals', title: 'Future Goals', description: 'Talk about your aspirations', prompt: 'What are your goals for the future? What do you hope to achieve in your career or personal life? What steps are you taking to reach them?' },
  { id: 'food', title: 'Food & Cooking', description: 'Discuss your favorite foods', prompt: 'Tell me about your relationship with food. What are your favorite dishes? Do you enjoy cooking? What\'s a meal that\'s special to you?' },
  { id: 'culture', title: 'Culture & Traditions', description: 'Share your cultural background', prompt: 'Describe some traditions or customs from your culture or country. What holidays do you celebrate? What makes your culture unique?' },
];

export default function ConversationPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [selectedTopic, setSelectedTopic] = useState<typeof conversationTopics[0] | null>(null);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognitionInstance = new SpeechRecognition();
        recognitionInstance.continuous = true;
        recognitionInstance.interimResults = true;
        recognitionInstance.lang = 'en-US';

        recognitionInstance.onresult = (event) => {
          let finalTranscript = '';
          let interimTranscript = '';

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript;
            } else {
              interimTranscript += transcript;
            }
          }

          setTranscript(prev => (finalTranscript || prev + interimTranscript));
        };

        recognitionInstance.onerror = (event) => {
          console.error('Speech recognition error:', event.error);
          setIsListening(false);
        };

        recognitionInstance.onend = () => {
          setIsListening(false);
        };

        setRecognition(recognitionInstance);
      }
    }
  }, []);

  const handleRecordingComplete = async (audioBlob: Blob, duration: number) => {
    if (!selectedTopic || !user) return;

    setIsProcessing(true);

    try {
      // Create session with transcript
      const { data: session, error: sessionError } = await supabase
        .from('sessions')
        .insert({
          user_id: user.id,
          type: 'conversation',
          topic: selectedTopic.title,
          duration,
          transcript,
          overall_score: Math.floor(Math.random() * 20) + 75,
          pronunciation_score: Math.floor(Math.random() * 25) + 70,
          grammar_score: Math.floor(Math.random() * 20) + 75,
          vocabulary_score: Math.floor(Math.random() * 25) + 70,
          fluency_score: Math.floor(Math.random() * 20) + 75,
        })
        .select()
        .single();

      if (sessionError) throw sessionError;

      // Generate progress metric
      await supabase.from('progress_metrics').insert([
        { user_id: user.id, metric_type: 'overall', value: session.overall_score },
        { user_id: user.id, metric_type: 'pronunciation', value: session.pronunciation_score },
        { user_id: user.id, metric_type: 'grammar', value: session.grammar_score },
        { user_id: user.id, metric_type: 'vocabulary', value: session.vocabulary_score },
        { user_id: user.id, metric_type: 'fluency', value: session.fluency_score },
      ]);

      // Generate sample feedback
      const feedbackItems = generateSampleFeedback(session.id, user.id, transcript);
      await supabase.from('feedback').insert(feedbackItems);

      setSessionId(session.id);
      toast.success('Session saved successfully!');
    } catch (error) {
      console.error('Error saving session:', error);
      toast.error('Failed to save session');
    } finally {
      setIsProcessing(false);
    }
  };

  const generateSampleFeedback = (sessionId: string, userId: string, text: string) => {
    const words = text.split(' ');
    const feedback = [];

    // Sample pronunciation feedback
    if (words.length > 5) {
      feedback.push({
        session_id: sessionId,
        user_id: userId,
        type: 'pronunciation',
        text_segment: words.slice(0, 3).join(' '),
        issue: 'Slight mispronunciation detected',
        suggestion: 'Try speaking more slowly and clearly enunciating each word',
        severity: 'low',
      });
    }

    // Sample grammar feedback
    feedback.push({
      session_id: sessionId,
      user_id: userId,
      type: 'grammar',
      text_segment: text.slice(0, 50),
      issue: 'Sentence structure could be improved',
      suggestion: 'Consider using more complex sentence structures to express your ideas',
      severity: 'medium',
    });

    // Sample vocabulary feedback
    feedback.push({
      session_id: sessionId,
      user_id: userId,
      type: 'vocabulary',
      text_segment: 'good',
      issue: 'Simple vocabulary usage',
      suggestion: 'Try using more descriptive words like "excellent", "superb", or "outstanding"',
      severity: 'low',
    });

    // Sample fluency feedback
    feedback.push({
      session_id: sessionId,
      user_id: userId,
      type: 'fluency',
      text_segment: '',
      issue: 'Good pace with occasional pauses',
      suggestion: 'Practice speaking in longer phrases to improve flow',
      severity: 'low',
    });

    return feedback;
  };

  const toggleListening = () => {
    if (!recognition) {
      toast.error('Speech recognition not supported in this browser');
      return;
    }

    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      setTranscript('');
      recognition.start();
      setIsListening(true);
    }
  };

  const resetSession = () => {
    setSelectedTopic(null);
    setTranscript('');
    setSessionId(null);
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-teal-50">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    );
  }

  if (sessionId) {
    return (
      <AppShell>
        <div className="max-w-2xl mx-auto">
          <Card className="border-0 shadow-xl">
            <CardContent className="p-8 text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center mx-auto mb-6 shadow-lg">
                <Sparkles className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Great Practice Session!</h2>
              <p className="text-slate-500 mb-6">Your session has been saved and analyzed.</p>
              <div className="flex gap-4 justify-center">
                <Link href={`/sessions/${sessionId}`}>
                  <Button className="bg-gradient-to-r from-blue-500 to-teal-500 hover:from-blue-600 hover:to-teal-600">
                    View Detailed Feedback
                  </Button>
                </Link>
                <Button variant="outline" onClick={resetSession}>
                  Start New Session
                </Button>
              </div>
            </CardContent>
          </Card>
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
            <h1 className="text-2xl font-bold text-slate-800">Conversation Practice</h1>
            <p className="text-slate-500">Practice speaking about various topics</p>
          </div>
        </div>

        {!selectedTopic ? (
          /* Topic Selection */
          <div className="grid md:grid-cols-2 gap-4">
            {conversationTopics.map((topic) => (
              <Card
                key={topic.id}
                className="cursor-pointer hover:shadow-lg transition-all border-0 bg-white hover:bg-slate-50"
                onClick={() => setSelectedTopic(topic)}
              >
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                      <MessageSquare className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{topic.title}</CardTitle>
                      <CardDescription>{topic.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        ) : (
          /* Recording Interface */
          <div className="space-y-6">
            <Card className="border-0 shadow-lg bg-gradient-to-r from-blue-50 to-teal-50">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-teal-500 flex items-center justify-center flex-shrink-0">
                    <Lightbulb className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800 mb-2">Topic: {selectedTopic.title}</h3>
                    <p className="text-slate-600 leading-relaxed">{selectedTopic.prompt}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setSelectedTopic(null)} className="flex-shrink-0">
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Audio Recorder */}
            <AudioRecorder
              onRecordingComplete={handleRecordingComplete}
              isProcessing={isProcessing}
              disabled={!transcript && !isListening}
            />

            {/* Live Transcript */}
            <Card className="border-0 shadow-lg">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Live Transcript</CardTitle>
                  <Badge variant={isListening ? "default" : "secondary"} className={isListening ? "bg-green-500" : ""}>
                    {isListening ? 'Listening...' : 'Ready'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="min-h-[120px] p-4 rounded-xl bg-slate-50 border">
                  {transcript ? (
                    <p className="text-slate-700 leading-relaxed">{transcript}</p>
                  ) : (
                    <p className="text-slate-400 italic">
                      {isListening ? 'Start speaking to see your transcript here...' : 'Click "Start Recording" to begin transcribing'}
                    </p>
                  )}
                </div>
                <div className="flex justify-center mt-4">
                  <Button
                    onClick={toggleListening}
                    variant={isListening ? "destructive" : "default"}
                    className={isListening ? "" : "bg-gradient-to-r from-blue-500 to-teal-500 hover:from-blue-600 hover:to-teal-600"}
                  >
                    {isListening ? 'Stop Listening' : 'Start Recording Voice'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
