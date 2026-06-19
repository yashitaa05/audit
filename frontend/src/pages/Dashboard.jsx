import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle,
  FileSearch,
  Gauge,
  Globe,
  LayoutDashboard,
  ListChecks,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Target,
  TriangleAlert,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';

const auditSteps = [
  'Validating URL',
  'Fetching website HTML',
  'Extracting metadata',
  'Checking SEO',
  'Checking AEO',
  'Checking GEO',
  'Checking LLMO',
  'Checking Security',
  'Calculating overall score',
  'Generating final report',
];

const navItems = [
  ['Overview', LayoutDashboard],
  ['SEO', Gauge],
  ['AEO', Search],
  ['GEO', Target],
  ['LLMO', ListChecks],
  ['Security', ShieldCheck],
];

function scoreColor(score = 0) {
  if (score >= 85) return 'score-good';
  if (score >= 70) return 'score-ok';
  return 'score-risk';
}

function priorityClass(priority) {
  return `priority priority-${String(priority).toLowerCase()}`;
}

function validateUrl(value) {
  try {
    const parsed = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return ['http:', 'https:'].includes(parsed.protocol) && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

function normalizeInputUrl(value) {
  return /^https?:\/\//i.test(value.trim()) ? value.trim() : `https://${value.trim()}`;
}

function mergeAudit(current, partial) {
  const next = {
    ...(current || {}),
    ...partial,
  };
  const scores = ['seo', 'aeo', 'geo', 'llmo', 'security']
    .map((key) => next[key]?.score)
    .filter((score) => Number.isFinite(score));

  if (scores.length) {
    next.overallScore = Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
  }

  return next;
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

function ScoreRing({ label, score = 0 }) {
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
  const normalized = String(children || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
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

function EmptyState({ title, detail, action }) {
  return (
    <div className="console-card empty-state">
      <FileSearch size={22} />
      <h2>{title}</h2>
      <p>{detail}</p>
      {action}
    </div>
  );
}

function UrlInput({ onSubmit, loading, error }) {
  const [url, setUrl] = useState('');
  const invalid = url.trim() && !validateUrl(url.trim());

  const submit = (event) => {
    event.preventDefault();
    if (!validateUrl(url.trim())) return;
    onSubmit(normalizeInputUrl(url));
  };

  return (
    <div className="onboarding-screen">
      <div className="onboarding-panel">
        <div className="brand-lockup">
          <Activity />
          <div>
            <strong>Auditfy Search Console</strong>
            <span>Public AEO, GEO, LLMO, SEO, and security audit</span>
          </div>
        </div>
        <form onSubmit={submit} className="setup-form public-audit-form">
          <h1>Run a live audit for any website URL.</h1>
          <p>Enter one URL to fetch the page, inspect its HTML and headers, and stream module results as each audit finishes.</p>
          <label>
            Website URL
            <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://www.example.com" />
          </label>
          {invalid ? <p className="form-error">Enter a valid http or https website URL.</p> : null}
          {error ? <p className="form-error">{error}</p> : null}
          <button disabled={loading || !validateUrl(url.trim())} type="submit">
            <Globe size={18} />
            {loading ? 'Starting Audit' : 'Start Audit'}
          </button>
        </form>
      </div>
    </div>
  );
}

function AuditProgress({ progress, active }) {
  const percent = progress?.percent || 0;
  const activeStep = progress?.step || auditSteps[0];

  return (
    <div className="crawl-progress audit-progress">
      <div>
        <strong>{active ? activeStep : 'Audit complete'}</strong>
        <span>{percent}% complete</span>
      </div>
      <div className="progress-track"><span style={{ width: `${percent}%` }} /></div>
      <div className="audit-step-grid">
        {auditSteps.map((step, index) => {
          const done = progress?.stepIndex > index || (!active && percent === 100);
          const current = progress?.step === step && active;
          return (
            <div key={step} className={done ? 'done' : current ? 'current' : ''}>
              {done ? <CheckCircle size={15} /> : current ? <Activity className="spin" size={15} /> : <span />}
              {step}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ModulePlaceholder({ name }) {
  return (
    <div className="console-card module-placeholder">
      <div className="skeleton-line short" />
      <div className="skeleton-ring" />
      <p>{name} results will appear as soon as that module finishes.</p>
    </div>
  );
}

function ChecksTable({ module }) {
  const checks = [
    ...(module?.passed || module?.passedChecks || []).map((label) => ({ label, status: 'pass', evidence: label, suggestion: '' })),
    ...(module?.warnings || module?.warningChecks || []).map((label) => ({ label, status: 'warning', evidence: label, suggestion: '' })),
    ...(module?.failed || module?.failedChecks || []).map((label) => ({ label, status: 'fail', evidence: label, suggestion: '' })),
    ...(module?.unableToVerify || []).map((check) => typeof check === 'string' ? ({ label: check, status: 'unable', evidence: check, suggestion: '' }) : check),
  ].map((check, index) => typeof check === 'string' ? ({ key: `${check}-${index}`, label: check, status: 'pass', evidence: check, suggestion: '' }) : ({ key: check.key || `${check.label}-${index}`, ...check }));

  if (!checks.length) {
    return <EmptyState title="No checks available yet" detail="This module is still running or returned no check data." />;
  }

  return (
    <DataTable columns={['Check', 'Status', 'Evidence', 'Recommended fix']} rows={checks.map((check) => (
      <tr key={check.key}>
        <td>{check.label}</td>
        <td><StatusPill>{check.status}</StatusPill></td>
        <td>{check.evidence || check.label}</td>
        <td>{check.suggestion || 'See module suggestions.'}</td>
      </tr>
    ))} />
  );
}

function RecommendationList({ title, items = [] }) {
  if (!items.length) return null;

  return (
    <div className="console-card">
      <h2>{title}</h2>
      <div className="metric-list">
        {items.map((item) => (
          <span key={typeof item === 'string' ? item : `${item.issue}-${item.fix}`}>
            {typeof item === 'string' ? item : `${item.issue}: ${item.fix}`}
          </span>
        ))}
      </div>
    </div>
  );
}

function Overview({ audit, running }) {
  const modules = ['seo', 'aeo', 'geo', 'llmo', 'security'];
  const chartRows = modules.map((key) => ({
    name: key.toUpperCase(),
    score: audit?.[key]?.score || 0,
  }));

  return (
    <>
      <div className="kpi-grid">
        <KpiCard label="Overall Score" value={String(audit?.overallScore || 0)} trend={running ? 'Updating' : 'Final'} icon={BarChart3} tone="blue" />
        <KpiCard label="SEO Score" value={String(audit?.seo?.score || 0)} trend={audit?.seo ? audit.seo.status : 'Pending'} icon={Gauge} tone="green" />
        <KpiCard label="AEO Score" value={String(audit?.aeo?.score || 0)} trend={audit?.aeo ? audit.aeo.status : 'Pending'} icon={Search} tone="cyan" />
        <KpiCard label="GEO Score" value={String(audit?.geo?.score || 0)} trend={audit?.geo ? audit.geo.status : 'Pending'} icon={Target} tone="violet" />
        <KpiCard label="LLMO Score" value={String(audit?.llmo?.score || 0)} trend={audit?.llmo ? audit.llmo.status : 'Pending'} icon={ListChecks} tone="pink" />
        <KpiCard label="Security Score" value={String(audit?.security?.score || 0)} trend={audit?.security ? audit.security.riskLevel : 'Pending'} icon={ShieldCheck} tone="orange" />
      </div>
      <div className="content-grid two-col">
        <div className="console-card">
          <div className="card-header">
            <div>
              <h2>Module Scores</h2>
              <p>Deterministic scores from fetched HTML, metadata, links, schema, and headers</p>
            </div>
            <StatusPill>{running ? 'Live' : 'Complete'}</StatusPill>
          </div>
          <div className="chart-box small">
            <div className="fixed-chart" style={{ height: 260 }}>
              <BarChart data={chartRows} width={720} height={260}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--grid)" />
                <XAxis dataKey="name" stroke="var(--muted)" />
                <YAxis domain={[0, 100]} stroke="var(--muted)" />
                <Tooltip contentStyle={{ background: 'var(--panel)', border: '1px solid var(--border)', color: 'var(--text)' }} />
                <Bar dataKey="score" fill="#14b8a6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </div>
          </div>
        </div>
        <div className="console-card">
          <div className="card-header">
            <div>
              <h2>Score Rings</h2>
              <p>Results update as modules complete</p>
            </div>
          </div>
          <div className="score-grid gsc-score-grid">
            <ScoreRing label="Overall" score={audit?.overallScore || 0} />
            <ScoreRing label="SEO" score={audit?.seo?.score || 0} />
            <ScoreRing label="AEO" score={audit?.aeo?.score || 0} />
            <ScoreRing label="GEO" score={audit?.geo?.score || 0} />
            <ScoreRing label="LLMO" score={audit?.llmo?.score || 0} />
            <ScoreRing label="Security" score={audit?.security?.score || 0} />
          </div>
        </div>
      </div>
      {audit?.auditSource ? (
        <div className="console-card source-summary">
          <div className="card-header">
            <div>
              <h2>Fetched Source</h2>
              <p>{audit.auditSource.limitation}</p>
            </div>
            <StatusPill>Observed</StatusPill>
          </div>
          <div className="signal-grid">
            <div><span>Status</span><strong>{audit.auditSource.statusCode}</strong></div>
            <div><span>Words</span><strong>{audit.auditSource.wordCount}</strong></div>
            <div><span>H1/H2/H3</span><strong>{audit.auditSource.headingCounts?.h1 || 0}/{audit.auditSource.headingCounts?.h2 || 0}/{audit.auditSource.headingCounts?.h3 || 0}</strong></div>
            <div><span>Schema</span><strong>{audit.auditSource.schemaTypes?.length ? audit.auditSource.schemaTypes.join(', ') : 'None'}</strong></div>
            <div><span>Internal links</span><strong>{audit.auditSource.internalLinks}</strong></div>
            <div><span>External links</span><strong>{audit.auditSource.externalLinks}</strong></div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function ModuleSection({ title, module, children }) {
  if (!module) return <ModulePlaceholder name={title} />;

  return (
    <div className="content-grid">
      <div className="content-grid two-col">
        <div className="console-card inspection-summary">
          <div>
            <h2>{title}</h2>
            <p>{module.status || module.riskLevel || 'Audit module complete'}</p>
          </div>
          <ScoreRing label={`${title} Score`} score={module.score} />
        </div>
        <div className="console-card">
          <h2>Signal Summary</h2>
          <div className="signal-grid">
            <div><span>Passed</span><strong>{(module.passed || module.passedChecks || []).length}</strong></div>
            <div><span>Warnings</span><strong>{(module.warnings || module.warningChecks || []).length}</strong></div>
            <div><span>Failed</span><strong>{(module.failed || module.failedChecks || []).length}</strong></div>
            <div><span>Unable</span><strong>{module.unableToVerify?.length || 0}</strong></div>
            <div><span>Suggestions</span><strong>{module.suggestions?.length || 0}</strong></div>
          </div>
        </div>
      </div>
      {children}
      <ChecksTable module={module} />
      <RecommendationList title="Suggestions" items={module.suggestions || module.recommendedFixes || module.actionableFixes || []} />
    </div>
  );
}

function IntelligenceDetails({ module, fields }) {
  if (!module) return null;

  return (
    <div className="content-grid two-col">
      {fields.map(([title, value]) => (
        <div className="console-card" key={title}>
          <h2>{title}</h2>
          {Array.isArray(value) ? (
            <div className="metric-list">
              {value.map((item) => <span key={item}>{item}</span>)}
            </div>
          ) : (
            <p className="module-copy">{value || 'Unable to verify from the fetched page.'}</p>
          )}
        </div>
      ))}
    </div>
  );
}

const Dashboard = () => {
  const [darkMode, setDarkMode] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('Overview');
  const [audit, setAudit] = useState(null);
  const [auditUrl, setAuditUrl] = useState('');
  const [progress, setProgress] = useState({ step: auditSteps[0], stepIndex: 0, percent: 0 });
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const eventSourceRef = useRef(null);

  const ActiveIcon = navItems.find(([label]) => label === activeSection)?.[1] || LayoutDashboard;
  const visibleUrl = audit?.url || auditUrl;
  const title = activeSection === 'Overview' ? 'Audit Overview' : `${activeSection} Audit`;

  const startAudit = async (url) => {
    eventSourceRef.current?.close();
    setAudit(null);
    setAuditUrl(url);
    setError('');
    setRunning(true);
    setActiveSection('Overview');
    setProgress({ step: auditSteps[0], stepIndex: 0, percent: 2 });

    try {
      const { data } = await api.post('/audit/start', { url });
      const events = new EventSource(`http://localhost:5000/api/audit/events/${data.auditId}`);
      eventSourceRef.current = events;

      events.addEventListener('audit:progress', (event) => {
        const next = JSON.parse(event.data);
        setProgress(next);
        if (next.partial) {
          setAudit((current) => mergeAudit(current, next.partial));
        }
      });

      events.addEventListener('audit:complete', (event) => {
        const result = JSON.parse(event.data);
        setAudit(result);
        setProgress({ step: 'Generating final report', stepIndex: auditSteps.length - 1, percent: 100 });
        setRunning(false);
        events.close();
      });

      events.addEventListener('audit:error', (event) => {
        const payload = JSON.parse(event.data);
        setError(payload.message || 'Audit failed');
        setRunning(false);
        events.close();
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not start audit');
      setRunning(false);
    }
  };

  const runNewAudit = () => {
    eventSourceRef.current?.close();
    setAudit(null);
    setAuditUrl('');
    setError('');
    setRunning(false);
    setProgress({ step: auditSteps[0], stepIndex: 0, percent: 0 });
  };

  const section = useMemo(() => {
    if (activeSection === 'Overview') return <Overview audit={audit} running={running} />;
    if (activeSection === 'SEO') return <ModuleSection title="SEO" module={audit?.seo} />;
    if (activeSection === 'AEO') {
      return (
        <ModuleSection title="AEO" module={audit?.aeo}>
          <IntelligenceDetails module={audit?.aeo} fields={[
            ['Suggested FAQs', audit?.aeo?.suggestedFaqs],
            ['Featured Snippet Suggestions', audit?.aeo?.featuredSnippetSuggestions || audit?.aeo?.suggestedFeaturedSnippetAnswerBlocks],
            ['Voice Search Suggestions', audit?.aeo?.voiceSearchSuggestions || audit?.aeo?.voiceSearchOptimizationSuggestions],
          ]} />
        </ModuleSection>
      );
    }
    if (activeSection === 'GEO') {
      return (
        <ModuleSection title="GEO" module={audit?.geo}>
          <IntelligenceDetails module={audit?.geo} fields={[
            ['Entity Clarity', audit?.geo?.entityClarity || audit?.geo?.entityClarityReport],
            ['Trust Summary', audit?.geo?.trustSummary || audit?.geo?.trustAndCredibilityReport],
            ['Citation Suggestions', audit?.geo?.citationSuggestions || audit?.geo?.suggestedCitationsSourceImprovements],
          ]} />
        </ModuleSection>
      );
    }
    if (activeSection === 'LLMO') {
      return (
        <ModuleSection title="LLMO" module={audit?.llmo}>
          <IntelligenceDetails module={audit?.llmo} fields={[
            ['Brand Understanding', audit?.llmo?.brandUnderstanding || audit?.llmo?.brandUnderstandingSummary],
            ['Missing Entity Details', audit?.llmo?.missingEntityDetails],
            ['AI-readable Blocks', audit?.llmo?.aiReadableBlocks || audit?.llmo?.suggestedAiReadableContentBlocks],
            ['Schema Suggestions', audit?.llmo?.schemaSuggestions || audit?.llmo?.suggestedSchemaMarkup],
          ]} />
        </ModuleSection>
      );
    }
    return (
      <ModuleSection title="Security" module={audit?.security}>
        <div className="content-grid two-col">
          <RecommendationList title="Security Suggestions" items={audit?.security?.suggestions || audit?.security?.actionableFixes || []} />
          <div className="console-card">
            <h2>Example Recommended Headers</h2>
            <div className="metric-list">
              {Object.entries(audit?.security?.recommendedHeaders || audit?.security?.exampleRecommendedHeaders || {}).map(([header, value]) => (
                <span key={header}>{header}: {value}</span>
              ))}
            </div>
          </div>
        </div>
      </ModuleSection>
    );
  }, [activeSection, audit, running]);

  if (!audit && !running && !auditUrl) {
    return <UrlInput onSubmit={startAudit} loading={running} error={error} />;
  }

  return (
    <div className={`console-shell ${darkMode ? 'dark' : 'light'}`}>
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <Activity />
          <div><strong>Auditfy Search Console</strong><span>Public audit workspace</span></div>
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
              <span className="selected-url">{visibleUrl}</span>
            </div>
            <StatusPill>{running ? 'Running' : 'Public'}</StatusPill>
          </div>
          <div className="header-actions">
            <button onClick={() => setDarkMode(!darkMode)} className="icon-button">{darkMode ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button className="ghost-button" onClick={runNewAudit}><Activity size={16} /> Run New Audit</button>
          </div>
        </header>

        <section className="page-title">
          <div>
            <span><ActiveIcon size={18} /> {activeSection}</span>
            <h1>{title}</h1>
            <p>Live audit for <strong>{visibleUrl}</strong>{audit?.finalUrl && audit.finalUrl !== audit.url ? `, resolved to ${audit.finalUrl}` : ''}.</p>
          </div>
          <div className="freshness">
            {error ? <TriangleAlert size={16} /> : <CheckCircle size={16} />}
            {error || (audit?.createdAt ? `Report generated ${new Date(audit.createdAt).toLocaleString()}` : 'Audit in progress')}
          </div>
        </section>

        <AuditProgress progress={progress} active={running} />
        {error ? <EmptyState title="Audit failed" detail={error} action={<button className="ghost-button" onClick={runNewAudit}>Try another URL</button>} /> : section}
      </main>
    </div>
  );
};

export default Dashboard;
