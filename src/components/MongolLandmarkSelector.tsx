import React from 'react';
import clsx from 'clsx';
import { Info } from 'lucide-react';
import { useCalculatorStore } from '../store/useCalculatorStore';
import { useAoE4Data } from '../hooks/useAoE4Data';

const CHOICES = [
  {
    key: 'deerStones',
    minAge: 2,
    width: 'w-32',
    economy: { baseId: 'deer-stones', name: 'Deer Stones' },
    alternative: { baseId: 'the-silver-tree', name: 'Silver Tree' },
  },
  {
    key: 'steppeRedoubt',
    minAge: 3,
    width: 'w-[136px]',
    economy: { baseId: 'steppe-redoubt', name: 'Steppe Redoubt' },
    alternative: { baseId: 'kurultai', name: 'Kurultai' },
  },
  {
    key: 'whiteStupa',
    minAge: 4,
    width: 'w-[148px]',
    economy: { baseId: 'the-white-stupa', name: 'White Stupa' },
    alternative: { baseId: 'khaganate-palace', name: 'Khaganate Palace' },
  },
] as const;

const NOTES = 'Highlighted landmark is selected; alternatives are exclusive and only the listed economy effect is modeled. Steppe Redoubt assumes all gold gatherers deposit there. White Stupa assumes selected double-production buildings are within its influence. Deer Stones movement benefits are not a flat gather-rate bonus.';

export const MongolLandmarkSelector = () => {
  const { civ, age, mongolEconomy, setMongolEconomy } = useCalculatorStore();
  const { buildings = [] } = useAoE4Data();
  if (civ !== 'mo') return null;

  const getBuilding = (baseId: string) => buildings.find(b => b.baseId === baseId && b.civs.includes('mo'));

  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200 px-3 py-2 flex flex-wrap items-center gap-x-2 gap-y-2">
      <span className="text-xs font-bold text-slate-700 shrink-0">Mongol Landmark Choices</span>
      {CHOICES.map(({ key, minAge, width, economy, alternative }) => {
        const locked = age < minAge;
        const isEconomy = Boolean(mongolEconomy[key]);
        const roman = ['I', 'II', 'III', 'IV'][minAge - 1];

        return (
          <div key={key} className="flex items-center gap-1">
            <span className="text-[10px] font-bold uppercase text-slate-400 shrink-0">Age {roman}</span>
            {([
              [economy, true, 'Economy effect'],
              [alternative, false, 'Alternative'],
            ] as const).map(([landmark, value, role]) => {
              const building = getBuilding(landmark.baseId);
              const selected = isEconomy === value;
              return (
                <button
                  key={landmark.baseId}
                  type="button"
                  disabled={locked}
                  aria-pressed={selected}
                  title={`${building?.name || landmark.name} (${role}).${locked ? ' Locked until Age ' + roman + '.' : ''}`}
                  onClick={() => setMongolEconomy({ [key]: value })}
                  className={clsx(
                    'flex items-center gap-1 px-1 py-1 rounded border text-[11px] transition-all', width,
                    locked && 'opacity-40 cursor-not-allowed',
                    selected
                      ? 'border-[var(--civ-primary)] bg-[var(--civ-primary)]/10 text-slate-800 font-semibold'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  )}
                >
                  {building?.icon && <img src={building.icon} alt={building.name} loading="lazy" className="w-5 h-5 rounded object-cover shrink-0" />}
                  <span className="whitespace-nowrap">{building?.name || landmark.name}</span>
                </button>
              );
            })}
          </div>
        );
      })}
      <span title={NOTES} className="text-slate-400 cursor-help ml-auto" aria-label={NOTES}>
        <Info className="w-3.5 h-3.5" />
      </span>
    </div>
  );
};
