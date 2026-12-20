import React from 'react';
import { Home, RotateCcw, Save, Volume2, VolumeX, X } from 'lucide-react';
import { GameSettings, SaveState, WeatherType } from '../../game/core/types';

interface PauseAndSettingsProps {
  save: SaveState;
  inWorld?: boolean;
  onResume: () => void;
  onSaveNow: () => void;
  onResetSave: () => void;
  onReturnTitle: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
}

const WEATHER_OPTIONS: Array<{ id: WeatherType | 'auto'; label: string }> = [
  { id: 'golden', label: 'Golden Hour' },
  { id: 'clear', label: 'Clear' },
  { id: 'storm', label: 'Storm' },
  { id: 'flood', label: 'Flood' },
  { id: 'wildfire', label: 'Wildfire' },
  { id: 'cold', label: 'Extreme Cold' },
  { id: 'earthquake', label: 'Earthquake' },
  { id: 'tornado', label: 'Tornado' },
  { id: 'tsunami', label: 'Tsunami' },
  { id: 'auto', label: 'Auto Cycle' },
];

export const PauseAndSettings: React.FC<PauseAndSettingsProps> = ({
  save,
  inWorld = true,
  onResume,
  onSaveNow,
  onResetSave,
  onReturnTitle,
  onUpdateSettings,
}) => {
  const s = save.settings;
  const savedTime = new Date(save.lastSavedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F20]/86 p-2 sm:p-6">
      <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col bg-[#110C20] border border-[#7842B5]/50 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-[#1B1028] border-b border-[#A78ADB]/20">
          <h2
            className="text-xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {inWorld ? 'Paused & Settings' : 'Settings'}
          </h2>
          <button
            onClick={onResume}
            aria-label="Resume game"
            className="p-2 text-[#C8BCE4] hover:text-white rounded hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-sm text-[#E4DDF5] max-h-[80vh] overflow-y-auto game-scroll">
          {/* Weather & Natural Disaster Controls */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#A78ADB]">
              Weather & Natural Disasters
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {WEATHER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => onUpdateSettings({ weatherOverride: opt.id })}
                  className={`px-2.5 py-2 text-xs rounded border transition-colors cursor-pointer ${
                    s.weatherOverride === opt.id
                      ? 'bg-[#7842B5] border-[#A78ADB] text-white font-semibold'
                      : 'bg-[#1B1028] border-white/10 text-[#CFC4E8] hover:border-[#A78ADB]/45'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Time of Day */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-[#A78ADB]">Time of Day</span>
              <span className="text-[#E6E0F7] tnum">
                {String(Math.floor(s.timeOfDay)).padStart(2, '0')}:
                {String(Math.floor((s.timeOfDay % 1) * 60)).padStart(2, '0')}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={23.9}
              step={0.1}
              value={s.timeOfDay}
              onChange={(e) =>
                onUpdateSettings({ timeOfDay: Number(e.target.value), autoTimeCycle: false })
              }
              className="w-full accent-[#7842B5]"
            />
            <label className="inline-flex items-center gap-2 text-xs text-[#C7BBE3] cursor-pointer">
              <input
                type="checkbox"
                checked={s.autoTimeCycle}
                onChange={(e) => onUpdateSettings({ autoTimeCycle: e.target.checked })}
                className="accent-[#7842B5]"
              />
              Enable automatic day/night cycle
            </label>
          </div>

          {/* Controls & Audio */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
            <button
              onClick={() => onUpdateSettings({ soundEnabled: !s.soundEnabled })}
              className="flex items-center justify-between px-4 py-2.5 rounded-md bg-[#1B1028] border border-white/10 text-xs cursor-pointer"
            >
              <span>Audio Effects</span>
              {s.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#63E2A5]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#9E91C2]" />
              )}
            </button>

            <label className="flex items-center justify-between px-4 py-2.5 rounded-md bg-[#1B1028] border border-white/10 text-xs cursor-pointer">
              <span>Dynamic Shadows</span>
              <input
                type="checkbox"
                checked={s.shadowsEnabled}
                onChange={(e) => onUpdateSettings({ shadowsEnabled: e.target.checked })}
                className="accent-[#7842B5]"
              />
            </label>
          </div>

          {/* Keybindings Summary */}
          <div className="p-3.5 rounded-md bg-[#1B1028] border border-white/10 text-xs text-[#CFC4E8] grid grid-cols-2 gap-y-1.5 gap-x-4">
            <span>WASD / Arrows — Move / Drive</span>
            <span>Mouse Drag — Orbit Camera</span>
            <span>Shift — Sprint</span>
            <span>Space — Jump</span>
            <span>C — Crouch (Stealth)</span>
            <span>F — Toggle Flashlight</span>
            <span>E — Interact / Enter Rover</span>
            <span>1–5 — Equipment Quickbar</span>
            <span>Tab — Inventory & Gear</span>
            <span>M — World Map / Fast Travel</span>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
            <span className="text-xs text-[#9E91C2] tnum">Last saved at {savedTime}</span>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={onSaveNow}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs text-white bg-[#54218A] hover:bg-[#7842B5] rounded-md cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Save
              </button>
              <button
                onClick={onResetSave}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs text-[#FFD9DE] bg-[#310D19] hover:bg-[#491526] rounded-md cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Save
              </button>
              {inWorld && (
                <button
                  onClick={onReturnTitle}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs text-[#E4DDF5] bg-[#1B1028] hover:bg-[#2a1940] rounded-md cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5" /> Title
                </button>
              )}
              <button
                onClick={onResume}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#7842B5] hover:bg-[#8c56c8] rounded-md cursor-pointer"
              >
                {inWorld ? 'Resume' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
