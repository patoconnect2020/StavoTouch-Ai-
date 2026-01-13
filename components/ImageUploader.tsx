
import React from 'react';

interface ImageUploaderProps {
  onUpload: (imageBase64: string) => void;
  isLoading: boolean;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ onUpload, isLoading }) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpload(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-12 bg-white transition-all duration-500 ${isLoading ? 'border-indigo-600 bg-indigo-50/30' : 'border-slate-300 hover:border-indigo-400 group'}`}>
      <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-6 transition-all duration-500 ${isLoading ? 'bg-indigo-600 scale-110 shadow-xl shadow-indigo-200' : 'bg-slate-50 group-hover:bg-indigo-50'}`}>
        {isLoading ? (
          <svg className="w-10 h-10 text-white animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        ) : (
          <svg className="w-10 h-10 text-slate-400 group-hover:text-indigo-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        )}
      </div>
      
      <h2 className="text-xl font-bold text-slate-800 mb-2">
        {isLoading ? 'Analyzing Room...' : 'Upload your room photo'}
      </h2>
      <p className="text-slate-500 mb-8 text-center max-w-xs">
        {isLoading ? 'We are preparing your workspace with architectural AI.' : 'Capture your space as it is now and watch us transform it.'}
      </p>
      
      <label className={`relative cursor-pointer bg-indigo-600 text-white px-8 py-3 rounded-full font-bold shadow-lg hover:bg-indigo-700 transition-all overflow-hidden ${isLoading ? 'opacity-50 cursor-not-allowed' : 'active:scale-95'}`}>
        <span className="relative z-10">{isLoading ? 'Initializing...' : 'Choose Photo'}</span>
        {isLoading && <div className="absolute inset-0 bg-indigo-700 shimmer"></div>}
        <input 
          type="file" 
          accept="image/*" 
          className="hidden" 
          onChange={handleFileChange}
          disabled={isLoading}
        />
      </label>
      
      {!isLoading && (
        <div className="mt-4 text-center">
          <p className="text-xs text-slate-400">JPG, PNG or HEIC. Max 10MB.</p>
          <p className="text-[10px] text-indigo-400 font-medium mt-1">Recommended resolution: 1920x1080 for best results.</p>
        </div>
      )}
    </div>
  );
};

export default ImageUploader;
