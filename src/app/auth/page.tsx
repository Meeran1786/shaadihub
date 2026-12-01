import { Suspense } from "react";
import SiteHeader from "../components/SiteHeader";
import AuthPanel from "./auth-panel";

export const metadata = {
  title: "Sign in | ShaadiHub",
  description: "Sign in or register to contact wedding vendors on ShaadiHub.",
};

export default function AuthPage() {
  return (
    <>
      <SiteHeader />
      <main className="auth-page shell">
        <Suspense fallback={<div className="directory-loading">Loading sign in…</div>}>
          <AuthPanel />
        </Suspense>
      </main>
    </>
  );
}
