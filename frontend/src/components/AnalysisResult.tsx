import { AnalysisResponse } from '../App'
import HeatmapViewer from './HeatmapViewer'
import { AlertCircle, CheckCircle, Info, RefreshCw } from 'lucide-react'

interface Props {
  result: AnalysisResponse;
  originalImage: string | null;
  onReset: () => void;
}

export default function AnalysisResult({ result, originalImage, onReset }: Props) {
  const scoreColor = result.suspicious_score > 60 ? 'text-red-500' : result.suspicious_score > 30 ? 'text-yellow-500' : 'text-green-500';
  const scoreBorder = result.suspicious_score > 60 ? 'border-red-500' : result.suspicious_score > 30 ? 'border-yellow-500' : 'border-green-500';

  return (
    <div className="flex flex-col gap-6 fade-in">
      {/* Header Card */}
      <div className="card flex flex-col md:flex-row items-center gap-8">
        <div className={`relative w-32 h-32 flex items-center justify-center rounded-full border-4 ${scoreBorder} bg-slate-900 shadow-xl shrink-0`}>
          <div className="text-center">
            <div className={`text-3xl font-bold ${scoreColor}`}>{result.suspicious_score}</div>
            <div className="text-xs text-slate-400 uppercase tracking-wider">疑い度</div>
          </div>
        </div>
        
        <div className="flex-1 text-left w-full">
          <h2 className="text-2xl font-bold mb-2">解析サマリー</h2>
          <p className="text-lg text-slate-300 mb-4">{result.summary_comment}</p>
          
          <div className="flex flex-wrap gap-2">
            {result.points.length === 0 && (
              <div className="flex items-center gap-2 text-green-400 bg-green-900/20 px-3 py-1 rounded-full text-sm border border-green-700/30">
                <CheckCircle size={16} /> 重大な異常は検出されませんでした
              </div>
            )}
            {result.points.map((p, i) => (
              <div key={i} className="flex items-center gap-2 text-yellow-200 bg-yellow-900/30 px-3 py-1 rounded-full text-sm border border-yellow-700/30">
                <AlertCircle size={16} /> {p.label} ({Math.round(p.confidence * 100)}%)
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Heatmap Section */}
      <div className="card">
        <h3 className="text-xl mb-4 text-left font-semibold">フォレンジック・ヒートマップ</h3>
        <p className="text-sm text-slate-400 text-left mb-4">
          高周波ノイズや編集痕跡の可能性を可視化しています。
          赤や暖色のエリアは、不整合やノイズレベルが高いことを示唆しています。
        </p>
        <HeatmapViewer heatmapBase64={result.heatmap_base64} originalImage={originalImage} />
      </div>

      {/* Details Section */}
      <div className="card text-left">
        <h3 className="text-xl mb-4 flex items-center gap-2 font-semibold">
          <Info size={20} /> 詳細メトリクス
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-800">
            <div className="text-sm text-slate-400 mb-1 flex items-center gap-2">
              <Info size={14} /> 画像内容の解析 (Gemini AI)
            </div>
            <div className="text-slate-200">{result.explain.caption || "利用不可"}</div>
          </div>
          
          <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-800">
            <div className="text-sm text-slate-400 mb-1">検出オブジェクト (Google Vision)</div>
            <div className="flex flex-wrap gap-2 mt-1">
              {result.explain.detected_objects && result.explain.detected_objects.length > 0 ? (
                result.explain.detected_objects.map((obj: string, i: number) => (
                  <span key={i} className="bg-slate-800 px-2 py-1 rounded text-xs text-slate-300 border border-slate-700">{obj}</span>
                ))
              ) : (
                <span className="text-slate-500 text-sm">検出なし</span>
              )}
            </div>
          </div>
          
          <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-800">
            <div className="text-sm text-slate-400 mb-1">フォレンジック指標</div>
            <div className="text-sm text-slate-300 font-mono">
              Laplacian Var: {result.explain.forensic_metrics?.laplacian_var?.toFixed(2) ?? "N/A"}<br/>
              HF Energy: {result.explain.forensic_metrics?.hf_energy?.toFixed(4) ?? "N/A"}
            </div>
          </div>

          <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-800">
            <div className="text-sm text-slate-400 mb-1">文脈整合性 (CLIP)</div>
            <div className="text-sm text-slate-300">
              {result.explain.clip_similarity !== null 
                ? `類似度スコア: ${(result.explain.clip_similarity * 100).toFixed(1)}%`
                : "N/A (テキストなし)"}
            </div>
          </div>
        </div>
      </div>

      <button onClick={onReset} className="btn-primary self-center flex items-center gap-2 py-3 px-8 rounded-full mt-4 shadow-lg hover:shadow-blue-500/20">
        <RefreshCw size={18} /> 別の画像を解析する
      </button>
    </div>
  )
}
