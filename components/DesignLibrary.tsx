
import React from 'react';
import { SavedDesign } from '../types';
import { DESIGN_STYLES } from '../constants';

interface DesignLibraryProps {
  isOpen: boolean;
  onClose: () => void;
  savedDesigns: SavedDesign[];
  onLoad: (design: SavedDesign) => void;
  onDelete: (id: string) => void;
}

const DesignLibrary: React.FC<DesignLibraryProps> = ({ isOpen, onClose, savedDesigns, onLoad, onDelete }) => {
  if (!isOpen) return null;

  // Create a copy before sorting to avoid mutating state in-place
  const sortedDesigns = [...savedDesigns].sort((a, b) => b.savedAt - a.savedAt);

  return (
    <div className="fixed inset-0 z-[100] flex justify-end animate-in fade-in duration-300">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Drawer */}
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-500">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Your Designs</h2>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-widest mt-1">Saved Transformations</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-200 rounded-full transition-colors"
          >
            <svg className="w-6 h-6 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {sortedDesigns.length === 0 ? (
            <div className="text-center py-20">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">🗃️</span>
              </div>
              <p className="text-slate-500 font-medium">No saved designs yet.</p>
              <p className="text-xs text-slate-400 mt-2 px-10 leading-relaxed">Transform a room and click "Save Design" to see it appear here.</p>
            </div>
          ) : (
            sortedDesigns.map((design) => {
              const style = DESIGN_STYLES.find(s => s.id === design.currentStyle);
              return (
                <div 
                  key={design.id} 
                  className="group relative bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-indigo-400 hover:shadow-lg transition-all"
                >
                  <div className="aspect-video relative overflow-hidden">
                    <img 
                      src={design.generatedImage || design.originalImage || ''} 
                      alt={design.name} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute top-2 right-2 flex space-x-1">
                      <div className="bg-black/50 backdrop-blur-md text-white text-[10px] font-bold px-2 py-1 rounded-md">
                        {style?.name || 'Custom'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">{design.name}</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {new Date(design.savedAt).toLocaleDateString()} at {new Date(design.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      <button 
                        onClick={() => onDelete(design.id)}
                        className="text-slate-300 hover:text-red-500 p-1 transition-colors"
                        title="Delete design"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>

                    <button 
                      onClick={() => onLoad(design)}
                      className="w-full bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white py-2 rounded-xl text-xs font-bold transition-all"
                    >
                      Load Design
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50">
          <p className="text-[10px] text-slate-400 text-center uppercase tracking-widest font-bold">
            Designs are stored locally on this device
          </p>
        </div>
      </div>
    </div>
  );
};

export default DesignLibrary;
