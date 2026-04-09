'use client';

interface ProgressBarProps {
  progress: number;
  message: string;
}

export function ProgressBar({ progress, message }: ProgressBarProps) {
  // メッセージから絵文字を抽出
  const emoji = message.match(/^[^\w\s]/)?.[0] || '⏳';
  const text = message.replace(/^[^\w\s]\s*/, '');

  return (
    <div className="w-full space-y-3">
      <div className="flex items-center gap-3">
        <span className="text-2xl animate-pulse">{emoji}</span>
        <div className="flex-1">
          <div className="flex justify-between text-sm mb-1">
            <span className="text-gray-200 font-medium">{text}</span>
            <span className="text-blue-400 font-mono">{progress}%</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 h-full rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
      
      {/* ダウンロードサイズの目安 */}
      {progress < 100 && progress > 0 && (
        <p className="text-xs text-gray-500 text-center">
          初回はモデルをダウンロードします（ブラウザにキャッシュされます）
        </p>
      )}
    </div>
  );
}
