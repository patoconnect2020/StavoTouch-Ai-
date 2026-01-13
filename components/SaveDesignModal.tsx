
import React, { useState } from 'react';

interface SaveDesignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string) => void;
  previewImage: string;
  defaultName: string;
}

const SaveDesignModal: React.FC<SaveDesignModalProps> = ({ 
  isOpen, 
  onClose, 
  onSave, 
  previewImage, 
  defaultName 
}) => {
  const [name, setName] = useState(defaultName);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onSave(name.trim());
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 animate-in fade-in duration-300">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="relative bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Save Your Creation</h2>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
          >
            <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 shadow-inner">
            <img 
              src={previewImage} 
              alt="Design Preview" 
              className="w-full h-full object-cover"
            />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="design-name" className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 px-1">
                Name your masterpiece
              </label>
              <input
                id="design-name"
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., My Dream Living Room"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium"
              />
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!name.trim()}
                className="flex-[2] bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-indigo-100 transition-all active:scale-95 disabled:opacity-50"
              >
                Add to Library
              </button>
            </div>
          </form>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100">
          <p className="text-[10px] text-slate-400 text-center flex items-center justify-center space-x-1 uppercase tracking-tighter">
            <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M2.166 4.9L9.03 1.146a1 1 0 01.94 0L16.834 4.9a1 1 0 01.5 1.107l-2.008 7.362a1 1 0 01-.652.705l-4.706 1.711a1 1 0 01-.668 0l-4.706-1.711a1 1 0 01-.652-.705L1.666 6.007a1 1 0 01.5-1.107z" clipRule="evenodd" />
            </svg>
            This design will be stored safely in your local library
          </p>
        </div>
      </div>
    </div>
  );
};

export default SaveDesignModal;
