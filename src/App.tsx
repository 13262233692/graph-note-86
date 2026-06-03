import { useState, useEffect, useCallback, useMemo } from "react";
import Sidebar from "./components/Sidebar";
import MarkdownEditor from "./components/MarkdownEditor";
import KnowledgeGraph from "./components/KnowledgeGraph";
import DailyReview from "./components/DailyReview";
import type { Note, RandomWalkStep } from "./types";
import { buildGraph } from "./utils/graphBuilder";
import { saveNotes, loadNotes, createNote } from "./utils/storage";
import { getRandomWalkStep, generateRandomWalk } from "./utils/randomWalk";
import { getDailyReviewCount } from "./utils/spacedRepetition";
import { Brain, Shuffle, RotateCcw } from "lucide-react";

export default function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [showGraph, setShowGraph] = useState(true);
  const [showReview, setShowReview] = useState(false);
  const [walkPath, setWalkPath] = useState<RandomWalkStep[]>([]);

  const dailyReviewCount = useMemo(() => getDailyReviewCount(notes), [notes]);

  useEffect(() => {
    const savedNotes = loadNotes();
    if (savedNotes.length > 0) {
      setNotes(savedNotes);
    } else {
      const sampleNotes = createSampleNotes();
      setNotes(sampleNotes);
    }
  }, []);

  useEffect(() => {
    if (notes.length > 0) {
      saveNotes(notes);
    }
  }, [notes]);

  const activeNote = notes.find((n) => n.id === activeNoteId) || null;
  const graph = useMemo(() => buildGraph(notes), [notes]);

  const handleNoteCreate = useCallback(() => {
    const newNote = createNote(`笔记 ${notes.length + 1}`);
    setNotes((prev) => [...prev, newNote]);
    setActiveNoteId(newNote.id);
  }, [notes.length]);

  const handleNoteUpdate = useCallback((updatedNote: Note) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === updatedNote.id ? updatedNote : n))
    );
  }, []);

  const handleNoteDelete = useCallback(
    (noteId: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      if (activeNoteId === noteId) {
        const remaining = notes.filter((n) => n.id !== noteId);
        setActiveNoteId(remaining.length > 0 ? remaining[0].id : null);
      }
      setWalkPath((prev) => prev.filter((s) => s.noteId !== noteId));
    },
    [activeNoteId, notes]
  );

  const handleNoteClickByTitle = useCallback(
    (title: string) => {
      const targetNote = notes.find(
        (n) => n.title.toLowerCase() === title.toLowerCase()
      );
      if (targetNote) {
        setActiveNoteId(targetNote.id);
        setWalkPath([]);
      } else {
        const newNote = createNote(title);
        setNotes((prev) => [...prev, newNote]);
        setActiveNoteId(newNote.id);
        setWalkPath([]);
      }
    },
    [notes]
  );

  const handleGraphNodeClick = useCallback((nodeId: string) => {
    setActiveNoteId(nodeId);
    setWalkPath([]);
  }, []);

  const handleNoteSelect = useCallback((noteId: string) => {
    setActiveNoteId(noteId);
    setWalkPath([]);
  }, []);

  const handleRandomWalkStep = useCallback(() => {
    const nextId = getRandomWalkStep(activeNoteId, notes, graph, true);
    if (nextId) {
      setWalkPath((prev) => [
        ...prev,
        {
          noteId: nextId,
          fromNoteId: activeNoteId,
          timestamp: Date.now(),
        },
      ]);
      setActiveNoteId(nextId);
    }
  }, [activeNoteId, notes, graph]);

  const handleGenerateWalk = useCallback(() => {
    const walk = generateRandomWalk(activeNoteId, 5, notes, graph);
    setWalkPath(walk);
    if (walk.length > 0) {
      setActiveNoteId(walk[walk.length - 1].noteId);
    }
  }, [activeNoteId, notes, graph]);

  const handleClearWalk = useCallback(() => {
    setWalkPath([]);
  }, []);

  return (
    <div className="app-container">
      <Sidebar
        notes={notes}
        activeNoteId={activeNoteId}
        onNoteSelect={(note) => handleNoteSelect(note.id)}
        onNoteCreate={handleNoteCreate}
        onNoteDelete={handleNoteDelete}
      />

      <div className="main-content">
        <MarkdownEditor
          note={activeNote}
          notes={notes}
          onNoteUpdate={handleNoteUpdate}
          onNoteClick={handleNoteClickByTitle}
        />
      </div>

      {showGraph && (
        <div className="graph-container">
          <div className="graph-header">
            <h2>🕸️ 知识图谱</h2>
            <button
              className="graph-toggle"
              onClick={() => setShowGraph(false)}
            >
              隐藏
            </button>
          </div>

          <div
            style={{
              display: "flex",
              gap: 8,
              padding: "10px 15px",
              borderBottom: "1px solid #0f3460",
              flexWrap: "wrap",
            }}
          >
            <button
              onClick={() => setShowReview(true)}
              style={{
                flex: 1,
                minWidth: 100,
                padding: "8px",
                background: dailyReviewCount > 0 ? "#e94560" : "#0f3460",
                color: "white",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 5,
              }}
            >
              <Brain size={14} />
              每日回顾
              {dailyReviewCount > 0 && (
                <span
                  style={{
                    background: "white",
                    color: "#e94560",
                    borderRadius: 10,
                    padding: "1px 6px",
                    fontSize: 10,
                    fontWeight: "bold",
                  }}
                >
                  {dailyReviewCount}
                </span>
              )}
            </button>
            <button
              onClick={handleRandomWalkStep}
              style={{
                padding: "8px",
                background: "#4ecca3",
                color: "#16213e",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 12,
                display: "flex",
                alignItems: "center",
                gap: 4,
              }}
              title="随机漫步一步"
            >
              <Shuffle size={14} />
              下一步
            </button>
            <button
              onClick={handleGenerateWalk}
              style={{
                padding: "8px",
                background: "#74c0fc",
                color: "#16213e",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 12,
              }}
              title="生成5步随机路径"
            >
              生成路径
            </button>
            {walkPath.length > 0 && (
              <button
                onClick={handleClearWalk}
                style={{
                  padding: "8px",
                  background: "transparent",
                  color: "#7a7a9a",
                  border: "1px solid #7a7a9a",
                  borderRadius: 6,
                  cursor: "pointer",
                  fontSize: 12,
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
                title="清除漫步路径"
              >
                <RotateCcw size={14} />
                清除
              </button>
            )}
          </div>

          {walkPath.length > 0 && (
            <div
              style={{
                padding: "8px 15px",
                background: "rgba(233,69,96,0.1)",
                fontSize: 12,
                color: "#e94560",
                borderBottom: "1px solid rgba(233,69,96,0.3)",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <span>漫步路径 ({walkPath.length} 步):</span>
              <div
                style={{
                  display: "flex",
                  gap: 4,
                  overflowX: "auto",
                  flex: 1,
                }}
              >
                {walkPath.map((step, idx) => {
                  const note = notes.find((n) => n.id === step.noteId);
                  return (
                    <span
                      key={idx}
                      onClick={() => setActiveNoteId(step.noteId)}
                      style={{
                        padding: "2px 6px",
                        background: step.noteId === activeNoteId ? "#e94560" : "rgba(233,69,96,0.2)",
                        color: step.noteId === activeNoteId ? "white" : "#e94560",
                        borderRadius: 4,
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                        fontSize: 11,
                      }}
                    >
                      {idx + 1}. {note?.title || "?"}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <KnowledgeGraph
            graph={graph}
            activeNodeId={activeNoteId}
            onNodeClick={handleGraphNodeClick}
            walkPath={walkPath}
          />
        </div>
      )}

      {showReview && (
        <DailyReview
          notes={notes}
          onNoteUpdate={handleNoteUpdate}
          onNoteSelect={handleNoteSelect}
          onClose={() => setShowReview(false)}
        />
      )}

      {!showGraph && (
        <button
          style={{
            position: "fixed",
            right: "20px",
            bottom: "20px",
            padding: "10px 20px",
            background: "#e94560",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontSize: "14px",
            zIndex: 1000,
          }}
          onClick={() => setShowGraph(true)}
        >
          显示图谱
        </button>
      )}
    </div>
  );
}

function createSampleNotes(): Note[] {
  const now = Date.now();
  const DAY = 24 * 60 * 60 * 1000;
  return [
    {
      id: "sample-1",
      title: "欢迎使用",
      content: `# 欢迎使用知识图谱笔记

这是一个基于 **Tauri + React** 构建的本地知识图谱笔记应用。

## 功能特点

- Markdown 编辑器
- [[双向链接]] 支持
- 自动构建知识图谱
- 力导向图可视化
- 全文搜索
- 每日回顾（间隔重复）
- 随机漫步浏览

## 快速开始

点击左侧的**新建笔记**按钮开始创建你的第一篇笔记。

使用 \`[[笔记标题]]\` 的格式创建链接到其他笔记。

点击右侧的"每日回顾"按钮进行间隔重复复习！`,
      createdAt: now - 3600000,
      updatedAt: now - 1800000,
      review: {
        easeFactor: 2.5,
        interval: 1,
        repetitions: 0,
        lastReviewedAt: null,
        nextReviewAt: now - 1000,
        reviews: [],
      },
    },
    {
      id: "sample-2",
      title: "双向链接",
      content: `# 双向链接

双向链接是构建知识图谱的核心功能。

## 使用方法

在笔记中使用 \`[[笔记标题]]\` 的格式即可创建双向链接。

例如：
- [[欢迎使用]]
- [[Markdown 语法]]
- [[知识图谱]]

当你点击这些链接时，如果目标笔记不存在，会自动创建。`,
      createdAt: now - 3000000,
      updatedAt: now - 1200000,
      review: {
        easeFactor: 2.5,
        interval: 1,
        repetitions: 0,
        lastReviewedAt: null,
        nextReviewAt: now + DAY,
        reviews: [],
      },
    },
    {
      id: "sample-3",
      title: "知识图谱",
      content: `# 知识图谱

知识图谱可视化展示了笔记之间的关联关系。

## 图的构成

- **节点**：每篇笔记是一个节点
- **边**：笔记之间的[[双向链接]]

## 交互功能

- 拖拽节点可以调整位置
- 滚轮可以缩放视图
- 点击节点可以跳转到对应笔记
- 节点颜色和大小表示连接数量

查看 [[欢迎使用]] 和 [[双向链接]] 了解更多。

试试"随机漫步"功能，让系统带你探索知识网络！`,
      createdAt: now - 2400000,
      updatedAt: now - 600000,
      review: {
        easeFactor: 2.3,
        interval: 3,
        repetitions: 1,
        lastReviewedAt: now - 2 * DAY,
        nextReviewAt: now + DAY,
        reviews: [
          {
            reviewedAt: now - 2 * DAY,
            quality: 4,
            responseTime: 8000,
          },
        ],
      },
    },
    {
      id: "sample-4",
      title: "Markdown 语法",
      content: `# Markdown 语法

本应用支持标准的 Markdown 语法。

## 标题

# H1 标题
## H2 标题  
### H3 标题

## 文本格式

**粗体文本**
*斜体文本*
~~删除线~~

## 列表

- 无序列表项 1
- 无序列表项 2

1. 有序列表项 1
2. 有序列表项 2

## 代码

\`行内代码\`

\`\`\`
代码块
\`\`\`

## 引用

> 这是一段引用文字

参考 [[知识图谱]] 了解可视化功能。`,
      createdAt: now - 1800000,
      updatedAt: now - 300000,
      review: {
        easeFactor: 2.6,
        interval: 6,
        repetitions: 2,
        lastReviewedAt: now - 3 * DAY,
        nextReviewAt: now + 3 * DAY,
        reviews: [
          {
            reviewedAt: now - 5 * DAY,
            quality: 4,
            responseTime: 6000,
          },
          {
            reviewedAt: now - 3 * DAY,
            quality: 5,
            responseTime: 4000,
          },
        ],
      },
    },
  ];
}
