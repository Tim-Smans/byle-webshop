"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { PaintLoader } from "@/components/admin/paint-loader";

type Status = "idle" | "checking" | "success";

export default function AdminLoginPage() {
  const [password, setPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [error, setError] =
    useState("");

  const [status, setStatus] =
    useState<Status>("idle");

  const busy = status !== "idle";

  // Back button after logging in: the browser may show this page from its
  // cache, still painting. Start fresh.
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => {
      if (e.persisted) setStatus("idle");
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function handleLogin(
    e: React.FormEvent
  ) {
    e.preventDefault();
    if (busy) return;

    setError("");
    setStatus("checking");

    try {
      const res = await fetch(
        "/api/admin/login",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json"
          },
          body: JSON.stringify({
            password
          })
        }
      );

      if (!res.ok) {
        setError("Invalid password");
        setStatus("idle");
        return;
      }
    } catch {
      setError("Inloggen mislukt. Controleer je verbinding en probeer opnieuw.");
      setStatus("idle");
      return;
    }

    // Keep painting until the dashboard has loaded.
    // Full page load: the header stays mounted on client navigation and would
    // not notice the login (no admin button or photo pencils)
    setStatus("success");
    window.location.href = "/admin";
  }

return (
  <div className="min-h-screen flex items-center justify-center">
    <form
      onSubmit={handleLogin}
      aria-busy={busy}
      className="space-y-4 w-full max-w-sm p-8"
    >
      <h1 className="text-xl font-semibold text-center">Admin Login</h1>

      <div className="relative">
        <input
          type={showPassword ? "text" : "password"}
          placeholder="Admin password"
          autoComplete="current-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={password}
          readOnly={busy}
          onChange={e => setPassword(e.target.value)}
          // Edge has its own eye; hide it so there is only one
          className="w-full border border-gray-300 rounded pl-3 pr-11 py-2 focus:outline-none focus:ring-2 focus:ring-amber-600 read-only:opacity-70 [&::-ms-reveal]:hidden"
        />
        <button
          type="button"
          onClick={() => setShowPassword(show => !show)}
          aria-label={showPassword ? "Wachtwoord verbergen" : "Wachtwoord tonen"}
          title={showPassword ? "Wachtwoord verbergen" : "Wachtwoord tonen"}
          className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
        >
          {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
        </button>
      </div>

      <button
        type="submit"
        disabled={busy}
        className="relative w-full h-10 overflow-hidden bg-amber-700 text-white rounded hover:bg-amber-800 transition disabled:cursor-wait disabled:hover:bg-amber-700"
      >
        {busy ? (
          <PaintLoader label={status === "success" ? "Atelier gaat open" : "Even penselen"} />
        ) : (
          "Login"
        )}
      </button>

      {/* Announced to screen readers; the painting itself is decoration */}
      <p className="sr-only" role="status">
        {status === "checking" ? "Bezig met inloggen" : status === "success" ? "Ingelogd, dashboard wordt geladen" : ""}
      </p>

      {error && <p className="text-red-600 text-sm">{error}</p>}
    </form>
  </div>
);
}
