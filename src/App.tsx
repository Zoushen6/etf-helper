import { ArrowLeft, Database, Plus, RefreshCw, Search, ShieldAlert, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  calculatePremiumRate,
  formatSignedPercent,
  getPremiumRisk,
  type PremiumRiskLevel
} from './domain/funds';
import { fetchMarketData, type MarketData, type NasdaqEtfQuote } from './services/marketData';
import './styles.css';

type Screen = 'overview' | 'add' | 'detail' | 'sources';
type FundTab = 'exchange' | 'offExchange';

interface Holding {
  name: string;
  weight: number;
  changeRate: number;
}

interface OffExchangeFund {
  code: string;
  name: string;
  estimateRate: number;
  premiumRate: number;
  phase: '盘前' | '盘中' | '盘后';
  source: string;
  focus?: boolean;
  holdings: Holding[];
}

interface DetailFund {
  name: string;
  estimateRate: number;
  phase: string;
  source: string;
  holdings: Holding[];
}

const nasdaqHoldings: Holding[] = [
  { name: '英伟达', weight: 0.0928, changeRate: -0.0059 },
  { name: '苹果', weight: 0.0776, changeRate: -0.0026 },
  { name: '微软', weight: 0.075, changeRate: 0.0004 },
  { name: '博通', weight: 0.0743, changeRate: -0.0113 },
  { name: '特斯拉', weight: 0.0733, changeRate: -0.0135 },
  { name: '谷歌-C', weight: 0.0682, changeRate: -0.0119 },
  { name: '亚马逊', weight: 0.0634, changeRate: -0.0077 },
  { name: 'Meta Platforms Inc-A', weight: 0.0577, changeRate: -0.0034 },
  { name: '迈威尔科技', weight: 0.0496, changeRate: 0.0158 },
  { name: '奈飞', weight: 0.0932, changeRate: 0.0004 }
];

const fallbackData: MarketData = {
  nasdaqEtfs: [
    {
      code: '159941',
      name: '纳指ETF 广发',
      marketPrice: 1.678,
      iopv: 1.5481,
      dailyChangeRate: 0.0145,
      amount: '16.13 亿',
      quoteTime: '14:02:25',
      source: '本地 fallback'
    },
    {
      code: '513100',
      name: '纳指ETF 国泰',
      marketPrice: 2.248,
      iopv: 2.0648,
      dailyChangeRate: 0.0121,
      amount: '6.40 亿',
      quoteTime: '14:02:25',
      source: '本地 fallback'
    },
    {
      code: '513300',
      name: '纳斯达克ETF',
      marketPrice: 1.934,
      iopv: 1.8487,
      dailyChangeRate: 0.0098,
      amount: '2.76 亿',
      quoteTime: '14:02:22',
      source: '本地 fallback'
    }
  ],
  globalFunds: []
};

const offExchangeFunds: OffExchangeFund[] = [
  {
    code: '100055',
    name: '富国全球科技互联网',
    estimateRate: -0.0012,
    premiumRate: 0.018,
    phase: '盘前',
    source: '期货 + 持仓估算',
    focus: true,
    holdings: nasdaqHoldings
  },
  {
    code: '270023',
    name: '广发全球精选',
    estimateRate: 0.0092,
    premiumRate: 0.014,
    phase: '盘前',
    source: '美股期货 + 汇率',
    focus: true,
    holdings: nasdaqHoldings.slice(0, 8)
  },
  {
    code: '162415',
    name: '华宝纳斯达克精选',
    estimateRate: -0.0028,
    premiumRate: 0.009,
    phase: '盘前',
    source: 'QQQ + 汇率估算',
    holdings: nasdaqHoldings
  },
  {
    code: '006327',
    name: '易方达标普信息科技',
    estimateRate: 0.0003,
    premiumRate: 0.006,
    phase: '盘前',
    source: '科技股期货估算',
    holdings: nasdaqHoldings.slice(1, 9)
  },
  {
    code: '016055',
    name: '景顺长城纳斯达克科技',
    estimateRate: 0.0003,
    premiumRate: 0.012,
    phase: '盘前',
    source: '纳指期货估算',
    holdings: nasdaqHoldings.slice(0, 7)
  }
];

const pendingFundNames = [
  '华宝纳斯达克精选',
  '浦银安盛全球智能科技',
  '广发全球精选',
  '嘉实全球产业升级',
  '嘉实美国成长',
  '易方达标普信息科技',
  '易方达全球成长精选',
  '国富全球科技',
  '建信新兴市场混合',
  '汇添富全球移动互联',
  '华夏全球科技先锋',
  '华夏移动互联',
  '银华海外数字经济',
  '长城全球新能源车',
  '华宝海外新能源汽车',
  '华宝海外科技',
  '华宝致远混合',
  '景顺长城纳斯达克科技',
  '天弘全球高端制造',
  '富国全球科技互联网',
  '国富亚洲机会'
];

const marketTiles = [
  { label: '纳指100ETF(QQQ)', value: -0.0004 },
  { label: '标普500ETF(SPY)', value: -0.0007 },
  { label: '汇率', value: 0.0003 }
];

function premiumFor(etf: NasdaqEtfQuote) {
  return calculatePremiumRate(etf.marketPrice, etf.iopv);
}

function toneForRisk(level: PremiumRiskLevel) {
  if (level === 'normal') return 'green';
  if (level === 'attention') return 'amber';
  return 'red';
}

function getRefreshLabel(quoteTime?: string) {
  if (!quoteTime) return '待刷新';
  const match = quoteTime.match(/(\d{2}):(\d{2})/);
  return match ? `${match[1]}:${match[2]} 更新` : '已更新';
}

function ScreenShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="phone-shell">
      {children}
    </main>
  );
}

function Pill({ children, tone = 'blue' }: { children: React.ReactNode; tone?: 'blue' | 'green' | 'amber' | 'red' | 'dark' }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

function Percent({ value, suffix = '' }: { value: number; suffix?: string }) {
  return <span className={value >= 0 ? 'rise' : 'fall'}>{formatSignedPercent(value)}{suffix}</span>;
}

function AppHeader({
  activeTab,
  onAdd,
  onRefresh,
  onSources,
  onTabChange,
  refreshLabel,
  refreshStatus
}: {
  activeTab: FundTab;
  onAdd: () => void;
  onRefresh: () => void;
  onSources: () => void;
  onTabChange: (tab: FundTab) => void;
  refreshLabel: string;
  refreshStatus: 'idle' | 'loading' | 'error';
}) {
  return (
    <header className="app-header">
      <div className="title-row">
        <h1>ETF Helper</h1>
        <Pill tone="green">H5 自用版</Pill>
        <Pill tone={refreshStatus === 'error' ? 'amber' : 'blue'}>{refreshLabel}</Pill>
      </div>
      <div className="market-strip" aria-label="市场参考">
        {marketTiles.map((tile) => (
          <div className="market-tile" key={tile.label}>
            <span>{tile.label}</span>
            <Percent value={tile.value} />
          </div>
        ))}
      </div>
      <div className="action-row">
        <div className="tabs two-tabs" role="tablist" aria-label="基金类型">
          <button className={`tab ${activeTab === 'exchange' ? 'active' : ''}`} role="tab" aria-selected={activeTab === 'exchange'} onClick={() => onTabChange('exchange')}>
            场内
          </button>
          <button className={`tab ${activeTab === 'offExchange' ? 'active' : ''}`} role="tab" aria-selected={activeTab === 'offExchange'} onClick={() => onTabChange('offExchange')}>
            场外
          </button>
        </div>
        <div className="header-actions">
          <button className="black-button" type="button" aria-label="+ 添加" onClick={onAdd}>
            <Plus size={14} /> 添加
          </button>
          <button className="ghost-button compact" type="button" aria-label="刷新行情" disabled={refreshStatus === 'loading'} onClick={onRefresh}>
            <RefreshCw size={14} /> {refreshStatus === 'loading' ? '刷新中' : '刷新'}
          </button>
          <button className="ghost-button compact" type="button" aria-label="数据源规则" onClick={onSources}>
            数据源
          </button>
        </div>
      </div>
    </header>
  );
}

function OverviewScreen({
  activeTab,
  data,
  navigate,
  onOpenDetail,
  onRefresh,
  onTabChange,
  refreshLabel,
  refreshStatus
}: {
  activeTab: FundTab;
  data: MarketData;
  navigate: (screen: Screen) => void;
  onOpenDetail: (fund: DetailFund) => void;
  onRefresh: () => void;
  onTabChange: (tab: FundTab) => void;
  refreshLabel: string;
  refreshStatus: 'idle' | 'loading' | 'error';
}) {
  const exchangeRiskCount = data.nasdaqEtfs.filter((etf) => Math.abs(premiumFor(etf)) >= 0.05).length;
  const offExchangeFocusCount = offExchangeFunds.filter((fund) => fund.focus).length;

  return (
    <ScreenShell>
      <AppHeader
        activeTab={activeTab}
        onAdd={() => navigate('add')}
        onRefresh={onRefresh}
        onSources={() => navigate('sources')}
        onTabChange={onTabChange}
        refreshLabel={refreshLabel}
        refreshStatus={refreshStatus}
      />
      <section className="screen-body">
        {refreshStatus === 'error' && (
          <article className="inline-note" role="status">
            实时接口暂时不可用，已保留本地 fallback 或上一次成功数据。
          </article>
        )}

        <article className="card summary-card">
          <h2>{activeTab === 'exchange' ? '纳指 ETF 溢价风险' : '海外主题基金估值'}</h2>
          <div className="metric-grid">
            <div className="metric">
              <span>{activeTab === 'exchange' ? '场内ETF' : '场外基金'}</span>
              <strong>{activeTab === 'exchange' ? data.nasdaqEtfs.length : offExchangeFunds.length}</strong>
            </div>
            <div className="metric">
              <span>{activeTab === 'exchange' ? '高溢价' : '重点关注'}</span>
              <strong className="metric-amber">{activeTab === 'exchange' ? exchangeRiskCount : offExchangeFocusCount}</strong>
            </div>
            <div className="metric">
              <span>上涨</span>
              <strong className="metric-red">
                {activeTab === 'exchange'
                  ? data.nasdaqEtfs.filter((item) => item.dailyChangeRate > 0).length
                  : offExchangeFunds.filter((item) => item.estimateRate > 0).length}
              </strong>
            </div>
          </div>
        </article>

        {activeTab === 'exchange' ? (
          <ExchangeList data={data} onOpenDetail={onOpenDetail} />
        ) : (
          <OffExchangeList onOpenDetail={onOpenDetail} />
        )}
      </section>
      <BottomNav onSources={() => navigate('sources')} />
    </ScreenShell>
  );
}

function ExchangeList({ data, onOpenDetail }: { data: MarketData; onOpenDetail: (fund: DetailFund) => void }) {
  return (
    <article className="card list-card">
      <div className="section-heading">
        <h2>场内纳指 ETF</h2>
        <Pill tone="amber">溢价率</Pill>
      </div>
      <div className="fund-list">
        {data.nasdaqEtfs.map((etf) => {
          const premium = premiumFor(etf);
          const risk = getPremiumRisk(premium);
          return (
            <button
              className="fund-row fund-row-button"
              key={etf.code}
              type="button"
              onClick={() =>
                onOpenDetail({
                  name: etf.name,
                  estimateRate: etf.dailyChangeRate,
                  phase: '场内实时',
                  source: `${etf.source} · IOPV fallback`,
                  holdings: nasdaqHoldings
                })
              }
            >
              <div>
                <div className="fund-name">
                  <strong>{etf.name}</strong>
                  <Pill tone="blue">{etf.source}</Pill>
                  {risk.level !== 'normal' && <Pill tone={toneForRisk(risk.level)}>{risk.label}</Pill>}
                </div>
                <span className="muted">
                  {etf.code} · {etf.quoteTime} · 成交额 {etf.amount}
                </span>
              </div>
              <div className="quote">
                <strong>{etf.marketPrice.toFixed(3)}</strong>
                <Percent value={premium} suffix=" 溢价" />
              </div>
            </button>
          );
        })}
      </div>
    </article>
  );
}

function OffExchangeList({ onOpenDetail }: { onOpenDetail: (fund: DetailFund) => void }) {
  return (
    <article className="card list-card">
      <div className="section-heading">
        <h2>场外纳指重点</h2>
        <Pill tone="red">富国 / 广发优先</Pill>
      </div>
      <div className="fund-list">
        {offExchangeFunds.map((fund) => (
          <button
            className={`fund-row fund-row-button ${fund.focus ? 'focus-row' : ''}`}
            key={fund.name}
            type="button"
            onClick={() =>
              onOpenDetail({
                name: fund.name,
                estimateRate: fund.estimateRate,
                phase: fund.phase,
                source: fund.source,
                holdings: fund.holdings
              })
            }
          >
            <div>
              <div className="fund-name">
                <strong>{fund.name}</strong>
                <Pill tone={fund.focus ? 'red' : 'blue'}>{fund.focus ? '重点' : fund.phase}</Pill>
              </div>
              <span className="muted">
                {fund.code} · {fund.phase} · {fund.source}
              </span>
            </div>
            <div className="quote">
              <Percent value={fund.estimateRate} />
              <span className="premium-note">{formatSignedPercent(fund.premiumRate)} 溢价</span>
            </div>
          </button>
        ))}
      </div>
    </article>
  );
}

function AddScreen({ navigate }: { navigate: (screen: Screen) => void }) {
  return (
    <ScreenShell>
      <header className="sub-header">
        <button className="ghost-button" type="button" aria-label="← 首页" onClick={() => navigate('overview')}>
          <ArrowLeft size={15} /> 首页
        </button>
        <h1>添加自选</h1>
        <div className="search-box">
          <Search size={16} />
          <input placeholder="搜索基金名称或代码" aria-label="搜索基金名称或代码" />
          <button>导入</button>
        </div>
        <p>先把基金名称保存在自选清单里，后续逐个补基金代码、持仓和估值规则。</p>
      </header>
      <section className="screen-body">
        <article className="card">
          <div className="section-heading">
            <h2>待映射基金</h2>
            <Pill tone="amber">{pendingFundNames.length} 只</Pill>
          </div>
          <div className="fund-list dense">
            {pendingFundNames.map((name) => (
              <div className="fund-row" key={name}>
                <div>
                  <strong>{name}</strong>
                  <span className="muted">等待确认基金代码 / 估值规则</span>
                </div>
                <Pill tone="blue">加入自选</Pill>
              </div>
            ))}
          </div>
        </article>
      </section>
    </ScreenShell>
  );
}

function DetailScreen({ fund, navigate }: { fund: DetailFund; navigate: (screen: Screen) => void }) {
  return (
    <ScreenShell>
      <header className="sub-header detail-header">
        <button className="ghost-button" type="button" aria-label="← 首页" onClick={() => navigate('overview')}>
          <ArrowLeft size={15} /> 首页
        </button>
        <div className="detail-title-row">
          <h1>{fund.name}</h1>
          <div className="quote">
            <strong>估值</strong>
            <Percent value={fund.estimateRate} />
          </div>
        </div>
        <p>{fund.phase} · {fund.source}</p>
      </header>
      <section className="screen-body">
        <article className="card holdings-card">
          <div className="section-heading">
            <h2>持仓明细</h2>
            <Pill tone="blue">Top {fund.holdings.length}</Pill>
          </div>
          <div className="holding-table">
            <div className="holding-head">
              <span>名称</span>
              <span>占比</span>
              <span>涨跌幅</span>
            </div>
            {fund.holdings.map((holding) => (
              <div className="holding-row" key={holding.name}>
                <strong>{holding.name}</strong>
                <span>{(holding.weight * 100).toFixed(2)}%</span>
                <Percent value={holding.changeRate} />
              </div>
            ))}
          </div>
        </article>
        <p className="detail-footnote">基于最近季报持仓计算，共 {fund.holdings.length} 支；盘中估值会受期货、汇率和持仓滞后影响。</p>
      </section>
    </ScreenShell>
  );
}

function SourcesScreen({ navigate }: { navigate: (screen: Screen) => void }) {
  return (
    <ScreenShell>
      <header className="sub-header">
        <button className="ghost-button" type="button" aria-label="← 首页" onClick={() => navigate('overview')}>
          <ArrowLeft size={15} /> 首页
        </button>
        <h1>数据源与规则</h1>
        <p>自用 H5 优先直连公开接口；如果 CORS 或稳定性不满足，再升级到轻量代理。</p>
      </header>
      <section className="screen-body">
        <RuleCard icon={<Database size={18} />} title="场内 ETF 行情">
          <span>东方财富 push2：价格、涨跌幅、成交额、更新时间。</span>
          <Pill tone="green">可分钟级刷新</Pill>
        </RuleCard>
        <RuleCard icon={<TrendingUp size={18} />} title="QDII / 场外基金估值">
          <span>估值参考期货、汇率、持仓权重和官方净值，官方净值通常 T+1。</span>
          <Pill tone="amber">估算非官方</Pill>
        </RuleCard>
        <RuleCard icon={<ShieldAlert size={18} />} title="透明展示 source + quoteTime" tone="red">
          <span>每条行情显示来源与时间；接口失败时保留 fallback 或上一次成功数据。</span>
          <Pill tone="red">避免误判实时性</Pill>
        </RuleCard>
      </section>
    </ScreenShell>
  );
}

function RuleCard({
  children,
  icon,
  title,
  tone = 'blue'
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  title: string;
  tone?: 'blue' | 'amber' | 'red';
}) {
  return (
    <article className={`card rule-card rule-${tone}`}>
      <h2>
        {icon}
        {title}
      </h2>
      <p>{children}</p>
    </article>
  );
}

function BottomNav({ onSources }: { onSources: () => void }) {
  return (
    <nav className="bottom-nav" aria-label="底部导航">
      <button className="active">自选</button>
      <button>组合</button>
      <button type="button" onClick={onSources}>
        数据源
      </button>
      <button>设置</button>
    </nav>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('overview');
  const [activeTab, setActiveTab] = useState<FundTab>('exchange');
  const [data, setData] = useState<MarketData>(fallbackData);
  const [selectedFund, setSelectedFund] = useState<DetailFund | null>(null);
  const [refreshStatus, setRefreshStatus] = useState<'idle' | 'loading' | 'error'>('idle');

  const refreshLabel = useMemo(() => getRefreshLabel(data.nasdaqEtfs[0]?.quoteTime), [data]);

  function openDetail(fund: DetailFund) {
    setSelectedFund(fund);
    setScreen('detail');
  }

  async function handleRefresh() {
    setRefreshStatus('loading');
    try {
      const nextData = await fetchMarketData();
      setData({
        nasdaqEtfs: nextData.nasdaqEtfs.length > 0 ? nextData.nasdaqEtfs : data.nasdaqEtfs,
        globalFunds: nextData.globalFunds.length > 0 ? nextData.globalFunds : data.globalFunds
      });
      setRefreshStatus('idle');
    } catch {
      setRefreshStatus('error');
    }
  }

  return (
    <div className="app-stage">
      {screen === 'overview' && (
        <OverviewScreen
          activeTab={activeTab}
          data={data}
          navigate={setScreen}
          onOpenDetail={openDetail}
          onRefresh={handleRefresh}
          onTabChange={setActiveTab}
          refreshLabel={refreshLabel}
          refreshStatus={refreshStatus}
        />
      )}
      {screen === 'add' && <AddScreen navigate={setScreen} />}
      {screen === 'detail' && selectedFund && <DetailScreen fund={selectedFund} navigate={setScreen} />}
      {screen === 'sources' && <SourcesScreen navigate={setScreen} />}
    </div>
  );
}
