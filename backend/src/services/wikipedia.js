import fetch from 'node-fetch';
import linkCache from '../cache/linkCache.js';

const WIKIPEDIA_API = 'https://en.wikipedia.org/w/api.php';

// Rate limiting - be nice to Wikipedia
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 100; // 100ms between requests

async function rateLimitedFetch(url) {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  
  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    await new Promise(resolve => 
      setTimeout(resolve, MIN_REQUEST_INTERVAL - timeSinceLastRequest)
    );
  }
  
  lastRequestTime = Date.now();
  
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'WikipediaPathVisualizer/1.0 (Educational Project)'
    }
  });
  
  if (!response.ok) {
    throw new Error(`Wikipedia API error: ${response.status}`);
  }
  
  return response;
}

/**
 * Search for Wikipedia articles matching a query
 */
export async function searchArticles(query, limit = 10) {
  const params = new URLSearchParams({
    action: 'opensearch',
    search: query,
    limit: limit.toString(),
    namespace: '0',
    format: 'json'
  });

  const response = await rateLimitedFetch(`${WIKIPEDIA_API}?${params}`);
  const data = await response.json();
  
  // OpenSearch returns [query, titles, descriptions, urls]
  const [, titles, descriptions, urls] = data;
  
  return (titles || []).map((title, i) => ({
    title,
    description: descriptions?.[i] || '',
    url: urls?.[i] || ''
  }));
}

/**
 * Validate if an article exists
 */
export async function validateArticle(title) {
  const params = new URLSearchParams({
    action: 'query',
    titles: title,
    format: 'json'
  });

  const response = await rateLimitedFetch(`${WIKIPEDIA_API}?${params}`);
  const data = await response.json();
  
  const pages = data.query?.pages;
  if (!pages) return false;
  
  const pageId = Object.keys(pages)[0];
  
  // If page doesn't exist, pageId will be -1
  return pageId !== '-1';
}

/**
 * Get outgoing links from an article (with caching)
 * Only fetches first batch of 500 links for speed
 */
export async function getArticleLinks(title) {
  // Check cache first
  const cached = linkCache.get(title);
  if (cached) {
    return cached;
  }

  const params = new URLSearchParams({
    action: 'query',
    titles: title,
    prop: 'links',
    pllimit: '500', // Get up to 500 links (first batch only for speed)
    plnamespace: '0', // Only article namespace
    format: 'json'
  });

  const response = await rateLimitedFetch(`${WIKIPEDIA_API}?${params}`);
  const data = await response.json();

  const pages = data.query?.pages;
  if (!pages) return [];
  
  const pageId = Object.keys(pages)[0];
  
  if (pageId === '-1') {
    return []; // Article doesn't exist
  }

  const pageLinks = pages[pageId].links || [];
  const links = pageLinks.map(l => l.title);

  // Cache the results
  linkCache.set(title, links);
  
  return links;
}

/**
 * Get article summary for preview
 */
export async function getArticleSummary(title) {
  const cacheKey = `summary:${title}`;
  const cached = linkCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const params = new URLSearchParams({
    action: 'query',
    titles: title,
    prop: 'extracts|pageimages|info',
    exintro: 'true',
    explaintext: 'true',
    exsentences: '3',
    piprop: 'thumbnail',
    pithumbsize: '300',
    inprop: 'url',
    format: 'json'
  });

  const response = await rateLimitedFetch(`${WIKIPEDIA_API}?${params}`);
  const data = await response.json();

  const pages = data.query?.pages;
  if (!pages) return null;
  
  const pageId = Object.keys(pages)[0];
  
  if (pageId === '-1') {
    return null;
  }

  const page = pages[pageId];
  const summary = {
    title: page.title,
    extract: page.extract || '',
    thumbnail: page.thumbnail?.source || null,
    url: page.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`
  };

  linkCache.set(cacheKey, summary);
  return summary;
}
