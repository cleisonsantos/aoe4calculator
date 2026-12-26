import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCalculatorStore } from '../store/useCalculatorStore';
import { VillagerAllocator } from './VillagerAllocator';
import { MongolLandmarkSelector } from './MongolLandmarkSelector';
import { Calculator } from './Calculator';
import { TownCenterSelector } from './TownCenterSelector';
import { UnitSelector } from './UnitSelector';
import { RequiredVillagersBar, OutputDashboard, MaxProductionGrid } from './OutputDashboard';
import type { UnitData } from '../data/api';

vi.mock('../store/useCalculatorStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../store/useCalculatorStore')>();
  return { ...actual, useCalculatorStore: Object.assign(() => actual.useCalculatorStore.getState(), actual.useCalculatorStore) };
});
const units: UnitData[] = [
  { id: 'spearman-1', baseId: 'spearman', name: 'Spearman', civs: ['mo'], costs: { food: 60, wood: 20, gold: 0, stone: 0, time: 15 }, age: 1, classes: ['military'], producedBy: ['barracks'], icon: 'unit.png' },
  { id: 'khan-1', baseId: 'khan', name: 'Khan', civs: ['mo'], costs: { food: 0, wood: 0, gold: 0, stone: 0 }, age: 1, classes: ['military'], producedBy: ['town-center'], icon: 'unit.png' },
  { id: 'villager-1', baseId: 'villager', name: 'Villager', civs: ['mo'], costs: { food: 50, wood: 0, gold: 0, stone: 0, time: 15 }, age: 1, classes: ['villager'], producedBy: ['town-center'], icon: 'unit.png' },
];
vi.mock('../hooks/useAoE4Data', () => ({
  useAoE4Data: () => ({
    units, technologies: [], loading: false, error: null,
    buildings: [
      { baseId: 'town-center', name: 'Town Center', civs: ['mo'], costs: { wood: 900 } },
      { baseId: 'pasture', name: 'Pasture', civs: ['mo'], costs: { wood: 200 } },
      { baseId: 'deer-stones', name: 'Deer Stones', civs: ['mo'], costs: { food: 400, gold: 200 }, icon: 'deer-stones-1.png' },
      { baseId: 'the-silver-tree', name: 'The Silver Tree', civs: ['mo'], costs: { food: 400, gold: 200 }, icon: 'the-silver-tree-1.png' },
      { baseId: 'steppe-redoubt', name: 'Steppe Redoubt', civs: ['mo'], costs: { food: 1200, gold: 600 }, icon: 'steppe-redoubt-2.png' },
      { baseId: 'kurultai', name: 'Kurultai', civs: ['mo'], costs: { food: 1200, gold: 600 }, icon: 'kurultai-2.png' },
      { baseId: 'the-white-stupa', name: 'The White Stupa', civs: ['mo'], costs: { food: 2400, gold: 1200 }, icon: 'the-white-stupa-3.png' },
      { baseId: 'khaganate-palace', name: 'Khaganate Palace', civs: ['mo'], costs: { food: 2400, gold: 1200 }, icon: 'khaganate-palace-3.png' },
    ],
  }),
}));
beforeEach(() => useCalculatorStore.getState().loadFromUrl('?civ=mo&age=4&tc=1'));

describe('Mongol UI', () => {
  it('hides impossible mining and farming allocations', () => {
    const html = renderToStaticMarkup(<VillagerAllocator />);
    expect(html).not.toContain('Stone regular villagers');
    expect(html).not.toContain('Farms regular villagers');
    expect(html).toContain('Sheep regular villagers');
  });
  it('discloses landmark alternatives and influence assumptions', () => {
    const html = renderToStaticMarkup(<MongolLandmarkSelector />);
    expect(html).toContain('Silver Tree');
    expect(html).toContain('Kurultai');
    expect(html).toContain('Khaganate Palace');
    expect(html).toContain('within its influence');
    for (const icon of ['deer-stones-1.png', 'the-silver-tree-1.png', 'steppe-redoubt-2.png', 'kurultai-2.png', 'the-white-stupa-3.png', 'khaganate-palace-3.png']) {
      expect(html).toContain(icon);
    }
  });
  it('highlights the chosen landmark in each age', () => {
    useCalculatorStore.getState().setMongolEconomy({ deerStones: true });
    const html = renderToStaticMarkup(<MongolLandmarkSelector />);
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(3);
    expect(html).toContain('Deer Stones (Economy effect)');
    expect(html).toContain('Kurultai (Alternative)');
  });
  it('places landmark choices right after the age selector', () => {
    const html = renderToStaticMarkup(<Calculator />);
    expect(html.indexOf('Mongol Landmark Choices')).toBeGreaterThan(html.indexOf('Age IV'));
    expect(html.indexOf('Mongol Landmark Choices')).toBeLessThan(html.indexOf('Town Centers Producing Villagers'));
  });
  it('uses fetched building costs rather than fixed game stats', () => {
    const html = renderToStaticMarkup(<TownCenterSelector />);
    expect(html).toContain('buys 4 pastures, with 100 wood remaining');
    expect(html).toContain('not direct food income');
  });
  it('shows only the highest-age variant of each unit line', () => {
    const variants: UnitData[] = [
      units[0],
      { ...units[0], id: 'spearman-2', name: 'Hardened Spearman', age: 2 },
      { ...units[0], id: 'spearman-4', name: 'Elite Spearman', age: 4 },
    ];
    const age4 = renderToStaticMarkup(<UnitSelector units={variants} />);
    expect(age4).toContain('Elite Spearman');
    expect(age4).not.toContain('Hardened Spearman');
    expect(age4).not.toContain('>Spearman<');

    useCalculatorStore.getState().loadFromUrl('?civ=mo&age=2&tc=1');
    const age2 = renderToStaticMarkup(<UnitSelector units={variants} />);
    expect(age2).toContain('Hardened Spearman');
    expect(age2).not.toContain('Elite Spearman');
  });
  it('excludes Khan and labels double-production cost per pair', () => {
    useCalculatorStore.getState().setUnitProduction('spearman-1', 1);
    const html = renderToStaticMarkup(<UnitSelector units={units} />);
    expect(html).not.toContain('>Khan<');
    expect(html).toContain('80 stone per pair');
  });
  it('shows unsatisfied stone without claiming complete sustainability', () => {
    useCalculatorStore.getState().setUnitProduction('spearman-1', 1);
    useCalculatorStore.getState().toggleDoubleProduction('spearman-1');
    const html = renderToStaticMarkup(<><RequiredVillagersBar /><OutputDashboard /></>);
    expect(html).toContain('Stone deficit:');
    expect(html).not.toContain('Can Produce Both Simultaneously');
  });
  it('labels the normal training building instead of a free-spawn landmark', () => {
    const keshik = { ...units[0], id: 'keshik-2', baseId: 'keshik', name: 'Keshik', producedBy: ['khaganate-palace', 'stable'] };
    useCalculatorStore.getState().setUnitProduction(keshik.id, 1);
    const html = renderToStaticMarkup(<UnitSelector units={[keshik]} />);
    expect(html).toContain('>stable<');
    expect(html).not.toContain('khaganate palace');
  });
  it('shows normal production as an alternative when double production has no stone', () => {
    useCalculatorStore.getState().loadFromUrl('?civ=mo&age=2&mode=resource&food_sheep=10&wood=10&od=true');
    const html = renderToStaticMarkup(<MaxProductionGrid />);
    expect(html).toContain('Normal: 7.5/min');
    expect(html).toContain('exclusively double-produced pairs');
  });
});
