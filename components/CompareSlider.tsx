
import React, { useState, useRef } from 'react';

interface CompareSliderProps {
  original: string;
  modified: string;
}

const CompareSlider: React.FC<CompareSliderProps> = ({ original, modified }) => {
  const [position, setPosition] = useState(50);
  const [isSharing, setIsSharing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const relativeX = Math.max(0, Math.min(x - rect.left, rect.width));
    setPosition((relativeX / rect.width) * 100);
  };

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    const link = document.createElement('a');
    link.href = modified;
    link.download = `stavotouch-redesign-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent slider interaction
    if (isSharing) return;

    setIsSharing(true);
    try {
      // Convert base64 data URLs to Blobs for sharing
      const fetchImage = async (dataUrl: string) => {
        const response = await fetch(dataUrl);
        return await response.blob();
      };

      const [blobOriginal, blobModified] = await Promise.all([
        fetchImage(original),
        fetchImage(modified)
      ]);

      const files = [
        new File([blobOriginal], 'original_room.png', { type: 'image/png' }),
        new File([blobModified], 'redesigned_room.png', { type: 'image/png' })
      ];

      if (navigator.share && navigator.canShare && navigator.canShare({ files })) {
        await navigator.share({
          files: files,
          title: 'My StavoTouch Makeover',
          text: 'Check out how I reimagined my space with StavoTouch Ai!',
        });
      } else {
        alert("Native sharing is not supported on this browser. You can save the images manually to share them.");
      }
    } catch (err) {
      console.error('Error sharing design:', err);
      // Fallback if share is cancelled or fails
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <div 
      ref={containerRef}
      className="relative w-full aspect-video md:aspect-auto md:h-[500px] overflow-hidden rounded-2xl shadow-2xl cursor-col-resize select-none"
      onMouseMove={(e) => e.buttons === 1 && handleMove(e)}
      onTouchMove={handleMove}
      onMouseDown={handleMove}
    >
      {/* Modified Image (Right/Background) */}
      <img 
        src={modified} 
        alt="Modified Room" 
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Original Image (Left/Overlay) */}
      <div 
        className="absolute inset-0 overflow-hidden"
        style={{ width: `${position}%` }}
      >
        <img 
          src={original} 
          alt="Original Room" 
          className="absolute inset-0 w-full h-full object-cover"
          style={{ width: `${100 / (position / 100)}%` }} // Fixed to avoid distortion
        />
        <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded-full text-xs font-medium backdrop-blur-sm">
          Original
        </div>
      </div>

      {/* Top Right Actions */}
      <div className="absolute top-4 right-4 flex items-center space-x-2 z-20">
        <button 
          onClick={handleDownload}
          className="bg-white/90 hover:bg-white text-slate-900 p-2 rounded-full shadow-lg backdrop-blur-sm transition-all active:scale-90 group flex items-center justify-center"
          title="Download Redesign"
        >
          <svg className="w-4 h-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
        </button>
        
        <button 
          onClick={handleShare}
          disabled={isSharing}
          className="bg-white/90 hover:bg-white text-slate-900 p-2 rounded-full shadow-lg backdrop-blur-sm transition-all active:scale-90 group flex items-center justify-center"
          title="Share Design"
        >
          {isSharing ? (
            <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <svg className="w-4 h-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
          )}
        </button>
        <div className="bg-white/90 text-slate-900 px-3 py-1.5 rounded-full text-xs font-bold backdrop-blur-sm shadow-sm">
          Ai Redesign
        </div>
      </div>

      {/* Slider Handle */}
      <div 
        className="absolute inset-y-0 w-1 bg-white shadow-xl cursor-col-resize z-10"
        style={{ left: `${position}%` }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center ring-4 ring-white/20">
          <div className="flex space-x-0.5">
            <div className="w-0.5 h-3 bg-slate-400 rounded-full"></div>
            <div className="w-0.5 h-3 bg-slate-400 rounded-full"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompareSlider;
