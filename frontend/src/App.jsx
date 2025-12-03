import { useState, useCallback, useMemo } from 'react';
import { usePathfinder } from './hooks/usePathfinder';
import SearchForm from './components/SearchForm';
import GraphVisualization from './components/GraphVisualization';
import PathList from './components/PathList';
import ArticlePreview from './components/ArticlePreview';
import StatsPanel from './components/StatsPanel';
import './App.css';

function App() {
  const { loading, error, result, findPaths, getArticleSummary, searchArticles, reset } = usePathfinder();
  
  const [selectedPath, setSelectedPath] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [articlePreview, setArticlePreview] = useState(null);
  const [showAllPaths, setShowAllPaths] = useState(true);
  const [searchParams, setSearchParams] = useState({ start: '', end: '' });

  const handleSearch = useCallback(async (start, end, maxPaths, maxDepth) => {
    setSearchParams({ start, end });
    setSelectedPath(null);
    setSelectedNode(null);
    setArticlePreview(null);
    await findPaths(start, end, maxPaths, maxDepth);
  }, [findPaths]);

  const handleNodeClick = useCallback(async (title) => {
    setSelectedNode(title);
    const summary = await getArticleSummary(title);
    if (summary) {
      setArticlePreview(summary);
    }
  }, [getArticleSummary]);

  const handlePathSelect = useCallback((pathIndex) => {
    setSelectedPath(pathIndex === selectedPath ? null : pathIndex);
  }, [selectedPath]);

  const handleExploreFrom = useCallback((title, asStart) => {
    if (asStart) {
      setSearchParams(prev => ({ ...prev, start: title }));
    } else {
      setSearchParams(prev => ({ ...prev, end: title }));
    }
    setArticlePreview(null);
  }, []);

  const handleReset = useCallback(() => {
    reset();
    setSelectedPath(null);
    setSelectedNode(null);
    setArticlePreview(null);
    setSearchParams({ start: '', end: '' });
  }, [reset]);

  // Convert paths to graph data
  const graphData = useMemo(() => {
    if (!result?.paths?.length) return null;

    const nodes = new Map();
    const links = [];
    const pathsToShow = showAllPaths ? result.paths : [result.paths[0]];

    pathsToShow.forEach((path, pathIndex) => {
      path.forEach((article, i) => {
        if (!nodes.has(article)) {
          nodes.set(article, {
            id: article,
            isStart: article === searchParams.start || i === 0,
            isEnd: article === searchParams.end || i === path.length - 1,
            pathCount: 1,
            paths: [pathIndex]
          });
        } else {
          const node = nodes.get(article);
          node.pathCount++;
          if (!node.paths.includes(pathIndex)) {
            node.paths.push(pathIndex);
          }
        }

        if (i < path.length - 1) {
          const linkId = `${article}->${path[i + 1]}`;
          const existingLink = links.find(l => l.id === linkId);
          if (!existingLink) {
            links.push({
              id: linkId,
              source: article,
              target: path[i + 1],
              pathIndex,
              paths: [pathIndex]
            });
          } else if (!existingLink.paths.includes(pathIndex)) {
            existingLink.paths.push(pathIndex);
          }
        }
      });
    });

    return {
      nodes: Array.from(nodes.values()),
      links
    };
  }, [result, showAllPaths, searchParams]);

  return (
    <div className="app">
      {/* Background */}
      <div className="background">
        <div className="stars"></div>
        <div className="grid-overlay"></div>
      </div>

      {/* Header */}
      <header className="header">
        <div className="logo">
          <svg viewBox="0 0 100 100" className="logo-icon">
            <defs>
              <linearGradient id="logo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--accent-cyan)" />
                <stop offset="100%" stopColor="var(--accent-magenta)" />
              </linearGradient>
            </defs>
            <circle cx="20" cy="50" r="8" fill="var(--accent-cyan)"/>
            <circle cx="50" cy="30" r="6" fill="var(--node-intermediate)"/>
            <circle cx="50" cy="70" r="6" fill="var(--node-intermediate)"/>
            <circle cx="80" cy="50" r="8" fill="var(--accent-magenta)"/>
            <line x1="28" y1="50" x2="44" y2="32" stroke="url(#logo-grad)" strokeWidth="2"/>
            <line x1="28" y1="50" x2="44" y2="68" stroke="url(#logo-grad)" strokeWidth="2"/>
            <line x1="56" y1="32" x2="72" y2="50" stroke="url(#logo-grad)" strokeWidth="2"/>
            <line x1="56" y1="68" x2="72" y2="50" stroke="url(#logo-grad)" strokeWidth="2"/>
          </svg>
          <div className="logo-text">
            <h1>Wikipedia Rabbit Hole</h1>
            <p>Discover the paths between knowledge</p>
          </div>
        </div>
        {result && (
          <button className="reset-btn" onClick={handleReset}>
            New Search
          </button>
        )}
      </header>

      {/* Main Content */}
      <main className="main">
        {/* Left Panel - Search */}
        <aside className="panel panel-left glass-panel">
          <SearchForm 
            onSearch={handleSearch}
            searchArticles={searchArticles}
            loading={loading}
            initialStart={searchParams.start}
            initialEnd={searchParams.end}
          />
          
          {result && (
            <div className="view-toggle">
              <label className="toggle-label">
                <input
                  type="checkbox"
                  checked={showAllPaths}
                  onChange={(e) => setShowAllPaths(e.target.checked)}
                />
                <span className="toggle-switch"></span>
                <span>Show all paths</span>
              </label>
            </div>
          )}
        </aside>

        {/* Center - Graph */}
        <section className="graph-container">
          {!result && !loading && (
            <div className="empty-state">
              <div className="empty-icon">🐇</div>
              <h2>Ready to explore?</h2>
              <p>Enter two Wikipedia articles to discover the paths between them</p>
            </div>
          )}
          
          {loading && (
            <div className="loading-state">
              <div className="loading-spinner">
                <div className="spinner-ring"></div>
                <div className="spinner-ring"></div>
                <div className="spinner-ring"></div>
              </div>
              <p>Exploring the rabbit hole...</p>
            </div>
          )}

          {error && (
            <div className="error-state">
              <div className="error-icon">⚠️</div>
              <h3>Oops!</h3>
              <p>{error}</p>
            </div>
          )}

          {result && graphData && (
            <GraphVisualization
              data={graphData}
              paths={result.paths}
              selectedPath={selectedPath}
              selectedNode={selectedNode}
              onNodeClick={handleNodeClick}
            />
          )}
        </section>

        {/* Right Panel - Preview */}
        {articlePreview && (
          <aside className="panel panel-right glass-panel">
            <ArticlePreview
              article={articlePreview}
              isStart={articlePreview.title === searchParams.start}
              isEnd={articlePreview.title === searchParams.end}
              onClose={() => setArticlePreview(null)}
              onExploreFrom={handleExploreFrom}
            />
          </aside>
        )}
      </main>

      {/* Bottom Panel - Paths & Stats */}
      {result && (
        <footer className="bottom-panel">
          <div className="bottom-content glass-panel">
            <StatsPanel stats={result.stats} />
            <PathList
              paths={result.paths}
              selectedPath={selectedPath}
              onPathSelect={handlePathSelect}
            />
          </div>
        </footer>
      )}
    </div>
  );
}

export default App;

