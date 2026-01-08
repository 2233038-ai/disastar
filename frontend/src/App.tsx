import { useState } from 'react'
import UploadForm from './components/UploadForm'
import AnalysisResult from './components/AnalysisResult'
import { Camera } from 'lucide-react'
import './index.css'

export interface AnalysisResponse {
  id: string;
  suspicious_score: number;
  summary_comment: string;
  points: {
    code: string;
    label: string;
    confidence: number;
    examples?: string[];
  }[];
  heatmap_base64: string;
  meta: any;
  explain: {
    caption: string;
    detected_objects: string[];
    forensic_metrics: {
      laplacian_var: number;
      hf_energy: number;
    };
    clip_similarity: number | null;
    consistency_score?: number | null;
    consistency_reason?: string | null;
    technical_details: string;
  };
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  thumbnail: string; // Base64 resized image
  result: AnalysisResponse;
}

function App() {
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [currentPostText, setCurrentPostText] = useState("");
  
  // Initialize history from localStorage safely
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
        const saved = localStorage.getItem('disaster_history');
        return saved ? JSON.parse(saved) : [];
    } catch (e) {
        console.error("Failed to load history", e);
        return [];
    }
  });

  const addToHistory = (analysisResult: AnalysisResponse, originalImageUrl: string) => {
    // Create a thumbnail to save space in localStorage
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 100; // Small thumbnail
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        try {
            const thumbnail = canvas.toDataURL('image/jpeg', 0.7);
            const newItem: HistoryItem = {
                id: analysisResult.id,
                timestamp: Date.now(),
                thumbnail: thumbnail,
                result: analysisResult
            };
            
            setHistory(prev => {
                const newHistory = [newItem, ...prev].slice(0, 5); // Keep last 5
                try {
                    localStorage.setItem('disaster_history', JSON.stringify(newHistory));
                } catch (err) {
                    console.error("LocalStorage full?", err);
                }
                return newHistory;
            });
        } catch (e) {
            console.error("Thumbnail generation specific error", e);
        }
    };
    img.src = originalImageUrl;
  };

  // Dashboard Layout (Result Mode)
  if (result) {
    return (
      <div className="h-screen w-full flex flex-col bg-[#f8f9fa] overflow-hidden">
        {/* Fixed Header */}
        <header className="flex-none bg-[#cc4444] text-white py-3 shadow-md z-50">
          <div className="flex items-center justify-center gap-3">
             <div className="border-2 border-white rounded-lg p-1 flex items-center justify-center">
                 <Camera size={24} />
             </div>
             <h1 className="text-xl font-bold tracking-wider m-0">災害フォト判定</h1>
          </div>
        </header>

        {/* Main Content Area - Full Width & Height */}
        <main className="flex-1 w-full overflow-hidden">
          <AnalysisResult 
            result={result} 
            originalImage={previewUrl} 
            postText={currentPostText}
            onReset={() => { setResult(null); setPreviewUrl(null); setCurrentPostText(""); }} 
          />
        </main>
      </div>
    );
  }

  // Upload Layout (Default)
  return (
    <div className="min-h-screen w-full flex flex-col items-center pb-10 bg-white">
      <header className="sticky top-0 z-50 w-full bg-[#cc4444] text-white py-5 mb-8 shadow-md">
        <div className="flex items-center justify-center gap-4">
          <div className="border-2 border-white rounded-lg p-1 flex items-center justify-center">
              <Camera size={28} />
          </div>
          <h1 className="text-2xl font-bold tracking-wider m-0">災害フォト判定</h1>
        </div>
      </header>

      <main className="w-full max-w-4xl px-4">
          <UploadForm 
            onAnalyzeStart={(url) => {
              setLoading(true);
              setPreviewUrl(url);
            }} 
            onAnalyzeComplete={(data, imageUrl, text) => {
              setResult(data);
              setLoading(false);
              setCurrentPostText(text);
              if (imageUrl) {
                 addToHistory(data, imageUrl);
              }
            }} 
            loading={loading} 
            history={history}
            onSelectHistory={(item) => {
                setResult(item.result);
                setPreviewUrl(item.thumbnail); 
                setCurrentPostText(""); 
            }}
          />
      </main>
    </div>
  )
}

export default App
