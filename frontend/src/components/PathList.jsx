import './PathList.css';

const PATH_COLORS = ['#00ff88', '#ffdd00', '#ff8800', '#ff5566', '#ff3366'];

function PathList({ paths, selectedPath, onPathSelect }) {
  if (!paths || paths.length === 0) return null;

  return (
    <div className="path-list">
      <h3 className="path-list-title">Discovered Paths</h3>
      <div className="paths-container">
        {paths.map((path, index) => (
          <button
            key={index}
            className={`path-item ${selectedPath === index ? 'selected' : ''}`}
            onClick={() => onPathSelect(index)}
            style={{ '--path-color': PATH_COLORS[Math.min(index, PATH_COLORS.length - 1)] }}
          >
            <span className="path-badge">{path.length - 1} hops</span>
            <span className="path-articles">
              {path.map((article, i) => (
                <span key={i}>
                  <span className={`article ${i === 0 ? 'start' : i === path.length - 1 ? 'end' : ''}`}>
                    {article}
                  </span>
                  {i < path.length - 1 && <span className="arrow">→</span>}
                </span>
              ))}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default PathList;

