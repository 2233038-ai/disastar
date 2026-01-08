import { AnalysisResponse } from '../App'
import { Info, RefreshCw } from 'lucide-react'

interface Props {
  result: AnalysisResponse;
  originalImage: string | null;
  postText?: string;
  onReset: () => void;
}

export default function AnalysisResult({ result, originalImage, postText, onReset }: Props) {
  
  return (
    <div className="flex flex-col h-full w-full">
      
      {/* AI Score Badge - Floating or Fixed at top of dashboard content area */}
      <div className="flex-none flex justify-center py-4 bg-[#f8f9fa] z-10">
        <div className="bg-[#cc4444] text-white px-12 py-3 rounded-full shadow-lg transform hover:scale-105 transition-transform cursor-default">
            <h2 className="text-2xl font-bold tracking-widest whitespace-nowrap">
                AI度 {result.suspicious_score}%！
            </h2>
        </div>
      </div>

      {/* Split Content Area */}
      <div className="flex-1 flex overflow-hidden max-w-[1920px] mx-auto w-full">
        
        {/* LEFT COLUMN: Image & Input Info (Scrollable) */}
        <div className="w-5/12 h-full overflow-y-auto px-6 pb-20 border-r border-slate-200 custom-scrollbar">
            <div className="flex flex-col gap-6">
                
                {/* Image Card */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-500 mb-4 px-1">解析対象画像</h3>
                    <div className="w-full h-[400px] bg-slate-50 rounded-xl overflow-hidden flex items-center justify-center relative group">
                        {originalImage ? (
                            <img 
                                src={originalImage} 
                                alt="Uploaded" 
                                className="w-full h-full object-contain object-center block"
                            />
                        ) : (
                            <span className="text-slate-400">No Image</span>
                        )}
                        <div className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                            Original
                        </div>
                    </div>
                </div>

                {/* Supplementary Info Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
                        <Info size={18} className="text-slate-400" />
                        <h3 className="text-base font-bold text-slate-600">補足情報</h3>
                    </div>
                    <p className="text-slate-800 text-base leading-relaxed whitespace-pre-wrap">
                        {postText || "（入力なし）"}
                    </p>
                </div>

            </div>
        </div>

        {/* RIGHT COLUMN: Analysis Details (Scrollable) */}
        <div className="w-7/12 h-full overflow-y-auto px-10 pb-20 custom-scrollbar relative">
            <div className="flex flex-col gap-8">

                {/* Main Analysis Result Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm border-l-8 border-l-[#3b8a9e] mt-2">
                    <h3 className="text-2xl font-bold text-slate-700 mb-6 flex items-center gap-2">
                        解析結果サマリー
                    </h3>
                    <p className="text-slate-800 text-xl leading-loose font-medium">
                        {result.summary_comment}
                    </p>
                </div>

                {/* Consistency Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
                    <h3 className="text-xl font-bold text-slate-700 mb-6 border-b border-slate-100 pb-3">
                        入力内容との整合性 (Consistency)
                    </h3>
                    {result.explain.consistency_score !== undefined && result.explain.consistency_score !== null ? (
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center gap-4">
                                <span className="text-5xl font-bold text-slate-800">{result.explain.consistency_score}</span>
                                <span className="text-slate-500 text-lg font-medium pt-4">/ 100点</span>
                                <div className="h-4 flex-1 bg-gray-100 rounded-full overflow-hidden ml-6 max-w-[300px]">
                                    <div 
                                        className={`h-full rounded-full ${result.explain.consistency_score < 50 ? 'bg-red-500' : 'bg-blue-500'}`} 
                                        style={{width: `${result.explain.consistency_score}%`}}
                                    ></div>
                                </div>
                            </div>
                            <p className="text-slate-700 leading-relaxed bg-slate-50 p-6 rounded-xl text-base mt-2">
                                {result.explain.consistency_reason}
                            </p>
                        </div>
                    ) : (
                         <div className="text-slate-400 flex items-center gap-2 text-lg">
                            <Info size={24} />
                            テキスト情報がないため判定できません
                        </div>
                    )}
                </div>

                {/* Detailed Objects - Always Expanded */}
                <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
                    <h3 className="text-lg font-bold text-slate-500 mb-4 flex items-center justify-between">
                        <span>検出された要素（詳細）</span>
                    </h3>
                    <div className="mt-2 text-base text-slate-600 flex flex-wrap gap-3">
                        {result.explain.detected_objects?.map((obj, i) => (
                            <span key={i} className="bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg shadow-sm">{obj}</span>
                        ))}
                    </div>
                </div>
            
                {/* Reset Button Area */}
                <div className="pt-8 flex justify-end pb-12">
                    <button 
                        onClick={onReset} 
                        className="bg-[#3b8a9e] text-white px-10 py-4 rounded-full font-bold text-lg shadow-lg hover:bg-[#327a8b] hover:shadow-xl transition-all active:scale-95 flex items-center gap-3"
                    >
                        <RefreshCw size={24} />
                        もう一度解析する
                    </button>
                </div>

            </div>
        </div>
      </div>
    </div>
  )
}
