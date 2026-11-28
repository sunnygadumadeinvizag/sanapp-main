import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { apiPath, Breadcrumb, getPlatformNav, PageShell, SessionGuard, UserMenu } from "sanapp-common-ui";
import { verifyMainSession } from "@/lib/session";
import { adminCrumb, adminNavItems } from "../components/adminNav";

export const dynamic = "force-dynamic";

const SSO_BASE_URL = process.env.SSO_BASE_URL!;
const MAIN_BASE_URL = process.env.MAIN_BASE_URL!;

function SectionIcon({ kind }: { kind: string }) {
  const props = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  switch (kind) {
    case "matrix":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18M9 21V9" />
        </svg>
      );
    case "apps":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "users":
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "departments":
      return (
        <svg {...props}>
          <path d="M3 22h18" />
          <path d="M6 18v-7" />
          <path d="M10 18v-7" />
          <path d="M14 18v-7" />
          <path d="M18 18v-7" />
          <polygon points="12 2 2 7 22 7" />
        </svg>
      );
    case "announcements":
      return (
        <svg {...props}>
          <path d="m3 11 18-5v12L3 14v-3z" />
          <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
        </svg>
      );
    case "theme":
      return (
        <svg {...props}>
          <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
          <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
          <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
          <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
        </svg>
      );
    case "email":
      return (
        <svg {...props}>
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      );
  }
}

const CONSOLE_SECTIONS: {
  title: string;
  desc: string;
  href: string;
  icon: string;
}[] = [
  {
    title: "App Matrix",
    desc: "Grant or revoke applications for each user — the central Level 1 access matrix.",
    href: "/admin-console/app-matrix",
    icon: "matrix",
  },
  {
    title: "Applications",
    desc: "Register applications, set their URL, OIDC client, category, status and launch behaviour.",
    href: "/admin-console/applications",
    icon: "apps",
  },
  {
    title: "Users",
    desc: "Add, edit, activate, deactivate or delete users, lock profiles and import via CSV.",
    href: "/admin-console/users",
    icon: "users",
  },
  {
    title: "Departments",
    desc: "Manage departments / sections and their Heads (HOD).",
    href: "/admin-console/departments",
    icon: "departments",
  },
  {
    title: "Announcements",
    desc: "Post updates and alerts shown on the login page and across the intranet.",
    href: "/admin-console/announcements",
    icon: "announcements",
  },
  {
    title: "Theme & Branding",
    desc: "Choose the platform mode (light / dark / system) and brand colours for every app.",
    href: "/admin-console/theme",
    icon: "theme",
  },
  {
    title: "Email & SMTP",
    desc: "Configure the SMTP server and From address used to send OTP and notification emails.",
    href: "/admin-console/email",
    icon: "email",
  },
  {
    title: "Session Timeout",
    desc: "Configure idle timeout and automatic logout duration across the platform.",
    href: "/admin-console/session",
    icon: "session",
  },
];

export default async function AdminConsolePage() {
  const store = await cookies();
  const session = store.get("main_session")?.value ?? "";
  const me = await verifyMainSession(session);
  if (!me) redirect(process.env.MAIN_BASE_URL! + "/api/start-oauth");
  const isSuperAdmin = me?.role === "SUPER_ADMIN";
  if (!isSuperAdmin) redirect("/");

  const navItems = getPlatformNav({
    launcher: true,
    mainBaseUrl: MAIN_BASE_URL,
    ssoBaseUrl: SSO_BASE_URL,
  });

  return (
    <PageShell
      appName="Main"
      header={{
        navItems,
        appsLauncherHref: MAIN_BASE_URL,
        right: me ? (
          <UserMenu
            name={me.name}
            email={me.email}
            role="Super Admin"
            signOutHref="/api/logout"
          >
            <a href={`${SSO_BASE_URL}/account`}>My Account</a>
            <div className="iipe-dropdown-section">Admin Console</div>
            <a href={apiPath("/admin-console")}>Admin Console</a>
          </UserMenu>
        ) : undefined,
      }}
      sidebarItems={adminNavItems("console")}
    >
      <SessionGuard channel="sanapp-main-session" />
      <Breadcrumb items={adminCrumb("Admin Console")} />
      <h1 className="iipe-page-title">Admin Console</h1>
      <p className="iipe-page-sub">
        Central administration for the IIPE intranet — application access, users,
        departments, announcements and the platform theme. These tools are visible
        only to the Super Admin.
      </p>

      <div className="main-admin-grid">
        {CONSOLE_SECTIONS.map((s) => (
          <a key={s.href} href={apiPath(s.href)} className="main-admin-tile">
            <div className="main-admin-tile-head">
              <span className="main-admin-icon">
                <SectionIcon kind={s.icon} />
              </span>
              <span className="iipe-badge">Open →</span>
            </div>
            <h3>{s.title}</h3>
            <p>{s.desc}</p>
          </a>
        ))}
      </div>
    </PageShell>
  );
}
