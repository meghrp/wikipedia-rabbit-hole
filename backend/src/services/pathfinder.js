import { getArticleLinks } from './wikipedia.js';

/**
 * BFS to find paths between two Wikipedia articles
 * Optimized for practical use with timeouts and limits
 */
export async function findPaths(startTitle, endTitle, maxPaths = 5, maxDepth = 6) {
  const start = normalizeTitle(startTitle);
  const end = normalizeTitle(endTitle);

  console.log(`\n🔍 Starting path search: "${start}" → "${end}"`);
  console.log(`   Settings: maxPaths=${maxPaths}, maxDepth=${maxDepth}`);

  // Edge case: same article
  if (start === end) {
    console.log('✅ Same article - instant result');
    return {
      paths: [[start]],
      stats: {
        totalPaths: 1,
        shortestLength: 0,
        averageLength: 0,
        searchTime: 0,
        nodesExplored: 1,
        commonIntermediates: []
      }
    };
  }

  const startTime = Date.now();
  const paths = [];
  let nodesExplored = 0;
  
  // Timeout after 60 seconds
  const TIMEOUT_MS = 60000;
  // Max nodes to explore per depth level
  const MAX_NODES_PER_LEVEL = 50;

  // Track parents for path reconstruction
  const parents = new Map();
  parents.set(start, null);

  // BFS with depth tracking
  let currentLevel = [start];
  let currentDepth = 0;

  while (currentLevel.length > 0 && paths.length < maxPaths && currentDepth < maxDepth) {
    // Check timeout
    if (Date.now() - startTime > TIMEOUT_MS) {
      console.log('⏱️ Search timeout reached');
      break;
    }

    console.log(`📊 Depth ${currentDepth}: exploring ${currentLevel.length} articles...`);
    
    const nextLevel = [];
    
    // Limit nodes per level to keep search practical
    const nodesToExplore = currentLevel.slice(0, MAX_NODES_PER_LEVEL);
    
    for (const current of nodesToExplore) {
      if (paths.length >= maxPaths) break;
      if (Date.now() - startTime > TIMEOUT_MS) break;

      // Get links from this article
      let links;
      try {
        links = await getArticleLinks(current);
        nodesExplored++;
        
        if (nodesExplored % 10 === 0) {
          console.log(`   Explored ${nodesExplored} nodes...`);
        }
      } catch (err) {
        console.error(`   Error fetching "${current}":`, err.message);
        continue;
      }

      // Check each link
      for (const link of links) {
        const normalizedLink = normalizeTitle(link);
        
        // Found the destination!
        if (normalizedLink === end) {
          console.log(`🎯 Found path to "${end}"!`);
          
          // Reconstruct path
          const path = reconstructPath(current, parents);
          path.push(end);
          
          if (!pathExists(paths, path)) {
            paths.push(path);
            console.log(`   Path ${paths.length}: ${path.join(' → ')}`);
          }
          
          if (paths.length >= maxPaths) break;
        }
        
        // Add to next level if not visited
        if (!parents.has(normalizedLink)) {
          parents.set(normalizedLink, current);
          nextLevel.push(normalizedLink);
        }
      }
    }

    currentLevel = nextLevel;
    currentDepth++;
  }

  const searchTime = Date.now() - startTime;
  
  console.log(`\n✅ Search complete in ${searchTime}ms`);
  console.log(`   Found ${paths.length} paths, explored ${nodesExplored} nodes`);

  // Sort by length
  paths.sort((a, b) => a.length - b.length);

  return {
    paths,
    stats: {
      totalPaths: paths.length,
      shortestLength: paths.length > 0 ? paths[0].length - 1 : -1,
      averageLength: paths.length > 0 
        ? paths.reduce((sum, p) => sum + p.length - 1, 0) / paths.length 
        : 0,
      searchTime,
      nodesExplored,
      commonIntermediates: findCommonIntermediates(paths)
    }
  };
}

/**
 * Reconstruct path from start to current node using parent map
 */
function reconstructPath(node, parents) {
  const path = [];
  let current = node;
  
  while (current !== null) {
    path.unshift(current);
    current = parents.get(current);
  }
  
  return path;
}

/**
 * Check if path already exists
 */
function pathExists(paths, newPath) {
  const newPathStr = newPath.join('|');
  return paths.some(p => p.join('|') === newPathStr);
}

/**
 * Find common intermediate articles
 */
function findCommonIntermediates(paths) {
  const counts = new Map();
  
  for (const path of paths) {
    const intermediates = path.slice(1, -1);
    for (const article of intermediates) {
      counts.set(article, (counts.get(article) || 0) + 1);
    }
  }
  
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([article, count]) => ({ article, count }));
}

/**
 * Normalize Wikipedia title safely
 */
function normalizeTitle(title) {
  if (!title) return '';
  
  let decoded = title;
  
  try {
    if (title.includes('%')) {
      decoded = decodeURIComponent(title);
    }
  } catch (e) {
    decoded = title;
  }
  
  return decoded.replace(/_/g, ' ').trim();
}

export { normalizeTitle };
