import React, { useState } from 'react';
import { ArrowRight, Compass, LayoutDashboard, Play, Settings } from 'lucide-react';
import { SaveState } from '../../game/core/types';
import { MISSIONS } from '../../data/missions';
import { PortalCanvas } from './PortalCanvas';

interface LandingScreenProps {
  save: SaveState;
  onEnterWorld: () => void;
  onOpenRegions: () => void;
  onOpenPlatform: () => void;
  onOpenSettings: () => void;
}

const COSMIC_MOTES = [
  { left: '8%', top: '22%', size: 3, dur: '14s', delay: '0s' },
  { left: '19%', top: '68%', size: 2, dur: '11s', delay: '1.2s' },
  { left: '34%', top: '14%', size: 2, dur: '16s', delay: '2.5s' },
  { left: '68%', top: '16%', size: 3, dur: '13s', delay: '0.7s' },
  { left: '82%', top: '38%', size: 2, dur: '15s', delay: '2.1s' },
  { left: '91%', top: '72%', size: 3, dur: '12s', delay: '3.6s' },
];

export const LandingScreen: React.FC<LandingScreenProps> = ({
  save,
  onEnterWorld,
  onOpenRegions,
  onOpenPlatform,
  onOpenSettings,
}) => {
  const [entering, setEntering] = useState(false);
  const completedCount = save.completedMissionIds.length;
  const totalCount = MISSIONS.length;
  const hasProgress = save.hasEnteredWorld || completedCount > 0;

  const triggerPortalEnter = () => {
    if (entering) return;
    setEntering(true);
    window.setTimeout(() => {
      onEnterWorld();
    }, 680);
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden transition-opacity duration-500"
      style={{
        background:
          'radial-gradient(circle at 50% 48%, #251548 0%, #140D2A 45%, #080F20 100%)',
        opacity: entering ? 0.15 : 1,
      }}
    >
      {/* Dimensional valley vista framed right through the circular portal aperture (unmodified artwork!) */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          className="relative rounded-full overflow-hidden transition-transform duration-700"
          style={{
            width: 'min(58vmin, 540px)',
            height: 'min(58vmin, 540px)',
            transform: entering ? 'scale(3.1)' : 'scale(1)',
            boxShadow:
              '0 0 110px 20px rgba(120, 66, 181, 0.55), inset 0 0 55px rgba(8, 15, 32, 0.5)',
          }}
        >
          <img
            src="/assets/aistudio/Battle_Royale_Valley_at_Golden_Hour_9caaae06.png"
            alt="ST. QUEST valley glimpsed through the dimensional portal"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, transparent 58%, rgba(84,33,138,0.42) 86%, rgba(8,15,32,0.88) 100%)',
            }}
          />
        </div>
      </div>

      {/* Live 3D Stone & Energy Gateway Canvas */}
      <PortalCanvas entering={entering} />

      {/* Subtle ambient cosmic dust */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {COSMIC_MOTES.map((m, i) => (
          <span
            key={i}
            className="dust-mote absolute rounded-full bg-[#C9B3F5]"
            style={{
              left: m.left,
              top: m.top,
              width: m.size,
              height: m.size,
              ['--dur' as string]: m.dur,
              ['--delay' as string]: m.delay,
            }}
          />
        ))}
      </div>

      {/* Subtle vignette for crystal-clear typography contrast */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, transparent 32%, rgba(8,15,32,0.68) 100%)',
        }}
      />

      {/* Minimal Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-8 px-8 py-5">
        <img
          src="/assets/st-quest-logo-dark.png"
          alt="st. QUEST"
          className="h-8 sm:h-9 w-auto object-contain shrink-0 select-none"
        />

        <div className="hidden md:flex items-center gap-4 text-xs text-[#C7BBE3]">
          <span className="tnum">
            {completedCount}/{totalCount} Missions Restored
          </span>
          <span className="text-[#A78ADB]/40" aria-hidden="true">
            ·
          </span>
          <span>Python · Java · C · JavaScript</span>
        </div>

        <button
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1.5 text-xs text-[#D5C9F0] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5" />
          Settings
        </button>
      </header>

      {/* Bottom-Anchored Cinematic Title & Portal Actions */}
      <main className="relative z-10 flex flex-col items-center justify-end text-center h-[calc(100%-88px)] px-6 pb-11">
        <p className="text-xs tracking-[0.24em] uppercase text-[#C9B3F5] mb-2">
          Dimensional Survival Adventure
        </p>
        <h1
          className="text-4xl md:text-6xl font-bold tracking-wider text-white leading-none mb-3 drop-shadow-[0_4px_28px_rgba(8,15,32,0.9)]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          ST. QUEST
        </h1>
        <p className="text-sm md:text-base text-[#E4DCF7] max-w-xl mb-7 drop-shadow-[0_2px_10px_rgba(8,15,32,0.95)]">
          Learn to survive. Code to rebuild. Explore to discover.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3.5">
          <button
            onClick={triggerPortalEnter}
            className="inline-flex items-center gap-2.5 px-8 py-3.5 text-sm font-bold tracking-wider uppercase text-white bg-[#7842B5] hover:bg-[#8f58ce] rounded-md border border-[#C2A6FF]/70 shadow-[0_0_32px_rgba(120,66,181,0.55)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            {entering ? 'Crossing Portal...' : 'Enter the World'}
          </button>

          {hasProgress && (
            <button
              onClick={triggerPortalEnter}
              className="inline-flex items-center gap-2 px-5 py-3.5 text-xs font-semibold tracking-wider uppercase text-[#F2EFFA] bg-[#1B1028]/90 hover:bg-[#2a1940] rounded-md border border-[#A78ADB]/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Continue Adventure
            </button>
          )}

          <button
            onClick={onOpenRegions}
            className="inline-flex items-center gap-2 px-5 py-3.5 text-xs font-semibold tracking-wider uppercase text-[#F2EFFA] bg-[#080F20]/88 hover:bg-[#1B1028] rounded-md border border-[#A78ADB]/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-4 h-4 text-[#A78ADB]" />
            Explore Regions
            <ArrowRight className="w-3.5 h-3.5 text-[#A78ADB]" />
          </button>

          <button
            onClick={onOpenPlatform}
            className="inline-flex items-center gap-2 px-5 py-3.5 text-xs font-semibold tracking-wider uppercase text-[#4FF2A1] bg-[#0B1E1B]/92 hover:bg-[#123029] rounded-md border border-[#4FF2A1]/45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutDashboard className="w-4 h-4 text-[#4FF2A1]" />
            Platform Hub
          </button>
        </div>
      </main>
    </div>
  );
};
