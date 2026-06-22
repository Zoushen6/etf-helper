import { describe, expect, it } from 'vitest';
import {
  calculatePremiumRate,
  formatSignedPercent,
  getPremiumRisk,
  getVisibleMetrics
} from './funds';

describe('fund domain display rules', () => {
  it('calculates premium rate from market price and IOPV', () => {
    expect(calculatePremiumRate(1.678, 1.5482)).toBeCloseTo(0.08384, 5);
  });

  it('classifies premium risk by absolute premium rate', () => {
    expect(getPremiumRisk(0.012).level).toBe('normal');
    expect(getPremiumRisk(0.024).level).toBe('attention');
    expect(getPremiumRisk(0.062).level).toBe('high');
    expect(getPremiumRisk(0.112).level).toBe('extreme');
    expect(getPremiumRisk(0.062).label).toBe('高溢价');
  });

  it('formats signed percent values for red/green financial display', () => {
    expect(formatSignedPercent(0.0231)).toBe('+2.31%');
    expect(formatSignedPercent(-0.0042)).toBe('-0.42%');
  });

  it('separates ETF premium metrics from global thematic fund estimate metrics', () => {
    expect(
      getVisibleMetrics({
        instrumentType: 'exchange-traded-etf',
        marketPrice: 1.678,
        iopv: 1.5482,
        dailyChangeRate: 0.0145
      })
    ).toEqual(['marketPrice', 'iopv', 'premiumRate', 'dailyChangeRate']);

    expect(
      getVisibleMetrics({
        instrumentType: 'global-thematic-fund',
        estimatedNav: 1.482,
        estimatedDailyChangeRate: 0.0231,
        nav: 1.203,
        navChangeRate: -0.0042
      })
    ).toEqual(['estimatedNav', 'estimatedDailyChangeRate', 'nav', 'navChangeRate']);
  });
});
