"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearToken } from "@/lib/api";

interface NavProps {
  showAuth?: boolean;
}

export default function LexisNav({ showAuth = true }: NavProps) {
  const router = useRouter();

  function handleLogout() {
    clearToken();
    router.push("/login");
  }

  return (
    <nav className="lexis-nav">
      <Link href="/dashboard" className="lexis-nav__logo">
        LEXIS
      </Link>

      {showAuth && (
        <div className="lexis-nav__links">
          <Link href="/dashboard" className="lexis-nav__link">
            Dashboard
          </Link>
          <Link href="/meetings" className="lexis-nav__link">
            Meetings
          </Link>
          <Link href="/tasks" className="lexis-nav__link">
            Tasks
          </Link>
          <Link href="/analytics" className="lexis-nav__link">
            Analytics
          </Link>
          <Link href="/settings/profile" className="lexis-nav__link">
            Profile
          </Link>
          <button
            onClick={handleLogout}
            className="btn btn--ghost btn--sm"
            style={{ cursor: "pointer", padding: "8px 14px" }}
          >
            Sign Out
          </button>
        </div>
      )}
    </nav>
  );
}
