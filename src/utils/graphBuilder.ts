import type { Note, GraphData, GraphNode, GraphLink } from "../types";
import { parseAllLinks } from "./linkParser";

export function buildGraph(notes: Note[]): GraphData {
  const nodes: GraphNode[] = notes.map((note) => ({
    id: note.id,
    title: note.title,
  }));

  const parsedLinks = parseAllLinks(notes);

  const uniqueLinks = new Map<string, GraphLink>();
  for (const link of parsedLinks) {
    const key = [link.source, link.target].sort().join("-");
    if (!uniqueLinks.has(key)) {
      uniqueLinks.set(key, {
        source: link.source,
        target: link.target,
      });
    }
  }

  const links: GraphLink[] = Array.from(uniqueLinks.values());

  return { nodes, links };
}

export function getConnectedNodes(
  nodeId: string,
  graph: GraphData
): Set<string> {
  const connected = new Set<string>([nodeId]);

  for (const link of graph.links) {
    const source = link.source;
    const target = link.target;

    if (source === nodeId) {
      connected.add(target);
    }
    if (target === nodeId) {
      connected.add(source);
    }
  }

  return connected;
}

export function getNodeDegree(nodeId: string, graph: GraphData): number {
  let degree = 0;

  for (const link of graph.links) {
    const source = link.source;
    const target = link.target;

    if (source === nodeId || target === nodeId) {
      degree++;
    }
  }

  return degree;
}
