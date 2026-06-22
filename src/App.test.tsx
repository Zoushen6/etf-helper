import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { fetchMarketData } from './services/marketData';

vi.mock('./services/marketData', () => ({
  fetchMarketData: vi.fn()
}));

const mockedFetchMarketData = vi.mocked(fetchMarketData);

describe('ETF Helper H5 app', () => {
  beforeEach(() => {
    mockedFetchMarketData.mockReset();
  });

  it('renders the exchange overview with market reference and premium risk', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'ETF Helper' })).toBeInTheDocument();
    expect(screen.getByText('纳指100ETF(QQQ)')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '场内' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: '场外' })).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByText('纳指 ETF 溢价风险')).toBeInTheDocument();
    expect(screen.getByText('+8.39% 溢价')).toBeInTheDocument();
  });

  it('navigates from overview to add and data source screens', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '+ 添加' }));
    expect(screen.getByRole('heading', { name: '添加自选' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '← 首页' }));
    await user.click(screen.getByRole('button', { name: '数据源' }));

    expect(screen.getByRole('heading', { name: '数据源与规则' })).toBeInTheDocument();
    expect(screen.getByText('透明展示 source + quoteTime')).toBeInTheDocument();
  });

  it('refreshes the exchange watchlist with live market data', async () => {
    const user = userEvent.setup();
    mockedFetchMarketData.mockResolvedValueOnce({
      nasdaqEtfs: [
        {
          code: '159941',
          name: '纳指ETF 广发',
          marketPrice: 1.701,
          iopv: 1.5481,
          dailyChangeRate: 0.021,
          amount: '18.02 亿',
          quoteTime: '2026-06-22 15:42:00',
          source: '东方财富'
        }
      ],
      globalFunds: []
    });

    render(<App />);
    await user.click(screen.getByRole('button', { name: '刷新行情' }));

    expect(await screen.findByText('15:42 更新')).toBeInTheDocument();
    expect(screen.getByText('东方财富')).toBeInTheDocument();
    expect(screen.getByText('1.701')).toBeInTheDocument();
  });

  it('switches between exchange-traded and off-exchange tabs', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText('纳指ETF 广发')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: '场外' }));

    expect(screen.getByText('富国全球科技互联网')).toBeInTheDocument();
    expect(screen.getByText('广发全球精选')).toBeInTheDocument();
    expect(screen.getByText('场外纳指重点')).toBeInTheDocument();
    expect(screen.queryByText('纳指ETF 广发')).not.toBeInTheDocument();
  });

  it('opens a holdings detail view from an off-exchange fund', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('tab', { name: '场外' }));
    await user.click(screen.getByRole('button', { name: /富国全球科技互联网/ }));

    expect(screen.getByRole('heading', { name: '富国全球科技互联网' })).toBeInTheDocument();
    expect(screen.getByText('持仓明细')).toBeInTheDocument();
    expect(screen.getByText('英伟达')).toBeInTheDocument();
    expect(screen.getByText('9.28%')).toBeInTheDocument();
    expect(screen.getByText(/基于最近季报持仓计算/)).toBeInTheDocument();
  });
});
