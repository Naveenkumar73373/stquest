import React from 'react';
import {
  Award,
  Check,
  Heart,
  Shield,
  X,
} from 'lucide-react';
import { EquipmentCategory, SaveState } from '../../game/core/types';
import { EQUIPMENT_ITEMS, RESOURCE_ITEMS } from '../../data/equipment';
import { MISSIONS } from '../../data/missions';

interface InventoryModalProps {
  save: SaveState;
  onClose: () => void;
  onEquipItem: (itemId: string) => void;
  onUseMedkit: () => void;
}

const CATEGORIES: Array<{ id: EquipmentCategory; label: string }> = [
  { id: 'scanner', label: 'Scanner' },
  { id: 'drone', label: 'Drone' },
  { id: 'vehicle', label: 'Vehicle' },
  { id: 'tools', label: 'Survival Tools' },
  { id: 'protection', label: 'Protective Gear' },
  { id: 'defense', label: 'Defensive Gear' },
];

export const InventoryModal: React.FC<InventoryModalProps> = ({
  save,
  onClose,
  onEquipItem,
  onUseMedkit,
}) => {
  const medCount = save.inventory['res-medkit'] ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F20]/86 p-2 sm:p-6">
      <div className="w-full max-w-5xl max-h-[92dvh] flex flex-col bg-[#110C20] border border-[#7842B5]/50 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-[#1B1028] border-b border-[#A78ADB]/20">
          <h2
            className="text-xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Character Equipment & Inventory
          </h2>
          <button
            onClick={onClose}
            aria-label="Close inventory"
            className="p-2 text-[#C8BCE4] hover:text-white rounded hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto game-scroll grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Character Identity Column */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="relative rounded-md overflow-hidden border border-[#A78ADB]/30 bg-[#080F20] aspect-[3/4] max-h-[340px]">
              {/* Supplied character showcase sheet matching the sculpted in-world 3D rig */}
              <img
                src="/assets/aistudio/Game-Ready_Character_Showcase_Sheet_d2c5e0c1.png"
                alt="Explorer character showcase reference sheet"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-left-top"
              />
              <div
                className="absolute inset-x-0 bottom-0 p-3.5"
                style={{
                  background:
                    'linear-gradient(to top, rgba(8,15,32,0.94), transparent)',
                }}
              >
                <div
                  className="text-base font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Explorer
                </div>
                <div className="text-xs text-[#C8BCE4] tnum">
                  Level {save.player.level} · {save.player.xp} XP
                </div>
                <div className="text-[10px] text-[#9E91C2] mt-1 leading-tight">
                  Reference sheet · In-world sculpted procedural 3D rig
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs tnum">
              <div className="p-3 rounded-md bg-[#1B1028] border border-[#A78ADB]/20">
                <div className="text-[#A78ADB] mb-0.5">Health</div>
                <div className="text-lg font-bold text-white">
                  {Math.round(save.player.health)}/{save.player.maxHealth}
                </div>
              </div>
              <div className="p-3 rounded-md bg-[#1B1028] border border-[#A78ADB]/20">
                <div className="text-[#A78ADB] mb-0.5">Missions</div>
                <div className="text-lg font-bold text-white">
                  {save.completedMissionIds.length}/{MISSIONS.length}
                </div>
              </div>
            </div>

            {/* Salvage Resources */}
            <div className="p-4 rounded-md bg-[#1B1028] border border-[#A78ADB]/20 space-y-2.5">
              <div className="text-xs font-semibold text-[#A78ADB]">Salvaged Supplies</div>
              {RESOURCE_ITEMS.map((res) => {
                const qty = save.inventory[res.id] ?? 0;
                return (
                  <div
                    key={res.id}
                    className="flex items-center justify-between text-xs border-b border-white/5 pb-1.5 last:border-0 last:pb-0"
                  >
                    <span className="text-[#E3DCF5]">{res.name}</span>
                    <span className="font-mono text-[#F3D299] tnum">x{qty}</span>
                  </div>
                );
              })}

              <button
                disabled={medCount <= 0}
                onClick={onUseMedkit}
                className={`mt-2 w-full inline-flex items-center justify-center gap-2 py-2 rounded-md text-xs font-semibold transition-colors ${
                  medCount > 0
                    ? 'bg-[#7842B5] hover:bg-[#8c56c8] text-white cursor-pointer'
                    : 'bg-[#261D3A] text-[#7D709E] cursor-not-allowed'
                }`}
              >
                <Heart className="w-3.5 h-3.5" />
                Use Field Medkit (+40 HP)
              </button>
            </div>
          </div>

          {/* 6 Equipment Categories */}
          <div className="lg:col-span-8 space-y-4">
            <div className="text-xs font-semibold text-[#A78ADB]">
              Equipment Categories (Unlocked gear carries across all regions)
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {CATEGORIES.map((cat) => {
                const items = EQUIPMENT_ITEMS.filter((e) => e.category === cat.id);
                const equippedId = save.equippedByCategory[cat.id];
                return (
                  <div
                    key={cat.id}
                    className="p-4 rounded-md bg-[#1B1028] border border-[#A78ADB]/20 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-white">{cat.label}</span>
                      <Shield className="w-3.5 h-3.5 text-[#A78ADB]" />
                    </div>
                    {items.map((item) => {
                      const unlocked = save.unlockedEquipmentIds.includes(item.id);
                      const isEq = equippedId === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`p-2.5 rounded border text-xs ${
                            isEq
                              ? 'bg-[#2B1B45] border-[#A78ADB]'
                              : unlocked
                              ? 'bg-[#120D22] border-white/10'
                              : 'bg-[#0C0916] border-transparent opacity-55'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-white">{item.name}</span>
                            {unlocked ? (
                              <button
                                onClick={() => onEquipItem(item.id)}
                                className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                                  isEq
                                    ? 'bg-[#63E2A5]/20 text-[#63E2A5]'
                                    : 'bg-[#54218A] hover:bg-[#7842B5] text-white'
                                }`}
                              >
                                {isEq ? (
                                  <span className="inline-flex items-center gap-1">
                                    <Check className="w-3 h-3" /> Active
                                  </span>
                                ) : (
                                  'Equip'
                                )}
                              </button>
                            ) : (
                              <span className="text-[11px] text-[#9A8DBD]">Locked</span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#C5B9E0] mt-1 leading-snug">
                            {item.abilityHint}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {save.achievements.length > 0 && (
              <div className="p-4 rounded-md bg-[#1B1028] border border-[#F3D299]/25">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F3D299] mb-2">
                  <Award className="w-4 h-4" /> Unlocked Achievements
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#E9E2FA]">
                  {save.achievements.map((a, i) => (
                    <span key={i}>{a}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
