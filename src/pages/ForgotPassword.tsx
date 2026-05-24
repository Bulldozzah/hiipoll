import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { AuroraBackground } from "@/components/ui/aurora-background";
import { Shield, ArrowLeft, Mail, CheckCircle } from "lucide-react";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error("Please enter your email address");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        toast.error(error.message);
      } else {
        setSent(true);
        toast.success("Reset link sent! Check your inbox.");
      }
    } catch {
      toast.error("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuroraBackground className="h-auto min-h-screen">
      <div className="relative z-10 w-full flex items-center justify-center px-4 py-16">
        <div className="glass-card w-full max-w-md rounded-3xl p-8 flex flex-col items-center">
          {/* Logo */}
          <div className="flex items-center gap-2 mb-8">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-primary shadow-glow">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <span className="text-2xl font-bold text-foreground">
              hii<span className="text-primary">poll</span>
            </span>
          </div>

          {sent ? (
            /* Success state */
            <div className="flex flex-col items-center text-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-trust/10">
                <CheckCircle className="h-8 w-8 text-trust" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">Check your email</h2>
              <p className="text-muted-foreground text-sm leading-relaxed max-w-xs">
                We sent a password reset link to{" "}
                <span className="font-medium text-foreground">{email}</span>.
                Check your inbox and follow the link to reset your password.
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Didn't receive it?{" "}
                <button
                  onClick={() => setSent(false)}
                  className="text-primary hover:underline"
                >
                  Try again
                </button>
              </p>
              <Link
                to="/"
                className="mt-4 flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to sign in
              </Link>
            </div>
          ) : (
            /* Form state */
            <>
              <h2 className="text-3xl font-bold text-foreground mb-2">Forgot password?</h2>
              <p className="text-sm text-muted-foreground text-center mb-8">
                Enter your email and we'll send you a reset link
              </p>

              <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
                <div className="flex items-center w-full bg-transparent border border-border h-12 rounded-full overflow-hidden pl-6 gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                  <input
                    type="email"
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-transparent text-foreground placeholder-muted-foreground outline-none text-sm w-full h-full pr-6"
                    required
                    autoFocus
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-full text-white bg-gradient-primary shadow-glow hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {loading ? "Sending..." : "Send reset link"}
                </button>
              </form>

              <Link
                to="/"
                className="mt-6 flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to sign in
              </Link>
            </>
          )}
        </div>
      </div>
    </AuroraBackground>
  );
};

export default ForgotPassword;
