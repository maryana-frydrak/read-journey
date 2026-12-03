"use client";

import { ReadingSession } from "@/types";
import styles from "./ReadingDiary.module.css";

interface ReadingDiaryProps {
  sessions: ReadingSession[];
  totalPages?: number;
  onDeleteSession: (sessionId: string) => Promise<void>;
  deletingId: string | null;
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

function formatDuration(startStr?: string, endStr?: string): string {
  if (!startStr || !endStr) return "";
  const start = new Date(startStr).getTime();
  const end = new Date(endStr).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return "";

  const minutes = Math.max(1, Math.round((end - start) / 60000));
  return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

function getPagesRead(session: ReadingSession): number {
  const startPage = session.startPage ?? 0;
  const finishPage = session.finishPage ?? startPage;
  return Math.max(0, finishPage - startPage);
}

function calculateSpeed(
  pagesRead: number,
  startStr?: string,
  endStr?: string,
  sessionSpeed?: number,
): number | null {
  if (typeof sessionSpeed === "number") return sessionSpeed;
  if (pagesRead <= 0 || !startStr || !endStr) return null;

  const start = new Date(startStr).getTime();
  const end = new Date(endStr).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;

  const durationMs = end - start;
  if (durationMs < 60000) return null;
  const hours = durationMs / 3600000;
  return Math.max(1, Math.round(pagesRead / hours));
}

export default function ReadingDiary({
  sessions,
  totalPages,
  onDeleteSession,
  deletingId,
}: ReadingDiaryProps) {
  const completedSessions = sessions.filter(
    (s) =>
      typeof s.finishPage === "number" ||
      Boolean(s.finishReading) ||
      s.status === "inactive" ||
      s.status === "finished",
  );

  if (completedSessions.length === 0) {
    return (
      <div className={styles.progressSection}>
        <h3 className={styles.progressTitle}>Progress</h3>
        <p className={styles.progressText}>
          Here you will see when and how much you read.
          <br /> To record, click on the red button above.
        </p>
        <div className={styles.starWrapper}>
          <img
            src="/images/star.png"
            alt="Star"
            width={50}
            height={70}
            className={styles.starIcon}
          />
        </div>
      </div>
    );
  }

  const reversedSessions = [...completedSessions].reverse();
  const groupedByDay: {
    dateKey: string;
    sessions: ReadingSession[];
    totalDayPages: number;
  }[] = [];

  for (const session of reversedSessions) {
    const dateKey = formatDate(session.finishReading || session.startReading);
    const pagesRead = getPagesRead(session);
    const existing = groupedByDay.find((g) => g.dateKey === dateKey);

    if (existing) {
      existing.sessions.push(session);
      existing.totalDayPages += pagesRead;
    } else {
      groupedByDay.push({
        dateKey,
        sessions: [session],
        totalDayPages: pagesRead,
      });
    }
  }

  return (
    <div className={styles.diarySection}>
      <div className={styles.diaryHeader}>
        <h3 className={styles.diaryTitle}>Diary</h3>
        <div className={styles.modeIcons}>
          <button
            type="button"
            className={styles.modeBtn}
            title="Diary"
            aria-label="Diary"
          >
            <svg width="20" height="20" className={styles.modeIconActive}>
              <use href="/icons.svg#icon-hourglass" />
            </svg>
          </button>

          <button
            type="button"
            className={styles.modeBtn}
            title="Statistics"
            aria-label="Statistics"
          >
            <svg width="20" height="20" className={styles.modeIcon}>
              <use href="/icons.svg#icon-pie-chart" />
            </svg>
          </button>
        </div>
      </div>

      <div className={styles.diaryBox}>
        <ul className={styles.diaryList}>
          {groupedByDay.map((group, groupIndex) => (
            <li
              key={`${group.dateKey}-${groupIndex}`}
              className={`${styles.diaryItem} ${groupIndex > 0 ? styles.diaryItemMuted : ""}`}
            >
              <div className={styles.topRow}>
                <div className={styles.dateGroup}>
                  <span className={styles.squareDot} />
                  <span className={styles.dateText}>{group.dateKey}</span>
                </div>
                <span className={styles.pagesTotal}>
                  {group.totalDayPages} pages
                </span>
              </div>

              <div className={styles.sessionList}>
                {group.sessions.map((session, sessionIndex) => {
                  const sessionId =
                    session._id ||
                    session.id ||
                    `${group.dateKey}-${sessionIndex}`;
                  const pagesRead = getPagesRead(session);
                  const percent =
                    totalPages && totalPages > 0
                      ? ((pagesRead / totalPages) * 100).toFixed(1)
                      : null;
                  const durationLabel = formatDuration(
                    session.startReading,
                    session.finishReading,
                  );
                  const speed = calculateSpeed(
                    pagesRead,
                    session.startReading,
                    session.finishReading,
                    (session as ReadingSession & { speed?: number }).speed,
                  );

                  return (
                    <div key={sessionId} className={styles.sessionRow}>
                      <div className={styles.statsGroup}>
                        {percent !== null && (
                          <span className={styles.percentText}>{percent}%</span>
                        )}
                        {durationLabel && (
                          <span className={styles.durationText}>
                            {durationLabel}
                          </span>
                        )}
                      </div>

                      <div className={styles.rightMeta}>
                        <div className={styles.chartBlock}>
                          <svg
                            width="60"
                            height="25"
                            className={styles.chartSvg}
                            aria-hidden="true"
                          >
                            <use href="/icons.svg#icon-reading-chart" />
                          </svg>
                          {speed !== null && (
                            <span className={styles.speedText}>
                              {speed} pages
                              <br /> per hour
                            </span>
                          )}
                        </div>

                        {(session._id || session.id) && (
                          <button
                            type="button"
                            className={styles.deleteBtn}
                            onClick={() =>
                              onDeleteSession(session._id || session.id!)
                            }
                            disabled={
                              deletingId === (session._id || session.id)
                            }
                            title="Delete reading record"
                            aria-label="Delete reading record"
                          >
                            {deletingId === (session._id || session.id) ? (
                              "..."
                            ) : (
                              <svg
                                width="14"
                                height="14"
                                className={styles.trashIcon}
                              >
                                <use href="/icons.svg#icon-trash" />
                              </svg>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
