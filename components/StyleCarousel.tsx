
import React, { useState } from 'react';
import { DESIGN_STYLES } from '../constants';

interface StyleCarouselProps {
  currentStyleId: string;
  onStyleSelect: (styleId: string) => void;
  disabled?: boolean;
}

const StyleCarousel: React.FC<StyleCarouselProps> = ({ currentStyleId, onStyleSelect, disabled }) => {
  const [hoveredStyleId, setHoveredStyleId] = useState<string | null>(null);

  const activeStyle = DESIGN_STYLES.find(s => s.id === (hoveredStyleId || currentStyleId));
  const displayDescription = activeStyle?.description;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4 px-1">
        <div className="flex flex-col">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Design Concept</h3>
          <div className="h-6 overflow-hidden mt-1">
            <p className="text-sm text-indigo-600 font-semibold animate-in slide-in-from-bottom-2 duration-300 ease-out">
              {displayDescription}
            </p>
          </div>
        </div>
      </div>
      
      <div className="flex space-x-5 overflow-x-auto pb-6 pt-2 px-1 custom-scrollbar">
        {DESIGN_STYLES.map((style) => {
          const isActive = currentStyleId === style.id;
          const isHovered = hoveredStyleId === style.id;
          
          return (
            <button
              key={style.id}
              onClick={() => onStyleSelect(style.id)}
              onMouseEnter={() => setHoveredStyleId(style.id)}
              onMouseLeave={() => setHoveredStyleId(null)}
              disabled={disabled}
              className={`flex-shrink-0 flex flex-col items-center p-6 rounded-3xl border-2 transition-all duration-500 ease-out group relative transform active:scale-95 ${
                isActive
                  ? 'border-indigo-600 bg-white shadow-[0_20px_25px_-5px_rgba(79,70,229,0.1),0_10px_10px_-5px_rgba(79,70,229,0.04)] scale-105 z-10 ring-4 ring-indigo-50'
                  : 'border-slate-100 hover:border-indigo-200 hover:bg-slate-50 scale-100'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              style={{ width: '160px' }}
            >
              <span className={`text-5xl mb-4 transition-transform duration-500 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`}>
                {style.icon}
              </span>
              
              <span className={`text-base font-bold whitespace-nowrap transition-colors duration-300 ${isActive ? 'text-indigo-600' : 'text-slate-700'}`}>
                {style.name}
              </span>

              {/* In-card description that appears on hover/active */}
              <div className={`mt-2 overflow-hidden transition-all duration-500 ${isActive || isHovered ? 'max-h-12 opacity-100' : 'max-h-0 opacity-0'}`}>
                <p className="text-[10px] text-slate-400 text-center leading-tight px-2">
                  {style.description}
                </p>
              </div>
              
              {isActive && (
                <div className="absolute -top-2 -right-2 bg-indigo-600 rounded-full p-2 border-2 border-white shadow-lg animate-in zoom-in duration-300">
                  <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default StyleCarousel;
