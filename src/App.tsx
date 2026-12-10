import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import Shell from "./components/Shell";
import { sectionsFor, defaultTabFor, SECTION_TITLES } from "./lib/navigation";
import { auth, session } from "./lib/api";
import { usePendingRequests } from "./lib/usePendingRequests";
import type { Session, User } from "./lib/types";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import IntakeWorkspace from "./pages/IntakeWorkspace";
import CustodyDesk from "./pages/CustodyDesk";
import DocumentRepository from "./pages/DocumentRepository";
import AccessRequests from "./pages/AccessRequests";
import ManageRecords from "./pages/ManageRecords";
import DepartmentInbox from "./pages/DepartmentInbox";
import SystemLogs from "./pages/SystemLogs";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [tab, setTab] = useState("dashboard");
  const [requestsVersion, setRequestsVersion] = useState(0);
  // Start hidden while a stored token is being checked.
  const [restoring, setRestoring] = useState(Boolean(session.get()));

  useEffect(() => {
    if (!session.get()) return;
    let live = true;
    auth
      .me()
      .then((profile) => {
        if (!live) return;
        setUser(profile);
        setTab(defaultTabFor(profile.role));
      })
      .catch(() => session.set(null))
      .finally(() => {
        if (live) setRestoring(false);
      });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      setTab("dashboard");
    };
    window.addEventListener("edms:signed-out", onExpired);
    return () => window.removeEventListener("edms:signed-out", onExpired);
  }, []);

  const handleSignIn = (result: Session) => {
    session.set(result.token);
    setUser(result.user);
    setTab(defaultTabFor(result.user.role));
  };

  // Pending access requests, shown as a badge on the rail. Bumped when the
  // approvals screen records a decision.
  const pendingRequests = usePendingRequests(user?.role === "registry", requestsVersion);

  const handleSignOut = async () => {
    try {
      await auth.signOut();
    } catch {
      /* the session is being closed either way */
    }
    session.set(null);
    setUser(null);
    setTab("dashboard");
  };

  if (restoring) {
    return (
      <div className="grid min-h-screen place-items-center bg-ink-950 text-white">
        <div className="flex items-center gap-3 text-[13px] text-white/70">
          <Loader2 className="h-4 w-4 animate-spin" />
          Restoring your session…
        </div>
      </div>
    );
  }

  if (!user) return <Login onLogin={handleSignIn} />;

  const navigate = (key: string) => setTab(key);
  const readOnly = user.role === "audit";

  const renderPage = () => {
    if (user.role === "department") {
      return <DepartmentInbox user={user} />;
    }

    switch (tab) {
      case "intake":
        return <IntakeWorkspace user={user} onNavigate={navigate} />;
      case "custody":
        return <CustodyDesk onNavigate={navigate} readOnly={readOnly} />;
      case "repository":
        return <DocumentRepository readOnly={readOnly} />;
      case "manage":
        return <ManageRecords onNavigate={navigate} readOnly={readOnly} />;
      case "requests":
        return <AccessRequests onDecided={() => setRequestsVersion((n) => n + 1)} />;
      case "logs":
        return <SystemLogs user={user} />;
      case "dashboard":
      default:
        return <Dashboard user={user} onNavigate={navigate} readOnly={readOnly} />;
    }
  };

  return (
    <Shell
      user={user}
      sections={sectionsFor(user.role).map((section) =>
        section.key === "requests" && pendingRequests > 0
          ? { ...section, badge: pendingRequests }
          : section,
      )}
      active={tab}
      onNavigate={navigate}
      onSignOut={handleSignOut}
      breadcrumb={["MICT EDMS", SECTION_TITLES[tab] ?? "Overview"]}
    >
      {renderPage()}
    </Shell>
  );
}
