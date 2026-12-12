import React, { useEffect, useState } from 'react';
import { Trophy, X } from 'lucide-react';
import { jamApi, type ApiLeaderboardRow } from '../services/api';
import { formatRarityLabel } from '../characters/roster';

interface LeaderboardModalProps {
  open: boolean;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ open, onClose }) => {
  const [rows, setRows] = useState<ApiLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    jamApi
      .getLeaderboard()
      .then((data) => setRows(data))
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Global leaderboard"
    >
      <div className="w-full max-w-lg rounded-2xl bg-neutral-950 border-2 border-white text-white overflow-hidden flex flex-col max-h-[82dvh]">
        <div className="px-5 py-4 border-b border-white/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5" />
            <h2 className="font-display text-3xl font-extrabold tracking-tight">LEADERBOARD</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="min-h-[40px] min-w-[40px] rounded-lg border border-white/25 flex items-center justify-center hover:bg-white hover:text-black transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {loading ? (
            <p className="text-sm text-neutral-400 font-mono-num text-center py-8">Loading scores...</p>
          ) : rows.length === 0 ? (
            <p className="text-sm text-neutral-400 text-center py-8">
              No jams recorded yet. Be the first founder on the board!
            </p>
          ) : (
            <ul className="divide-y divide-white/10">
              {rows.map((row, idx) => (
                <li key={row.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-num text-sm font-bold text-neutral-400 w-6 shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-white truncate">{row.playerName}</p>
                      <p className="text-xs text-neutral-400 truncate">
                        Lvl {row.levelReached} · {row.founderReached} · {formatRarityLabel(row.cardRarity)}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-white shrink-0">
                    {row.totalScore.toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
