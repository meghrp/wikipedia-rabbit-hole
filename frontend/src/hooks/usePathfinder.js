import { useState, useCallback } from 'react';

const API_BASE = '/api';

export function usePathfinder() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [progress, setProgress] = useState(null);

  const searchArticles = useCallback(async (query) => {
    if (!query || query.trim().length < 2) return [];
    
    try {
      console.log(`🔎 Searching for: "${query}"`);
      const response = await fetch(`${API_BASE}/search?q=${encodeURIComponent(query)}&limit=8`);
      if (!response.ok) throw new Error('Search failed');
      const data = await response.json();
      console.log(`✅ Found ${data.length} results`);
      return data;
    } catch (err) {
      console.error('Search error:', err);
      return [];
    }
  }, []);

  const validateArticle = useCallback(async (title) => {
    try {
      const response = await fetch(`${API_BASE}/validate?title=${encodeURIComponent(title)}`);
      if (!response.ok) throw new Error('Validation failed');
      const data = await response.json();
      return data.exists;
    } catch (err) {
      console.error('Validation error:', err);
      return false;
    }
  }, []);

  const findPaths = useCallback(async (start, end, maxPaths = 5, maxDepth = 6) => {
    console.log(`\n🚀 Starting path search: "${start}" → "${end}"`);
    console.log(`   Settings: maxPaths=${maxPaths}, maxDepth=${maxDepth}`);
    
    setLoading(true);
    setError(null);
    setProgress({ status: 'Searching...', depth: 0 });
    
    try {
      console.log('📤 Sending request to /api/paths...');
      
      const response = await fetch(`${API_BASE}/paths`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ start, end, maxPaths, maxDepth })
      });
      
      console.log(`📥 Response status: ${response.status}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to find paths');
      }
      
      const data = await response.json();
      console.log('✅ Paths found:', data.paths?.length || 0);
      console.log('📊 Stats:', data.stats);
      
      setResult(data);
      setProgress(null);
      return data;
    } catch (err) {
      console.error('❌ Error:', err);
      setError(err.message);
      setProgress(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const getArticleSummary = useCallback(async (title) => {
    try {
      const response = await fetch(`${API_BASE}/article/${encodeURIComponent(title)}/summary`);
      if (!response.ok) throw new Error('Failed to get summary');
      return await response.json();
    } catch (err) {
      console.error('Summary error:', err);
      return null;
    }
  }, []);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
    setProgress(null);
  }, []);

  return {
    loading,
    error,
    result,
    progress,
    searchArticles,
    validateArticle,
    findPaths,
    getArticleSummary,
    reset
  };
}
