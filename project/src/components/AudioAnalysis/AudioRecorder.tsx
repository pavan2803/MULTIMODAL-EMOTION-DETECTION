import { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Play, Pause, Save, Trash2 } from 'lucide-react';

interface AudioRecorderProps {
  onEmotionDetected?: (emotions: any) => void;
  isAnalyzing: boolean;
}

export default function AudioRecorder({ onEmotionDetected, isAnalyzing }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioURL, setAudioURL] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const durationIntervalRef = useRef<number | null>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      audioContextRef.current = new AudioContext();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      source.connect(analyserRef.current);

      const updateAudioLevel = () => {
        if (analyserRef.current) {
          const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
          analyserRef.current.getByteFrequencyData(dataArray);
          const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
          setAudioLevel(average / 255);
        }
        if (isRecording) {
          requestAnimationFrame(updateAudioLevel);
        }
      };

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(audioBlob);
        setAudioURL(url);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setDuration(0);

      durationIntervalRef.current = window.setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);

      updateAudioLevel();
    } catch (error) {
      console.error('Error accessing microphone:', error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);

      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }

      if (audioContextRef.current) {
        audioContextRef.current.close();
      }

      if (isAnalyzing && onEmotionDetected) {
        const mockEmotions = {
          happy: Math.random() * 0.3 + 0.2,
          sad: Math.random() * 0.4 + 0.2,
          angry: Math.random() * 0.2,
          surprised: Math.random() * 0.15,
          fear: Math.random() * 0.2,
          disgust: Math.random() * 0.1,
          neutral: Math.random() * 0.2,
        };
        onEmotionDetected(mockEmotions);
      }
    }
  };

  const clearRecording = () => {
    if (audioURL) {
      URL.revokeObjectURL(audioURL);
    }
    setAudioURL(null);
    setDuration(0);
  };

  useEffect(() => {
    return () => {
      if (audioURL) {
        URL.revokeObjectURL(audioURL);
      }
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    };
  }, [audioURL]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white">Audio Recording</h3>
        <div className="flex items-center gap-2">
          {!isRecording && !audioURL && (
            <button
              onClick={startRecording}
              className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-medium transition-all flex items-center gap-2 shadow-lg shadow-purple-500/50"
            >
              <Mic className="h-4 w-4" />
              Start Recording
            </button>
          )}
          {isRecording && (
            <button
              onClick={stopRecording}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-all flex items-center gap-2"
            >
              <MicOff className="h-4 w-4" />
              Stop Recording
            </button>
          )}
          {audioURL && (
            <button
              onClick={clearRecording}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition-all flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="relative aspect-video bg-slate-900 rounded-lg overflow-hidden">
        {isRecording && (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="relative mb-6">
              <div
                className="absolute inset-0 bg-red-500 rounded-full blur-xl opacity-50 animate-pulse"
                style={{ transform: `scale(${1 + audioLevel})` }}
              />
              <div className="relative bg-red-600 p-8 rounded-full">
                <Mic className="h-16 w-16 text-white" />
              </div>
            </div>
            <div className="text-4xl font-bold text-white mb-2">{formatDuration(duration)}</div>
            <div className="text-slate-400">Recording in progress...</div>

            <div className="absolute bottom-6 left-6 right-6">
              <div className="bg-slate-800 rounded-lg p-3">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-slate-400 text-sm">Audio Level</span>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-100"
                    style={{ width: `${audioLevel * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {audioURL && (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="bg-gradient-to-br from-purple-600 to-pink-600 p-8 rounded-full mb-6">
              <Play className="h-16 w-16 text-white" />
            </div>
            <div className="text-4xl font-bold text-white mb-2">{formatDuration(duration)}</div>
            <div className="text-slate-400 mb-6">Recording complete</div>
            <audio src={audioURL} controls className="w-full max-w-md" />
          </div>
        )}

        {!isRecording && !audioURL && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <Mic className="h-16 w-16 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">Click "Start Recording" to begin</p>
            </div>
          </div>
        )}
      </div>

      {(isRecording || audioURL) && (
        <div className="mt-6 grid grid-cols-3 gap-4">
          <div className="bg-slate-750 rounded-lg p-4 border border-slate-700 text-center">
            <p className="text-slate-400 text-sm mb-1">Duration</p>
            <p className="text-white font-bold">{formatDuration(duration)}</p>
          </div>
          <div className="bg-slate-750 rounded-lg p-4 border border-slate-700 text-center">
            <p className="text-slate-400 text-sm mb-1">Sample Rate</p>
            <p className="text-white font-bold">44.1 kHz</p>
          </div>
          <div className="bg-slate-750 rounded-lg p-4 border border-slate-700 text-center">
            <p className="text-slate-400 text-sm mb-1">Channels</p>
            <p className="text-white font-bold">Mono</p>
          </div>
        </div>
      )}
    </div>
  );
}
