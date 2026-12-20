import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Backpack,
  BookOpen,
  Bot,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Flashlight,
  Hand,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Radar,
  Shield,
  Wrench,
  Zap,
} from 'lucide-react';
import { HudSnapshot, SaveState, ToastMessage } from '../../game/core/types';
import { WORLD_HALF_SIZE, WORLD_ROADS } from '../../data/regions';
import { getMissionById } from '../../data/missions';

interface GameHUDProps {
  hud: HudSnapshot | null;
  save: SaveState;
  toasts: ToastMessage[];
  onScanner: () => void;
  onDrone: () => void;
  onVehicle: () => void;
  onRepair: () => void;
  onFlare: () => void;
  onFlashlight: () => void;
  onOpenInventory: () => void;
  onOpenMap: () => void;
  onOpenJournal: () => void;
  onOpenPlatform: () => void;
  onOpenPause: () => void;
  onInteract: () => void;
  onRespawn: () => void;
  onTouchMove?: (rightX: number, fwdY: number) => void;
  onTouchSprint?: (active: boolean) => void;
  onTouchJump?: () => void;
}

interface TouchJoystickProps {
  onMove: (rightX: number, fwdY: number) => void;
}

/** Pointer-captured multitouch virtual joystick for walking and driving on phone/tablet. */
const TouchJoystick: React.FC<TouchJoystickProps> = ({ onMove }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = 36;

  const updateFromEvent = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxRadius) {
      dx = (dx / d) * maxRadius;
      dy = (dy / d) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    // Right is +dx, Forward is -dy
    onMove(dx / maxRadius, -dy / maxRadius);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromEvent(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromEvent(e.clientX, e.clientY);
  };

  const release = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      aria-label="Movement joystick"
      className="relative w-28 h-28 rounded-full bg-[#080F20]/62 border border-[#A78ADB]/45 flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing"
    >
      <div className="w-16 h-16 rounded-full border border-[#A78ADB]/22 pointer-events-none" />
      <div
        className="absolute w-12 h-12 rounded-full bg-[#7842B5]/88 border-2 border-[#E4DDF5]/75 shadow-md pointer-events-none transition-transform duration-75"
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      />
    </div>
  );
};

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  save,
  toasts,
  onScanner,
  onDrone,
  onVehicle,
  onRepair,
  onFlare,
  onFlashlight,
  onOpenInventory,
  onOpenMap,
  onOpenJournal,
  onOpenPlatform,
  onOpenPause,
  onInteract,
  onRespawn,
  onTouchMove,
  onTouchSprint,
  onTouchJump,
}) => {
  const miniRef = useRef<HTMLCanvasElement | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [missionExpanded, setMissionExpanded] = useState(false);
  const [sprintLocked, setSprintLocked] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const activeMission = getMissionById(hud?.activeMissionId ?? null);

  useEffect(() => {
    const check = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      const narrow = window.innerWidth < 1024;
      setIsTouchDevice(coarse || narrow);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Render live geometry-accurate mini-map canvas
  useEffect(() => {
    const canvas = miniRef.current;
    if (!canvas || !hud) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 152;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const scale = 0.72;

    ctx.fillStyle = '#080F20';
    ctx.fillRect(0, 0, size, size);

    const ox = cx + (0 - hud.playerX) * scale;
    const oz = cy + (0 - hud.playerZ) * scale;
    ctx.strokeStyle = 'rgba(42, 92, 122, 0.75)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(ox, oz, 29 * scale, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#2c233f';
    ctx.beginPath();
    ctx.arc(ox, oz, 18 * scale, 0, Math.PI * 2);
    ctx.fill();

    WORLD_ROADS.forEach((rd) => {
      ctx.strokeStyle = rd.kind === 'bridge' ? '#c8b89b' : '#575d72';
      ctx.lineWidth = rd.kind === 'bridge' ? 3 : 2.2;
      ctx.beginPath();
      ctx.moveTo(cx + (rd.from.x - hud.playerX) * scale, cy + (rd.from.z - hud.playerZ) * scale);
      ctx.lineTo(cx + (rd.to.x - hud.playerX) * scale, cy + (rd.to.z - hud.playerZ) * scale);
      ctx.stroke();
    });

    hud.minimapEntities.forEach((ent) => {
      const ex = cx + (ent.x - hud.playerX) * scale;
      const ez = cy + (ent.z - hud.playerZ) * scale;
      if (ex < 4 || ex > size - 4 || ez < 4 || ez > size - 4) return;
      ctx.beginPath();
      if (ent.kind === 'creature') {
        ctx.fillStyle = '#ff5b6b';
        ctx.arc(ex, ez, 2.8, 0, Math.PI * 2);
      } else if (ent.kind === 'action') {
        ctx.fillStyle = '#4FF2A1';
        ctx.save();
        ctx.translate(ex, ez);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-3.5, -3.5, 7, 7);
        ctx.restore();
        return;
      } else if (ent.kind === 'terminal') {
        ctx.fillStyle = ent.completed ? '#63e2a5' : '#f3d299';
        ctx.arc(ex, ez, 3.2, 0, Math.PI * 2);
      } else if (ent.kind === 'npc') {
        ctx.fillStyle = '#a78adb';
        ctx.arc(ex, ez, 2.4, 0, Math.PI * 2);
      } else if (ent.kind === 'vehicle') {
        ctx.fillStyle = '#70c2f0';
        ctx.fillRect(ex - 2.2, ez - 2.2, 4.4, 4.4);
      } else {
        ctx.fillStyle = '#97b08a';
        ctx.fillRect(ex - 1.8, ez - 1.8, 3.6, 3.6);
      }
      ctx.fill();
    });

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-hud.playerYaw + Math.PI);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.5, 4.5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-4.5, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(167,138,219,0.4)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, size - 1.5, size - 1.5);

    void WORLD_HALF_SIZE;
  }, [hud]);

  if (!hud) return null;

  const hpPct = Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.stamina / hud.maxStamina) * 100));
  const hasMission = Boolean(activeMission && !save.completedMissionIds.includes(activeMission.id));
  const firstOpenIdx = hud.activeMissionSteps.findIndex((s) => !s.done);
  const currentStepLabel = firstOpenIdx >= 0 ? hud.activeMissionSteps[firstOpenIdx].label : null;

  const toggleSprint = () => {
    setSprintLocked((prev) => {
      const next = !prev;
      onTouchSprint?.(next);
      return next;
    });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none">
      {/* Damage Hit Vignette */}
      {hud.damageFlashId > 0 && (
        <div
          key={hud.damageFlashId}
          className="damage-vignette absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle, transparent 42%, rgba(205,38,54,0.65) 100%)',
          }}
        />
      )}

      {/* Extreme Cold Frost Overlay */}
      {hud.coldExposure > 15 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle, transparent 52%, rgba(160,210,255,${
              (hud.coldExposure / 100) * 0.42
            }) 100%)`,
          }}
        />
      )}

      {/* TOP-LEFT: Official st. QUEST Brand Logo + Vitals & Region Readout */}
      <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-4 flex flex-col items-start gap-1.5 sm:gap-2.5 pointer-events-auto max-w-[calc(100vw-116px)] sm:max-w-[260px]">
        <div className="px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-md bg-[#080F20]/84 border border-white/10">
          <img
            src="/assets/st-quest-logo-dark.png"
            alt="st. QUEST"
            className="h-5 sm:h-6 lg:h-7 w-auto object-contain block select-none"
          />
        </div>

        <div className="w-40 sm:w-52 lg:w-60 bg-[#080F20]/88 border border-[#A78ADB]/25 rounded-md p-2 sm:p-3 lg:p-3.5">
          <div className="flex items-center justify-between gap-1 mb-1.5 sm:mb-2">
            <span
              className="text-[11px] sm:text-sm font-semibold text-white truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {hud.regionName}
            </span>
            <span className="text-[10px] sm:text-xs text-[#C7BBE3] tnum shrink-0">{hud.timeLabel}</span>
          </div>

          <div className="space-y-1.5 sm:space-y-2">
            <div>
              <div className="flex justify-between text-[10px] sm:text-[11px] text-[#D7CEEE] mb-0.5 tnum">
                <span>Health</span>
                <span>{hud.health}/{hud.maxHealth}</span>
              </div>
              <div className="h-1.5 sm:h-2 bg-[#1B1028] rounded-sm overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${hpPct}%`,
                    backgroundColor: hpPct > 35 ? '#7842B5' : '#D94350',
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[10px] sm:text-[11px] text-[#D7CEEE] mb-0.5 tnum">
                <span>Stamina</span>
                <span>{hud.stamina}%</span>
              </div>
              <div className="h-1.5 bg-[#1B1028] rounded-sm overflow-hidden">
                <div
                  className="h-full bg-[#A78ADB] transition-all"
                  style={{ width: `${stamPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-1.5 sm:mt-2.5 flex items-center justify-between text-[10px] sm:text-[11px] text-[#B8AAD6]">
            <span className="truncate pr-1">{hud.weatherLabel}</span>
            <span className="inline-flex items-center gap-1 tnum shrink-0">
              <Shield className="w-3 h-3 text-[#A78ADB]" />
              {hud.protection}%
            </span>
          </div>
          {hud.disasterWarning && (
            <div className="mt-1.5 sm:mt-2 flex items-start gap-1 text-[10px] sm:text-[11px] text-[#F5BE73] border-t border-white/10 pt-1.5 leading-tight">
              <AlertTriangle className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 mt-0.5 text-[#F5BE73]" />
              <span>{hud.disasterWarning}</span>
            </div>
          )}
        </div>
      </div>

      {/* DESKTOP / TABLET LANDSCAPE TOP-CENTER: Mission & Simple-English Checklist */}
      {hasMission && activeMission && (
        <div
          className={`hidden md:block absolute top-4 left-1/2 -translate-x-1/2 bg-[#080F20]/88 rounded-md px-3.5 lg:px-4 py-2 lg:py-2.5 w-[min(320px,calc(100vw-400px))] lg:w-[min(360px,calc(100vw-460px))] min-w-[200px] border pointer-events-auto ${
            hud.activeMissionStage === 'code_passed'
              ? 'border-[#4FF2A1]/60'
              : 'border-[#A78ADB]/25'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#A78ADB]">
            <span className="truncate">
              {activeMission.language.toUpperCase()} · Mission {activeMission.order}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="tnum text-[#D8CEF2]">
                {hud.activeMissionDistance !== null ? `${hud.activeMissionDistance}m` : ''}
              </span>
              <button
                onClick={() => setMissionExpanded((v) => !v)}
                aria-label="Toggle mission steps"
                className="lg:hidden p-0.5 rounded hover:bg-white/10 text-[#C8BCE4] cursor-pointer"
              >
                {missionExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
          <div className="text-xs lg:text-sm font-semibold text-white truncate">
            {activeMission.title}
          </div>
          {hud.activeMissionStage === 'code_passed' && (
            <div className="mt-1 text-[11px] font-medium text-[#4FF2A1]">
              Follow green beacon → press E
            </div>
          )}
          {hud.activeMissionSteps.length > 0 && (
            <ul className={`${missionExpanded ? 'block' : 'hidden lg:block'} mt-1.5 pt-1.5 border-t border-white/10 space-y-1`}>
              {hud.activeMissionSteps.map((step, idx) => {
                const isCurrent = !step.done && idx === firstOpenIdx;
                return (
                  <li
                    key={step.id}
                    className={`flex items-start gap-1.5 text-[11px] leading-tight rounded px-1 py-0.5 ${
                      step.done
                        ? 'text-[#63E2A5] line-through opacity-75'
                        : isCurrent
                        ? 'text-white font-medium bg-[#54218A]/45'
                        : 'text-[#C2B6DC]'
                    }`}
                  >
                    {step.done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#63E2A5]" />
                    ) : (
                      <Circle
                        className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                          isCurrent ? 'text-[#F3D299]' : 'text-[#8E7FB5]'
                        }`}
                      />
                    )}
                    <span>{step.label}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* MOBILE COMPACT COLLAPSIBLE MISSION STRIP (zero overlap with vitals or minimap!) */}
      {hasMission && activeMission && (
        <div className="md:hidden absolute top-[148px] left-2.5 right-2.5 pointer-events-auto">
          <button
            onClick={() => setMissionExpanded((v) => !v)}
            className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-md bg-[#080F20]/88 border text-left cursor-pointer ${
              hud.activeMissionStage === 'code_passed'
                ? 'border-[#4FF2A1]/60'
                : 'border-[#A78ADB]/28'
            }`}
          >
            <div className="min-w-0">
              <div className="text-[10px] text-[#A78ADB] truncate">
                {activeMission.title}
                {hud.activeMissionDistance !== null ? ` · ${hud.activeMissionDistance}m` : ''}
              </div>
              <div className="text-[11px] text-white font-medium truncate">
                {hud.activeMissionStage === 'code_passed'
                  ? 'Follow green beacon → Tap E'
                  : currentStepLabel ?? activeMission.objective}
              </div>
            </div>
            {missionExpanded ? (
              <ChevronUp className="w-4 h-4 shrink-0 text-[#C8BCE4]" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0 text-[#C8BCE4]" />
            )}
          </button>

          {missionExpanded && hud.activeMissionSteps.length > 0 && (
            <ul className="mt-1 px-3 py-2 rounded-md bg-[#080F20]/94 border border-[#A78ADB]/25 space-y-1">
              {hud.activeMissionSteps.map((step, idx) => {
                const isCurrent = !step.done && idx === firstOpenIdx;
                return (
                  <li
                    key={step.id}
                    className={`flex items-start gap-1.5 text-[11px] leading-tight rounded px-1 py-0.5 ${
                      step.done
                        ? 'text-[#63E2A5] line-through opacity-75'
                        : isCurrent
                        ? 'text-white font-medium bg-[#54218A]/45'
                        : 'text-[#C2B6DC]'
                    }`}
                  >
                    {step.done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#63E2A5]" />
                    ) : (
                      <Circle className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${isCurrent ? 'text-[#F3D299]' : 'text-[#8E7FB5]'}`} />
                    )}
                    <span>{step.label}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* TOP-RIGHT: Live Geometry-Accurate Mini-Map */}
      <div className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 flex flex-col items-end gap-1.5 sm:gap-2 pointer-events-auto">
        <button
          onClick={onOpenMap}
          title="Open World Map (M)"
          className="relative rounded-md overflow-hidden border border-[#A78ADB]/35 hover:border-[#A78ADB] transition-colors cursor-pointer"
        >
          <canvas
            ref={miniRef}
            className="block w-[88px] h-[88px] sm:w-[120px] sm:h-[120px] lg:w-[152px] lg:h-[152px]"
          />
          <div className="absolute bottom-1 left-1.5 right-1.5 flex justify-between text-[9px] sm:text-[10px] text-[#D8CEF2] tnum pointer-events-none">
            <span>Map</span>
            <span className="hidden sm:inline">
              {Math.round(hud.playerX)}, {Math.round(hud.playerZ)}
            </span>
          </div>
        </button>

        {/* Live Scanner Ping Results */}
        {hud.isScannerPulsing && hud.scannerResults.length > 0 && (
          <div className="w-40 sm:w-52 bg-[#080F20]/90 border border-[#7842B5]/45 rounded-md p-2 text-[11px] sm:text-xs">
            <div className="text-[#A78ADB] font-medium mb-1">Scanner</div>
            <div className="space-y-0.5 sm:space-y-1">
              {hud.scannerResults.slice(0, 4).map((r, i) => (
                <div key={i} className="flex justify-between text-[#E5DFF5] tnum">
                  <span className="truncate pr-2">{r.label}</span>
                  <span className="text-[#A78ADB] shrink-0">{r.distance}m</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* TOAST NOTIFICATIONS */}
      <div className="absolute top-[204px] md:top-44 lg:top-48 right-2.5 sm:right-4 flex flex-col gap-1.5 w-[min(288px,calc(100vw-20px))] pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-md border text-[11px] sm:text-xs ${
              t.tone === 'danger'
                ? 'bg-[#310D19]/95 border-[#E05263]/60 text-[#FFD9DE]'
                : t.tone === 'success'
                ? 'bg-[#10261E]/95 border-[#63E2A5]/45 text-[#D8FBE9]'
                : t.tone === 'warning'
                ? 'bg-[#2B1D0E]/95 border-[#F2BE6B]/45 text-[#FFF0CE]'
                : 'bg-[#1B1028]/94 border-[#A78ADB]/40 text-[#EFEAF9]'
            }`}
          >
            <div className="font-semibold text-white">{t.title}</div>
            {t.detail && <div className="text-[10px] sm:text-[11px] opacity-85 mt-0.5">{t.detail}</div>}
          </div>
        ))}
      </div>

      {/* CONTEXTUAL INTERACTION PROMPT [E] */}
      {hud.interaction && !hud.isDead && (
        <div className={`absolute ${isTouchDevice ? 'bottom-36 sm:bottom-32' : 'bottom-28'} left-1/2 -translate-x-1/2 pointer-events-auto max-w-[calc(100vw-24px)]`}>
          <button
            onClick={onInteract}
            className="flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 bg-[#1B1028]/94 hover:bg-[#2a1940] border border-[#A78ADB]/55 rounded-md transition-colors cursor-pointer"
          >
            <span className="w-7 h-7 flex items-center justify-center rounded bg-[#7842B5] text-white text-xs font-bold font-mono shrink-0">
              {hud.interaction.keyLabel}
            </span>
            <div className="text-left min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-white truncate">
                {hud.interaction.label}
              </div>
              <div className="text-[10px] sm:text-[11px] text-[#C8BCE6] truncate">
                {hud.interaction.sublabel}
              </div>
            </div>
          </button>
        </div>
      )}

      {/* VEHICLE SPEEDOMETER */}
      {hud.isDriving && (
        <div className="absolute bottom-44 lg:bottom-28 right-3 lg:right-6 bg-[#080F20]/90 border border-[#A78ADB]/35 rounded-md px-3 sm:px-4 py-2 text-right tnum">
          <div className="text-[10px] sm:text-[11px] text-[#A78ADB]">Rover Speed</div>
          <div
            className="text-lg sm:text-2xl font-bold text-white leading-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {Math.round(hud.speed * 3.6)} km/h
          </div>
        </div>
      )}

      {/* MOBILE / TABLET TOUCH CONTROLS: Virtual Joystick Left + Thumb Action Pad Right */}
      {isTouchDevice && !hud.isDead && (
        <>
          <div className="pointer-events-auto fixed bottom-5 left-4 z-30">
            <TouchJoystick onMove={(rx, fy) => onTouchMove?.(rx, fy)} />
          </div>

          <div className="pointer-events-auto fixed bottom-4 right-3 z-30 flex flex-col items-end gap-2">
            {/* Quick utility row */}
            <div className="flex items-center gap-1.5">
              <TouchChip label="Scan" icon={<Radar className="w-4 h-4" />} active={hud.isScannerPulsing} onClick={onScanner} />
              <TouchChip label="Light" icon={<Flashlight className="w-4 h-4" />} active={hud.isFlashlightOn} onClick={onFlashlight} />
              <TouchChip label="Rover" icon={<Car className="w-4 h-4" />} active={hud.isDriving} onClick={onVehicle} />
              <TouchChip label="Gear" icon={<Backpack className="w-4 h-4" />} onClick={onOpenInventory} />
              <TouchChip label="Log" icon={<BookOpen className="w-4 h-4" />} onClick={onOpenJournal} />
              <TouchChip label="Hub" icon={<LayoutDashboard className="w-4 h-4" />} onClick={onOpenPlatform} />
              <TouchChip label="Menu" icon={<Menu className="w-4 h-4" />} onClick={onOpenPause} />
            </div>

            {/* Primary thumb cluster */}
            <div className="flex items-end gap-2.5">
              <button
                onClick={toggleSprint}
                className={`w-12 h-12 rounded-full border text-[10px] font-semibold flex items-center justify-center cursor-pointer active:scale-95 ${
                  sprintLocked
                    ? 'bg-[#7842B5] border-white text-white'
                    : 'bg-[#080F20]/78 border-[#A78ADB]/40 text-[#D8CEF2]'
                }`}
              >
                RUN
              </button>
              <button
                onClick={() => onTouchJump?.()}
                className="w-12 h-12 rounded-full bg-[#080F20]/78 border border-[#A78ADB]/40 text-[#E5DFF5] text-[10px] font-semibold flex items-center justify-center cursor-pointer active:scale-95"
              >
                JUMP
              </button>
              <button
                onClick={onInteract}
                className={`w-14 h-14 rounded-full border-2 flex flex-col items-center justify-center text-[10px] font-bold cursor-pointer active:scale-95 ${
                  hud.interaction
                    ? 'bg-[#7842B5] border-[#4FF2A1] text-white'
                    : 'bg-[#1B1028]/82 border-[#A78ADB]/45 text-[#C8BCE4]'
                }`}
              >
                <Hand className="w-4 h-4 mb-0.5" />
                E
              </button>
            </div>
          </div>
        </>
      )}

      {/* DESKTOP BOTTOM-CENTER: Collapsible Sleek Equipment Quickbar */}
      <div className="hidden lg:flex absolute bottom-4 left-1/2 -translate-x-1/2 flex-col items-center pointer-events-auto">
        <button
          onClick={() => setDockOpen((v) => !v)}
          className="mb-1 inline-flex items-center gap-1 px-3 py-1 text-[11px] text-[#D2C7EC] bg-[#080F20]/86 border border-[#A78ADB]/25 rounded-md hover:text-white cursor-pointer"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" /> Hide Controls
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" /> Show Controls
            </>
          )}
        </button>

        {dockOpen && (
          <div className="flex items-center gap-1.5 px-2.5 py-2 bg-[#080F20]/92 border border-[#A78ADB]/28 rounded-md max-w-[calc(100vw-2rem)] overflow-x-auto">
            <QuickBtn label="Scan" keybind="1" icon={<Radar className="w-4 h-4" />} active={hud.isScannerPulsing} onClick={onScanner} />
            <QuickBtn label="Drone" keybind="2" icon={<Bot className="w-4 h-4" />} active={hud.isDroneActive} onClick={onDrone} />
            <QuickBtn label="Rover" keybind="3" icon={<Car className="w-4 h-4" />} active={hud.isDriving} onClick={onVehicle} />
            <QuickBtn label="Repair" keybind="4" icon={<Wrench className="w-4 h-4" />} active={false} onClick={onRepair} />
            <QuickBtn label="Flare" keybind="5" icon={<Zap className="w-4 h-4" />} active={false} onClick={onFlare} />
            <QuickBtn label="Light" keybind="F" icon={<Flashlight className="w-4 h-4" />} active={hud.isFlashlightOn} onClick={onFlashlight} />
            <div className="w-px h-7 bg-[#A78ADB]/20 mx-1" />
            <QuickBtn label="Gear" keybind="Tab" icon={<Backpack className="w-4 h-4" />} active={false} onClick={onOpenInventory} />
            <QuickBtn label="Map" keybind="M" icon={<MapIcon className="w-4 h-4" />} active={false} onClick={onOpenMap} />
            <QuickBtn label="Journal" keybind="J" icon={<BookOpen className="w-4 h-4" />} active={false} onClick={onOpenJournal} />
            <QuickBtn label="Hub" keybind="H" icon={<LayoutDashboard className="w-4 h-4" />} active={false} onClick={onOpenPlatform} />
            <QuickBtn label="Menu" keybind="Esc" icon={<Menu className="w-4 h-4" />} active={false} onClick={onOpenPause} />
          </div>
        )}
      </div>

      {/* DEATH / RECOVERY OVERLAY */}
      {hud.isDead && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#310D19]/82 p-4">
          <div className="max-w-md w-full bg-[#120A1A] border border-[#E05263]/55 rounded-lg p-6 sm:p-7 text-center">
            <h2
              className="text-2xl sm:text-3xl font-bold text-white mb-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Signal Lost
            </h2>
            <p className="text-sm text-[#E0CAD2] mb-6">
              You were overwhelmed{hud.damageSource ? ` by ${hud.damageSource}` : ''}. Your learned missions and inventory remain safely saved.
            </p>
            <button
              onClick={onRespawn}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#7842B5] hover:bg-[#8c56c8] rounded-md cursor-pointer"
            >
              Recover at Region Outpost
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface QuickBtnProps {
  label: string;
  keybind: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}

const QuickBtn: React.FC<QuickBtnProps> = ({ label, keybind, icon, active, onClick }) => (
  <button
    onClick={onClick}
    title={`${label} (${keybind})`}
    className={`flex flex-col items-center justify-center w-14 py-1.5 rounded border text-[10px] transition-colors cursor-pointer shrink-0 ${
      active
        ? 'bg-[#54218A] border-[#A78ADB] text-white'
        : 'bg-[#120D22] border-transparent text-[#C8BCE4] hover:bg-[#1E1535] hover:text-white'
    }`}
  >
    <div className="mb-0.5">{icon}</div>
    <span className="leading-none whitespace-nowrap">
      {label} <span className="text-[#8E7FB5] font-mono">{keybind}</span>
    </span>
  </button>
);

const TouchChip: React.FC<{
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}> = ({ label, icon, active, onClick }) => (
  <button
    onClick={onClick}
    aria-label={label}
    className={`w-10 h-10 sm:w-11 sm:h-11 rounded-md border flex flex-col items-center justify-center cursor-pointer active:scale-95 ${
      active
        ? 'bg-[#54218A] border-[#A78ADB] text-white'
        : 'bg-[#080F20]/82 border-[#A78ADB]/30 text-[#D2C7EC]'
    }`}
  >
    {icon}
    <span className="text-[8px] leading-none mt-0.5">{label}</span>
  </button>
);
