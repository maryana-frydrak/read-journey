"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { finishReading, getBookById, startReading } from "@/redux/api";
import { BookWithProgress } from "@/types";
import Loader from "@/components/Loader/Loader";
import styles from "./page.module.css";
import { deleteReading } from "@/redux/api";
import ReadingDiary from "@/components/ReadingDiary/ReadingDiary";
import BookReadModal from "@/components/Modals/BookReadModal/BookReadModal";

function hasActiveReadingSession(bookData: BookWithProgress | null): boolean {
  if (!bookData) return false;

  if (Array.isArray(bookData.progress) && bookData.progress.length > 0) {
    return bookData.progress.some(
      (session) =>
        session.status === "active" ||
        (session.finishPage === undefined &&
          !session.finishReading &&
          session.status !== "inactive" &&
          session.status !== "finished"),
    );
  }

  return bookData.status === "in-progress";
}

export default function ReadingPage() {
  const searchParams = useSearchParams();
  const bookId = searchParams.get("bookId");

  const [book, setBook] = useState<BookWithProgress | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pageNumber, setPageNumber] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(
    null,
  );
  const [isBookReadOpen, setIsBookReadOpen] = useState(false);

  const syncBookState = useCallback((bookData: BookWithProgress | null) => {
    setBook(bookData);
    setIsReading(hasActiveReadingSession(bookData));
  }, []);

  useEffect(() => {
    const fetchBook = async () => {
      try {
        setIsLoading(true);
        if (!bookId) {
          syncBookState(null);
          return;
        }

        const data = await getBookById(bookId);
        syncBookState(data.book || data);
      } catch (error) {
        console.error("Failed to fetch book for reading:", error);
        syncBookState(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchBook();
  }, [bookId, syncBookState]);

  const handleReadingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetBookId = book?._id || book?.id || bookId;
    const parsedPage = Number(pageNumber);

    if (!targetBookId || isSubmitting || !parsedPage || parsedPage < 1) {
      return;
    }

    const wasReading = isReading;

    try {
      setIsSubmitting(true);

      if (!wasReading) {
        await startReading({ id: targetBookId, page: parsedPage });
      } else {
        await finishReading({ id: targetBookId, page: parsedPage });
      }

      const refreshedData = await getBookById(targetBookId);
      const updatedBook: BookWithProgress = refreshedData.book || refreshedData;
      syncBookState(updatedBook);
      setPageNumber("");

      if (wasReading && updatedBook?.totalPages && updatedBook.totalPages > 0) {
        const finishedSessions = Array.isArray(updatedBook.progress)
          ? updatedBook.progress.filter(
              (s) =>
                typeof s.finishPage === "number" ||
                Boolean(s.finishReading) ||
                s.status === "inactive" ||
                s.status === "finished",
            )
          : [];

        const totalReadPages = finishedSessions.reduce((sum, session) => {
          const start = session.startPage ?? 0;
          const end = session.finishPage ?? start;
          return sum + Math.max(0, end - start);
        }, 0);

        if (
          totalReadPages >= updatedBook.totalPages ||
          parsedPage >= updatedBook.totalPages
        ) {
          setIsBookReadOpen(true);
        }
      }
    } catch (error: unknown) {
      const status =
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        typeof (error as { response?: { status?: unknown } }).response
          ?.status === "number"
          ? (error as { response: { status: number } }).response.status
          : undefined;

      if (status === 409 && targetBookId) {
        try {
          const refreshedData = await getBookById(targetBookId);
          syncBookState(refreshedData.book || refreshedData);
        } catch (refreshError) {
          console.error("Failed to sync book state after 409:", refreshError);
        }
        return;
      }

      console.error("Reading action failed:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    const targetBookId = book?._id || book?.id || bookId;
    if (!targetBookId || deletingSessionId) return;

    try {
      setDeletingSessionId(sessionId);
      await deleteReading({ bookId: targetBookId, readingId: sessionId });
      const refreshedData = await getBookById(targetBookId);
      syncBookState(refreshedData.book || refreshedData);
    } catch (error) {
      console.error("Failed to delete reading session:", error);
    } finally {
      setDeletingSessionId(null);
    }
  };

  return (
    <div className={styles.container}>
      <aside className={styles.sidebar}>
        <form onSubmit={handleReadingSubmit} className={styles.formWrapper}>
          <p className={styles.sectionTitle}>
            {isReading ? "Stop page:" : "Start page:"}
          </p>

          <div className={styles.inputContainer}>
            <span className={styles.label}>Page number:</span>
            <input
              type="number"
              min="1"
              placeholder="0"
              value={pageNumber}
              onChange={(e) => setPageNumber(e.target.value)}
              className={styles.input}
            />
          </div>

          <button type="submit" className={styles.submitBtn}>
            {isReading ? "To stop" : "To start"}
          </button>
        </form>

        {book?.progress && book.progress.length > 0 ? (
          <ReadingDiary
            sessions={book.progress}
            totalPages={book.totalPages}
            onDeleteSession={handleDeleteSession}
            deletingId={deletingSessionId}
          />
        ) : (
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
        )}
      </aside>

      <main className={styles.content}>
        <h2 className={styles.pageTitle}>My reading</h2>

        {isLoading ? (
          <Loader />
        ) : book ? (
          <div className={styles.bookWrapper}>
            <div className={styles.imageWrapper}>
              <img
                src={book.imageUrl || "/images/unsplash.jpg"}
                alt={book.title}
                className={styles.bookImage}
              />
            </div>

            <h3 className={styles.bookTitle}>{book.title}</h3>
            <p className={styles.bookAuthor}>{book.author}</p>

            <button
              type="button"
              className={`${styles.recordBtn} ${isReading ? styles.recordActive : ""}`}
              onClick={() => setIsReading((prev) => !prev)}
              aria-label={isReading ? "Stop reading" : "Start reading"}
            >
              <span className={styles.recordInner} />
            </button>
          </div>
        ) : (
          <p className={styles.emptyText}>No book selected for reading</p>
        )}
      </main>
      <BookReadModal
        isOpen={isBookReadOpen}
        onClose={() => setIsBookReadOpen(false)}
      />
    </div>
  );
}
