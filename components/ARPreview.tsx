import React, { useEffect, useRef, useState, useCallback } from 'react';
import { FurnitureModel, PlacedFurniture } from '../types';
import { FURNITURE_LIBRARY } from '../constants';

interface ARPreviewProps {
  generatedImage: string;
  onClose: () => void;
}

// Fixed: Avoid shadowing global JSX namespace which caused project-wide intrinsic element errors (div, img, etc.)
// By using a local constant typed as 'any', we can use the custom 'model-viewer' element safely in JSX.
const ModelViewer = 'model-viewer' as any;

const ARPreview: React.FC<ARPreviewProps> = ({ generatedImage, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [opacity, setOpacity] = useState(0.7);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [showExitConfirmation, setShowExitConfirmation] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  
  // Scene State
  const [scene, setScene] = useState<PlacedFurniture[]>([]);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  
  // Spatial Tracking
  const [isTracking, setIsTracking] = useState(false);
  const [orientation, setOrientation] = useState({ alpha: 0, beta: 0, gamma: 0 });
  const [anchor, setAnchor] = useState<{ beta: number, gamma: number } | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    async function setupCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => setIsCameraReady(true);
        }
      } catch (err) {
        setError("Camera access denied. Please enable camera permissions.");
      }
    }

    setupCamera();

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      setOrientation({ alpha: e.alpha || 0, beta: e.beta, gamma: e.gamma });

      if (anchor) {
        const sensitivity = 10; 
        const dx = (e.gamma - anchor.gamma) * sensitivity;
        const dy = (e.beta - anchor.beta) * sensitivity;
        setOffset({ x: dx, y: dy });
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      }
    };
  }, [anchor]);

  const toggleLock = () => {
    if (anchor) {
      setAnchor(null);
      setOffset({ x: 0, y: 0 });
      setIsTracking(false);
    } else {
      setAnchor({ beta: orientation.beta, gamma: orientation.gamma });
      setIsTracking(true);
    }
  };

  const addToScene = (model: FurnitureModel) => {
    const newInstance: PlacedFurniture = {
      ...model,
      instanceId: `inst-${Date.now()}`,
      position: { x: 50, y: 50 }, // Center of screen
      scale: 1,
      rotation: 0
    };
    setScene(prev => [...prev, newInstance]);
    setSelectedInstanceId(newInstance.instanceId);
    setIsLibraryOpen(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      addToScene({
        id: `custom-${Date.now()}`,
        name: file.name,
        category: 'Imported',
        glbUrl: url,
        thumbnail: '📦'
      });
    }
  };

  const updatePlacedItem = (id: string, updates: Partial<PlacedFurniture>) => {
    setScene(prev => prev.map(item => item.instanceId === id ? { ...item, ...updates } : item));
  };

  const removeFromScene = (id: string) => {
    setScene(prev => prev.filter(item => item.instanceId !== id));
    if (selectedInstanceId === id) setSelectedInstanceId(null);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col overflow-hidden animate-in fade-in duration-500">
      {/* HUD Header */}
      <div className="absolute top-0 left-0 right-0 z-[120] p-4 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between">
        <div className="flex items-center space-x-3 text-white">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center font-bold shadow-lg shadow-indigo-500/20">AR</div>
          <div>
            <h3 className="font-bold text-sm">Spatial Design Studio</h3>
            <p className="text-[10px] text-indigo-300 uppercase tracking-widest font-bold">
              {isTracking ? 'Anchor Locked' : 'Scanning Space...'}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button 
            onClick={() => setIsLibraryOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white p-2.5 px-5 rounded-full backdrop-blur-md transition-all font-bold text-xs flex items-center space-x-2 shadow-lg"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>Add Model</span>
          </button>
          <button 
            onClick={() => setShowExitConfirmation(true)}
            className="bg-white/10 hover:bg-white/20 text-white p-2.5 rounded-full backdrop-blur-md transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Main Spatial Engine Viewport */}
      <div className="relative flex-1 bg-slate-900 overflow-hidden touch-none">
        {/* Live Video */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        />
        
        {/* AI Design Layer with Motion Compensation */}
        <div 
          className="absolute inset-0 transition-opacity duration-300 pointer-events-none"
          style={{ 
            opacity: isCameraReady ? opacity : 0,
            transform: `translate(${-offset.x}px, ${-offset.y}px) scale(1.15)`,
            transition: 'transform 0.05s linear'
          }}
        >
          <img 
            src={generatedImage} 
            alt="AI Transformation" 
            className="w-full h-full object-cover"
          />
        </div>

        {/* 3D Furniture Items Layer */}
        <div 
          className="absolute inset-0 z-[110]"
          style={{ 
            transform: `translate(${-offset.x}px, ${-offset.y}px) scale(1.15)`,
            transition: 'transform 0.05s linear'
          }}
        >
          {scene.map((item) => (
            <div
              key={item.instanceId}
              className={`absolute transition-all duration-300 ${selectedInstanceId === item.instanceId ? 'z-[120]' : 'z-[110]'}`}
              style={{
                left: `${item.position.x}%`,
                top: `${item.position.y}%`,
                width: '300px',
                height: '300px',
                transform: 'translate(-50%, -50%)',
              }}
              onClick={() => setSelectedInstanceId(item.instanceId)}
            >
              {/* Fixed: Use the locally defined ModelViewer component to avoid intrinsic element errors */}
              <ModelViewer
                src={item.glbUrl}
                camera-controls
                auto-rotate
                shadow-intensity="1.5"
                interaction-prompt="none"
                style={{ width: '100%', height: '100%' }}
              />
              
              {selectedInstanceId === item.instanceId && (
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 flex items-center space-x-2 bg-black/60 backdrop-blur-md p-1.5 rounded-full border border-white/20 animate-in zoom-in duration-200">
                  <button 
                    onClick={() => removeFromScene(item.instanceId)}
                    className="p-1.5 bg-red-500/80 hover:bg-red-500 text-white rounded-full transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                  <div className="w-px h-4 bg-white/20"></div>
                  <span className="text-[10px] font-bold text-white px-2 whitespace-nowrap">{item.name}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Reticle/Feedback */}
        {isCameraReady && !selectedInstanceId && (
          <div className="absolute inset-0 pointer-events-none border-[1px] border-white/10 m-12 rounded-[3rem]">
            <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 border-2 rounded-full transition-all duration-300 ${isTracking ? 'border-indigo-500 scale-125' : 'border-white/30'}`}></div>
          </div>
        )}
      </div>

      {/* Control Panel */}
      <div className="bg-slate-900 border-t border-slate-800 p-6 pb-10 z-[130]">
        <div className="max-w-md mx-auto space-y-6">
          {selectedInstanceId ? (
            <div className="space-y-4 animate-in slide-in-from-bottom duration-300">
              <div className="flex items-center justify-between">
                <h4 className="text-white font-bold text-xs uppercase tracking-widest">Adjust Selection</h4>
                <button onClick={() => setSelectedInstanceId(null)} className="text-indigo-400 text-xs font-bold">Deselect</button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 bg-slate-800 rounded-2xl border border-slate-700">
                  <span className="text-[10px] text-slate-400 block mb-3 uppercase tracking-wider font-bold">Horizontal</span>
                  <input 
                    type="range" min="0" max="100" 
                    value={scene.find(i => i.instanceId === selectedInstanceId)?.position.x || 50} 
                    onChange={(e) => updatePlacedItem(selectedInstanceId, { position: { ...scene.find(i => i.instanceId === selectedInstanceId)!.position, x: parseFloat(e.target.value) } })}
                    className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                </div>
                <div className="p-4 bg-slate-800 rounded-2xl border border-slate-700">
                  <span className="text-[10px] text-slate-400 block mb-3 uppercase tracking-wider font-bold">Vertical</span>
                  <input 
                    type="range" min="0" max="100" 
                    value={scene.find(i => i.instanceId === selectedInstanceId)?.position.y || 50} 
                    onChange={(e) => updatePlacedItem(selectedInstanceId, { position: { ...scene.find(i => i.instanceId === selectedInstanceId)!.position, y: parseFloat(e.target.value) } })}
                    className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                </div>
              </div>
            </div>
          ) : (
            <>
              <button 
                onClick={toggleLock}
                className={`w-full py-4 rounded-2xl font-bold text-sm transition-all flex items-center justify-center space-x-3 shadow-xl ${
                  isTracking 
                  ? 'bg-red-500/10 text-red-400 border border-red-500/40' 
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                <div className={`w-2 h-2 rounded-full ${isTracking ? 'bg-red-500 animate-pulse' : 'bg-white/50'}`}></div>
                <span>{isTracking ? 'Unlock Spatial Perspective' : 'Lock Spatial Perspective'}</span>
              </button>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  <span>Reality Transparency</span>
                  <span className="text-white">{Math.round(opacity * 100)}%</span>
                </div>
                <input 
                  type="range" min="0" max="1" step="0.01" 
                  value={opacity} 
                  onChange={(e) => setOpacity(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Furniture Library Modal */}
      {isLibraryOpen && (
        <div className="absolute inset-0 z-[200] flex flex-col justify-end animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setIsLibraryOpen(false)} />
          <div className="relative bg-white rounded-t-[3rem] p-8 h-[80vh] flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-500">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-2xl font-bold text-slate-900">Spatial Assets</h3>
                <p className="text-xs text-indigo-500 font-bold uppercase tracking-widest mt-1">Place 3D Furniture</p>
              </div>
              <button onClick={() => setIsLibraryOpen(false)} className="p-3 bg-slate-100 rounded-full text-slate-400">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 overflow-y-auto flex-1 custom-scrollbar pr-2">
              {FURNITURE_LIBRARY.map((item) => (
                <button
                  key={item.id}
                  onClick={() => addToScene(item)}
                  className="flex flex-col items-center p-6 bg-slate-50 rounded-3xl border-2 border-transparent hover:border-indigo-600 transition-all group"
                >
                  <div className="text-5xl mb-4 bg-white w-20 h-20 flex items-center justify-center rounded-2xl shadow-sm group-hover:scale-110 transition-transform">
                    {item.thumbnail}
                  </div>
                  <span className="text-sm font-bold text-slate-800">{item.name}</span>
                  <span className="text-[10px] text-slate-400 uppercase tracking-widest mt-1">{item.category}</span>
                </button>
              ))}

              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-200 rounded-3xl hover:border-indigo-400 hover:bg-indigo-50 transition-all group"
              >
                <div className="w-20 h-20 flex items-center justify-center text-slate-300 group-hover:text-indigo-500 transition-colors mb-2">
                  <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                </div>
                <span className="text-xs font-bold text-slate-500">Import .GLB</span>
                <input ref={fileInputRef} type="file" accept=".glb,.gltf" className="hidden" onChange={handleFileUpload} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit confirmation */}
      {showExitConfirmation && (
        <div className="absolute inset-0 z-[250] flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-xl" onClick={() => setShowExitConfirmation(false)} />
          <div className="relative bg-white w-full max-w-sm rounded-[3rem] shadow-2xl p-10 flex flex-col items-center text-center animate-in zoom-in-95 duration-300">
            <div className="text-4xl mb-6">🏁</div>
            <h4 className="text-2xl font-bold text-slate-900 mb-3">Close AR View?</h4>
            <p className="text-slate-500 text-sm mb-8 leading-relaxed">Your current spatial session and placed furniture will be cleared. Do you wish to continue?</p>
            <div className="w-full space-y-4">
              <button onClick={onClose} className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-200">Yes, Finish</button>
              <button onClick={() => setShowExitConfirmation(false)} className="w-full bg-slate-100 text-slate-600 py-4 rounded-2xl font-bold">Stay Designing</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ARPreview;