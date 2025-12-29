
import React, { useState, useEffect, useRef } from 'react';
import { User, Message, ChatSession } from '../types';
import { geminiService, AIAction } from '../services/geminiService';
import { storageService } from '../services/storageService';
import { processWatermark, downloadImage } from '../services/imageProcessor';

interface ChatTabProps {
  user: User;
  sessionId: string | null;
  setSessionId: (id: string) => void;
}

const ChatTab: React.FC<ChatTabProps> = ({ user, sessionId, setSessionId }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('MK AI is thinking...');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [animatingId, setAnimatingId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (sessionId) {
      const sessions = storageService.getSessions(user);
      const session = sessions.find(s => s.id === sessionId);
      if (session) setMessages(session.messages);
    } else {
      setMessages([]);
    }
  }, [sessionId, user]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isLoading]);

  const playTTS = async (text: string) => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      const base64 = await geminiService.generateTTS(text);
      if (base64) {
        const audioBuffer = await geminiService.decodePCM(base64, ctx);
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        source.start();
      }
    } catch (e) {
      console.error("TTS failed", e);
    }
  };

  const handleSendMessage = async (text: string, image?: string) => {
    if (!text.trim() && !image) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
      image: image
    };

    const currentMsgs = [...messages, userMessage];
    setMessages(currentMsgs);
    setInput('');
    setAttachedImage(null);
    setIsLoading(true);
    setLoadingText('Analyzing your request...');

    try {
      let resultText = '';
      let resultImage: string | undefined = undefined;
      let resultVideo: string | undefined = undefined;

      if (image) {
        setLoadingText('Analyzing image...');
        resultText = await geminiService.analyzeImage(image, text || "What's in this image?");
      } else {
        const history = messages.slice(-10).map(m => ({
          role: m.role,
          parts: [{ text: m.content }]
        }));
        
        setLoadingText('Thinking...');
        const intent: AIAction = await geminiService.determineIntent(text, history);
        resultText = intent.reply;

        if (intent.action === 'generate' || intent.action === 'animate') {
          setLoadingText('Generating art...');
          const genPrompt = intent.toolPrompt || text;
          const rawImg = await geminiService.generateImage(genPrompt);
          resultImage = await processWatermark(rawImg);
          
          if (intent.action === 'animate') {
            setLoadingText('Adding motion...');
            resultVideo = await geminiService.animateImage(resultImage, genPrompt);
            resultText = intent.reply || `I've created and animated this for you: "${genPrompt}"`;
          }
        } else {
          resultText = await geminiService.chat(text, history);
        }
      }

      const modelMessage: Message = {
        id: (Date.now() + 2).toString(),
        role: 'model',
        content: resultText,
        timestamp: Date.now(),
        image: resultImage,
        videoUrl: resultVideo
      };

      const finalMessages = [...currentMsgs, modelMessage];
      setMessages(finalMessages);
      
      const sId = sessionId || `session_${Date.now()}`;
      if (!sessionId) setSessionId(sId);
      storageService.saveSession({
        id: sId,
        title: text.slice(0, 30) || "Visual Content",
        messages: finalMessages,
        lastUpdated: Date.now()
      }, user);

      if (resultText.length < 500) playTTS(resultText);

    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        content: "I'm having trouble processing that right now. Let's try again.",
        timestamp: Date.now()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const manualAnimate = async (msg: Message) => {
    if (!msg.image || animatingId) return;
    setAnimatingId(msg.id);
    setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, isAnimating: true } : m));
    
    try {
      const videoUrl = await geminiService.animateImage(msg.image, msg.content);
      const updated = messages.map(m => m.id === msg.id ? { ...m, videoUrl, isAnimating: false } : m);
      setMessages(updated);
      
      if (sessionId) {
        const session = storageService.getSessions(user).find(s => s.id === sessionId);
        if (session) {
          storageService.saveSession({ ...session, messages: updated }, user);
        }
      }
    } catch (e) {
      alert("Motion generation failed. Try a simpler prompt.");
      setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, isAnimating: false } : m));
    } finally {
      setAnimatingId(null);
    }
  };

  const startVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        handleSendMessage(transcript);
      };
      recognition.start();
    } else {
      alert("Speech recognition not supported.");
    }
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 relative overflow-hidden">
      {/* Conversation Area */}
      <div ref={scrollRef} className="flex-1 p-4 space-y-6 overflow-y-auto custom-scrollbar pb-40">
        {messages.length === 0 && !isLoading && (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-8 animate-fade-in">
            <div className="relative">
              <div className="absolute inset-0 bg-indigo-500/20 blur-3xl rounded-full"></div>
              <div className="w-24 h-24 bg-zinc-900 rounded-[2.5rem] flex items-center justify-center text-indigo-500 shadow-2xl relative border border-zinc-800">
                <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
              </div>
            </div>
            <div className="space-y-3">
              <h2 className="text-3xl font-black text-white tracking-tight">MK AI PRO</h2>
              <p className="text-zinc-500 text-sm max-w-[280px] leading-relaxed">The ultimate multi-modal assistant. Chat, draw, and animate with zero effort.</p>
              <div className="flex flex-wrap justify-center gap-2 pt-4">
                {['"Draw a cyberpunk cat"', '"Animate a sunset"', '"Explain Quantum Physics"'].map((suggestion, i) => (
                  <button 
                    key={i} 
                    onClick={() => handleSendMessage(suggestion.replace(/"/g, ''))}
                    className="text-[11px] font-bold px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-full transition-colors text-zinc-400"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in group/bubble`}>
            <div className={`max-w-[88%] sm:max-w-[75%] rounded-3xl overflow-hidden shadow-2xl transition-all border ${msg.role === 'user' ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-zinc-900 text-zinc-100 border-zinc-800'}`}>
              {msg.image && (
                <div className="relative group">
                  {msg.videoUrl ? (
                    <video src={msg.videoUrl} autoPlay loop muted playsInline className="w-full max-h-[500px] object-cover" />
                  ) : (
                    <img src={msg.image} className="w-full max-h-[500px] object-cover" alt="MK Generated" />
                  )}
                  
                  {/* Action Overlay */}
                  <div className="absolute top-4 right-4 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                    <button 
                      onClick={() => downloadImage(msg.image!, `mk-${msg.id}.png`)}
                      className="p-3 bg-black/70 backdrop-blur-2xl rounded-2xl hover:bg-black/90 text-white shadow-2xl border border-white/10 transition-transform active:scale-90"
                      title="Download"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                    </button>
                    {!msg.videoUrl && msg.role === 'model' && (
                      <button 
                        onClick={() => manualAnimate(msg)}
                        disabled={msg.isAnimating}
                        className="p-3 bg-indigo-600/90 backdrop-blur-2xl rounded-2xl hover:bg-indigo-600 text-white shadow-2xl border border-indigo-400/20 disabled:opacity-50 transition-transform active:scale-90"
                        title="Animate"
                      >
                        {msg.isAnimating ? (
                          <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/></svg>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}
              
              <div className="px-5 py-4">
                <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                <div className="flex justify-between items-center mt-3 pt-3 border-t border-white/5">
                   <div className="flex gap-3">
                     {msg.role === 'model' && (
                       <button onClick={() => playTTS(msg.content)} className="text-zinc-500 hover:text-indigo-400 transition-colors p-1 -m-1">
                         <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"/></svg>
                       </button>
                     )}
                   </div>
                   <span className="text-[9px] uppercase tracking-wider opacity-30 font-black">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start animate-pulse">
            <div className="bg-zinc-900 rounded-[2rem] px-6 py-4 flex flex-col gap-3 border border-zinc-800 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-tighter">{loadingText}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modern Control Bar */}
      <div className="absolute bottom-6 left-6 right-6 z-40">
        <div className="max-w-4xl mx-auto flex flex-col gap-4">
          
          {attachedImage && (
            <div className="flex items-center gap-4 animate-fade-in bg-zinc-900/95 backdrop-blur-3xl p-3.5 rounded-[1.5rem] border border-zinc-800 shadow-2xl w-fit ml-auto ring-2 ring-indigo-500/20">
              <img src={attachedImage} className="w-14 h-14 object-cover rounded-xl border border-indigo-500/30" />
              <div className="flex flex-col pr-2">
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Image Loaded</span>
                <button onClick={() => setAttachedImage(null)} className="text-red-500 text-[10px] font-bold hover:underline text-left">Discard</button>
              </div>
            </div>
          )}

          <div className="flex items-center gap-3">
            <div className="flex-1 relative group">
              <div className="absolute inset-0 bg-indigo-600/5 blur-3xl group-focus-within:bg-indigo-600/10 transition-all rounded-[2rem] pointer-events-none"></div>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage(input, attachedImage || undefined)}
                placeholder="Message MK AI..."
                className="w-full bg-zinc-900/80 backdrop-blur-3xl text-zinc-100 pl-6 pr-24 py-4.5 rounded-[2rem] border border-zinc-800 focus:outline-none focus:border-indigo-500/40 focus:ring-4 focus:ring-indigo-500/5 shadow-2xl transition-all font-medium placeholder:text-zinc-600"
              />
              
              <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2.5 text-zinc-500 hover:text-indigo-400 transition-colors rounded-xl hover:bg-zinc-800/50"
                  title="Attach Image"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M12 4v16m8-8H4"/></svg>
                </button>
                <div className="w-px h-6 bg-zinc-800 mx-0.5"></div>
                <button 
                  onClick={startVoiceInput}
                  className="p-2.5 text-zinc-500 hover:text-indigo-400 transition-colors rounded-xl hover:bg-zinc-800/50"
                  title="Voice Command"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"/></svg>
                </button>
              </div>
            </div>

            <button
              disabled={(!input.trim() && !attachedImage) || isLoading}
              onClick={() => handleSendMessage(input, attachedImage || undefined)}
              className="w-14 h-14 bg-indigo-600 disabled:opacity-30 disabled:grayscale hover:bg-indigo-500 rounded-full text-white transition-all active:scale-90 shadow-[0_0_40px_rgba(79,70,229,0.3)] flex-shrink-0 flex items-center justify-center ring-2 ring-indigo-400/20"
            >
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 5l7 7-7 7M5 5l7 7-7 7"/></svg>
            </button>
          </div>
        </div>
      </div>
      
      <input type="file" ref={fileInputRef} onChange={async (e) => {
        const file = e.target.files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = async (ev) => {
            const watermarked = await processWatermark(ev.target?.result as string);
            setAttachedImage(watermarked);
          };
          reader.readAsDataURL(file);
        }
      }} accept="image/*" className="hidden" />
    </div>
  );
};

export default ChatTab;
