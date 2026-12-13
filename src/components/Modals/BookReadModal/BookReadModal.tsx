"use client";

import { useEffect } from "react";
import styles from "./BookReadModal.module.css";

interface BookReadModalProps {
  isOpen: boolean;
  title?: string;
  message?: string;
  duration?: number;
  onClose: () => void;
}

export default function BookReadModal({
  isOpen,
  title = "The book is read",
  duration = 4000,
  onClose,
}: BookReadModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    const timerId = window.setTimeout(() => {
      onClose();
    }, duration);

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      window.clearTimeout(timerId);
    };
  }, [isOpen, duration, onClose]);

  if (!isOpen) return null;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className={styles.backdrop} onClick={handleBackdropClick}>
      <div className={styles.modal}>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={onClose}
          aria-label="Close modal"
        >
          <svg width="22" height="22">
            <use href="/icons.svg#icon-close" />
          </svg>
        </button>

        <div className={styles.content}>
          <div className={styles.iconWrapper}>
            <img
              src="/images/books-illustration.png"
              alt="Stack of books"
              width={68}
              height={70}
              className={styles.icon}
            />
          </div>
          <h3 className={styles.title}>{title}</h3>
          <p className={styles.message}>
            It was an <span className={styles.highlight}>exciting journey</span>
            , where each page revealed new horizons, and the characters became
            inseparable <br />
            friends.
          </p>
        </div>
      </div>
    </div>
  );
}
