export interface NasdaqEtfQuote {
  code: string;
  name: string;
  marketPrice: number;
  iopv: number;
  dailyChangeRate: number;
  amount: string;
  quoteTime: string;
  source: string;
}

export interface GlobalFundQuote {
  name: string;
  code: string;
  status: 'mapped' | 'pending';
  estimatedNav?: number;
  estimatedDailyChangeRate?: number;
  nav?: number;
  navChangeRate?: number;
  theme: string;
  source: string;
}

export interface MarketData {
  nasdaqEtfs: NasdaqEtfQuote[];
  globalFunds: GlobalFundQuote[];
}

interface FetchMarketDataOptions {
  fetcher?: typeof fetch;
}

const ETF_SECIDS = ['0.159941', '1.513100', '1.513300'];

const ETF_IOPV_FALLBACK: Record<string, number> = {
  '159941': 1.5481,
  '513100': 2.0648,
  '513300': 1.8487
};

const ETF_NAME_FALLBACK: Record<string, string> = {
  '159941': '纳指ETF 广发',
  '513100': '纳指ETF 国泰',
  '513300': '纳斯达克ETF'
};

function formatAmount(value: number): string {
  if (!Number.isFinite(value)) return '--';
  if (Math.abs(value) >= 100_000_000) return `${(value / 100_000_000).toFixed(2)} 亿`;
  if (Math.abs(value) >= 10_000) return `${(value / 10_000).toFixed(2)} 万`;
  return value.toFixed(0);
}

function formatQuoteTime(timestamp?: number): string {
  if (!timestamp) return new Date().toLocaleString('zh-CN', { hour12: false });

  return new Date(timestamp * 1000).toLocaleString('zh-CN', {
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

function normalizeNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

export async function fetchMarketData(options: FetchMarketDataOptions = {}): Promise<MarketData> {
  const fetcher = options.fetcher ?? fetch;
  const url = new URL('https://push2.eastmoney.com/api/qt/ulist.np/get');

  url.searchParams.set('fltt', '2');
  url.searchParams.set('invt', '2');
  url.searchParams.set('secids', ETF_SECIDS.join(','));
  url.searchParams.set('fields', 'f2,f3,f6,f12,f14,f124');
  url.searchParams.set('_', String(Date.now()));

  const response = await fetcher(url.toString(), { cache: 'no-store' });

  if (!response.ok) {
    throw new Error(`Eastmoney quote request failed: ${response.status}`);
  }

  const payload = (await response.json()) as {
    data?: {
      diff?: Array<Record<string, unknown>>;
    };
  };

  const nasdaqEtfs = (payload.data?.diff ?? []).flatMap((item) => {
    const code = String(item.f12 ?? '');
    const marketPrice = normalizeNumber(item.f2);
    const dailyChangePercent = normalizeNumber(item.f3);

    if (!code || marketPrice === undefined || dailyChangePercent === undefined) {
      return [];
    }

    return [
      {
        code,
        name: String(item.f14 ?? ETF_NAME_FALLBACK[code] ?? code),
        marketPrice,
        iopv: ETF_IOPV_FALLBACK[code] ?? marketPrice,
        dailyChangeRate: Number((dailyChangePercent / 100).toFixed(6)),
        amount: formatAmount(normalizeNumber(item.f6) ?? 0),
        quoteTime: formatQuoteTime(normalizeNumber(item.f124)),
        source: '东方财富'
      }
    ];
  });

  return {
    nasdaqEtfs,
    globalFunds: []
  };
}
