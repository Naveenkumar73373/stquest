import React from 'react';
import { ArrowRight, X } from 'lucide-react';
import { RegionId, SaveState } from '../../game/core/types';
import { REGION_ORDER, REGIONS } from '../../data/regions';
import { getMissionsByRegion } from '../../data/missions';
import { getRegionCompletion } from '../../game/save/saveSystem';

interface RegionSelectModalProps {
  save: SaveState;
  onSelectRegion: (regionId: RegionId) => void;
  onClose: () => void;
}

export const RegionSelectModal: React.FC<RegionSelectModalProps> = ({
  save,
  onSelectRegion,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F20]/88 p-2 sm:p-6">
      <div className="w-full max-w-5xl max-h-[92dvh] flex flex-col bg-[#120D22] border border-[#7842B5]/45 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-7 py-3.5 sm:py-5 border-b border-[#A78ADB]/15">
          <div>
            <h2
              className="text-2xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Choose Your Destination
            </h2>
            <p className="text-sm text-[#BFB2DC] mt-1">
              Enter any language region directly — progress is saved independently across the entire continent.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close region selection"
            className="p-2 text-[#C8BCE4] hover:text-white rounded-md hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-7 overflow-y-auto game-scroll grid grid-cols-1 md:grid-cols-2 gap-4">
          {REGION_ORDER.map((rid) => {
            const reg = REGIONS[rid];
            const total = getMissionsByRegion(rid).length;
            const prog = getRegionCompletion(save, reg.language, total);
            const isOrigin = rid === 'origin';

            return (
              <div
                key={rid}
                className={`flex flex-col justify-between p-5 rounded-md border transition-colors ${
                  isOrigin
                    ? 'md:col-span-2 bg-[#231227] border-[#F3D299]/35'
                    : 'bg-[#1B1028] border-[#A78ADB]/20 hover:border-[#A78ADB]/55'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-4 mb-2">
                    <span className="text-xs font-medium text-[#A78ADB]">
                      {reg.languageLabel}
                    </span>
                    <span className="text-xs text-[#C7BBE3] tnum">
                      {prog.done}/{prog.total} restored ({prog.pct}%)
                    </span>
                  </div>
                  <h3
                    className="text-xl font-bold text-white mb-1.5"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {reg.name}
                  </h3>
                  <p className="text-sm text-[#D1C6EA] leading-relaxed mb-4">
                    {reg.storyHook}
                  </p>
                </div>

                <div>
                  <div className="h-1.5 w-full bg-[#080F20] rounded-full overflow-hidden mb-4">
                    <div
                      className="h-full bg-[#7842B5] transition-all"
                      style={{ width: `${Math.max(4, prog.pct)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-[#A89CC6]">
                      Entry: {reg.bridgeToOrigin.name}
                    </span>
                    <button
                      onClick={() => onSelectRegion(rid)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#54218A] hover:bg-[#7842B5] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Enter Region
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
