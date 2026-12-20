import React, { useEffect, useRef } from 'react';
import { Compass, MapPin, Navigation, X } from 'lucide-react';
import { HudSnapshot, RegionId, SaveState } from '../../game/core/types';
import {
  REGION_ORDER,
  REGIONS,
  ROUTE_GATES,
  WORLD_LANDMARKS,
  WORLD_ROADS,
} from '../../data/regions';
import {
  getMissionStage,
  getMissionTargetPoint,
  resolveActiveMissionForState,
} from '../../game/missions/missionState';

interface WorldMapModalProps {
  save: SaveState;
  hud: HudSnapshot | null;
  onClose: () => void;
  onFastTravel: (regionId: RegionId) => void;
  onSetWaypoint: (x: number, z: number) => void;
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  save,
  hud,
  onClose,
  onFastTravel,
  onSetWaypoint,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mapSpan = 210; // meters shown across width/height

  const worldToPx = (wx: number, wz: number, size: number): [number, number] => [
    size / 2 + (wx / mapSpan) * size,
    size / 2 + (wz / mapSpan) * size,
  ];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 560;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Base continent terrain tint
    ctx.fillStyle = '#0c1324';
    ctx.fillRect(0, 0, size, size);

    // Subtle regional quadrants representing real continent geography
    const drawRegionPad = (cx: number, cz: number, r: number, color: string) => {
      const [px, py] = worldToPx(cx, cz, size);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, py, (r / mapSpan) * size, 0, Math.PI * 2);
      ctx.fill();
    };
    drawRegionPad(-58, 50, 44, 'rgba(54, 78, 42, 0.45)');
    drawRegionPad(-58, -54, 44, 'rgba(46, 36, 78, 0.48)');
    drawRegionPad(62, 48, 44, 'rgba(74, 52, 40, 0.46)');
    drawRegionPad(58, -54, 44, 'rgba(34, 58, 72, 0.48)');

    // Lake / River ring around Origin Citadel
    const [ox, oz] = worldToPx(0, 0, size);
    ctx.strokeStyle = 'rgba(48, 108, 142, 0.72)';
    ctx.lineWidth = 38;
    ctx.beginPath();
    ctx.arc(ox, oz, (30 / mapSpan) * size, 0, Math.PI * 2);
    ctx.stroke();

    // Central Origin Citadel Island
    ctx.fillStyle = 'rgba(66, 56, 88, 0.92)';
    ctx.beginPath();
    ctx.arc(ox, oz, (19 / mapSpan) * size, 0, Math.PI * 2);
    ctx.fill();

    // Roads & Arched Bridges
    WORLD_ROADS.forEach((rd) => {
      const [x1, y1] = worldToPx(rd.from.x, rd.from.z, size);
      const [x2, y2] = worldToPx(rd.to.x, rd.to.z, size);
      ctx.strokeStyle = rd.kind === 'bridge' ? '#e1cfaa' : '#656c85';
      ctx.lineWidth = rd.kind === 'bridge' ? 7 : 5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });

    // Repairable Route Gates
    ROUTE_GATES.forEach((rg) => {
      const [gx, gy] = worldToPx(rg.position.x, rg.position.z, size);
      const open = save.unlockedRouteIds.includes(rg.id);
      ctx.fillStyle = open ? '#63e2a5' : '#f08c42';
      ctx.fillRect(gx - 5, gy - 5, 10, 10);
    });

    // Region Names
    ctx.textAlign = 'center';
    REGION_ORDER.forEach((rid) => {
      const reg = REGIONS[rid];
      const [lx, ly] = worldToPx(reg.center.x, reg.center.z - (rid === 'origin' ? 2 : 28), size);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 13px "Chakra Petch", sans-serif';
      ctx.fillText(reg.shortName.toUpperCase(), lx, ly);
      ctx.fillStyle = '#a78adb';
      ctx.font = '500 11px "Outfit", sans-serif';
      ctx.fillText(reg.languageLabel, lx, ly + 14);
    });

    // Landmarks (discovered bright, undiscovered dimmed)
    WORLD_LANDMARKS.forEach((lm) => {
      const [lx, ly] = worldToPx(lm.position.x, lm.position.z, size);
      const discovered = save.discoveredLandmarkIds.includes(lm.id);
      ctx.beginPath();
      ctx.fillStyle = discovered ? '#d5c7f5' : 'rgba(140, 130, 165, 0.45)';
      ctx.arc(lx, ly, discovered ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      if (discovered) {
        ctx.fillStyle = '#e6dff7';
        ctx.font = '400 10px "Outfit", sans-serif';
        ctx.fillText(lm.name, lx, ly - 8);
      }
    });

    // ONLY the current unlocked active mission beacon (future missions stay strictly hidden!)
    const am = resolveActiveMissionForState(save);
    if (am && !save.completedMissionIds.includes(am.id)) {
      const stage = getMissionStage(am, save);
      const target = getMissionTargetPoint(am, save);
      const [mx, my] = worldToPx(target.x, target.z, size);
      const color = stage === 'code_passed' ? '#4ff2a1' : '#f3d299';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(mx, my, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Custom Waypoint
    if (save.customWaypoint) {
      const [wx, wy] = worldToPx(save.customWaypoint.x, save.customWaypoint.z, size);
      ctx.strokeStyle = '#78e0b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, wy, 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Live Player Position & Heading
    const px = hud ? hud.playerX : save.player.position.x;
    const pz = hud ? hud.playerZ : save.player.position.z;
    const pyaw = hud ? hud.playerYaw : save.player.yaw;
    const [sx, sy] = worldToPx(px, pz, size);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-pyaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(5.5, 5.5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-5.5, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [save, hud]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const nz = (e.clientY - rect.top) / rect.height - 0.5;
    onSetWaypoint(nx * mapSpan, nz * mapSpan);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F20]/86 p-2 sm:p-6">
      <div className="w-full max-w-5xl max-h-[92dvh] flex flex-col bg-[#110C20] border border-[#7842B5]/50 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-[#1B1028] border-b border-[#A78ADB]/20">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-[#A78ADB]" />
            <h2
              className="text-xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Continent World Map
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close map"
            className="p-2 text-[#C8BCE4] hover:text-white rounded hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex flex-col lg:flex-row gap-6 overflow-y-auto game-scroll">
          <div className="flex-1 flex flex-col items-center">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              title="Click anywhere on the map to place a waypoint beacon"
              className="w-full max-w-[540px] aspect-square rounded-md border border-[#A78ADB]/30 cursor-crosshair"
            />
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#C7BBE3]">
              <span>Click map to place waypoint</span>
              <span aria-hidden="true">·</span>
              <span>White Arrow: You</span>
              <span aria-hidden="true">·</span>
              <span>Gold Ring: Active Mission</span>
              <span aria-hidden="true">·</span>
              <span>Orange Square: Barrier</span>
            </div>
          </div>

          <div className="w-full lg:w-72 flex flex-col gap-3">
            <div className="text-xs font-semibold text-[#A78ADB]">Fast Travel to Region</div>
            {REGION_ORDER.map((rid) => {
              const reg = REGIONS[rid];
              const isHere = (hud?.currentRegion ?? save.player.currentRegion) === rid;
              return (
                <button
                  key={rid}
                  onClick={() => onFastTravel(rid)}
                  className={`flex items-center justify-between p-3.5 rounded-md border text-left transition-colors cursor-pointer ${
                    isHere
                      ? 'bg-[#2C1A47] border-[#A78ADB]'
                      : 'bg-[#1B1028] border-[#A78ADB]/20 hover:border-[#A78ADB]/55'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold text-white">{reg.shortName}</div>
                    <div className="text-xs text-[#BFB2DC]">{reg.languageLabel}</div>
                  </div>
                  <Navigation className="w-4 h-4 text-[#A78ADB] shrink-0" />
                </button>
              );
            })}

            {save.customWaypoint && (
              <div className="mt-2 p-3 rounded-md bg-[#10261E] border border-[#63E2A5]/40 text-xs text-[#D8FBE9] flex items-center gap-2">
                <MapPin className="w-4 h-4 shrink-0" />
                <span className="tnum">
                  Waypoint set: ({Math.round(save.customWaypoint.x)}, {Math.round(save.customWaypoint.z)})
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
