import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';

interface LiveAssistantProps {
  currentStyle: string;
  onTranscriptionComplete: (text: string, role: 'user' | 'assistant') => void;
  isActive: boolean;
  onClose: () => void;
}

// Helper functions for audio processing
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const LiveAssistant: React.FC<LiveAssistantProps> = ({ currentStyle, onTranscriptionComplete, isActive, onClose }) => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [needsKey, setNeedsKey] = useState(false);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  
  const userTranscriptionRef = useRef('');
  const modelTranscriptionRef = useRef('');

  const stopLiveSession = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (outputAudioContextRef.current) {
      outputAudioContextRef.current.close();
      outputAudioContextRef.current = null;
    }
    for (const source of sourcesRef.current) {
      source.stop();
    }
    sourcesRef.current.clear();
    setIsConnecting(false);
    setIsSpeaking(false);
    setIsListening(false);
  }, []);

  const handleOpenSelectKey = async () => {
    if ((window as any).aistudio?.openSelectKey) {
      await (window as any).aistudio.openSelectKey();
      setNeedsKey(false);
      startLiveSession();
    } else {
      alert("AI Studio key selection is required for Live features in this environment.");
    }
  };

  const startLiveSession = useCallback(async () => {
    // Safely check for API key in browser context
    const envApiKey = typeof process !== 'undefined' ? process.env.API_KEY : undefined;
    const hasUserKey = (window as any).aistudio ? await (window as any).aistudio.hasSelectedApiKey() : false;

    if (!envApiKey && !hasUserKey) {
      setNeedsKey(true);
      return;
    }

    setIsConnecting(true);
    try {
      const ai = new GoogleGenAI({ apiKey: envApiKey || "" });
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = inputCtx;
      outputAudioContextRef.current = outputCtx;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsConnecting(false);
            setIsListening(true);
            
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const l = inputData.length;
              const int16 = new Int16Array(l);
              for (let i = 0; i < l; i++) {
                int16[i] = inputData[i] * 32768;
              }
              const pcmBlob = {
                data: encode(new Uint8Array(int16.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };
              
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
              setIsSpeaking(true);
              const ctx = outputAudioContextRef.current!;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              
              const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(ctx.destination);
              source.addEventListener('ended', () => {
                sourcesRef.current.delete(source);
                if (sourcesRef.current.size === 0) setIsSpeaking(false);
              });
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(source);
            }

            if (message.serverContent?.inputTranscription) {
              userTranscriptionRef.current += message.serverContent.inputTranscription.text;
            }
            if (message.serverContent?.outputTranscription) {
              modelTranscriptionRef.current += message.serverContent.outputTranscription.text;
            }

            if (message.serverContent?.turnComplete) {
              if (userTranscriptionRef.current) {
                onTranscriptionComplete(userTranscriptionRef.current, 'user');
                userTranscriptionRef.current = '';
              }
              if (modelTranscriptionRef.current) {
                onTranscriptionComplete(modelTranscriptionRef.current, 'assistant');
                modelTranscriptionRef.current = '';
              }
            }

            if (message.serverContent?.interrupted) {
              for (const source of sourcesRef.current) source.stop();
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              setIsSpeaking(false);
            }
          },
          onerror: (e) => {
            console.error('Live Error:', e);
            if (e.message?.includes("Requested entity was not found")) {
              setNeedsKey(true);
            }
          },
          onclose: () => stopLiveSession(),
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: `You are the StavoTouch Design Assistant, a professional interior designer. 
          The user is currently exploring a ${currentStyle} redesign. 
          Be helpful, encouraging, and provide expert advice on furniture, lighting, and layout. 
          Keep your verbal responses concise and engaging.`
        },
      });

      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error('Failed to start live session:', err);
      setIsConnecting(false);
      onClose();
    }
  }, [currentStyle, onClose, onTranscriptionComplete, stopLiveSession]);

  useEffect(() => {
    if (isActive && !sessionRef.current) {
      startLiveSession();
    } else if (!isActive && sessionRef.current) {
      stopLiveSession();
    }
    return () => stopLiveSession();
  }, [isActive, startLiveSession, stopLiveSession]);

  if (!isActive) return null;

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-indigo-900/90 backdrop-blur-xl rounded-2xl animate-in fade-in duration-300">
      {needsKey ? (
        <div className="text-center px-10">
          <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h3 className="text-white text-xl font-bold mb-3">Live Assistant Connection</h3>
          <p className="text-indigo-200 text-sm mb-8">To protect server resources and keep keys private, Live Voice requires a direct connection via your own AI Studio key.</p>
          <div className="space-y-3">
            <button 
              onClick={handleOpenSelectKey}
              className="w-full bg-white text-indigo-900 px-8 py-3 rounded-xl font-bold transition-all hover:bg-indigo-50"
            >
              Select Your Key
            </button>
            <button 
              onClick={onClose}
              className="w-full text-indigo-300 text-sm font-medium py-2"
            >
              Cancel
            </button>
          </div>
          <p className="mt-6 text-[10px] text-indigo-400">Requires a paid GCP project. Learn more at <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="underline">ai.google.dev/gemini-api/docs/billing</a></p>
        </div>
      ) : (
        <>
          <div className="relative">
            <div className={`absolute inset-0 bg-indigo-400 rounded-full blur-2xl opacity-20 transition-transform duration-500 ${isSpeaking || isListening ? 'scale-150 animate-pulse' : 'scale-100'}`}></div>
            <div className={`w-32 h-32 rounded-full flex items-center justify-center bg-white shadow-2xl transition-all duration-500 ${isSpeaking ? 'scale-110 shadow-indigo-500/50' : 'scale-100'}`}>
              {isConnecting ? (
                <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <div className="flex items-end space-x-1.5 h-12">
                  {[...Array(5)].map((_, i) => (
                    <div 
                      key={i} 
                      className={`w-2 bg-indigo-600 rounded-full transition-all duration-150 ${isSpeaking || isListening ? 'animate-bounce' : 'h-2'}`}
                      style={{ 
                        height: isSpeaking || isListening ? `${20 + Math.random() * 30}px` : '8px',
                        animationDelay: `${i * 0.1}s` 
                      }}
                    ></div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-8 text-center px-6">
            <h3 className="text-white text-xl font-bold mb-2">
              {isConnecting ? 'Connecting...' : isSpeaking ? 'Assistant Speaking' : 'Listening...'}
            </h3>
            <p className="text-indigo-200 text-sm max-w-xs">
              Talk to your designer about the {currentStyle} layout.
            </p>
          </div>

          <button 
            onClick={onClose}
            className="mt-12 bg-white/10 hover:bg-white/20 text-white px-8 py-3 rounded-full font-bold transition-all border border-white/20"
          >
            End Voice Design
          </button>
        </>
      )}
    </div>
  );
};

export default LiveAssistant;