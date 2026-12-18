"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "@/app/actions/auth";
import { ACCENT, GLOW, accentA } from "@/lib/constants";

const initialState: SignInState = { error: null };

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState);

  return (
    <form action={formAction} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
        <span
          style={{
            fontFamily: "'Geist Mono', monospace",
            fontSize: 11,
            letterSpacing: "0.14em",
            color: "#7D8899",
          }}
        >
          EMAIL
        </span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          style={inputStyle}
        />
      </label>

      <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
        <span
          style={{
            fontFamily: "'Geist Mono', monospace",
            fontSize: 11,
            letterSpacing: "0.14em",
            color: "#7D8899",
          }}
        >
          PASSWORD
        </span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          style={inputStyle}
        />
      </label>

      {state.error && (
        <div
          style={{
            fontSize: 13,
            color: "#FCA5A5",
            background: "rgba(248,113,113,0.08)",
            border: "1px solid rgba(248,113,113,0.25)",
            borderRadius: 9,
            padding: "9px 12px",
          }}
        >
          {state.error}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        style={{
          marginTop: 4,
          padding: "13px 16px",
          borderRadius: 11,
          border: `1px solid ${GLOW}88`,
          background: `linear-gradient(135deg, ${ACCENT}, ${GLOW})`,
          color: "#0A0E1A",
          fontFamily: "'Geist', sans-serif",
          fontSize: 14,
          fontWeight: 600,
          letterSpacing: "0.01em",
          cursor: pending ? "not-allowed" : "pointer",
          opacity: pending ? 0.7 : 1,
          boxShadow: `0 0 18px ${GLOW}55`,
          transition: "opacity .15s",
        }}
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "13px 14px",
  borderRadius: 11,
  background: "rgba(44,56,80,0.55)",
  border: `1px solid ${accentA(0.22)}`,
  color: "#E5E9F0",
  fontFamily: "'Geist', sans-serif",
  fontSize: 15,
  outline: "none",
};
