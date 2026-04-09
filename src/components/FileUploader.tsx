'use client';

import { useCallback } from 'react';

interface FileUploaderProps {
  onFileSelect: (file: File) => void;
  onVideoSelect?: (file: File) => void;
  disabled?: boolean;
}

export function FileUploader({ onFileSelect, onVideoSelect, disabled }: FileUploaderProps) {
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) {
        if (isVideoFile(file) && onVideoSelect) {
          onVideoSelect(file);
        } else if (isAudioFile(file)) {
          onFileSelect(file);
        }
      }
    },
    [onFileSelect, onVideoSelect]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        if (isVideoFile(file) && onVideoSelect) {
          onVideoSelect(file);
        } else if (isAudioFile(file)) {
          onFileSelect(file);
        }
      }
    },
    [onFileSelect, onVideoSelect]
  );

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      className={`
        border-2 border-dashed rounded-xl p-8 text-center transition-colors
        ${disabled 
          ? 'border-gray-600 bg-gray-800/50 cursor-not-allowed' 
          : 'border-blue-500 hover:border-blue-400 hover:bg-blue-500/10 cursor-pointer'
        }
      `}
    >
      <input
        type="file"
        accept="audio/*,video/*,.wav,.mp3,.m4a,.mp4,.webm,.mov"
        onChange={handleChange}
        disabled={disabled}
        className="hidden"
        id="audio-upload"
      />
      <label
        htmlFor="audio-upload"
        className={`block ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <div className="text-4xl mb-4">🎤</div>
        <p className="text-lg font-medium text-gray-200">
          音声/動画ファイルをドラッグ＆ドロップ
        </p>
        <p className="text-sm text-gray-400 mt-2">
          または クリックしてファイルを選択
        </p>
        <p className="text-xs text-gray-500 mt-4">
          対応形式: WAV, MP3, M4A, MP4, WebM, MOV
        </p>
      </label>
    </div>
  );
}

function isAudioFile(file: File): boolean {
  return file.type.startsWith('audio/') || 
    /\.(wav|mp3|m4a|ogg|flac)$/i.test(file.name);
}

function isVideoFile(file: File): boolean {
  return file.type.startsWith('video/') || 
    /\.(mp4|webm|mov|avi|mkv)$/i.test(file.name);
}
