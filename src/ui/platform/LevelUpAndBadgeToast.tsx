import React from 'react';
import { Award, Sparkles, X } from 'lucide-react';
import { useFirebaseAuth } from '../../firebase/AuthContext';

export const LevelUpAndBadgeToast: React.FC = () => {
  const { celebrations, dismissCelebration } = useFirebaseAuth();
  if (celebrations.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[80] flex flex-col gap-2 w-[min(320px,calc(100vw-32px))] pointer-events-none">
      {celebrations.map((c) => (
        <div
          key={c.id}
          className="pointer-events-auto flex items-start gap-3 p-3.5 rounded-lg bg-[#140D26] border shadow-xl"
          style={{
            borderColor: `${c.accent}99`,
            boxShadow: `0 8px 30px ${c.accent}28`,
          }}
        >
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${c.accent}22`, border: `1px solid ${c.accent}77` }}
          >
            {c.kind === 'level_up' ? (
              <Sparkles className="w-4 h-4" style={{ color: c.accent }} />
            ) : (
              <Award className="w-4 h-4" style={{ color: c.accent }} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: c.accent }}>
              {c.kind === 'level_up' ? 'New Tier Reached' : 'Achievement Unlocked'}
            </div>
            <div className="text-sm font-bold text-white leading-snug">{c.title}</div>
            <div className="text-xs text-[#CFC4E8] mt-0.5">{c.detail}</div>
          </div>
          <button
            onClick={() => dismissCelebration(c.id)}
            aria-label="Dismiss notification"
            className="text-[#9E90BE] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
