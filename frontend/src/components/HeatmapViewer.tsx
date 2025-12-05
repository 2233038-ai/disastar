import { useState } from 'react'

interface Props {
  heatmapBase64: string;
  originalImage: string | null;
}

export default function HeatmapViewer({ heatmapBase64, originalImage }: Props) {
  const [opacity, setOpacity] = useState(50);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative w-full aspect-video bg-slate-900 rounded-lg overflow-hidden flex items-center justify-center border border-slate-700">
        {originalImage ? (
          <div className="relative w-full h-full">
            {/* Original Image */}
            <img 
              src={originalImage} 
              alt="Original" 
              className="absolute inset-0 w-full h-full object-contain"
            />
            
            {/* Heatmap Overlay */}
            {/* Note: Heatmap from backend is RGB (JET colormap). 
                To overlay effectively, we might want 'screen' or 'multiply' or just normal with opacity.
                'multiply' works well if heatmap is white-background, but JET is colorful.
                Normal blending with opacity is usually safest for general heatmaps.
            */}
            <img 
              src={heatmapBase64} 
              alt="Heatmap" 
              className="absolute inset-0 w-full h-full object-contain transition-opacity duration-200"
              style={{ opacity: opacity / 100 }}
            />
          </div>
        ) : (
          <div className="text-slate-500">Image not available</div>
        )}
      </div>
      
      <div className="flex items-center gap-4 px-4">
        <span className="text-sm text-slate-400 whitespace-nowrap">Overlay Opacity</span>
        <input 
          type="range" 
          min="0" 
          max="100" 
          value={opacity} 
          onChange={(e) => setOpacity(Number(e.target.value))}
          className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
        />
        <span className="text-sm text-slate-400 w-8 text-right">{opacity}%</span>
      </div>
    </div>
  )
}
