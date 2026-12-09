import { useState } from "react";
import Shell from "./components/Shell";
import { sectionsFor, defaultTabFor, SECTION_TITLES } from "./lib/navigation";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import IntakeWorkspace from "./pages/IntakeWorkspace";
import CustodyDesk from "./pages/CustodyDesk";
import DocumentRepository from "./pages/DocumentRepository";
import ManageRecords from "./pages/ManageRecords";
import DepartmentInbox from "./pages/DepartmentInbox";
import SystemLogs from "./pages/SystemLogs";

export default function App() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("dashboard");

  const handleSignIn = (nextUser) => {
    setUser(nextUser);
    setTab(defaultTabFor(nextUser.role));
  };

  const handleSignOut = () => {
    setUser(null);
    setTab("dashboard");
  };

  if (!user) return <Login onLogin={handleSignIn} />;

  const navigate = (key) => setTab(key);
  const readOnly = user.role === "audit";

  const renderPage = () => {
    if (user.role === "department") {
      return <DepartmentInbox user={user} />;
    }

    switch (tab) {
      case "intake":
        return <IntakeWorkspace user={user} onNavigate={navigate} />;
      case "custody":
        return <CustodyDesk onNavigate={navigate} />;
      case "repository":
        return <DocumentRepository user={user} readOnly={readOnly} />;
      case "manage":
        return <ManageRecords user={user} onNavigate={navigate} />;
      case "logs":
        return <SystemLogs user={user} />;
      case "dashboard":
      default:
        return (
          <Dashboard user={user} onNavigate={navigate} readOnly={readOnly} />
        );
    }
  };

  return (
    <Shell
      user={user}
      sections={sectionsFor(user.role)}
      active={tab}
      onNavigate={navigate}
      onSignOut={handleSignOut}
      breadcrumb={["MICT EDMS", SECTION_TITLES[tab] ?? "Overview"]}
    >
      {renderPage()}
    </Shell>
  );
}
