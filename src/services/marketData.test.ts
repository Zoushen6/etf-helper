import { describe, expect, it, vi } from 'vitest';
import { fetchMarketData } from './marketData';

describe('fetchMarketData', () => {
  it('maps Eastmoney ETF quotes into app snapshots', async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        data: {
          diff: [
            {
              f2: 1.678,
              f3: 1.45,
              f6: 1613000000,
              f12: '159941',
              f14: '纳指ETF 广发',
              f124: 1782115320
            }
          ]
        }
      })
    );

    const data = await fetchMarketData({ fetcher });

    expect(fetcher).toHaveBeenCalledWith(expect.stringContaining('push2.eastmoney.com'), expect.any(Object));
    expect(data.nasdaqEtfs[0]).toMatchObject({
      code: '159941',
      name: '纳指ETF 广发',
      marketPrice: 1.678,
      dailyChangeRate: 0.0145,
      amount: '16.13 亿',
      source: '东方财富'
    });
    expect(data.nasdaqEtfs[0].quoteTime).toMatch(/2026/);
  });
});
