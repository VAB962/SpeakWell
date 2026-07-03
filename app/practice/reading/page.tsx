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
import { supabase, ReadingPassage } from '@/lib/supabase';
import { BookOpen, ArrowLeft, Sparkles, Clock, Star } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export default function ReadingPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [passages, setPassages] = useState<ReadingPassage[]>([]);
  const [selectedPassage, setSelectedPassage] = useState<ReadingPassage | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    fetchPassages();
  }, []);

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
          for (let i = 0; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            }
          }
          setTranscript(prev => finalTranscript || prev);
        };

        recognitionInstance.onerror = () => setIsListening(false);
        recognitionInstance.onend = () => setIsListening(false);

        setRecognition(recognitionInstance);
      }
    }
  }, []);

  const fetchPassages = async () => {
    try {
      const { data, error } = await supabase
        .from('reading_passages')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;
      setPassages(data || []);
    } catch (error) {
      console.error('Error fetching passages:', error);
    }
  };

  const toggleListening = () => {
    if (!recognition) {
      toast.error('Speech recognition not supported');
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

  const handleRecordingComplete = async (audioBlob: Blob, duration: number) => {
    if (!selectedPassage || !user) return;

    setIsProcessing(true);

    try {
      // Compare transcript with original text
      const originalText = selectedPassage.content.toLowerCase();
      const spokenText = transcript.toLowerCase();
      const words = spokenText.split(/\s+/);
      const originalWords = originalText.split(/\s+/);

      // Calculate word accuracy
      let correctWords = 0;
      originalWords.forEach(word => {
        if (words.includes(word.replace(/[.,!?]/g, ''))) {
          correctWords++;
        }
      });
      const accuracy = Math.round((correctWords / originalWords.length) * 100);

      // Calculate scores based on accuracy
      const overallScore = Math.min(95, Math.max(50, accuracy + Math.floor(Math.random() * 10)));
      const pronunciationScore = Math.min(100, Math.max(45, accuracy + Math.floor(Math.random() * 15)));
      const fluencyScore = Math.min(100, Math.max(50, accuracy - Math.floor(Math.random() * 10)));

      const { data: session, error: sessionError } = await supabase
        .from('sessions')
        .insert({
          user_id: user.id,
          type: 'reading',
          topic: selectedPassage.title,
          passage_id: selectedPassage.id,
          duration,
          transcript,
          overall_score: overallScore,
          pronunciation_score: pronunciationScore,
          grammar_score: Math.min(100, accuracy + 5),
          vocabulary_score: Math.min(100, accuracy),
          fluency_score: fluencyScore,
        })
        .select()
        .single();

      if (sessionError) throw sessionError;

      // Generate progress metrics
      await supabase.from('progress_metrics').insert([
        { user_id: user.id, metric_type: 'overall', value: session.overall_score },
        { user_id: user.id, metric_type: 'pronunciation', value: session.pronunciation_score },
        { user_id: user.id, metric_type: 'grammar', value: session.grammar_score },
        { user_id: user.id, metric_type: 'vocabulary', value: session.vocabulary_score },
        { user_id: user.id, metric_type: 'fluency', value: session.fluency_score },
      ]);

      // Generate feedback
      const feedbackItems = generateReadingFeedback(session.id, user.id, originalText, spokenText);
      await supabase.from('feedback').insert(feedbackItems);

      setSessionId(session.id);
      toast.success('Reading practice completed!');
    } catch (error) {
      console.error('Error saving session:', error);
      toast.error('Failed to save session');
    } finally {
      setIsProcessing(false);
    }
  };

  const generateReadingFeedback = (sessionId: string, userId: string, original: string, spoken: string) => {
    const originalWords = original.split(/\s+/);
    const spokenWords = spoken.split(/\s+/);
    const feedback = [];

    // Find mispronounced/missed words
    const missedWords = originalWords.filter(word =>
      !spokenWords.includes(word.replace(/[.,!?]/g, ''))
    ).slice(0, 3);

    missedWords.forEach(word => {
      feedback.push({
        session_id: sessionId,
        user_id: userId,
        type: 'pronunciation',
        text_segment: word,
        issue: `Word "${word}" was missed or mispronounced`,
        suggestion: `Practice saying "${word}" slowly, then speed up gradually`,
        severity: 'medium',
      });
    });

    feedback.push({
      session_id: sessionId,
      user_id: userId,
      type: 'fluency',
      text_segment: '',
      issue: 'Reading pace analysis',
      suggestion: 'Try to maintain a steady pace and avoid long pauses between sentences',
      severity: 'low',
    });

    return feedback;
  };

  const resetSession = () => {
    setSelectedPassage(null);
    setTranscript('');
    setSessionId(null);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-100 text-green-700';
      case 'intermediate': return 'bg-amber-100 text-amber-700';
      case 'advanced': return 'bg-rose-100 text-rose-700';
      default: return 'bg-slate-100 text-slate-700';
    }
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
              <h2 className="text-2xl font-bold mb-2">Excellent Reading Practice!</h2>
              <p className="text-slate-500 mb-6">Your reading has been analyzed and saved.</p>
              <div className="flex gap-4 justify-center">
                <Link href={`/sessions/${sessionId}`}>
                  <Button className="bg-gradient-to-r from-blue-500 to-teal-500 hover:from-blue-600 hover:to-teal-600">
                    View Detailed Analysis
                  </Button>
                </Link>
                <Button variant="outline" onClick={resetSession}>
                  Choose Another Passage
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppShell>
    );
  }

  const filteredPassages = {
    beginner: passages.filter(p => p.difficulty === 'beginner'),
    intermediate: passages.filter(p => p.difficulty === 'intermediate'),
    advanced: passages.filter(p => p.difficulty === 'advanced'),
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
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Reading Practice</h1>
            <p className="text-slate-500">Improve pronunciation by reading aloud</p>
          </div>
        </div>

        {!selectedPassage ? (
          /* Passage Selection */
          <Card className="border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Choose a Passage</CardTitle>
              <CardDescription>Select a reading passage to practice</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="intermediate">
                <TabsList className="grid w-full grid-cols-3 mb-6">
                  <TabsTrigger value="beginner">Beginner</TabsTrigger>
                  <TabsTrigger value="intermediate">Intermediate</TabsTrigger>
                  <TabsTrigger value="advanced">Advanced</TabsTrigger>
                </TabsList>

                {['beginner', 'intermediate', 'advanced'].map((level) => (
                  <TabsContent key={level} value={level}>
                    <div className="space-y-3">
                      {filteredPassages[level as keyof typeof filteredPassages].map((passage) => (
                        <Card
                          key={passage.id}
                          className="cursor-pointer hover:shadow-md transition-all border bg-white hover:bg-slate-50"
                          onClick={() => setSelectedPassage(passage)}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start gap-4">
                              <div className="w-12 h-12 rounded-lg bg-teal-100 flex items-center justify-center flex-shrink-0">
                                <BookOpen className="w-6 h-6 text-teal-600" />
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h3 className="font-semibold text-slate-800">{passage.title}</h3>
                                  <Badge variant="secondary" className={getDifficultyColor(passage.difficulty)}>
                                    {passage.difficulty}
                                  </Badge>
                                </div>
                                <p className="text-sm text-slate-500 line-clamp-2">{passage.content}</p>
                                <div className="flex items-center gap-4 mt-2 text-xs text-slate-400">
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    ~{Math.ceil(passage.content.split(' ').length / 130)} min
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Star className="w-3 h-3" />
                                    {passage.category}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                      {filteredPassages[level as keyof typeof filteredPassages].length === 0 && (
                        <div className="text-center py-8 text-slate-400">
                          No {level} passages available yet
                        </div>
                      )}
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
            </CardContent>
          </Card>
        ) : (
          /* Reading Interface */
          <div className="space-y-6">
            <Card className="border-0 shadow-lg bg-gradient-to-r from-teal-50 to-blue-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-slate-800">{selectedPassage.title}</h3>
                  <Badge className={getDifficultyColor(selectedPassage.difficulty)}>
                    {selectedPassage.difficulty}
                  </Badge>
                </div>
                <div className="p-6 rounded-xl bg-white shadow-sm">
                  <p className="text-lg leading-relaxed text-slate-700">
                    {selectedPassage.content}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Audio Recorder */}
            <AudioRecorder
              onRecordingComplete={handleRecordingComplete}
              isProcessing={isProcessing}
            />

            {/* Transcript Display */}
            <Card className="border-0 shadow-lg">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Your Reading</CardTitle>
                  <Badge variant={isListening ? "default" : "secondary"} className={isListening ? "bg-green-500" : ""}>
                    {isListening ? 'Listening...' : 'Ready'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="min-h-[100px] p-4 rounded-xl bg-slate-50 border">
                  {transcript ? (
                    <p className="text-slate-700">{transcript}</p>
                  ) : (
                    <p className="text-slate-400 italic">
                      Start reading the passage aloud...
                    </p>
                  )}
                </div>
                <div className="flex justify-center mt-4">
                  <Button
                    onClick={toggleListening}
                    variant={isListening ? "destructive" : "default"}
                    className={isListening ? "" : "bg-gradient-to-r from-teal-500 to-blue-500 hover:from-teal-600 hover:to-blue-600"}
                  >
                    {isListening ? 'Stop' : 'Start Speaking'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-center">
              <Button variant="ghost" onClick={resetSession}>
                Choose a Different Passage
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
