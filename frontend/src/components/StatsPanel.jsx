import './StatsPanel.css';

function StatsPanel({ stats }) {
  if (!stats) return null;

  const formatTime = (ms) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  return (
    <div className="stats-panel">
      <h3 className="stats-title">Statistics</h3>
      
      <div className="stats-grid">
        <div className="stat-item">
          <span className="stat-value mono">{stats.totalPaths}</span>
          <span className="stat-label">Paths Found</span>
        </div>
        
        <div className="stat-item">
          <span className="stat-value mono">{stats.shortestLength}</span>
          <span className="stat-label">Shortest Path</span>
        </div>
        
        <div className="stat-item">
          <span className="stat-value mono">{stats.averageLength?.toFixed(1) || '-'}</span>
          <span className="stat-label">Avg Length</span>
        </div>
        
        <div className="stat-item">
          <span className="stat-value mono">{formatTime(stats.searchTime)}</span>
          <span className="stat-label">Search Time</span>
        </div>
        
        <div className="stat-item">
          <span className="stat-value mono">{stats.nodesExplored}</span>
          <span className="stat-label">Nodes Explored</span>
        </div>
      </div>

      {stats.commonIntermediates?.length > 0 && (
        <div className="common-hubs">
          <span className="hubs-label">Common Hubs:</span>
          <span className="hubs-list">
            {stats.commonIntermediates.slice(0, 3).map((hub, i) => (
              <span key={hub.article} className="hub">
                {hub.article} ({hub.count})
                {i < Math.min(stats.commonIntermediates.length, 3) - 1 && ', '}
              </span>
            ))}
          </span>
        </div>
      )}
    </div>
  );
}

export default StatsPanel;

