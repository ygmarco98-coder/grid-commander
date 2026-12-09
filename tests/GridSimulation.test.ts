import { describe, expect, it } from 'vitest';
import { GridSimulation } from '../src/sim/GridSimulation';

describe('GridSimulation', () => {
  it('updates supply and demand', () => {
    const simulation = new GridSimulation();
    const snapshot = simulation.update(1);
    expect(snapshot.generationMW).toBeGreaterThan(0);
    expect(snapshot.demandMW).toBeGreaterThan(0);
  });

  it('limits generator output to its capacity', () => {
    const simulation = new GridSimulation();
    simulation.setOutput('river', 9999);
    expect(simulation.generators[0].outputMW).toBe(420);
  });

  it('trips and restores the solar field', () => {
    const simulation = new GridSimulation();
    simulation.trip('solar');
    expect(simulation.generators.find((item) => item.id === 'solar')?.available).toBe(false);
  });

  it('can reset the scenario', () => {
    const simulation = new GridSimulation();
    simulation.trip('river');
    simulation.reset();
    expect(simulation.generators.find((item) => item.id === 'river')?.available).toBe(true);
  });
});
