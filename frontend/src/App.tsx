import { useState } from 'react'
import UploadForm from './components/UploadForm'
import AnalysisResult from './components/AnalysisResult'
import { AlertTriangle } from 'lucide-react'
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
  explain: any;
}

function App() {
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  return (
    <div className="min-h-screen w-full flex flex-col items-center py-10 px-4">
      <header className="mb-8 text-center">
        <div className="flex items-center justify-center gap-3 mb-2">
          <AlertTriangle className="text-red-500" size={36} />
          <h1 className="text-4xl font-bold tracking-tight text-white m-0">Disaster Verify</h1>
        </div>
        <p className="text-slate-400 text-lg">AI支援型 災害画像真偽検証</p>
      </header>

      <div className="w-full max-w-3xl mb-8 p-4 bg-yellow-900/20 border border-yellow-700/50 rounded-lg text-yellow-200 text-sm flex gap-3 items-start">
        <span className="text-xl">⚠️</span>
        <div>
          <strong>注意:</strong> このツールは画像の真偽を断定するものではありません。人間の判断を支援するために、不自然な点（加工の痕跡や文脈の不一致など）を可視化・提示します。
        </div>
      </div>

      <main className="w-full max-w-3xl">
        {!result ? (
          <UploadForm 
            onAnalyzeStart={(url) => {
              setLoading(true);
              setPreviewUrl(url);
            }} 
            onAnalyzeComplete={(data) => {
              setResult(data);
              setLoading(false);
            }} 
            loading={loading} 
          />
        ) : (
          <AnalysisResult result={result} originalImage={previewUrl} onReset={() => { setResult(null); setPreviewUrl(null); }} />
        )}
      </main>
    </div>
  )
}

export default App
