'use client';

import type { RefinedPhoneme } from '@/types';

interface ResultsTableProps {
  phonemes: RefinedPhoneme[];
}

export function ResultsTable({ phonemes }: ResultsTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-700">
            <th className="text-left py-3 px-4 text-gray-400">#</th>
            <th className="text-left py-3 px-4 text-gray-400">文字</th>
            <th className="text-left py-3 px-4 text-gray-400">AI検出</th>
            <th className="text-left py-3 px-4 text-gray-400">補正後</th>
            <th className="text-left py-3 px-4 text-gray-400">長さ</th>
          </tr>
        </thead>
        <tbody>
          {phonemes.map((phoneme, index) => (
            <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/50">
              <td className="py-2 px-4 text-gray-500">{index + 1}</td>
              <td className="py-2 px-4 text-xl">{phoneme.text}</td>
              <td className="py-2 px-4 text-gray-400">
                {phoneme.startTime.toFixed(3)}s - {phoneme.endTime.toFixed(3)}s
              </td>
              <td className="py-2 px-4 text-green-400">
                {phoneme.refinedStartTime.toFixed(3)}s - {phoneme.refinedEndTime.toFixed(3)}s
              </td>
              <td className="py-2 px-4 text-blue-400">
                {((phoneme.refinedEndTime - phoneme.refinedStartTime) * 1000).toFixed(0)}ms
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
