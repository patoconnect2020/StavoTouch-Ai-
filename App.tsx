
import React, { useState, useCallback, useEffect } from 'react';
import { DesignState, Message, SavedDesign } from './types';
import { DESIGN_STYLES } from './constants';
import { generateRoomRedesign, getShoppableLinks } from './services/geminiService';
import ImageUploader from './components/ImageUploader';
import CompareSlider from './components/CompareSlider';
import StyleCarousel from './components/StyleCarousel';
import ChatInterface from './components/ChatInterface';
import ARPreview from './components/ARPreview';
import DesignLibrary from './components/DesignLibrary';
import SaveDesignModal from './components/SaveDesignModal';

type HistoryState = Pick<DesignState, 'generatedImage' | 'messages' | 'shoppableLinks' | 'currentStyle'>;

const STATUS_MESSAGES = [
  "Analyzing room structure...",
  "Identifying furniture layout...",
  "Applying material textures...",
  "Reimagining lighting & shadows...",
  "Optimizing color palette...",
  "Generating high-res preview...",
  "Finalizing design details..."
];

const STORAGE_KEY = 'stavotouch_saved_designs';

const App: React.FC = () => {
  const [state, setState] = useState<DesignState>({
    originalImage: null,
    generatedImage: null,
    currentStyle: 'mid-century',
    isGenerating: false,
    messages: [],
    shoppableLinks: [],
  });

  const [undoStack, setUndoStack] = useState<HistoryState[]>([]);
  const [redoStack, setRedoStack] = useState<HistoryState[]>([]);
  const [statusIndex, setStatusIndex] = useState(0);
  const [isARActive, setIsARActive] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>([]);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Load designs from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setSavedDesigns(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse saved designs", e);
      }
    }
  }, []);

  // Sync saved designs to localStorage with error handling for quota limits
  useEffect(() => {
    if (savedDesigns.length === 0) {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedDesigns));
    } catch (e) {
      console.error("Storage limit exceeded. Some designs might not be saved.", e);
      // We don't want to crash the app if storage is full
    }
  }, [savedDesigns]);

  // Rotate status messages while generating
  useEffect(() => {
    let interval: number;
    if (state.isGenerating) {
      interval = window.setInterval(() => {
        setStatusIndex((prev) => (prev + 1) % STATUS_MESSAGES.length);
      }, 3000);
    } else {
      setStatusIndex(0);
    }
    return () => clearInterval(interval);
  }, [state.isGenerating]);

  const handleUpload = (imageBase64: string) => {
    setState({
      originalImage: imageBase64,
      generatedImage: null,
      messages: [],
      shoppableLinks: [],
      currentStyle: 'mid-century',
      isGenerating: false,
    });
    setUndoStack([]);
    setRedoStack([]);
  };

  const runGeneration = useCallback(async (styleId: string, instruction: string = "") => {
    if (!state.originalImage) return;

    const prevState: HistoryState = {
      generatedImage: state.generatedImage,
      messages: state.messages,
      shoppableLinks: state.shoppableLinks,
      currentStyle: state.currentStyle,
    };

    setState(prev => ({ ...prev, isGenerating: true, currentStyle: styleId, shoppableLinks: [] }));

    try {
      const style = DESIGN_STYLES.find(s => s.id === styleId);
      const stylePrompt = style?.name || styleId;
      
      const newGeneratedImage = await generateRoomRedesign(
        state.originalImage,
        stylePrompt,
        instruction
      );

      const { text, links } = await getShoppableLinks(newGeneratedImage, `A room in ${stylePrompt} style. ${instruction}`);

      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: text,
        timestamp: Date.now(),
      };

      if (prevState.generatedImage || prevState.messages.length > 0) {
        setUndoStack(prev => [...prev, prevState]);
        setRedoStack([]);
      }

      setState(prev => ({
        ...prev,
        generatedImage: newGeneratedImage,
        isGenerating: false,
        shoppableLinks: links,
        messages: [...prev.messages, assistantMessage]
      }));
    } catch (error: any) {
      console.error("Generation failed", error);
      alert("Failed to generate room design. Please try again.");
      setState(prev => ({ ...prev, isGenerating: false }));
    }
  }, [state.originalImage, state.generatedImage, state.messages, state.shoppableLinks, state.currentStyle]);

  const handleStyleChange = (styleId: string) => {
    if (state.isGenerating) return;
    runGeneration(styleId);
  };

  const handleSendMessage = async (text: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };

    setState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage],
      isGenerating: true,
      shoppableLinks: []
    }));

    runGeneration(state.currentStyle, text);
  };

  const handleUndo = () => {
    if (undoStack.length === 0 || state.isGenerating) return;
    const currentState = { generatedImage: state.generatedImage, messages: state.messages, shoppableLinks: state.shoppableLinks, currentStyle: state.currentStyle };
    const previousState = undoStack[undoStack.length - 1];
    setRedoStack(prev => [...prev, currentState]);
    setUndoStack(prev => prev.slice(0, -1));
    setState(prev => ({ ...prev, ...previousState }));
  };

  const handleRedo = () => {
    if (redoStack.length === 0 || state.isGenerating) return;
    const currentState = { generatedImage: state.generatedImage, messages: state.messages, shoppableLinks: state.shoppableLinks, currentStyle: state.currentStyle };
    const nextState = redoStack[redoStack.length - 1];
    setUndoStack(prev => [...prev, currentState]);
    setRedoStack(prev => prev.slice(0, -1));
    setState(prev => ({ ...prev, ...nextState }));
  };

  const confirmSaveDesign = (customName: string) => {
    if (!state.originalImage) return;
    
    const newSaved: SavedDesign = {
      ...state,
      id: Date.now().toString(),
      name: customName,
      savedAt: Date.now(),
      isGenerating: false // Ensure this is explicitly false
    };

    setSavedDesigns(prev => [newSaved, ...prev]);
    setIsSaveModalOpen(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleLoadDesign = (design: SavedDesign) => {
    setState({
      originalImage: design.originalImage,
      generatedImage: design.generatedImage,
      currentStyle: design.currentStyle,
      messages: design.messages,
      shoppableLinks: design.shoppableLinks,
      isGenerating: false,
    });
    setUndoStack([]);
    setRedoStack([]);
    setIsLibraryOpen(false);
  };

  const handleDeleteSaved = (id: string) => {
    setSavedDesigns(prev => prev.filter(d => d.id !== id));
  };

  const startOver = () => {
    setState({ originalImage: null, generatedImage: null, currentStyle: 'mid-century', isGenerating: false, messages: [], shoppableLinks: [] });
    setUndoStack([]);
    setRedoStack([]);
  };

  const currentStyleName = DESIGN_STYLES.find(s => s.id === state.currentStyle)?.name || 'Custom';

  return (
    <div className="min-h-screen pb-20">
      <header className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black">S</div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">StavoTouch <span className="text-indigo-600">Ai</span></h1>
          </div>
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => setIsLibraryOpen(true)}
              className="flex items-center space-x-1.5 text-sm font-bold text-slate-600 hover:text-indigo-600 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              <span>Library</span>
              {savedDesigns.length > 0 && (
                <span className="bg-indigo-100 text-indigo-600 text-[10px] w-4 h-4 flex items-center justify-center rounded-full">
                  {savedDesigns.length}
                </span>
              )}
            </button>
            {state.originalImage && (
              <button onClick={startOver} className="text-sm font-semibold text-slate-500 hover:text-slate-900 transition-colors">Start Over</button>
            )}
          </div>
        </div>
      </header>

      <DesignLibrary 
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        savedDesigns={savedDesigns}
        onLoad={handleLoadDesign}
        onDelete={handleDeleteSaved}
      />

      {isSaveModalOpen && state.generatedImage && (
        <SaveDesignModal
          isOpen={isSaveModalOpen}
          onClose={() => setIsSaveModalOpen(false)}
          onSave={confirmSaveDesign}
          previewImage={state.generatedImage}
          defaultName={`${currentStyleName} Transformation`}
        />
      )}

      {isARActive && state.generatedImage && (
        <ARPreview 
          generatedImage={state.generatedImage} 
          onClose={() => setIsARActive(false)} 
        />
      )}

      <main className="max-w-7xl mx-auto px-4 pt-8">
        {!state.originalImage ? (
          <div className="mt-20">
            <ImageUploader onUpload={handleUpload} isLoading={state.isGenerating} />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-200">
                <div className="relative group">
                  {state.isGenerating ? (
                    <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 flex items-center justify-center">
                      <img src={state.originalImage} alt="Preview" className="absolute inset-0 w-full h-full object-cover opacity-40 blur-[2px]" />
                      <div className="animate-scan"></div>
                      <div className="relative z-10 text-center px-6">
                        <div className="flex items-center justify-center space-x-2 mb-6">
                          <div className="w-3 h-3 bg-indigo-500 rounded-full animate-ping"></div>
                          <span className="text-indigo-400 font-bold uppercase tracking-widest text-xs">AI Processing</span>
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-2 transition-all duration-500">{STATUS_MESSAGES[statusIndex]}</h3>
                        <p className="text-slate-400 text-sm">Generating your {DESIGN_STYLES.find(s => s.id === state.currentStyle)?.name} space...</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <CompareSlider original={state.originalImage} modified={state.generatedImage || state.originalImage} />
                      <div className="absolute bottom-6 right-6 z-20 flex space-x-2">
                        <button 
                          onClick={() => setIsSaveModalOpen(true)}
                          disabled={!state.generatedImage}
                          className={`flex items-center space-x-2 px-5 py-2.5 rounded-full font-bold shadow-xl transition-all active:scale-95 border-2 border-white/20 backdrop-blur-sm ${
                            saveSuccess 
                              ? 'bg-green-500 text-white' 
                              : 'bg-white hover:bg-slate-50 text-slate-900 disabled:opacity-50'
                          }`}
                        >
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={saveSuccess ? "M5 13l4 4L19 7" : "M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"} />
                          </svg>
                          <span>{saveSuccess ? 'Saved!' : 'Save Design'}</span>
                        </button>

                        {state.generatedImage && (
                          <button 
                            onClick={() => setIsARActive(true)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-full font-bold shadow-xl transition-all active:scale-95 flex items-center space-x-2 border-2 border-white/20 backdrop-blur-sm"
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            <span>AR Preview</span>
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <StyleCarousel 
                currentStyleId={state.currentStyle} 
                onStyleSelect={handleStyleChange}
                disabled={state.isGenerating}
              />
            </div>

            <div className="lg:col-span-1">
              <div className="sticky top-24">
                <ChatInterface 
                  currentStyle={DESIGN_STYLES.find(s => s.id === state.currentStyle)?.name || state.currentStyle}
                  messages={state.messages} 
                  shoppableLinks={state.shoppableLinks}
                  onSendMessage={handleSendMessage}
                  isLoading={state.isGenerating}
                  canUndo={undoStack.length > 0}
                  canRedo={redoStack.length > 0}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
