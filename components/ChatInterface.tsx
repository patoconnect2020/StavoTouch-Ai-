
import React, { useState, useRef, useEffect } from 'react';
import { Message, ShoppableItem } from '../types';
import LiveAssistant from './LiveAssistant';

interface ChatInterfaceProps {
  currentStyle: string;
  messages: Message[];
  shoppableLinks: ShoppableItem[];
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ 
  currentStyle, 
  messages, 
  shoppableLinks, 
  onSendMessage, 
  isLoading,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo
}) => {
  const [input, setInput] = useState('');
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  const handleTranscription = (text: string, role: 'user' | 'assistant') => {
    if (role === 'user') {
      onSendMessage(text);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[600px] relative overflow-hidden">
      <LiveAssistant 
        currentStyle={currentStyle}
        isActive={isVoiceActive} 
        onClose={() => setIsVoiceActive(false)}
        onTranscriptionComplete={handleTranscription}
      />

      <div className="p-4 border-b border-slate-100 bg-slate-50/50 rounded-t-2xl flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-800">Design Assistant</h3>
          <p className="text-xs text-slate-500">Ask to refine the design</p>
        </div>
        <div className="flex items-center space-x-1">
          <button 
            onClick={onUndo}
            disabled={!canUndo || isLoading}
            className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 transition-all"
            title="Undo"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
            </svg>
          </button>
          
          <button 
            onClick={onRedo}
            disabled={!canRedo || isLoading}
            className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 transition-all"
            title="Redo"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 00-8 8v2m18-10l-6 6m6-6l-6-6" />
            </svg>
          </button>

          <div className="w-px h-6 bg-slate-200 mx-1"></div>

          <button 
            onClick={() => setIsVoiceActive(true)}
            disabled={messages.length === 0 || isLoading}
            className={`p-2 rounded-full transition-all ${isVoiceActive ? 'bg-indigo-600 text-white' : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'} disabled:opacity-50`}
            title="Voice Chat"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {messages.length === 0 && !isLoading && (
          <div className="text-center py-10">
            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
               <span className="text-2xl">✨</span>
            </div>
            <p className="text-slate-500 text-sm">Upload a photo to start redesigning!</p>
          </div>
        )}
        
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
            <div className={`max-w-[85%] p-3 rounded-2xl ${
              m.role === 'user' 
                ? 'bg-indigo-600 text-white rounded-tr-none' 
                : 'bg-slate-100 text-slate-800 rounded-tl-none shadow-sm'
            }`}>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.content}</p>
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-slate-100 p-4 rounded-2xl rounded-tl-none flex items-center space-x-1 shadow-sm">
              <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
              <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
              <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></div>
            </div>
          </div>
        )}

        {/* Shoppable Content Area */}
        {(shoppableLinks.length > 0 || (isLoading && messages.length > 0)) && (
          <div className="mt-6 pt-6 border-t border-slate-100 animate-in fade-in duration-500">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Shop the Look</h4>
            <div className="grid grid-cols-1 gap-2">
              {shoppableLinks.length > 0 ? (
                shoppableLinks.map((link, idx) => (
                  <a
                    key={idx}
                    href={link.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center p-3 bg-white border border-slate-200 rounded-xl hover:border-indigo-300 hover:shadow-sm transition-all group animate-in slide-in-from-left-4"
                    style={{ animationDelay: `${idx * 100}ms` }}
                  >
                    <div className="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-500 mr-3 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                      </svg>
                    </div>
                    <span className="text-sm font-medium text-slate-700 truncate">{link.title}</span>
                    <svg className="w-4 h-4 ml-auto text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </a>
                ))
              ) : isLoading && (
                // Skeleton Loaders
                [...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center p-3 bg-slate-50 border border-slate-100 rounded-xl shimmer">
                    <div className="w-8 h-8 bg-slate-200 rounded-lg mr-3"></div>
                    <div className="h-4 bg-slate-200 rounded w-2/3"></div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t border-slate-100">
        <div className="flex space-x-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading || messages.length === 0}
            placeholder="e.g., 'Make the walls sage green'..."
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading || messages.length === 0}
            className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50 shadow-md shadow-indigo-100"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatInterface;
