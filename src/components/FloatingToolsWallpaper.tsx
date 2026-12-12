import type { CSSProperties } from 'react';
import {
  Anvil,
  Axe,
  Cog,
  Drill,
  Hammer,
  HardHat,
  PaintRoller,
  Paintbrush,
  PencilRuler,
  Pickaxe,
  Ruler,
  Scissors,
  Shovel,
  Wrench,
} from 'lucide-react';

const FLOATING_TOOLS = [
  { Icon: Wrench, top: '5%', left: '6%', size: 52, rot: -24, dur: '11s', delay: '-1s', alt: false },
  { Icon: Hammer, top: '9%', left: '34%', size: 46, rot: 22, dur: '13s', delay: '-4s', alt: true },
  { Icon: Drill, top: '7%', left: '64%', size: 54, rot: -15, dur: '15s', delay: '-2s', alt: false },
  { Icon: Paintbrush, top: '12%', left: '88%', size: 44, rot: 35, dur: '12s', delay: '-6s', alt: true },
  { Icon: Ruler, top: '24%', left: '16%', size: 48, rot: 14, dur: '14s', delay: '-3s', alt: true },
  { Icon: Cog, top: '26%', left: '49%', size: 56, rot: 0, dur: '16s', delay: '-5s', alt: false },
  { Icon: Axe, top: '23%', left: '77%', size: 50, rot: -32, dur: '12s', delay: '-2s', alt: false },
  { Icon: Scissors, top: '39%', left: '5%', size: 44, rot: 28, dur: '13s', delay: '-7s', alt: true },
  { Icon: Shovel, top: '41%', left: '31%', size: 52, rot: -18, dur: '15s', delay: '-4s', alt: false },
  { Icon: PaintRoller, top: '38%', left: '62%', size: 48, rot: 18, dur: '11s', delay: '-1s', alt: true },
  { Icon: HardHat, top: '44%', left: '90%', size: 50, rot: -12, dur: '14s', delay: '-6s', alt: false },
  { Icon: PencilRuler, top: '57%', left: '14%', size: 50, rot: -26, dur: '13s', delay: '-3s', alt: false },
  { Icon: Pickaxe, top: '59%', left: '44%', size: 54, rot: 24, dur: '15s', delay: '-8s', alt: true },
  { Icon: Anvil, top: '56%', left: '74%', size: 48, rot: -8, dur: '12s', delay: '-2s', alt: false },
  { Icon: Wrench, top: '73%', left: '7%', size: 46, rot: 40, dur: '14s', delay: '-5s', alt: true },
  { Icon: Hammer, top: '76%', left: '36%', size: 52, rot: -20, dur: '12s', delay: '-1s', alt: false },
  { Icon: Drill, top: '74%', left: '65%', size: 48, rot: 16, dur: '15s', delay: '-7s', alt: true },
  { Icon: Cog, top: '78%', left: '89%', size: 54, rot: 12, dur: '13s', delay: '-4s', alt: false },
  { Icon: Paintbrush, top: '88%', left: '21%', size: 46, rot: -28, dur: '14s', delay: '-3s', alt: true },
  { Icon: Shovel, top: '89%', left: '52%', size: 48, rot: 20, dur: '12s', delay: '-6s', alt: false },
  { Icon: PencilRuler, top: '90%', left: '80%', size: 44, rot: -16, dur: '15s', delay: '-2s', alt: true },
];

export function FloatingToolsWallpaper() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-slate-100/90 select-none"
    >
      <div className="absolute inset-0 blur-[2.5px] opacity-[0.18]">
        {FLOATING_TOOLS.map((tool, index) => {
          const { Icon, top, left, size, rot, dur, delay, alt } = tool;
          const style = {
            top,
            left,
            '--tool-rot': `${rot}deg`,
            '--tool-dur': dur,
            '--tool-delay': delay,
          } as CSSProperties;

          return (
            <div
              key={index}
              style={style}
              className={`absolute -translate-x-1/2 -translate-y-1/2 ${
                alt ? 'floating-tool-b' : 'floating-tool-a'
              }`}
            >
              <Icon
                style={{ width: size, height: size }}
                className="text-black"
                strokeWidth={1.75}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
