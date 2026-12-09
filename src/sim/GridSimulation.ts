export interface GeneratorState {
  id: string;
  name: string;
  capacityMW: number;
  outputMW: number;
  available: boolean;
}

export interface GridSnapshot {
  generationMW: number;
  demandMW: number;
  frequencyHz: number;
  reserveMW: number;
  weather: 'CLEAR' | 'WIND' | 'STORM';
  weatherTimeLeft: number;
  score: number;
}

export class GridSimulation {
  time = 0;
  demandMW = 780;
  score = 1000;
  weather: GridSnapshot['weather'] = 'CLEAR';
  weatherTimeLeft = 18;

  generators: GeneratorState[] = [
    { id: 'river', name: 'River Hydro', capacityMW: 420, outputMW: 420, available: true },
    { id: 'solar', name: 'Solar Field', capacityMW: 300, outputMW: 180, available: true },
    { id: 'gas', name: 'West Gas', capacityMW: 500, outputMW: 280, available: true }
  ];

  setOutput(id: string, outputMW: number): void {
    const generator = this.generators.find((item) => item.id === id);
    if (!generator || !generator.available) return;
    generator.outputMW = Math.max(0, Math.min(generator.capacityMW, outputMW));
  }

  trip(id: string): void {
    const generator = this.generators.find((item) => item.id === id);
    if (!generator) return;
    generator.available = false;
    generator.outputMW = 0;
  }

  reset(): void {
    this.time = 0;
    this.demandMW = 780;
    this.score = 1000;
    this.weather = 'CLEAR';
    this.weatherTimeLeft = 18;
    for (const generator of this.generators) {
      generator.available = true;
      generator.outputMW = generator.id === 'solar' ? 180 : generator.id === 'river' ? 420 : 280;
    }
  }

  update(deltaSeconds: number): GridSnapshot {
    this.time += deltaSeconds;
    this.weatherTimeLeft -= deltaSeconds;

    if (this.weatherTimeLeft <= 0) {
      if (this.weather === 'CLEAR') {
        this.weather = 'STORM';
        this.weatherTimeLeft = 24;
        this.trip('solar');
      } else {
        this.weather = 'CLEAR';
        this.weatherTimeLeft = 28;
        const solar = this.generators.find((item) => item.id === 'solar');
        if (solar) solar.available = true;
      }
    }

    const solar = this.generators.find((item) => item.id === 'solar');
    if (solar?.available && this.weather !== 'STORM') {
      solar.outputMW = this.weather === 'CLEAR'
        ? 180 + Math.sin(this.time * 0.08) * 25
        : 100;
    }

    this.demandMW = 780 + Math.sin(this.time * 0.11) * 95 + (this.weather === 'STORM' ? 120 : 0);
    const generationMW = this.generators
      .filter((generator) => generator.available)
      .reduce((total, generator) => total + generator.outputMW, 0);
    const balance = generationMW - this.demandMW;
    const frequencyHz = 50 + balance / Math.max(100, this.demandMW) * 0.25;

    if (Math.abs(balance) < 30) this.score += deltaSeconds * 4;
    else if (Math.abs(balance) > 150) this.score -= deltaSeconds * 12;
    else this.score -= deltaSeconds * 3;

    return {
      generationMW,
      demandMW: this.demandMW,
      frequencyHz,
      reserveMW: this.generators
        .filter((generator) => generator.available)
        .reduce((total, generator) => total + generator.capacityMW - generator.outputMW, 0),
      weather: this.weather,
      weatherTimeLeft: this.weatherTimeLeft,
      score: this.score
    };
  }
}
