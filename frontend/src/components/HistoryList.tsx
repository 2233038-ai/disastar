import { HistoryItem } from '../App'
import { Clock, AlertTriangle, CheckCircle } from 'lucide-react'

interface Props {
  history: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
}

export default function HistoryList({ history, onSelect }: Props) {
  return (
    <div className="card fade-in mt-8 w-full bg-white border-slate-200 shadow-md">
      <div className="text-left mb-4 px-2 pt-2">
        <h3 className="font-bold text-slate-700 text-lg flex items-center gap-2 border-b-2 border-slate-100 pb-2">
           履歴
        </h3>
      </div>
      
      <div className="flex flex-col gap-3 min-h-[100px]">
        {history.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">
                履歴はありません
            </div>
        ) : (
            history.map((item) => {
                const isSuspicious = item.result.suspicious_score > 50;
                return (
                    <div 
                        key={item.id}
                        onClick={() => onSelect(item)}
                        className="flex items-center gap-4 p-3 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors group border-b border-slate-100 last:border-0"
                    >
                        <div className="w-16 h-12 bg-slate-100 rounded overflow-hidden flex-shrink-0 relative border border-slate-200">
                            {item.thumbnail ? (
                                <img src={item.thumbnail} alt="thumb" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">No Img</div>
                            )}
                        </div>
                        
                        <div className="flex-1 text-left">
                            <div className="text-xs text-slate-500 mb-0.5">
                                {new Date(item.timestamp).toLocaleString()}
                            </div>
                            <div className="text-sm text-slate-700 line-clamp-1 font-medium">
                                {item.result.summary_comment.split("。")[0]}
                            </div>
                        </div>

                        <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${isSuspicious ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-green-50 text-green-600 border border-green-100'}`}>
                            {isSuspicious ? <AlertTriangle size={14} /> : <CheckCircle size={14} />}
                            {item.result.suspicious_score}%
                        </div>
                    </div>
                );
            })
        )}
      </div>
    </div>
  )
}
