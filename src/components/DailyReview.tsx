import { useState, useEffect, useMemo } from "react";
import { X, ChevronLeft, ChevronRight, Brain, TrendingUp, Clock, CheckCircle, XCircle } from "lucide-react";
import type { Note, ForgettingCurvePoint } from "../types";
import { getReviewQueue, applyReview, getForgettingCurve, calculateRetention } from "../utils/spacedRepetition";

interface DailyReviewProps {
  notes: Note[];
  onNoteUpdate: (note: Note) => void;
  onClose: () => void;
  onNoteSelect: (noteId: string) => void;
}

const QUALITY_LABELS = [
  { value: 0, label: "完全遗忘", color: "#ff6b6b", icon: <XCircle size={16} /> },
  { value: 2, label: "模糊", color: "#ffa94d", icon: <Clock size={16} /> },
  { value: 4, label: "记得", color: "#4ecca3", icon: <CheckCircle size={16} /> },
  { value: 5, label: "非常熟悉", color: "#74c0fc", icon: <Brain size={16} /> },
];

export default function DailyReview({
  notes,
  onNoteUpdate,
  onClose,
  onNoteSelect,
}: DailyReviewProps) {
  const reviewQueue = useMemo(() => getReviewQueue(notes), [notes]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [startTime, setStartTime] = useState(Date.now());
  const [reviewedToday, setReviewedToday] = useState<Set<string>>(new Set());

  useEffect(() => {
    setStartTime(Date.now());
    setShowAnswer(false);
  }, [currentIndex]);

  const currentReview = reviewQueue[currentIndex];

  const handleQuality = (quality: number) => {
    if (!currentReview) return;

    const responseTime = Date.now() - startTime;
    const updatedNote = applyReview(currentReview.note, quality, responseTime);
    onNoteUpdate(updatedNote);

    setReviewedToday((prev) => new Set([...prev, currentReview.note.id]));

    if (currentIndex < reviewQueue.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      onClose();
    }
  };

  const handleSkip = () => {
    if (currentIndex < reviewQueue.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      onClose();
    }
  };

  const handleJumpToNote = () => {
    if (currentReview) {
      onNoteSelect(currentReview.note.id);
      onClose();
    }
  };

  const renderForgettingCurve = (review: Note["review"]) => {
    const curve: ForgettingCurvePoint[] = getForgettingCurve(review, 14);
    const retention = calculateRetention(review.lastReviewedAt, review.easeFactor);

    const width = 280;
    const height = 100;
    const padding = { top: 10, right: 10, bottom: 25, left: 35 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    const xScale = (day: number) => padding.left + (day / 14) * chartWidth;
    const yScale = (r: number) => padding.top + (1 - r) * chartHeight;

    const pathD = curve
      .map((p, i) => `${i === 0 ? "M" : "L"} ${xScale(p.day)} ${yScale(p.retention)}`)
      .join(" ");

    const currentX = xScale(Math.min(14, (Date.now() - (review.lastReviewedAt || Date.now())) / (24 * 60 * 60 * 1000)));
    const currentY = yScale(retention);

    return (
      <svg width={width} height={height} style={{ margin: "10px 0" }}>
        <line
          x1={padding.left}
          y1={padding.top + chartHeight}
          x2={width - padding.right}
          y2={padding.top + chartHeight}
          stroke="#333"
          strokeWidth={1}
        />
        <line
          x1={padding.left}
          y1={padding.top}
          x2={padding.left}
          y2={height - padding.bottom}
          stroke="#333"
          strokeWidth={1}
        />

        <text x={padding.left - 5} y={padding.top + 5} fill="#7a7a9a" fontSize={10} textAnchor="end">
          100%
        </text>
        <text x={padding.left - 5} y={padding.top + chartHeight + 5} fill="#7a7a9a" fontSize={10} textAnchor="end">
          0%
        </text>
        <text x={width / 2} y={height - 5} fill="#7a7a9a" fontSize={10} textAnchor="middle">
          天数
        </text>

        <path
          d={pathD}
          fill="none"
          stroke="#4ecca3"
          strokeWidth={2}
        />
        <path
          d={`${pathD} L ${xScale(14)} ${yScale(0)} L ${xScale(0)} ${yScale(0)} Z`}
          fill="url(#curveGradient)"
          opacity={0.3}
        />

        <defs>
          <linearGradient id="curveGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4ecca3" stopOpacity={0.5} />
            <stop offset="100%" stopColor="#4ecca3" stopOpacity={0} />
          </linearGradient>
        </defs>

        <circle cx={currentX} cy={currentY} r={6} fill="#e94560" stroke="white" strokeWidth={2} />
        <text x={currentX + 10} y={currentY + 4} fill="#e94560" fontSize={11}>
          {Math.round(retention * 100)}%
        </text>
      </svg>
    );
  };

  if (reviewQueue.length === 0) {
    return (
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(0,0,0,0.7)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 2000,
        }}
      >
        <div
          style={{
            background: "#16213e",
            borderRadius: 12,
            padding: 40,
            maxWidth: 400,
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 48, marginBottom: 20 }}>🎉</div>
          <h2 style={{ color: "#4ecca3", marginBottom: 10 }}>今日复习完成！</h2>
          <p style={{ color: "#a0a0a0", marginBottom: 20 }}>
            没有需要复习的笔记。继续保持学习节奏！
          </p>
          <button
            onClick={onClose}
            style={{
              padding: "10px 24px",
              background: "#e94560",
              color: "white",
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            关闭
          </button>
        </div>
      </div>
    );
  }

  const note = currentReview?.note;
  const review = note?.review;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0,0,0,0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2000,
      }}
    >
      <div
        style={{
          background: "#16213e",
          borderRadius: 12,
          padding: 0,
          maxWidth: 600,
          width: "90%",
          maxHeight: "80vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "15px 20px",
            borderBottom: "1px solid #0f3460",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Brain size={20} style={{ color: "#e94560" }} />
            <h2 style={{ color: "#eaeaea", fontSize: 18, margin: 0 }}>每日回顾</h2>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "transparent",
              border: "none",
              color: "#7a7a9a",
              cursor: "pointer",
              padding: 4,
              borderRadius: 4,
            }}
          >
            <X size={20} />
          </button>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "10px 20px",
            background: "#0f3460",
            fontSize: 13,
          }}
        >
          <span style={{ color: "#7a7a9a" }}>
            进度: <span style={{ color: "#4ecca3" }}>{currentIndex + 1}</span> / {reviewQueue.length}
          </span>
          <span style={{ color: "#7a7a9a" }}>
            已完成: <span style={{ color: "#e94560" }}>{reviewedToday.size}</span> 篇
          </span>
        </div>

        <div style={{ padding: "20px", overflowY: "auto", flex: 1 }}>
          {note && review && (
            <>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 15,
                }}
              >
                <h3 style={{ color: "#e94560", margin: 0, fontSize: 22 }}>
                  {note.title}
                </h3>
                <span
                  style={{
                    padding: "4px 10px",
                    background: currentReview!.urgency > 0.7 ? "rgba(233,69,96,0.2)" : "rgba(78,204,163,0.2)",
                    color: currentReview!.urgency > 0.7 ? "#e94560" : "#4ecca3",
                    borderRadius: 4,
                    fontSize: 12,
                  }}
                >
                  {currentReview!.urgency > 0.7 ? "高优先级" : "待复习"}
                </span>
              </div>

              {review && renderForgettingCurve(review)}

              <div
                style={{
                  display: "flex",
                  gap: 20,
                  marginBottom: 15,
                  fontSize: 13,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#a0a0a0" }}>
                  <TrendingUp size={14} />
                  <span>难度系数: {review.easeFactor.toFixed(2)}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#a0a0a0" }}>
                  <Clock size={14} />
                  <span>已复习: {review.repetitions} 次</span>
                </div>
              </div>

              <div
                style={{
                  background: "#1a1a2e",
                  padding: 15,
                  borderRadius: 8,
                  marginBottom: 15,
                  maxHeight: 200,
                  overflowY: "auto",
                }}
              >
                <p style={{ color: "#eaeaea", fontSize: 14, lineHeight: 1.6, margin: 0 }}>
                  {showAnswer
                    ? note.content.slice(0, 500) || "*暂无内容*"
                    : `点击下方按钮查看内容...`}
                </p>
                {note.content.length > 500 && showAnswer && (
                  <p style={{ color: "#7a7a9a", fontSize: 12, marginTop: 10 }}>
                    ...（内容过长，点击笔记标题查看完整内容）
                  </p>
                )}
              </div>

              <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
                <button
                  onClick={handleJumpToNote}
                  style={{
                    padding: "8px 16px",
                    background: "transparent",
                    border: "1px solid #4ecca3",
                    color: "#4ecca3",
                    borderRadius: 6,
                    cursor: "pointer",
                    fontSize: 13,
                    flex: 1,
                  }}
                >
                  打开笔记
                </button>
                <button
                  onClick={handleSkip}
                  style={{
                    padding: "8px 16px",
                    background: "transparent",
                    border: "1px solid #7a7a9a",
                    color: "#7a7a9a",
                    borderRadius: 6,
                    cursor: "pointer",
                    fontSize: 13,
                    flex: 1,
                  }}
                >
                  跳过
                </button>
              </div>

              {!showAnswer ? (
                <button
                  onClick={() => setShowAnswer(true)}
                  style={{
                    width: "100%",
                    padding: "12px",
                    background: "#e94560",
                    color: "white",
                    border: "none",
                    borderRadius: 8,
                    cursor: "pointer",
                    fontSize: 15,
                    fontWeight: 500,
                  }}
                >
                  显示答案
                </button>
              ) : (
                <div>
                  <p style={{ color: "#7a7a9a", fontSize: 13, marginBottom: 10, textAlign: "center" }}>
                    你对这篇笔记的记忆程度如何？
                  </p>
                  <div style={{ display: "flex", gap: 8 }}>
                    {QUALITY_LABELS.map((q) => (
                      <button
                        key={q.value}
                        onClick={() => handleQuality(q.value)}
                        style={{
                          flex: 1,
                          padding: "10px 6px",
                          background: "transparent",
                          border: `1px solid ${q.color}`,
                          color: q.color,
                          borderRadius: 8,
                          cursor: "pointer",
                          fontSize: 12,
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: 4,
                          transition: "all 0.2s",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = q.color;
                          e.currentTarget.style.color = "white";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = "transparent";
                          e.currentTarget.style.color = q.color;
                        }}
                      >
                        {q.icon}
                        <span>{q.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "10px 20px",
            borderTop: "1px solid #0f3460",
          }}
        >
          <button
            onClick={() => setCurrentIndex((p) => Math.max(0, p - 1))}
            disabled={currentIndex === 0}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              padding: "8px 12px",
              background: "transparent",
              border: "none",
              color: currentIndex === 0 ? "#333" : "#7a7a9a",
              cursor: currentIndex === 0 ? "not-allowed" : "pointer",
              borderRadius: 6,
            }}
          >
            <ChevronLeft size={16} />
            上一个
          </button>
          <button
            onClick={() => setCurrentIndex((p) => Math.min(reviewQueue.length - 1, p + 1))}
            disabled={currentIndex === reviewQueue.length - 1}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              padding: "8px 12px",
              background: "transparent",
              border: "none",
              color: currentIndex === reviewQueue.length - 1 ? "#333" : "#7a7a9a",
              cursor: currentIndex === reviewQueue.length - 1 ? "not-allowed" : "pointer",
              borderRadius: 6,
            }}
          >
            下一个
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
