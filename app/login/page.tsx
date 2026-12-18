import { redirect } from "next/navigation";
import { getAuth } from "@/lib/supabase/server";
import { ACCENT, GLOW, accentA, glowA } from "@/lib/constants";
import LoginForm from "./login-form";

export default async function LoginPage() {
  // proxy.ts already redirects signed-in users; this is a cheap local backstop.
  const { user } = await getAuth();

  if (user) {
    redirect("/");
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        background:
          `radial-gradient(130% 90% at 50% -15%, ${glowA(0.07)}, rgb(var(--background-rgb) / 0) 55%), var(--background)`,
      }}
    >
      <div style={{ width: "100%", maxWidth: 360 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 11,
            marginBottom: 28,
          }}
        >
          <span
            style={{
              width: 11,
              height: 24,
              display: "inline-block",
              borderRadius: 2,
              background: `linear-gradient(180deg, ${GLOW}, ${ACCENT})`,
              boxShadow: `0 0 14px ${GLOW}66`,
            }}
          />
          <span
            style={{
              fontSize: 21,
              fontWeight: 600,
              letterSpacing: "-0.02em",
              color: "#F1F5FB",
            }}
          >
            Momentum
          </span>
        </div>

        <div
          style={{
            padding: "26px 24px 28px",
            borderRadius: 16,
            background: "var(--surface)",
            border: `1px solid ${accentA(0.12)}`,
          }}
        >
          <div
            style={{
              fontSize: 16,
              fontWeight: 600,
              color: "#F1F5FB",
              marginBottom: 4,
            }}
          >
            Sign in
          </div>
          <div style={{ fontSize: 13.5, color: "#8994A5", marginBottom: 20 }}>
            Welcome back. Keep your momentum going.
          </div>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
