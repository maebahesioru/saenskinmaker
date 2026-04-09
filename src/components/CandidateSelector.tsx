'use client';

import { useState, useRef, useMemo } from 'react';
import { RefinedPhoneme, PhonemeCandidate } from '@/types';

interface CandidateSelectorProps {
  phonemes: RefinedPhoneme[];
  audioBuffer: AudioBuffer;
  onSelectionChange: (phonemeText: string, candidateIndex: number) => void;
}

export function CandidateSelector({ phonemes, audioBuffer, onSelectionChange }: CandidateSelectorProps) {
  const [expandedPhoneme, setExpandedPhoneme] = useState<string | null>(null);
  const [playingCandidate, setPlayingCandidate] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  // 候補を持つ音素のみフィルタ
  const phonemesWithCandidates = phonemes.filter(p => p.candidates && p.candidates.length > 1);

  // 検索フィルタ
  const filteredPhonemes = useMemo(() => {
    if (!searchQuery.trim()) return phonemesWithCandidates;
    const query = searchQuery.trim().toLowerCase();
    return phonemesWithCandidates.filter(p => 
      p.text.includes(query) || 
      p.candidates?.some(c => c.word.toLowerCase().includes(query))
    );
  }, [phonemesWithCandidates, searchQuery]);

  const playCandidate = (candidate: PhonemeCandidate, phonemeText: string, index: number) => {
    // 既存の再生を停止
    if (sourceNodeRef.current) {
      sourceNodeRef.current.stop();
      sourceNodeRef.current = null;
    }

    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }

    const ctx = audioContextRef.current;
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;

    const startTime = candidate.refinedStartTime;
    const duration = candidate.refinedEndTime - candidate.refinedStartTime;

    source.connect(ctx.destination);
    source.start(0, startTime, duration);
    sourceNodeRef.current = source;

    const key = `${phonemeText}-${index}`;
    setPlayingCandidate(key);

    source.onended = () => {
      setPlayingCandidate(null);
    };
  };

  const stopPlayback = () => {
    if (sourceNodeRef.current) {
      sourceNodeRef.current.stop();
      sourceNodeRef.current = null;
    }
    setPlayingCandidate(null);
  };

  if (phonemesWithCandidates.length === 0) {
    return null;
  }

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <h3 className="text-lg font-medium mb-3">🔄 候補選択 ({phonemesWithCandidates.length}音素)</h3>
      
      {/* 検索ボックス */}
      <div className="mb-4">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="音素や単語で検索... (例: せ, セックス)"
          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none"
          aria-label="音素検索"
        />
        {searchQuery && (
          <div className="mt-2 text-sm text-gray-400">
            {filteredPhonemes.length}件ヒット
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="ml-2 text-blue-400 hover:text-blue-300"
            >
              クリア
            </button>
          </div>
        )}
      </div>
      
      <p className="text-xs text-gray-400 mb-4">
        発音がおかしい場合、別の候補に切り替えられます。各音素をクリックして展開し、再生ボタンで試聴してから選択してください。
      </p>
      
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {filteredPhonemes.map((phoneme) => {
          const isExpanded = expandedPhoneme === phoneme.text;
          const selectedIndex = phoneme.selectedCandidateIndex ?? 0;
          
          return (
            <div key={phoneme.text} className="border border-gray-700 rounded-lg overflow-hidden">
              {/* ヘッダー */}
              <button
                type="button"
                onClick={() => setExpandedPhoneme(isExpanded ? null : phoneme.text)}
                className="w-full px-4 py-2 flex items-center justify-between bg-gray-700 hover:bg-gray-600 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl font-bold text-blue-400">「{phoneme.text}」</span>
                  <span className="text-sm text-gray-400">
                    {phoneme.candidates?.length}候補
                  </span>
                  {selectedIndex > 0 && (
                    <span className="text-xs px-2 py-0.5 bg-yellow-500/20 text-yellow-400 rounded">
                      候補{selectedIndex + 1}を選択中
                    </span>
                  )}
                </div>
                <span className="text-gray-400">{isExpanded ? '▲' : '▼'}</span>
              </button>
              
              {/* 候補リスト */}
              {isExpanded && phoneme.candidates && (
                <div className="p-3 space-y-2 bg-gray-800">
                  {phoneme.candidates.map((candidate, index) => {
                    const isSelected = index === selectedIndex;
                    const isPlaying = playingCandidate === `${phoneme.text}-${index}`;
                    
                    return (
                      <div
                        key={`${phoneme.text}-candidate-${index}`}
                        className={`p-3 rounded-lg flex items-center gap-3 ${
                          isSelected
                            ? 'bg-blue-500/20 border border-blue-500'
                            : 'bg-gray-700 border border-gray-600'
                        }`}
                      >
                        {/* 選択ラジオ */}
                        <input
                          type="radio"
                          id={`candidate-${phoneme.text}-${index}`}
                          name={`candidate-${phoneme.text}`}
                          checked={isSelected}
                          onChange={() => onSelectionChange(phoneme.text, index)}
                          className="w-4 h-4 text-blue-500"
                          aria-label={`候補${index + 1}: ${candidate.word}`}
                        />
                        
                        {/* 候補情報 */}
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">「{candidate.word}」</span>
                            {candidate.isExactMatch && (
                              <span className="text-xs px-1.5 py-0.5 bg-green-500/20 text-green-400 rounded">
                                完全一致
                              </span>
                            )}
                            {candidate.isFallback && (
                              <span className="text-xs px-1.5 py-0.5 bg-orange-500/20 text-orange-400 rounded">
                                代用
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-gray-400 mt-1">
                            {candidate.refinedStartTime.toFixed(3)}s - {candidate.refinedEndTime.toFixed(3)}s
                            <span className="ml-2">({((candidate.refinedEndTime - candidate.refinedStartTime) * 1000).toFixed(0)}ms)</span>
                          </div>
                        </div>
                        
                        {/* 再生ボタン */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isPlaying) {
                              stopPlayback();
                            } else {
                              playCandidate(candidate, phoneme.text, index);
                            }
                          }}
                          className={`px-3 py-1.5 rounded text-sm ${
                            isPlaying
                              ? 'bg-red-500 hover:bg-red-600'
                              : 'bg-gray-600 hover:bg-gray-500'
                          }`}
                        >
                          {isPlaying ? '⏹' : '▶'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
