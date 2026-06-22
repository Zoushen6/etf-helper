export type InstrumentType = 'exchange-traded-etf' | 'global-thematic-fund' | 'off-exchange-fund' | 'index';

export type PremiumRiskLevel = 'normal' | 'attention' | 'high' | 'extreme';

export interface QuoteSnapshot {
  instrumentType: InstrumentType;
  marketPrice?: number;
  dailyChangeRate?: number;
  iopv?: number;
  premiumRate?: number;
  estimatedNav?: number;
  estimatedDailyChangeRate?: number;
  nav?: number;
  navChangeRate?: number;
}

export function calculatePremiumRate(marketPrice: number, iopv: number): number {
  if (iopv <= 0) {
    throw new Error('IOPV must be greater than zero');
  }

  return marketPrice / iopv - 1;
}

export function getPremiumRisk(premiumRate: number): { level: PremiumRiskLevel; label: string } {
  const absoluteRate = Math.abs(premiumRate);

  if (absoluteRate >= 0.1) {
    return { level: 'extreme', label: '极端' };
  }

  if (absoluteRate >= 0.05) {
    return { level: 'high', label: '高溢价' };
  }

  if (absoluteRate >= 0.02) {
    return { level: 'attention', label: '关注' };
  }

  return { level: 'normal', label: '正常' };
}

export function formatSignedPercent(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${(value * 100).toFixed(2)}%`;
}

export function getVisibleMetrics(snapshot: QuoteSnapshot): string[] {
  if (snapshot.instrumentType === 'exchange-traded-etf') {
    return [
      snapshot.marketPrice === undefined ? null : 'marketPrice',
      snapshot.iopv === undefined ? null : 'iopv',
      snapshot.marketPrice === undefined || snapshot.iopv === undefined ? null : 'premiumRate',
      snapshot.dailyChangeRate === undefined ? null : 'dailyChangeRate'
    ].filter(Boolean) as string[];
  }

  if (snapshot.instrumentType === 'global-thematic-fund' || snapshot.instrumentType === 'off-exchange-fund') {
    return [
      snapshot.estimatedNav === undefined ? null : 'estimatedNav',
      snapshot.estimatedDailyChangeRate === undefined ? null : 'estimatedDailyChangeRate',
      snapshot.nav === undefined ? null : 'nav',
      snapshot.navChangeRate === undefined ? null : 'navChangeRate'
    ].filter(Boolean) as string[];
  }

  return [snapshot.dailyChangeRate === undefined ? null : 'dailyChangeRate'].filter(Boolean) as string[];
}
