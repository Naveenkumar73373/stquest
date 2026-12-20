import React from 'react';
import { ShoppingBag, Terminal, X } from 'lucide-react';
import { NpcDefinition, SaveState } from '../../game/core/types';
import { getMissionById } from '../../data/missions';
import { getMissionStage } from '../../game/missions/missionState';

interface NpcDialogueModalProps {
  npc: NpcDefinition;
  save: SaveState;
  onClose: () => void;
  onAcceptMission: (missionId: string) => void;
  onBuyOffer: (resourceId: string, costScrap: number, amount: number, label: string) => void;
}

export const NpcDialogueModal: React.FC<NpcDialogueModalProps> = ({
  npc,
  save,
  onClose,
  onAcceptMission,
  onBuyOffer,
}) => {
  const scrap = save.inventory['res-scrap'] ?? 0;

  return (
    <div className="fixed inset-x-0 bottom-36 lg:bottom-24 z-40 flex justify-center px-2.5 sm:px-4 pointer-events-auto">
      <div className="w-full max-w-2xl bg-[#080F20]/96 border border-[#A78ADB]/50 rounded-lg overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#1B1028] border-b border-[#A78ADB]/20">
          <div>
            <div className="text-xs text-[#A78ADB]">{npc.role}</div>
            <h3
              className="text-lg font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {npc.name}
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialogue"
            className="p-1.5 text-[#C8BCE4] hover:text-white rounded hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-sm text-[#EAE4F8]">
          <p className="font-medium text-white">“{npc.greeting}”</p>
          {npc.lines.map((l, i) => (
            <p key={i} className="text-[#D2C7EC] text-[13px] leading-relaxed">
              {l}
            </p>
          ))}

          {npc.isShop && npc.shopOffers && (
            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#F3D299]">
                  <ShoppingBag className="w-3.5 h-3.5" /> Supply Exchange
                </span>
                <span className="text-[#C8BCE4] tnum">Your Scrap: {scrap}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {npc.shopOffers.map((offer, idx) => {
                  const canAfford = scrap >= offer.costScrap;
                  return (
                    <button
                      key={idx}
                      disabled={!canAfford}
                      onClick={() =>
                        onBuyOffer(offer.resourceId, offer.costScrap, offer.amount, offer.label)
                      }
                      className={`p-2.5 rounded border text-left text-xs transition-colors ${
                        canAfford
                          ? 'bg-[#1B1028] border-[#A78ADB]/35 hover:border-[#F3D299] cursor-pointer text-white'
                          : 'bg-[#100C1C] border-transparent text-[#7D709E] cursor-not-allowed'
                      }`}
                    >
                      <div className="font-semibold">{offer.label}</div>
                      <div className="text-[11px] text-[#F3D299] mt-0.5 tnum">
                        {offer.costScrap} Scrap
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs text-[#D2C7EC] bg-[#1B1028] hover:bg-[#2a1940] rounded-md cursor-pointer"
            >
              Close
            </button>
            {(() => {
              const linked = getMissionById(npc.missionId);
              if (!linked || getMissionStage(linked, save) === 'locked') return null;
              return (
                <button
                  onClick={() => onAcceptMission(linked.id)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#7842B5] hover:bg-[#8c56c8] rounded-md cursor-pointer"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  Open Mission Terminal
                </button>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
};
