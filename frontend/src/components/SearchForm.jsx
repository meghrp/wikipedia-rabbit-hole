import { useState, useEffect, useRef, useCallback } from 'react';
import './SearchForm.css';

function SearchForm({ onSearch, searchArticles, loading, initialStart = '', initialEnd = '' }) {
  const [start, setStart] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);
  const [maxPaths, setMaxPaths] = useState(5);
  
  const [startSuggestions, setStartSuggestions] = useState([]);
  const [endSuggestions, setEndSuggestions] = useState([]);
  const [showStartSuggestions, setShowStartSuggestions] = useState(false);
  const [showEndSuggestions, setShowEndSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  
  const startInputRef = useRef(null);
  const endInputRef = useRef(null);
  const startContainerRef = useRef(null);
  const endContainerRef = useRef(null);

  // Update fields when initial values change
  useEffect(() => {
    if (initialStart) setStart(initialStart);
  }, [initialStart]);

  useEffect(() => {
    if (initialEnd) setEnd(initialEnd);
  }, [initialEnd]);

  // Fetch suggestions with debounce
  const fetchSuggestions = useCallback(async (query, field) => {
    if (query.length < 2) {
      if (field === 'start') {
        setStartSuggestions([]);
      } else {
        setEndSuggestions([]);
      }
      return;
    }

    try {
      const results = await searchArticles(query);
      if (field === 'start') {
        setStartSuggestions(results || []);
        setShowStartSuggestions(true);
      } else {
        setEndSuggestions(results || []);
        setShowEndSuggestions(true);
      }
      setSelectedIndex(-1);
    } catch (err) {
      console.error('Search error:', err);
    }
  }, [searchArticles]);

  // Debounced input handlers
  const debounceTimerRef = useRef(null);
  
  const handleStartChange = (e) => {
    const value = e.target.value;
    setStart(value);
    
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    debounceTimerRef.current = setTimeout(() => {
      fetchSuggestions(value, 'start');
    }, 300);
  };

  const handleEndChange = (e) => {
    const value = e.target.value;
    setEnd(value);
    
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    debounceTimerRef.current = setTimeout(() => {
      fetchSuggestions(value, 'end');
    }, 300);
  };

  const handleSelectSuggestion = (title, field) => {
    if (field === 'start') {
      setStart(title);
      setStartSuggestions([]);
      setShowStartSuggestions(false);
    } else {
      setEnd(title);
      setEndSuggestions([]);
      setShowEndSuggestions(false);
    }
  };

  const handleKeyDown = (e, field) => {
    const suggestions = field === 'start' ? startSuggestions : endSuggestions;
    
    if (suggestions.length === 0) return;
    
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      handleSelectSuggestion(suggestions[selectedIndex].title, field);
    } else if (e.key === 'Escape') {
      setShowStartSuggestions(false);
      setShowEndSuggestions(false);
    }
  };

  // Click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (startContainerRef.current && !startContainerRef.current.contains(e.target)) {
        setShowStartSuggestions(false);
      }
      if (endContainerRef.current && !endContainerRef.current.contains(e.target)) {
        setShowEndSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (start.trim() && end.trim() && !loading) {
      setShowStartSuggestions(false);
      setShowEndSuggestions(false);
      onSearch(start.trim(), end.trim(), maxPaths, 10); // Fixed max depth of 10
    }
  };

  const canSubmit = start.trim() && end.trim() && !loading;

  return (
    <form className="search-form" onSubmit={handleSubmit}>
      <h2 className="form-title">Find the Path</h2>
      
      {/* Start Article */}
      <div className="input-group" ref={startContainerRef}>
        <label htmlFor="start-input">Starting Article</label>
        <div className="input-wrapper">
          <span className="input-icon start-icon">🚀</span>
          <input
            ref={startInputRef}
            id="start-input"
            type="text"
            value={start}
            onChange={handleStartChange}
            onFocus={() => {
              if (startSuggestions.length > 0) {
                setShowStartSuggestions(true);
              }
            }}
            onKeyDown={(e) => handleKeyDown(e, 'start')}
            placeholder="e.g., Albert Einstein"
            autoComplete="off"
          />
        </div>
        {showStartSuggestions && startSuggestions.length > 0 && (
          <ul className="suggestions">
            {startSuggestions.map((item, index) => (
              <li
                key={item.title}
                className={`suggestion ${index === selectedIndex ? 'selected' : ''}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelectSuggestion(item.title, 'start');
                }}
              >
                <span className="suggestion-title">{item.title}</span>
                {item.description && (
                  <span className="suggestion-desc">{item.description}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Connection Arrow */}
      <div className="connection-arrow">
        <svg viewBox="0 0 24 60" className="arrow-icon">
          <defs>
            <linearGradient id="arrow-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="var(--accent-cyan)" />
              <stop offset="100%" stopColor="var(--accent-magenta)" />
            </linearGradient>
          </defs>
          <line x1="12" y1="5" x2="12" y2="45" stroke="url(#arrow-gradient)" strokeWidth="2" strokeDasharray="4 4" />
          <polygon points="12,55 6,45 18,45" fill="var(--accent-magenta)" />
        </svg>
      </div>

      {/* End Article */}
      <div className="input-group" ref={endContainerRef}>
        <label htmlFor="end-input">Destination Article</label>
        <div className="input-wrapper">
          <span className="input-icon end-icon">🎯</span>
          <input
            ref={endInputRef}
            id="end-input"
            type="text"
            value={end}
            onChange={handleEndChange}
            onFocus={() => {
              if (endSuggestions.length > 0) {
                setShowEndSuggestions(true);
              }
            }}
            onKeyDown={(e) => handleKeyDown(e, 'end')}
            placeholder="e.g., Pizza"
            autoComplete="off"
          />
        </div>
        {showEndSuggestions && endSuggestions.length > 0 && (
          <ul className="suggestions">
            {endSuggestions.map((item, index) => (
              <li
                key={item.title}
                className={`suggestion ${index === selectedIndex ? 'selected' : ''}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelectSuggestion(item.title, 'end');
                }}
              >
                <span className="suggestion-title">{item.title}</span>
                {item.description && (
                  <span className="suggestion-desc">{item.description}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Config Sliders */}
      <div className="config-section">
        <div className="slider-group">
          <label>
            <span>Max Paths to Find</span>
            <span className="slider-value mono">{maxPaths}</span>
          </label>
          <input
            type="range"
            min="1"
            max="10"
            value={maxPaths}
            onChange={(e) => setMaxPaths(parseInt(e.target.value))}
          />
          <p className="slider-hint">How many different routes to discover</p>
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        className={`submit-btn ${loading ? 'loading' : ''}`}
        disabled={!canSubmit}
      >
        {loading ? (
          <>
            <span className="btn-spinner"></span>
            Searching...
          </>
        ) : (
          <>
            <span className="btn-icon">🔍</span>
            Find Paths
          </>
        )}
      </button>
    </form>
  );
}

export default SearchForm;
