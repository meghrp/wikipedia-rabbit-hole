import { Router } from 'express';
import { searchArticles, validateArticle, getArticleSummary } from '../services/wikipedia.js';
import { findPaths } from '../services/pathfinder.js';

const router = Router();

/**
 * Search for Wikipedia articles (autocomplete)
 * GET /api/search?q=<query>&limit=<limit>
 */
router.get('/search', async (req, res) => {
  try {
    const { q, limit = 10 } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.json([]);
    }
    
    console.log(`🔎 Search: "${q}"`);
    const results = await searchArticles(q, parseInt(limit));
    res.json(results);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Failed to search articles' });
  }
});

/**
 * Validate if an article exists
 * GET /api/validate?title=<title>
 */
router.get('/validate', async (req, res) => {
  try {
    const { title } = req.query;
    
    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }
    
    const exists = await validateArticle(title);
    res.json({ title, exists });
  } catch (error) {
    console.error('Validation error:', error);
    res.status(500).json({ error: 'Failed to validate article' });
  }
});

/**
 * Find paths between two articles
 * POST /api/paths
 * Body: { start, end, maxHops?, maxPaths? }
 */
router.post('/paths', async (req, res) => {
  console.log('\n📨 Received path request:', req.body);
  
  try {
    // Support both maxHops and legacy maxDepth parameter names
    const { start, end, maxHops, maxDepth, maxPaths = 5 } = req.body;
    const hops = maxHops ?? maxDepth ?? 6; // Default to 6 hops
    
    if (!start || !end) {
      console.log('❌ Missing start or end');
      return res.status(400).json({ error: 'Start and end articles are required' });
    }
    
    // Validate both articles exist
    console.log('🔄 Validating articles...');
    const [startExists, endExists] = await Promise.all([
      validateArticle(start),
      validateArticle(end)
    ]);
    
    if (!startExists) {
      console.log(`❌ Start article "${start}" not found`);
      return res.status(404).json({ error: `Start article "${start}" not found` });
    }
    if (!endExists) {
      console.log(`❌ End article "${end}" not found`);
      return res.status(404).json({ error: `End article "${end}" not found` });
    }
    
    console.log('✅ Articles validated, starting pathfinding...');
    
    // Find paths
    const result = await findPaths(
      start, 
      end, 
      parseInt(maxPaths), 
      parseInt(hops)
    );
    
    console.log('📤 Sending response');
    res.json(result);
  } catch (error) {
    console.error('❌ Pathfinding error:', error);
    res.status(500).json({ error: 'Failed to find paths: ' + error.message });
  }
});

/**
 * Get article summary for preview
 * GET /api/article/:title/summary
 */
router.get('/article/:title/summary', async (req, res) => {
  try {
    const { title } = req.params;
    
    const summary = await getArticleSummary(decodeURIComponent(title));
    
    if (!summary) {
      return res.status(404).json({ error: 'Article not found' });
    }
    
    res.json(summary);
  } catch (error) {
    console.error('Summary error:', error);
    res.status(500).json({ error: 'Failed to get article summary' });
  }
});

export default router;
