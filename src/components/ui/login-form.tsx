import { cn } from "@/lib/utils";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Shield, CheckCircle, Vote } from "lucide-react";

interface LoginFormProps {
  isLogin: boolean;
  email: string;
  password: string;
  fullName: string;
  loading: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onFullNameChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onToggleMode: () => void;
}

export default function LoginForm({
  isLogin,
  email,
  password,
  fullName,
  loading,
  onEmailChange,
  onPasswordChange,
  onFullNameChange,
  onSubmit,
  onToggleMode,
}: LoginFormProps) {
  return (
    <div className="flex min-h-screen w-full">
      {/* Aurora left panel */}
      <div className="relative hidden md:flex w-full flex-col items-center justify-center overflow-hidden bg-zinc-50">
        {/* Aurora animated layer */}
        <div
          className="
            absolute -inset-[10px] opacity-60 will-change-transform pointer-events-none
            [--white-gradient:repeating-linear-gradient(100deg,var(--white)_0%,var(--white)_7%,var(--transparent)_10%,var(--transparent)_12%,var(--white)_16%)]
            [--aurora:repeating-linear-gradient(100deg,var(--blue-500)_10%,var(--indigo-300)_15%,var(--blue-300)_20%,var(--violet-200)_25%,var(--blue-400)_30%)]
            [background-image:var(--white-gradient),var(--aurora)]
            [background-size:300%,_200%]
            [background-position:50%_50%,50%_50%]
            filter blur-[10px] invert
            after:content-[''] after:absolute after:inset-0
            after:[background-image:var(--white-gradient),var(--aurora)]
            after:[background-size:200%,_100%]
            after:animate-aurora after:[background-attachment:fixed] after:mix-blend-difference
            [mask-image:radial-gradient(ellipse_at_100%_0%,black_10%,var(--transparent)_70%)]
          "
        />
        {/* Branding content */}
        <div className="relative z-10 flex flex-col items-center justify-center px-12 text-center gap-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-primary shadow-glow">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <span className="text-4xl font-bold text-foreground">
              hii<span className="text-primary">poll</span>
            </span>
          </div>

          <p className="text-xl text-muted-foreground max-w-sm leading-relaxed">
            Modern, verified polling that people actually enjoy.
          </p>

          <div className="flex flex-col gap-4 w-full max-w-xs">
            <div className="glass-card rounded-2xl px-5 py-4 flex items-center gap-3">
              <CheckCircle className="h-5 w-5 text-trust shrink-0" />
              <span className="text-sm text-foreground font-medium">One vote per person, guaranteed</span>
            </div>
            <div className="glass-card rounded-2xl px-5 py-4 flex items-center gap-3">
              <Vote className="h-5 w-5 text-primary shrink-0" />
              <span className="text-sm text-foreground font-medium">Real-time results & analytics</span>
            </div>
            <div className="glass-card rounded-2xl px-5 py-4 flex items-center gap-3">
              <Shield className="h-5 w-5 text-accent shrink-0" />
              <span className="text-sm text-foreground font-medium">Enterprise-grade security</span>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full flex flex-col items-center justify-center bg-background">
        <form
          onSubmit={onSubmit}
          className="md:w-96 w-80 flex flex-col items-center justify-center"
        >
          <h2 className="text-4xl text-foreground font-medium">
            {isLogin ? "Sign in" : "Sign up"}
          </h2>
          <p className="text-sm text-muted-foreground mt-3">
            {isLogin
              ? "Welcome back! Please sign in to continue"
              : "Create an account to get started"}
          </p>


          {!isLogin && (
            <div className="flex items-center w-full bg-transparent border border-border h-12 rounded-full overflow-hidden pl-6 gap-2 mb-4">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"
                  fill="#6B7280"
                />
              </svg>
              <input
                type="text"
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => onFullNameChange(e.target.value)}
                className="bg-transparent text-foreground placeholder-muted-foreground outline-none text-sm w-full h-full pr-6"
                required
              />
            </div>
          )}

          <div className="flex items-center w-full bg-transparent border border-border h-12 rounded-full overflow-hidden pl-6 gap-2">
            <svg
              width="16"
              height="11"
              viewBox="0 0 16 11"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M0 .55.571 0H15.43l.57.55v9.9l-.571.55H.57L0 10.45zm1.143 1.138V9.9h13.714V1.69l-6.503 4.8h-.697zM13.749 1.1H2.25L8 5.356z"
                fill="#6B7280"
              />
            </svg>
            <input
              type="email"
              placeholder="Email id"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              className="bg-transparent text-foreground placeholder-muted-foreground outline-none text-sm w-full h-full pr-6"
              required
            />
          </div>

          <div className="flex items-center mt-4 w-full bg-transparent border border-border h-12 rounded-full overflow-hidden pl-6 gap-2">
            <svg
              width="13"
              height="17"
              viewBox="0 0 13 17"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M13 8.5c0-.938-.729-1.7-1.625-1.7h-.812V4.25C10.563 1.907 8.74 0 6.5 0S2.438 1.907 2.438 4.25V6.8h-.813C.729 6.8 0 7.562 0 8.5v6.8c0 .938.729 1.7 1.625 1.7h9.75c.896 0 1.625-.762 1.625-1.7zM4.063 4.25c0-1.406 1.093-2.55 2.437-2.55s2.438 1.144 2.438 2.55V6.8H4.061z"
                fill="#6B7280"
              />
            </svg>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              className="bg-transparent text-foreground placeholder-muted-foreground outline-none text-sm w-full h-full pr-6"
              required
            />
          </div>

          {isLogin && (
            <div className="w-full flex items-center justify-between mt-6 text-muted-foreground">
              <div className="flex items-center gap-2">
                <input
                  className="h-5 w-5 accent-primary"
                  type="checkbox"
                  id="checkbox"
                />
                <label className="text-sm" htmlFor="checkbox">
                  Remember me
                </label>
              </div>
              <Link to="/forgot-password" className="text-sm underline hover:text-foreground">
                Forgot password?
              </Link>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-8 w-full h-11 rounded-full text-white bg-primary hover:bg-primary/90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Please wait..." : isLogin ? "Login" : "Create Account"}
          </button>

          <p className="text-muted-foreground text-sm mt-4">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button
              type="button"
              onClick={onToggleMode}
              className="text-primary hover:underline"
            >
              {isLogin ? "Sign up" : "Sign in"}
            </button>
          </p>
        </form>

        <p className="text-xs text-muted-foreground text-center max-w-md mt-8 px-4">
          <strong>Disclaimer:</strong> The polls and surveys on hiipoll
          reflect the opinions of participants and are intended for
          informational and entertainment purposes only.
        </p>
      </div>
    </div>
  );
}
