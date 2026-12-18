"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function AdminLoginPage() {
  const [password, setPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [error, setError] =
    useState("");

  async function handleLogin(
    e: React.FormEvent
  ) {
    e.preventDefault();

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
      return;
    }

    // Full page load: the header stays mounted on client navigation and would
    // not notice the login (no admin button or photo pencils)
    window.location.href = "/admin";
  }

return (
  <div className="min-h-screen flex items-center justify-center">
    <form
      onSubmit={handleLogin}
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
          onChange={e => setPassword(e.target.value)}
          // Edge has its own eye; hide it so there is only one
          className="w-full border border-gray-300 rounded pl-3 pr-11 py-2 focus:outline-none focus:ring-2 focus:ring-amber-600 [&::-ms-reveal]:hidden"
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
        className="w-full bg-amber-700 text-white py-2 rounded hover:bg-amber-800 transition"
      >
        Login
      </button>

      {error && <p className="text-red-600 text-sm">{error}</p>}
    </form>
  </div>
);
}