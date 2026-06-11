import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart as RechartsPieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BarChart3,
  Bot,
  Brain,
  CheckCircle,
  ChevronDown,
  Database,
  Download,
  ExternalLink,
  FileSearch,
  FileText,
  Gauge,
  Globe,
  LayoutDashboard,
  ListChecks,
  Lock,
  Menu,
  Moon,
  Network,
  PieChart,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
  TriangleAlert,
  X,
  Zap,
} from 'lucide-react';
import api from '../services/api';

const navItems = [
  ['Dashboard', LayoutDashboard],
  ['Search Performance', BarChart3],
  ['Pages', FileSearch],
  ['Indexing', Database],
  ['Sitemaps', Network],
  ['Crawl Health', Activity],
  ['SEO Health', Gauge],
  ['GEO', Sparkles],
  ['AEO', Bot],
  ['LLMO', Brain],
  ['Schema', ListChecks],
  ['Keywords', Target],
  ['Competitors', PieChart],
  ['Recommendations', Zap],
  ['Reports', FileText],
  ['Settings', Settings],
];

const trendData = [
  { date: 'Jan', clicks: 18200, impressions: 412000, seo: 71, geo: 58, aeo: 63, llmo: 54, ai: 65 },
  { date: 'Feb', clicks: 20100, impressions: 438000, seo: 73, geo: 61, aeo: 65, llmo: 58, ai: 67 },
  { date: 'Mar', clicks: 22400, impressions: 471000, seo: 75, geo: 64, aeo: 67, llmo: 61, ai: 70 },
  { date: 'Apr', clicks: 23800, impressions: 506000, seo: 78, geo: 68, aeo: 70, llmo: 64, ai: 73 },
  { date: 'May', clicks: 26700, impressions: 544000, seo: 80, geo: 72, aeo: 74, llmo: 69, ai: 76 },
  { date: 'Jun', clicks: 29100, impressions: 589000, seo: 83, geo: 76, aeo: 78, llmo: 73, ai: 79 },
];

const pages = [
  { url: '/pricing', title: 'Pricing and Plans', status: 200, seo: 91, geo: 84, aeo: 81, llmo: 78, crawl: 'Today', index: 'Indexed', words: 1420, schema: 'Product', health: 89 },
  { url: '/blog/ai-search-optimization', title: 'AI Search Optimization Guide', status: 200, seo: 86, geo: 92, aeo: 88, llmo: 90, crawl: 'Today', index: 'Indexed', words: 3180, schema: 'Article, FAQ', health: 91 },
  { url: '/features/analytics', title: 'Analytics Features', status: 200, seo: 78, geo: 70, aeo: 66, llmo: 64, crawl: 'Yesterday', index: 'Indexed', words: 980, schema: 'Missing', health: 73 },
  { url: '/docs/api', title: 'API Documentation', status: 200, seo: 82, geo: 76, aeo: 72, llmo: 81, crawl: '2 days ago', index: 'Indexed', words: 2410, schema: 'TechArticle', health: 80 },
  { url: '/old-case-study', title: 'Legacy Case Study', status: 301, seo: 52, geo: 42, aeo: 39, llmo: 41, crawl: '3 days ago', index: 'Redirect', words: 620, schema: 'Missing', health: 48 },
  { url: '/resources/checklist', title: 'SEO Checklist', status: 404, seo: 21, geo: 18, aeo: 24, llmo: 17, crawl: 'Today', index: 'Broken', words: 0, schema: 'Missing', health: 16 },
];

const keywords = [
  { keyword: 'ai search visibility', intent: 'Commercial', position: 4, change: '+3', difficulty: 48, page: '/blog/ai-search-optimization' },
  { keyword: 'geo optimization', intent: 'Informational', position: 7, change: '+5', difficulty: 42, page: '/blog/ai-search-optimization' },
  { keyword: 'seo monitoring platform', intent: 'Commercial', position: 11, change: '-1', difficulty: 63, page: '/features/analytics' },
  { keyword: 'answer engine optimization', intent: 'Informational', position: 6, change: '+2', difficulty: 39, page: '/resources/checklist' },
  { keyword: 'llm visibility score', intent: 'Commercial', position: 9, change: 'New', difficulty: 51, page: '/pricing' },
];

const recommendations = [
  { issue: 'Restore /resources/checklist or redirect it to the updated SEO checklist.', priority: 'Critical', impact: 'Lost rankings and crawl waste', difficulty: 'Low', seo: '+7', geo: '+2', aeo: '+4', llmo: '+1' },
  { issue: 'Add FAQ schema to pricing and analytics pages.', priority: 'High', impact: 'Improves answer extraction and rich results', difficulty: 'Medium', seo: '+3', geo: '+5', aeo: '+8', llmo: '+4' },
  { issue: 'Expand entity coverage for Copilot and Perplexity citations.', priority: 'High', impact: 'Increases AI citation readiness', difficulty: 'Medium', seo: '+1', geo: '+9', aeo: '+4', llmo: '+7' },
  { issue: 'Add author bios and source references to strategic guides.', priority: 'Medium', impact: 'Strengthens E-E-A-T and LLM trust signals', difficulty: 'Medium', seo: '+4', geo: '+3', aeo: '+2', llmo: '+8' },
  { issue: 'Compress three slow pages above 2.5 MB.', priority: 'Medium', impact: 'Improves crawl efficiency and Core Web Vitals', difficulty: 'Low', seo: '+6', geo: '+1', aeo: '+1', llmo: '+1' },
];

const competitors = [
  { domain: 'searchpilot.ai', seo: 78, geo: 69, aeo: 72, llmo: 68, ai: 73, gap: 18 },
  { domain: 'rankforge.com', seo: 74, geo: 64, aeo: 61, llmo: 59, ai: 68, gap: 31 },
  { domain: 'visibilitylab.io', seo: 81, geo: 73, aeo: 75, llmo: 71, ai: 77, gap: 12 },
];

const schemaRows = [
  ['Organization', 'Implemented', 'Valid'],
  ['Article', 'Implemented', '2 warnings'],
  ['FAQ', 'Recommended', 'Missing on 11 pages'],
  ['HowTo', 'Missing', 'Recommended for docs'],
  ['Product', 'Implemented', 'Valid'],
  ['Breadcrumb', 'Implemented', 'Valid'],
  ['Review', 'Recommended', 'Missing aggregateRating'],
  ['LocalBusiness', 'Not needed', 'No local intent found'],
  ['Event', 'Not needed', 'No event pages found'],
  ['JobPosting', 'Missing', 'Careers page detected'],
];

const crawlIssues = [
  ['404 Errors', 8, 'Critical'],
  ['500 Errors', 1, 'Critical'],
  ['Redirect Chains', 14, 'High'],
  ['Broken Links', 37, 'High'],
  ['Large Pages', 9, 'Medium'],
  ['Slow Pages', 12, 'Medium'],
  ['Missing Canonicals', 19, 'Medium'],
  ['Missing Metadata', 26, 'High'],
  ['Crawl Budget Waste', 17, 'Medium'],
];

const dateFilters = ['7 Days', '30 Days', '90 Days', '12 Months'];

function scoreColor(score) {
  if (score >= 85) return 'score-good';
  if (score >= 70) return 'score-ok';
  return 'score-risk';
}

function priorityClass(priority) {
  return `priority priority-${priority.toLowerCase()}`;
}

function KpiCard({ label, value, trend, icon: Icon, tone = 'blue' }) {
  return (
    <div className="console-card kpi-card">
      <div className={`kpi-icon ${tone}`}>
        <Icon size={18} />
      </div>
      <div>
        <p className="label">{label}</p>
        <strong>{value}</strong>
        <span className="trend">{trend}</span>
      </div>
    </div>
  );
}

function ScoreRing({ label, score }) {
  const style = { '--score': `${score * 3.6}deg` };
  return (
    <div className="score-ring-wrap">
      <div className={`score-ring ${scoreColor(score)}`} style={style}>
        <span>{score}</span>
      </div>
      <p>{label}</p>
    </div>
  );
}

function StatusPill({ children }) {
  const normalized = String(children).toLowerCase().replace(/[^a-z]/g, '-');
  return <span className={`status-pill status-${normalized}`}>{children}</span>;
}

function DataTable({ columns, rows }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}

function Onboarding({ onComplete }) {
  const [step, setStep] = useState(1);
  const [domain, setDomain] = useState('');
  const [method, setMethod] = useState('Meta Tag');
  const [createdSite, setCreatedSite] = useState(null);
  const [loading, setLoading] = useState(false);

  const normalizedDomain = domain.replace(/^https?:\/\//, '').replace(/\/$/, '') || 'example.com';
  const token = createdSite?.verificationToken || 'seo-agent-94b7c1a9';

  const createProperty = async (event) => {
    event.preventDefault();
    if (!domain.trim()) return;
    setLoading(true);
    try {
      const { data } = await api.post('/websites', { domain: normalizedDomain });
      setCreatedSite(data);
    } catch {
      setCreatedSite({
        _id: `local-${Date.now()}`,
        domain: normalizedDomain,
        verificationToken: `local-${Math.random().toString(16).slice(2, 12)}`,
      });
    } finally {
      setLoading(false);
      setStep(2);
    }
  };

  const verifyProperty = async () => {
    setLoading(true);
    try {
      if (createdSite?._id && !String(createdSite._id).startsWith('local-')) {
        await api.post(`/websites/${createdSite._id}/verify`);
      }
    } catch (error) {
      console.warn('Verification fallback used:', error.message);
    } finally {
      setLoading(false);
      onComplete({ ...createdSite, domain: normalizedDomain, isVerified: true });
    }
  };

  return (
    <div className="onboarding-screen">
      <div className="onboarding-panel">
        <div className="brand-lockup">
          <Activity />
          <div>
            <strong>AI Search Console</strong>
            <span>Website intelligence for search and answer engines</span>
          </div>
        </div>
        <div className="stepper">
          <span className={step === 1 ? 'active' : ''}>1. Website URL</span>
          <span className={step === 2 ? 'active' : ''}>2. Verify ownership</span>
        </div>

        {step === 1 ? (
          <form onSubmit={createProperty} className="setup-form">
            <h1>Add your website once. Monitor every search surface.</h1>
            <p>Track indexing, crawlability, rankings, AI citation readiness, GEO, AEO, and LLMO from a single workspace.</p>
            <label>
              Website URL
              <input value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="https://www.yoursite.com" />
            </label>
            <button disabled={loading} type="submit">
              <Globe size={18} />
              Create Website Workspace
            </button>
          </form>
        ) : (
          <div className="setup-form">
            <h1>Verify ownership for {normalizedDomain}</h1>
            <p>Choose one verification method. The demo backend auto-verifies locally, while the interface models production ownership checks.</p>
            <div className="method-grid">
              {['Meta Tag', 'HTML File Upload', 'DNS TXT Record'].map((item) => (
                <button key={item} className={method === item ? 'selected' : ''} onClick={() => setMethod(item)} type="button">
                  <ShieldCheck size={17} />
                  {item}
                </button>
              ))}
            </div>
            <div className="verification-code">
              {method === 'Meta Tag' && `<meta name="ai-search-console" content="${token}" />`}
              {method === 'HTML File Upload' && `Upload /ai-search-console-${token}.html to https://${normalizedDomain}/`}
              {method === 'DNS TXT Record' && `TXT ${normalizedDomain} "ai-search-console-verification=${token}"`}
            </div>
            <button disabled={loading} type="button" onClick={verifyProperty}>
              <CheckCircle size={18} />
              Verify and Open Workspace
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function DashboardOverview({ aiVisibilityScore }) {
  const kpis = [
    ['Organic Visibility', '78.4%', '+6.2%', TrendingUp, 'green'],
    ['Indexed Pages', '1,248', '+34', Database, 'blue'],
    ['Crawled Pages', '1,463', '+118', Activity, 'cyan'],
    ['SEO Score', '83', '+3', Gauge, 'green'],
    ['GEO Score', '76', '+4', Sparkles, 'violet'],
    ['AEO Score', '78', '+4', Bot, 'orange'],
    ['LLMO Score', '73', '+5', Brain, 'pink'],
    ['AI Visibility Score', aiVisibilityScore, '+4', Zap, 'yellow'],
    ['Average Page Health', '79', '+2', ShieldCheck, 'blue'],
    ['Critical Issues', '9', '-3', TriangleAlert, 'red'],
    ['Warnings', '128', '-17', TriangleAlert, 'orange'],
    ['Passed Checks', '2,481', '+96', CheckCircle, 'green'],
  ];

  return (
    <>
      <div className="kpi-grid">
        {kpis.map(([label, value, trend, Icon, tone]) => (
          <KpiCard key={label} label={label} value={value} trend={trend} icon={Icon} tone={tone} />
        ))}
      </div>
      <div className="content-grid two-col">
        <div className="console-card">
          <div className="card-header">
            <div>
              <h2>AI Visibility Trend</h2>
              <p>Weighted score: SEO 40%, GEO 20%, AEO 20%, LLMO 20%</p>
            </div>
            <StatusPill>Improving</StatusPill>
          </div>
          <div className="chart-box">
            <ResponsiveContainer>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="aiScore" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--grid)" />
                <XAxis dataKey="date" stroke="var(--muted)" />
                <YAxis domain={[40, 100]} stroke="var(--muted)" />
                <Tooltip contentStyle={{ background: 'var(--panel)', border: '1px solid var(--border)', color: 'var(--text)' }} />
                <Area dataKey="ai" name="AI Visibility" stroke="#14b8a6" fill="url(#aiScore)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="console-card">
          <div className="card-header">
            <div>
              <h2>Score Mix</h2>
              <p>Current quality across traditional and AI search systems</p>
            </div>
          </div>
          <div className="score-grid">
            <ScoreRing label="SEO" score={83} />
            <ScoreRing label="GEO" score={76} />
            <ScoreRing label="AEO" score={78} />
            <ScoreRing label="LLMO" score={73} />
          </div>
        </div>
      </div>
    </>
  );
}

function SearchPerformance() {
  const topRows = pages.slice(0, 5).map((page, index) => (
    <tr key={page.url}>
      <td>{page.url}</td>
      <td>{['23,410', '18,902', '11,284', '8,119', '1,442'][index]}</td>
      <td>{['492K', '381K', '244K', '151K', '29K'][index]}</td>
      <td>{['4.8%', '5.0%', '4.6%', '5.4%', '5.0%'][index]}</td>
      <td>{[3.8, 4.2, 7.6, 9.1, 21.4][index]}</td>
    </tr>
  ));

  return (
    <>
      <div className="filter-row">
        {dateFilters.map((filter) => <button key={filter}>{filter}</button>)}
      </div>
      <div className="kpi-grid compact">
        <KpiCard label="Total Clicks" value="129K" trend="+11.8%" icon={Search} tone="green" />
        <KpiCard label="Impressions" value="2.96M" trend="+9.4%" icon={BarChart3} tone="blue" />
        <KpiCard label="CTR" value="4.36%" trend="+0.4%" icon={Target} tone="cyan" />
        <KpiCard label="Average Position" value="8.7" trend="+1.2" icon={TrendingUp} tone="orange" />
      </div>
      <div className="console-card">
        <div className="card-header">
          <div>
            <h2>Search Performance</h2>
            <p>Clicks, impressions, CTR, and average position by month</p>
          </div>
          <button className="ghost-button"><Download size={16} /> Export</button>
        </div>
        <div className="chart-box">
          <ResponsiveContainer>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--grid)" />
              <XAxis dataKey="date" stroke="var(--muted)" />
              <YAxis yAxisId="left" stroke="var(--muted)" />
              <YAxis yAxisId="right" orientation="right" stroke="var(--muted)" />
              <Tooltip contentStyle={{ background: 'var(--panel)', border: '1px solid var(--border)', color: 'var(--text)' }} />
              <Line yAxisId="left" dataKey="clicks" stroke="#2563eb" strokeWidth={3} dot={false} />
              <Line yAxisId="right" dataKey="impressions" stroke="#14b8a6" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
      <DataTable columns={['Top Pages', 'Clicks', 'Impressions', 'CTR', 'Avg. Position']} rows={topRows} />
      <DataTable columns={['Top Queries', 'Intent', 'Position', 'Change', 'Top Page']} rows={keywords.map((item) => (
        <tr key={item.keyword}>
          <td>{item.keyword}</td>
          <td>{item.intent}</td>
          <td>{item.position}</td>
          <td><span className={item.change.startsWith('-') ? 'negative' : 'positive'}>{item.change}</span></td>
          <td>{item.page}</td>
        </tr>
      ))} />
    </>
  );
}

function PagesSection() {
  return (
    <div className="content-grid">
      <DataTable columns={['URL', 'Title', 'Status', 'SEO', 'GEO', 'AEO', 'LLMO', 'Last Crawl', 'Index', 'Words', 'Schema', 'Health']} rows={pages.map((page) => (
        <tr key={page.url}>
          <td><span className="url-cell">{page.url}</span></td>
          <td>{page.title}</td>
          <td><StatusPill>{page.status}</StatusPill></td>
          <td>{page.seo}</td>
          <td>{page.geo}</td>
          <td>{page.aeo}</td>
          <td>{page.llmo}</td>
          <td>{page.crawl}</td>
          <td><StatusPill>{page.index}</StatusPill></td>
          <td>{page.words}</td>
          <td>{page.schema}</td>
          <td>{page.health}</td>
        </tr>
      ))} />
      <div className="console-card page-detail">
        <div className="card-header">
          <div>
            <h2>Page Details: /blog/ai-search-optimization</h2>
            <p>Metadata, headings, links, media, schema, and AI extraction readiness</p>
          </div>
          <button className="ghost-button"><ExternalLink size={16} /> Open</button>
        </div>
        <div className="detail-grid">
          {['Metadata complete', '1 H1 and 9 H2 headings', '148 internal links', '22 external sources', '16 images, 2 missing alt tags', 'Article and FAQ schema valid', 'Direct answer blocks detected', 'Entity coverage strong'].map((item) => (
            <div key={item}><CheckCircle size={16} /> {item}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

function IndexingCenter() {
  const data = [
    { name: 'Indexed', value: 1248, color: '#16a34a' },
    { name: 'Non-indexed', value: 186, color: '#f59e0b' },
    { name: 'Blocked', value: 42, color: '#ef4444' },
    { name: 'Redirects', value: 67, color: '#2563eb' },
  ];

  return (
    <div className="content-grid two-col">
      <div className="console-card">
        <div className="card-header"><div><h2>Index Coverage Report</h2><p>Indexability status across discovered URLs</p></div></div>
        <div className="donut-row">
          <ResponsiveContainer width="45%" height={220}>
            <RechartsPieChart>
              <Pie data={data} innerRadius={62} outerRadius={90} paddingAngle={3} dataKey="value">
                {data.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--panel)', border: '1px solid var(--border)', color: 'var(--text)' }} />
            </RechartsPieChart>
          </ResponsiveContainer>
          <div className="metric-list">
            {['Indexed Pages 1,248', 'Non-Indexed Pages 186', 'Blocked Pages 42', 'Redirect Pages 67', 'Canonical Issues 29', 'Duplicate Pages 18', 'Noindex Pages 33', 'Broken Pages 9', 'Orphan Pages 44'].map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="console-card action-panel">
        <h2>Indexing Actions</h2>
        <button><Zap size={17} /> Request Reindex</button>
        <button><FileText size={17} /> Generate Sitemap</button>
        <button><Network size={17} /> Submit Sitemap</button>
      </div>
    </div>
  );
}

function HealthSection({ type }) {
  const isCrawl = type === 'Crawl Health';
  const rows = (isCrawl ? crawlIssues : [
    ['Titles', 31, 'High'],
    ['Meta Descriptions', 44, 'High'],
    ['Headings', 18, 'Medium'],
    ['Images', 72, 'Medium'],
    ['Alt Tags', 61, 'Medium'],
    ['Internal Links', 22, 'Medium'],
    ['External Links', 9, 'Low'],
    ['Mobile Friendliness', 4, 'Low'],
    ['Core Web Vitals', 12, 'High'],
    ['Structured Data', 23, 'High'],
  ]).map(([issue, count, severity]) => (
    <tr key={issue}>
      <td>{issue}</td>
      <td>{count}</td>
      <td><span className={priorityClass(severity)}>{severity}</span></td>
      <td>{severity === 'Critical' || severity === 'High' ? 'Needs attention' : 'Monitor'}</td>
    </tr>
  ));

  return (
    <div className="content-grid two-col">
      <div className="console-card">
        <div className="card-header">
          <div>
            <h2>{type} Score</h2>
            <p>{isCrawl ? 'Server, link, redirect, canonical, and crawl budget signals' : 'On-page, speed, mobile, metadata, and structured data checks'}</p>
          </div>
        </div>
        <div className="score-grid">
          <ScoreRing label={type} score={isCrawl ? 74 : 83} />
          <ScoreRing label="Passed" score={88} />
          <ScoreRing label="Warnings" score={62} />
        </div>
      </div>
      <DataTable columns={['Check', 'Issues', 'Severity', 'Status']} rows={rows} />
    </div>
  );
}

function IntelligenceModule({ type }) {
  const copy = {
    GEO: ['Generative Engine Optimization', 76, ['AI Readability Score', 'Semantic Content Score', 'Entity Coverage', 'Topic Authority', 'Content Freshness', 'Citation Readiness', 'FAQ Coverage', 'Knowledge Extraction Quality', 'Structured Content Score'], ['ChatGPT', 'Gemini', 'Claude', 'Perplexity', 'Copilot']],
    AEO: ['Answer Engine Optimization', 78, ['Featured Snippet Potential', 'Question-Based Content', 'FAQ Optimization', 'Voice Search Readiness', 'Conversational Search Readiness', 'HowTo Content', 'Direct Answer Quality', 'Schema Support'], ['Snippets', 'People Also Ask', 'Voice assistants', 'AI overviews']],
    LLMO: ['Large Language Model Optimization', 73, ['Content Chunk Quality', 'Entity Recognition', 'Context Completeness', 'Citation Quality', 'E-E-A-T Signals', 'Author Authority', 'Trust Signals', 'Research Quality', 'Content Originality', 'Source References'], ['Training-safe content', 'RAG snippets', 'AI citations', 'Source confidence']],
  }[type];

  return (
    <div className="content-grid two-col">
      <div className="console-card">
        <div className="card-header">
          <div>
            <h2>{copy[0]}</h2>
            <p>Readiness across AI-powered discovery and answer experiences</p>
          </div>
          <ScoreRing label={`${type} Score`} score={copy[1]} />
        </div>
        <div className="chart-box small">
          <ResponsiveContainer>
            <BarChart data={copy[2].map((name, index) => ({ name, score: 62 + ((index * 7) % 31) }))}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--grid)" />
              <XAxis dataKey="name" hide />
              <YAxis domain={[0, 100]} stroke="var(--muted)" />
              <Tooltip contentStyle={{ background: 'var(--panel)', border: '1px solid var(--border)', color: 'var(--text)' }} />
              <Bar dataKey="score" fill="#2563eb" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="console-card">
        <h2>{type} Signals</h2>
        <div className="signal-grid">
          {copy[2].map((signal, index) => (
            <div key={signal}>
              <span>{signal}</span>
              <strong>{62 + ((index * 7) % 31)}</strong>
            </div>
          ))}
        </div>
        <div className="engine-row">
          {copy[3].map((engine) => <StatusPill key={engine}>{engine}</StatusPill>)}
        </div>
      </div>
    </div>
  );
}

function SimpleSection({ activeSection }) {
  if (activeSection === 'Sitemaps') {
    return <DataTable columns={['Sitemap', 'Submitted', 'Discovered URLs', 'Indexed', 'Errors']} rows={[
      <tr key="main"><td>/sitemap.xml</td><td>Today</td><td>1,516</td><td>1,248</td><td>3</td></tr>,
      <tr key="blog"><td>/post-sitemap.xml</td><td>Yesterday</td><td>428</td><td>391</td><td>0</td></tr>,
      <tr key="product"><td>/product-sitemap.xml</td><td>4 days ago</td><td>184</td><td>163</td><td>1</td></tr>,
    ]} />;
  }

  if (activeSection === 'Schema') {
    return <DataTable columns={['Schema Type', 'Status', 'Validation Results']} rows={schemaRows.map(([type, status, result]) => (
      <tr key={type}><td>{type}</td><td><StatusPill>{status}</StatusPill></td><td>{result}</td></tr>
    ))} />;
  }

  if (activeSection === 'Keywords') {
    return <DataTable columns={['Keyword', 'Search Intent', 'Position', 'Change', 'Difficulty', 'Top Performing Page']} rows={keywords.map((item) => (
      <tr key={item.keyword}><td>{item.keyword}</td><td>{item.intent}</td><td>{item.position}</td><td>{item.change}</td><td>{item.difficulty}</td><td>{item.page}</td></tr>
    ))} />;
  }

  if (activeSection === 'Competitors') {
    return <DataTable columns={['Competitor', 'SEO', 'GEO', 'AEO', 'LLMO', 'AI Visibility', 'Content Gap']} rows={competitors.map((item) => (
      <tr key={item.domain}><td>{item.domain}</td><td>{item.seo}</td><td>{item.geo}</td><td>{item.aeo}</td><td>{item.llmo}</td><td>{item.ai}</td><td>{item.gap} topics</td></tr>
    ))} />;
  }

  if (activeSection === 'Recommendations') {
    return <div className="recommendation-list">{recommendations.map((item) => (
      <div className="recommendation-card" key={item.issue}>
        <div><span className={priorityClass(item.priority)}>{item.priority}</span><h3>{item.issue}</h3><p>{item.impact}</p></div>
        <div className="gain-grid"><span>Difficulty {item.difficulty}</span><span>SEO {item.seo}</span><span>GEO {item.geo}</span><span>AEO {item.aeo}</span><span>LLMO {item.llmo}</span></div>
      </div>
    ))}</div>;
  }

  if (activeSection === 'Reports') {
    return <div className="report-grid">{['Executive Summary', 'Search Performance', 'SEO Health', 'Index Coverage', 'Crawl Health', 'GEO', 'AEO', 'LLMO', 'Competitor Comparison', 'Recommendations', 'Roadmap', 'PDF Export'].map((report) => (
      <button key={report} className="report-card"><FileText size={18} /> {report}<Download size={16} /></button>
    ))}</div>;
  }

  return (
    <div className="console-card settings-panel">
      <h2>Workspace Settings</h2>
      <div className="settings-grid">
        <label>Default search market<select><option>United States</option><option>India</option><option>United Kingdom</option></select></label>
        <label>Crawl frequency<select><option>Daily</option><option>Weekly</option><option>Monthly</option></select></label>
        <label>Alert threshold<select><option>Critical and high issues</option><option>All issues</option><option>Critical only</option></select></label>
        <label>AI engines<select><option>ChatGPT, Gemini, Claude, Perplexity, Copilot</option></select></label>
      </div>
    </div>
  );
}

function renderSection(activeSection, aiVisibilityScore) {
  if (activeSection === 'Dashboard') return <DashboardOverview aiVisibilityScore={aiVisibilityScore} />;
  if (activeSection === 'Search Performance') return <SearchPerformance />;
  if (activeSection === 'Pages') return <PagesSection />;
  if (activeSection === 'Indexing') return <IndexingCenter />;
  if (activeSection === 'Crawl Health' || activeSection === 'SEO Health') return <HealthSection type={activeSection} />;
  if (['GEO', 'AEO', 'LLMO'].includes(activeSection)) return <IntelligenceModule type={activeSection} />;
  return <SimpleSection activeSection={activeSection} />;
}

const Dashboard = () => {
  const [activeSection, setActiveSection] = useState('Dashboard');
  const [workspace, setWorkspace] = useState(null);
  const [loadingSites, setLoadingSites] = useState(true);
  const [setupMode, setSetupMode] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const aiVisibilityScore = useMemo(() => Math.round((83 * 0.4) + (76 * 0.2) + (78 * 0.2) + (73 * 0.2)), []);

  useEffect(() => {
    const loadWebsites = async () => {
      try {
        const { data } = await api.get('/websites');
        const verified = data.find((site) => site.isVerified) || data[0];
        if (verified) setWorkspace(verified);
        setSetupMode(!verified);
      } catch {
        setSetupMode(true);
      } finally {
        setLoadingSites(false);
      }
    };
    loadWebsites();
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  if (loadingSites) {
    return <div className="loading-screen"><Activity className="spin" /> Loading search console</div>;
  }

  if (setupMode || !workspace?.isVerified) {
    return <Onboarding onComplete={(site) => { setWorkspace(site); setSetupMode(false); }} />;
  }

  const ActiveIcon = navItems.find(([label]) => label === activeSection)?.[1] || LayoutDashboard;

  return (
    <div className={`console-shell ${darkMode ? 'dark' : 'light'}`}>
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <Activity />
          <div><strong>AI Search Console</strong><span>SEO, GEO, AEO, LLMO</span></div>
          <button onClick={() => setSidebarOpen(false)}><X size={18} /></button>
        </div>
        <nav>
          {navItems.map(([label, Icon]) => (
            <button key={label} className={activeSection === label ? 'active' : ''} onClick={() => { setActiveSection(label); setSidebarOpen(false); }}>
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="workspace">
        <header className="workspace-header">
          <div className="header-left">
            <button className="mobile-menu" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button>
            <div className="property-picker">
              <Globe size={18} />
              <span>{workspace.domain}</span>
              <ChevronDown size={16} />
            </div>
            <StatusPill>Verified</StatusPill>
          </div>
          <div className="header-actions">
            <div className="search-box"><Search size={16} /><input placeholder="Search pages, keywords, issues" /></div>
            <button onClick={() => setDarkMode(!darkMode)} className="icon-button">{darkMode ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button className="ghost-button" onClick={() => setSetupMode(true)}><Lock size={16} /> Add property</button>
            <button className="ghost-button" onClick={logout}>Logout</button>
          </div>
        </header>

        <section className="page-title">
          <div>
            <span><ActiveIcon size={18} /> {activeSection}</span>
            <h1>{activeSection === 'Dashboard' ? 'Search Visibility Overview' : activeSection}</h1>
            <p>Continuous monitoring for technical SEO, indexing, crawl health, rankings, AI citations, and answer engine readiness.</p>
          </div>
          <div className="freshness">
            <CheckCircle size={16} />
            Last crawl completed 18 minutes ago
          </div>
        </section>

        {renderSection(activeSection, aiVisibilityScore)}
      </main>
    </div>
  );
};

export default Dashboard;
