"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearAuthToken, getCurrentUser } from "@/redux/api";
import { useEffect, useState } from "react";
import LogoutModal from "../Modals/LogoutModal/LogoutModal";
import styles from "./Header.module.css";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();

  const [userName, setUserName] = useState<string>("");
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await getCurrentUser();

        if (data.name) {
          setUserName(data.name);
        } else if (data.user?.name) {
          setUserName(data.user.name);
        }
      } catch (error) {
        console.error("Failed to fetch user:", error);
      }
    };

    fetchUser();
  }, []);

  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  useEffect(() => {
    if (!isMenuOpen && !isLogoutModalOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMenuOpen, isLogoutModalOpen]);

  const avatarLetter = userName ? userName.charAt(0).toUpperCase() : "U";

  const handleOpenModal = () => {
    setIsMenuOpen(false);
    setIsLogoutModalOpen(true);
  };

  const handleConfirmLogout = () => {
    try {
      clearAuthToken();

      setIsLogoutModalOpen(false);

      router.push("/");
    } catch (error) {
      console.error("Failed to log out:", error);
    }
  };

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <Link href="/recommended" className={styles.logo}>
          <svg width="42" height="17">
            <use href="/icons.svg#icon-logo" />
          </svg>
          <span className={styles.logoText}>READ JOURNEY</span>
        </Link>

        <nav className={styles.nav}>
          <Link
            href="/recommended"
            className={`${styles.navLink} ${
              pathname === "/recommended" ? styles.active : ""
            }`}
          >
            Home
          </Link>
          <Link
            href="/library"
            className={`${styles.navLink} ${
              pathname === "/library" ? styles.active : ""
            }`}
          >
            My library
          </Link>
        </nav>

        <div className={styles.userBlock}>
          <div className={styles.userBar}>
            <div className={styles.avatar}>{avatarLetter}</div>
            <span className={styles.userName}>{userName}</span>
          </div>

          <button
            type="button"
            onClick={handleOpenModal}
            className={styles.logoutBtn}
          >
            Log out
          </button>

          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            className={styles.burgerBtn}
            aria-label="Open navigation menu"
            aria-expanded={isMenuOpen}
          >
            <svg width="28" height="28">
              <use href="/icons.svg#icon-burger" />
            </svg>
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div
          className={styles.backdrop}
          onClick={() => setIsMenuOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <aside className={styles.drawer} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setIsMenuOpen(false)}
              className={styles.closeBtn}
              aria-label="Close navigation menu"
            >
              <svg width="28" height="28">
                <use href="/icons.svg#icon-close" />
              </svg>
            </button>

            <nav className={styles.drawerNav}>
              <Link
                href="/recommended"
                className={`${styles.drawerLink} ${
                  pathname === "/recommended" ? styles.drawerActive : ""
                }`}
              >
                Home
              </Link>
              <Link
                href="/library"
                className={`${styles.drawerLink} ${
                  pathname === "/library" ? styles.drawerActive : ""
                }`}
              >
                My library
              </Link>
            </nav>

            <button
              type="button"
              onClick={handleOpenModal}
              className={styles.drawerLogoutBtn}
            >
              Log out
            </button>
          </aside>
        </div>
      )}

      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </header>
  );
}
