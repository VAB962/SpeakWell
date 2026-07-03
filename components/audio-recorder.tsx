'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Mic, Square, Play, RotateCcw, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AudioRecorderProps {
  onRecordingComplete: (audioBlob: Blob, duration: number) => void;
  isProcessing?: boolean;
  disabled?: boolean;
}

export function AudioRecorder({ onRecordingComplete, isProcessing, disabled }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [audioAmplitudes, setAudioAmplitudes] = useState<number[]>(Array(40).fill(5));

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  const visualize = useCallback(() => {
    if (!analyserRef.current || !isRecording) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);

    const amplitudes = [];
    const step = Math.floor(dataArray.length / 40);
    for (let i = 0; i < 40; i++) {
      const value = dataArray[i * step];
      amplitudes.push(Math.max(5, (value / 255) * 100));
    }
    setAudioAmplitudes(amplitudes);

    animationRef.current = requestAnimationFrame(visualize);
  }, [isRecording]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      analyserRef.current = analyser;

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);

        const recordedDuration = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setDuration(recordedDuration);
        onRecordingComplete(audioBlob, recordedDuration);
      };

      mediaRecorder.start();
      setIsRecording(true);
      startTimeRef.current = Date.now();

      timerRef.current = setInterval(() => {
        setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000));
      }, 100);

      visualize();
    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Please allow microphone access to record your audio.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);

      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      if (timerRef.current) {
        clearInterval(timerRef.current);
      }

      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    }
  };

  const resetRecording = () => {
    setAudioUrl(null);
    setDuration(0);
    setAudioAmplitudes(Array(40).fill(5));
    audioChunksRef.current = [];
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card className="border-0 shadow-xl bg-gradient-to-br from-slate-900 to-slate-800 overflow-hidden">
      <CardContent className="p-6">
        {/* Timer */}
        <div className="text-center mb-6">
          <span className="text-5xl font-mono font-bold text-white">
            {formatTime(duration)}
          </span>
        </div>

        {/* Audio Visualizer */}
        <div className="flex items-center justify-center gap-[2px] h-24 mb-6">
          {audioAmplitudes.map((amplitude, index) => (
            <div
              key={index}
              className={cn(
                "w-2 rounded-full transition-all duration-75",
                isRecording
                  ? "bg-gradient-to-t from-blue-500 to-teal-400"
                  : "bg-slate-600"
              )}
              style={{
                height: `${amplitude}%`,
              }}
            />
          ))}
        </div>

        {/* Controls */}
        <div className="flex justify-center gap-4">
          {!isRecording && !audioUrl && (
            <Button
              size="lg"
              onClick={startRecording}
              disabled={disabled || isProcessing}
              className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 to-teal-500 hover:from-blue-600 hover:to-teal-600 shadow-lg"
            >
              <Mic className="w-7 h-7" />
            </Button>
          )}

          {isRecording && (
            <Button
              size="lg"
              onClick={stopRecording}
              className="w-16 h-16 rounded-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 shadow-lg animate-pulse"
            >
              <Square className="w-6 h-6" />
            </Button>
          )}

          {audioUrl && !isRecording && (
            <>
              <audio src={audioUrl} controls className="hidden" id="audio-player" />
              <Button
                size="lg"
                variant="outline"
                onClick={() => {
                  const audio = document.getElementById('audio-player') as HTMLAudioElement;
                  audio?.play();
                }}
                className="w-14 h-14 rounded-full border-slate-600 bg-slate-800 hover:bg-slate-700"
              >
                <Play className="w-6 h-6 text-white" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={resetRecording}
                disabled={isProcessing}
                className="w-14 h-14 rounded-full border-slate-600 bg-slate-800 hover:bg-slate-700"
              >
                <RotateCcw className="w-6 h-6 text-white" />
              </Button>
            </>
          )}
        </div>

        {/* Status */}
        <div className="text-center mt-4">
          {isRecording && (
            <p className="text-blue-400 text-sm font-medium">Recording... Speak now</p>
          )}
          {isProcessing && (
            <div className="flex items-center justify-center gap-2 text-amber-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">Analyzing your speech...</span>
            </div>
          )}
          {audioUrl && !isRecording && !isProcessing && (
            <p className="text-slate-400 text-sm">Recording complete. Ready to analyze or re-record.</p>
          )}
          {!isRecording && !audioUrl && !isProcessing && (
            <p className="text-slate-500 text-sm">Tap the microphone to start recording</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
