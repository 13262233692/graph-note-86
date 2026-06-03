import { useEffect, useRef, useCallback } from "react";
import * as d3 from "d3";
import type { GraphData, GraphNode, RandomWalkStep } from "../types";
import { getNodeDegree } from "../utils/graphBuilder";

interface KnowledgeGraphProps {
  graph: GraphData;
  activeNodeId: string | null;
  onNodeClick: (nodeId: string) => void;
  walkPath?: RandomWalkStep[];
}

export default function KnowledgeGraph({
  graph,
  activeNodeId,
  onNodeClick,
  walkPath = [],
}: KnowledgeGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const simulationRef = useRef<d3.Simulation<GraphNode, any> | null>(null);
  const onNodeClickRef = useRef(onNodeClick);
  const activeNodeIdRef = useRef(activeNodeId);

  onNodeClickRef.current = onNodeClick;
  activeNodeIdRef.current = activeNodeId;

  const initGraph = useCallback(() => {
    if (!svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    if (graph.nodes.length === 0) {
      svg
        .append("text")
        .attr("x", width / 2)
        .attr("y", height / 2)
        .attr("text-anchor", "middle")
        .attr("fill", "#7a7a9a")
        .attr("font-size", "14px")
        .text("暂无笔记数据");
      return;
    }

    const g = svg.append("g");

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 3])
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
      });

    svg.call(zoom as any);

    const maxDegree = Math.max(
      ...graph.nodes.map((n) => getNodeDegree(n.id, graph)),
      1
    );

    const colorScale = d3
      .scaleLinear<string>()
      .domain([0, maxDegree])
      .range(["#4ecca3", "#e94560"]);

    const radiusScale = d3
      .scaleLinear()
      .domain([0, maxDegree])
      .range([8, 20]);

    const walkPathIds = walkPath.map((s) => s.noteId);
    const walkPathSet = new Set(walkPathIds);
    const walkPathLinks: Array<{ source: string; target: string }> = [];
    for (let i = 1; i < walkPath.length; i++) {
      walkPathLinks.push({
        source: walkPath[i - 1].noteId,
        target: walkPath[i].noteId,
      });
    }
    const walkPathLinkSet = new Set(
      walkPathLinks.map((l) => [l.source, l.target].sort().join("-"))
    );

    const links = g
      .append("g")
      .selectAll("line")
      .data(graph.links)
      .join("line")
      .attr("class", "link")
      .attr("stroke", (d: any) => {
        const key = [d.source, d.target].sort().join("-");
        if (walkPathLinkSet.has(key)) {
          return "#e94560";
        }
        return "#4ecca3";
      })
      .attr("stroke-opacity", (d: any) => {
        const key = [d.source, d.target].sort().join("-");
        if (walkPathLinkSet.has(key)) {
          return 1;
        }
        return 0.4;
      })
      .attr("stroke-width", (d: any) => {
        const key = [d.source, d.target].sort().join("-");
        if (walkPathLinkSet.has(key)) {
          return 4;
        }
        return 1.5;
      });

    const dragStartPos = { x: 0, y: 0 };

    const nodes = g
      .append("g")
      .selectAll<SVGGElement, GraphNode>("g")
      .data(graph.nodes, (d) => d.id)
      .join("g")
      .attr("class", "node")
      .classed("active", (d) => d.id === activeNodeIdRef.current)
      .attr("opacity", (d) => {
        if (walkPath.length === 0) return 1;
        return walkPathSet.has(d.id) ? 1 : 0.2;
      })
      .on("click", (event: MouseEvent, d: GraphNode) => {
        event.stopPropagation();
        const dx = event.clientX - dragStartPos.x;
        const dy = event.clientY - dragStartPos.y;
        if (Math.sqrt(dx * dx + dy * dy) < 5) {
          onNodeClickRef.current(d.id);
        }
      })
      .call(
        d3
          .drag<SVGGElement, GraphNode>()
          .on("start", (event: any, d: GraphNode) => {
            dragStartPos.x = event.sourceEvent.clientX;
            dragStartPos.y = event.sourceEvent.clientY;
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on("drag", (event: any, d: GraphNode) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on("end", (event: any, d: GraphNode) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          }) as any
      );

    nodes
      .append("circle")
      .attr("r", (d) => radiusScale(getNodeDegree(d.id, graph)))
      .attr("fill", (d) => {
        if (walkPath.length > 0 && walkPathIds[walkPathIds.length - 1] === d.id) {
          return "#ffd43b";
        }
        return colorScale(getNodeDegree(d.id, graph));
      })
      .attr("stroke", (d) => {
        const idx = walkPathIds.indexOf(d.id);
        if (idx !== -1 && idx < walkPathIds.length - 1) {
          return "#e94560";
        }
        if (walkPathIds[walkPathIds.length - 1] === d.id) {
          return "#ffd43b";
        }
        return "#0f3460";
      })
      .attr("stroke-width", (d) => {
        const idx = walkPathIds.indexOf(d.id);
        if (idx !== -1) {
          return 3;
        }
        return 2;
      });

    nodes
      .append("text")
      .attr("dy", (d) => radiusScale(getNodeDegree(d.id, graph)) + 15)
      .attr("text-anchor", "middle")
      .text((d) => d.title);

    if (walkPath.length > 1) {
      const arrowId = "walk-arrow";
      svg
        .append("defs")
        .append("marker")
        .attr("id", arrowId)
        .attr("viewBox", "0 -5 10 10")
        .attr("refX", 25)
        .attr("refY", 0)
        .attr("markerWidth", 6)
        .attr("markerHeight", 6)
        .attr("orient", "auto")
        .append("path")
        .attr("d", "M0,-5L10,0L0,5")
        .attr("fill", "#e94560");

      const walkG = g.append("g").attr("class", "walk-overlay");
      for (let i = 1; i < walkPath.length; i++) {
        const fromId = walkPath[i - 1].noteId;
        const toId = walkPath[i].noteId;
        walkG
          .append("path")
          .attr("fill", "none")
          .attr("stroke", "#e94560")
          .attr("stroke-width", 3)
          .attr("stroke-opacity", 0.8)
          .attr("marker-end", `url(#${arrowId})`)
          .attr("d", () => {
            const fromNode = graph.nodes.find((n) => n.id === fromId) as any;
            const toNode = graph.nodes.find((n) => n.id === toId) as any;
            if (!fromNode || !toNode || !fromNode.x || !toNode.x) return "";
            const dx = toNode.x - fromNode.x;
            const dy = toNode.y - fromNode.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const offset = 18;
            return `M ${fromNode.x} ${fromNode.y} L ${toNode.x - (dx / dist) * offset} ${toNode.y - (dy / dist) * offset}`;
          })
          .attr("class", "walk-path");
      }

      walkPath.forEach((step, idx) => {
        const node = graph.nodes.find((n) => n.id === step.noteId) as any;
        if (node && node.x) {
          walkG
            .append("circle")
            .attr("cx", node.x)
            .attr("cy", node.y)
            .attr("r", 6)
            .attr("fill", "#e94560")
            .attr("stroke", "white")
            .attr("stroke-width", 2);
          walkG
            .append("text")
            .attr("x", node.x)
            .attr("y", node.y + 4)
            .attr("text-anchor", "middle")
            .attr("fill", "white")
            .attr("font-size", "10px")
            .attr("font-weight", "bold")
            .text(idx + 1);
        }
      });
    }

    const simulation = d3
      .forceSimulation(graph.nodes)
      .force(
        "link",
        d3
          .forceLink(graph.links)
          .id((d: any) => d.id)
          .distance(100)
      )
      .force("charge", d3.forceManyBody().strength(-300))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collision", d3.forceCollide().radius(30))
      .on("tick", () => {
        links
          .attr("x1", (d: any) => d.source.x)
          .attr("y1", (d: any) => d.source.y)
          .attr("x2", (d: any) => d.target.x)
          .attr("y2", (d: any) => d.target.y);

        nodes.attr("transform", (d) => `translate(${d.x}, ${d.y})`);

        if (walkPath.length > 1) {
          svg.selectAll<SVGPathElement, unknown>(".walk-path").attr("d", function (_d, i) {
            const fromIdx = i;
            const toIdx = i + 1;
            if (toIdx >= walkPath.length) return "";
            const fromId = walkPath[fromIdx].noteId;
            const toId = walkPath[toIdx].noteId;
            const fromNode = graph.nodes.find((n) => n.id === fromId) as any;
            const toNode = graph.nodes.find((n) => n.id === toId) as any;
            if (!fromNode || !toNode || !fromNode.x || !toNode.x) return "";
            const dx = toNode.x - fromNode.x;
            const dy = toNode.y - fromNode.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const offset = 18;
            return `M ${fromNode.x} ${fromNode.y} L ${toNode.x - (dx / dist) * offset} ${toNode.y - (dy / dist) * offset}`;
          });

          walkPath.forEach((step, idx) => {
            const node = graph.nodes.find((n) => n.id === step.noteId) as any;
            if (node && node.x) {
              svg
                .selectAll<SVGCircleElement, unknown>(".walk-overlay circle")
                .filter((_d, i) => i === idx)
                .attr("cx", node.x)
                .attr("cy", node.y);
              svg
                .selectAll<SVGTextElement, unknown>(".walk-overlay text")
                .filter((_d, i) => i === idx)
                .attr("x", node.x)
                .attr("y", node.y + 4);
            }
          });
        }
      });

    simulationRef.current = simulation;
  }, [graph, walkPath]);

  useEffect(() => {
    initGraph();

    return () => {
      if (simulationRef.current) {
        simulationRef.current.stop();
      }
    };
  }, [initGraph]);

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll(".node").classed("active", (d: any) => d.id === activeNodeId);
  }, [activeNodeId]);

  useEffect(() => {
    const handleResize = () => {
      initGraph();
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [initGraph]);

  return (
    <div ref={containerRef} style={{ flex: 1, position: "relative" }}>
      <svg ref={svgRef} className="graph-svg" />
    </div>
  );
}
