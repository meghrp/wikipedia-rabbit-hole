import './ArticlePreview.css';

function ArticlePreview({ article, isStart, isEnd, onClose, onExploreFrom }) {
  if (!article) return null;

  return (
    <div className="article-preview">
      <div className="preview-header">
        <h3 className="preview-title">{article.title}</h3>
        <button className="close-btn" onClick={onClose}>×</button>
      </div>
      
      {(isStart || isEnd) && (
        <div className={`preview-badge ${isStart ? 'start' : 'end'}`}>
          {isStart ? '🚀 Start' : '🎯 End'}
        </div>
      )}

      {article.thumbnail && (
        <img 
          src={article.thumbnail} 
          alt={article.title}
          className="preview-image"
        />
      )}

      <p className="preview-extract">{article.extract || 'No description available.'}</p>

      <div className="preview-actions">
        <a 
          href={article.url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="action-btn primary"
        >
          Open in Wikipedia ↗
        </a>
        
        {!isStart && (
          <button 
            className="action-btn"
            onClick={() => onExploreFrom(article.title, true)}
          >
            Set as Start
          </button>
        )}
        
        {!isEnd && (
          <button 
            className="action-btn"
            onClick={() => onExploreFrom(article.title, false)}
          >
            Set as End
          </button>
        )}
      </div>
    </div>
  );
}

export default ArticlePreview;

