import { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import './GraphVisualization.css';

const PATH_COLORS = [
  '#00ff88', // Shortest - green
  '#ffdd00', // 2nd - yellow
  '#ff8800', // 3rd - orange
  '#ff5566', // 4th - red-orange
  '#ff3366', // 5th+ - red
];

function GraphVisualization({ data, paths, selectedPath, selectedNode, onNodeClick }) {
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const simulationRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [hoveredNode, setHoveredNode] = useState(null);

  // Get container dimensions
  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        setDimensions({ width, height });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Get path color
  const getPathColor = useCallback((pathIndex) => {
    return PATH_COLORS[Math.min(pathIndex, PATH_COLORS.length - 1)];
  }, []);

  // D3 visualization
  useEffect(() => {
    if (!data || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    const { width, height } = dimensions;

    // Clear previous
    svg.selectAll('*').remove();

    // Create container groups
    const g = svg.append('g').attr('class', 'graph-group');

    // Add defs for gradients and filters
    const defs = svg.append('defs');

    // Glow filter
    const glowFilter = defs.append('filter')
      .attr('id', 'glow')
      .attr('x', '-50%')
      .attr('y', '-50%')
      .attr('width', '200%')
      .attr('height', '200%');
    
    glowFilter.append('feGaussianBlur')
      .attr('stdDeviation', '4')
      .attr('result', 'coloredBlur');
    
    const glowMerge = glowFilter.append('feMerge');
    glowMerge.append('feMergeNode').attr('in', 'coloredBlur');
    glowMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    // Create gradient for links
    paths.forEach((_, pathIndex) => {
      const gradient = defs.append('linearGradient')
        .attr('id', `link-gradient-${pathIndex}`)
        .attr('gradientUnits', 'userSpaceOnUse');
      
      gradient.append('stop')
        .attr('offset', '0%')
        .attr('stop-color', getPathColor(pathIndex))
        .attr('stop-opacity', 0.8);
      
      gradient.append('stop')
        .attr('offset', '100%')
        .attr('stop-color', getPathColor(pathIndex))
        .attr('stop-opacity', 0.4);
    });

    // Arrow markers for each path
    paths.forEach((_, pathIndex) => {
      defs.append('marker')
        .attr('id', `arrow-${pathIndex}`)
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 20)
        .attr('refY', 0)
        .attr('markerWidth', 6)
        .attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-5L10,0L0,5')
        .attr('fill', getPathColor(pathIndex));
    });

    // Create node/link data
    const nodes = data.nodes.map(d => ({ ...d }));
    const links = data.links.map(d => ({ ...d }));

    // Simulation
    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links)
        .id(d => d.id)
        .distance(100)
        .strength(0.5))
      .force('charge', d3.forceManyBody()
        .strength(-400)
        .distanceMax(300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(40));

    simulationRef.current = simulation;

    // Links
    const link = g.append('g')
      .attr('class', 'links')
      .selectAll('path')
      .data(links)
      .join('path')
      .attr('class', 'link')
      .attr('stroke', d => {
        const pathIdx = selectedPath !== null ? selectedPath : d.paths[0];
        return d.paths.includes(selectedPath) || selectedPath === null
          ? getPathColor(d.paths[0])
          : 'rgba(255,255,255,0.1)';
      })
      .attr('stroke-width', d => {
        if (selectedPath !== null) {
          return d.paths.includes(selectedPath) ? 3 : 1;
        }
        return 2;
      })
      .attr('fill', 'none')
      .attr('marker-end', d => `url(#arrow-${d.paths[0]})`)
      .attr('opacity', d => {
        if (selectedPath !== null) {
          return d.paths.includes(selectedPath) ? 1 : 0.2;
        }
        return 0.8;
      })
      .style('stroke-dasharray', function() {
        return this.getTotalLength ? this.getTotalLength() : 1000;
      })
      .style('stroke-dashoffset', function() {
        return this.getTotalLength ? this.getTotalLength() : 1000;
      });

    // Animate links drawing
    link.transition()
      .duration(1000)
      .delay((d, i) => i * 50)
      .style('stroke-dashoffset', 0);

    // Nodes
    const node = g.append('g')
      .attr('class', 'nodes')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .attr('class', 'node')
      .style('cursor', 'pointer')
      .call(d3.drag()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended));

    // Node circles
    node.append('circle')
      .attr('r', d => {
        if (d.isStart || d.isEnd) return 16;
        return 8 + d.pathCount * 2;
      })
      .attr('fill', d => {
        if (d.isStart) return 'var(--accent-cyan)';
        if (d.isEnd) return 'var(--accent-magenta)';
        return 'var(--node-intermediate)';
      })
      .attr('stroke', d => {
        if (d.isStart) return 'rgba(0, 212, 255, 0.5)';
        if (d.isEnd) return 'rgba(255, 0, 170, 0.5)';
        return 'rgba(255, 255, 255, 0.2)';
      })
      .attr('stroke-width', d => (d.isStart || d.isEnd) ? 4 : 2)
      .attr('filter', d => (d.isStart || d.isEnd) ? 'url(#glow)' : null)
      .attr('opacity', d => {
        if (selectedPath === null) return 1;
        return d.paths.includes(selectedPath) ? 1 : 0.3;
      })
      .on('mouseenter', function(event, d) {
        setHoveredNode(d.id);
        d3.select(this)
          .transition()
          .duration(200)
          .attr('r', (d.isStart || d.isEnd) ? 20 : 12 + d.pathCount * 2)
          .attr('filter', 'url(#glow)');
      })
      .on('mouseleave', function(event, d) {
        setHoveredNode(null);
        d3.select(this)
          .transition()
          .duration(200)
          .attr('r', (d.isStart || d.isEnd) ? 16 : 8 + d.pathCount * 2)
          .attr('filter', (d.isStart || d.isEnd) ? 'url(#glow)' : null);
      })
      .on('click', (event, d) => {
        event.stopPropagation();
        onNodeClick(d.id);
      });

    // Node labels
    node.append('text')
      .attr('class', 'node-label')
      .attr('dy', d => (d.isStart || d.isEnd) ? 32 : 24)
      .attr('text-anchor', 'middle')
      .text(d => {
        const maxLen = 20;
        return d.id.length > maxLen ? d.id.substring(0, maxLen) + '...' : d.id;
      })
      .attr('fill', 'var(--text-primary)')
      .attr('font-size', d => (d.isStart || d.isEnd) ? '12px' : '10px')
      .attr('font-weight', d => (d.isStart || d.isEnd) ? '600' : '400')
      .attr('opacity', d => {
        if (selectedPath === null) return 0.9;
        return d.paths.includes(selectedPath) ? 1 : 0.3;
      })
      .style('pointer-events', 'none');

    // Start/End badges
    node.filter(d => d.isStart || d.isEnd)
      .append('text')
      .attr('class', 'node-badge')
      .attr('dy', -28)
      .attr('text-anchor', 'middle')
      .text(d => d.isStart ? '🚀' : '🎯')
      .attr('font-size', '16px')
      .style('pointer-events', 'none');

    // Pulsing animation for start/end nodes
    node.filter(d => d.isStart || d.isEnd)
      .append('circle')
      .attr('class', 'pulse-ring')
      .attr('r', 16)
      .attr('fill', 'none')
      .attr('stroke', d => d.isStart ? 'var(--accent-cyan)' : 'var(--accent-magenta)')
      .attr('stroke-width', 2)
      .attr('opacity', 0);

    // Animate pulse
    function pulse() {
      node.selectAll('.pulse-ring')
        .attr('r', 16)
        .attr('opacity', 0.6)
        .transition()
        .duration(1500)
        .attr('r', 40)
        .attr('opacity', 0)
        .on('end', pulse);
    }
    pulse();

    // Initial node positions with animation
    node.attr('opacity', 0)
      .transition()
      .duration(500)
      .delay((d, i) => i * 30)
      .attr('opacity', 1);

    // Simulation tick
    simulation.on('tick', () => {
      // Curved links
      link.attr('d', d => {
        const dx = d.target.x - d.source.x;
        const dy = d.target.y - d.source.y;
        const dr = Math.sqrt(dx * dx + dy * dy) * 2;
        return `M${d.source.x},${d.source.y}A${dr},${dr} 0 0,1 ${d.target.x},${d.target.y}`;
      });

      node.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    // Drag functions
    function dragstarted(event, d) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event, d) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragended(event, d) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }

    // Zoom
    const zoom = d3.zoom()
      .scaleExtent([0.3, 3])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    // Initial zoom to fit
    const initialScale = 0.8;
    const initialTransform = d3.zoomIdentity
      .translate(width * (1 - initialScale) / 2, height * (1 - initialScale) / 2)
      .scale(initialScale);
    
    svg.call(zoom.transform, initialTransform);

    return () => {
      simulation.stop();
    };
  }, [data, dimensions, paths, selectedPath, getPathColor, onNodeClick]);

  // Update visuals when selection changes
  useEffect(() => {
    if (!svgRef.current || !data) return;

    const svg = d3.select(svgRef.current);

    // Update link styles
    svg.selectAll('.link')
      .transition()
      .duration(300)
      .attr('stroke', d => {
        if (selectedPath !== null) {
          return d.paths.includes(selectedPath)
            ? getPathColor(selectedPath)
            : 'rgba(255,255,255,0.1)';
        }
        return getPathColor(d.paths[0]);
      })
      .attr('stroke-width', d => {
        if (selectedPath !== null) {
          return d.paths.includes(selectedPath) ? 3 : 1;
        }
        return 2;
      })
      .attr('opacity', d => {
        if (selectedPath !== null) {
          return d.paths.includes(selectedPath) ? 1 : 0.2;
        }
        return 0.8;
      });

    // Update node styles
    svg.selectAll('.node circle:first-child')
      .transition()
      .duration(300)
      .attr('opacity', d => {
        if (selectedPath === null) return 1;
        return d.paths.includes(selectedPath) ? 1 : 0.3;
      });

    svg.selectAll('.node-label')
      .transition()
      .duration(300)
      .attr('opacity', d => {
        if (selectedPath === null) return 0.9;
        return d.paths.includes(selectedPath) ? 1 : 0.3;
      });

  }, [selectedPath, data, getPathColor]);

  return (
    <div className="graph-visualization" ref={containerRef}>
      <svg
        ref={svgRef}
        width={dimensions.width}
        height={dimensions.height}
        className="graph-svg"
      />
      
      {/* Legend */}
      <div className="graph-legend">
        <div className="legend-item">
          <span className="legend-dot start"></span>
          <span>Start</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot end"></span>
          <span>End</span>
        </div>
        <div className="legend-item">
          <span className="legend-line shortest"></span>
          <span>Shortest</span>
        </div>
        <div className="legend-item">
          <span className="legend-line longer"></span>
          <span>Longer</span>
        </div>
      </div>

      {/* Hover tooltip */}
      {hoveredNode && (
        <div className="node-tooltip">
          Click to preview
        </div>
      )}

      {/* Zoom controls */}
      <div className="zoom-controls">
        <button 
          className="zoom-btn"
          onClick={() => {
            const svg = d3.select(svgRef.current);
            svg.transition().call(
              d3.zoom().scaleBy,
              1.3
            );
          }}
        >
          +
        </button>
        <button 
          className="zoom-btn"
          onClick={() => {
            const svg = d3.select(svgRef.current);
            svg.transition().call(
              d3.zoom().scaleBy,
              0.7
            );
          }}
        >
          −
        </button>
        <button 
          className="zoom-btn reset"
          onClick={() => {
            const svg = d3.select(svgRef.current);
            svg.transition().call(
              d3.zoom().transform,
              d3.zoomIdentity.translate(dimensions.width * 0.1, dimensions.height * 0.1).scale(0.8)
            );
          }}
        >
          ⟲
        </button>
      </div>
    </div>
  );
}

export default GraphVisualization;

