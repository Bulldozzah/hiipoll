import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { AuroraBackground } from "@/components/ui/aurora-background";
import { Shield, Eye, EyeOff, CheckCircle } from "lucide-react";

const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [validSession, setValidSession] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Supabase exchanges the token from the URL hash and fires an auth state change
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setValidSession(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        toast.error(error.message);
      } else {
        setDone(true);
        toast.success("Password updated successfully!");
        setTimeout(() => navigate("/"), 2500);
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

          {done ? (
            /* Success state */
            <div className="flex flex-col items-center text-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-trust/10">
                <CheckCircle className="h-8 w-8 text-trust" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">Password updated!</h2>
              <p className="text-muted-foreground text-sm">
                Your password has been reset. Redirecting you to sign in...
              </p>
            </div>
          ) : !validSession ? (
            /* Waiting for Supabase to process the token */
            <div className="flex flex-col items-center text-center gap-4">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              <p className="text-muted-foreground text-sm">Verifying your reset link...</p>
              <p className="text-xs text-muted-foreground">
                If nothing happens,{" "}
                <a href="/" className="text-primary hover:underline">
                  return to sign in
                </a>
                {" "}and request a new link.
              </p>
            </div>
          ) : (
            /* Reset form */
            <>
              <h2 className="text-3xl font-bold text-foreground mb-2">Set new password</h2>
              <p className="text-sm text-muted-foreground text-center mb-8">
                Choose a strong password for your account
              </p>

              <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
                {/* New password */}
                <div className="flex items-center w-full bg-transparent border border-border h-12 rounded-full overflow-hidden pl-6 gap-2 pr-4">
                  <svg width="13" height="17" viewBox="0 0 13 17" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M13 8.5c0-.938-.729-1.7-1.625-1.7h-.812V4.25C10.563 1.907 8.74 0 6.5 0S2.438 1.907 2.438 4.25V6.8h-.813C.729 6.8 0 7.562 0 8.5v6.8c0 .938.729 1.7 1.625 1.7h9.75c.896 0 1.625-.762 1.625-1.7zM4.063 4.25c0-1.406 1.093-2.55 2.437-2.55s2.438 1.144 2.438 2.55V6.8H4.061z" fill="#6B7280" />
                  </svg>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="New password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-transparent text-foreground placeholder-muted-foreground outline-none text-sm w-full h-full"
                    required
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {/* Confirm password */}
                <div className="flex items-center w-full bg-transparent border border-border h-12 rounded-full overflow-hidden pl-6 gap-2 pr-4">
                  <svg width="13" height="17" viewBox="0 0 13 17" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M13 8.5c0-.938-.729-1.7-1.625-1.7h-.812V4.25C10.563 1.907 8.74 0 6.5 0S2.438 1.907 2.438 4.25V6.8h-.813C.729 6.8 0 7.562 0 8.5v6.8c0 .938.729 1.7 1.625 1.7h9.75c.896 0 1.625-.762 1.625-1.7zM4.063 4.25c0-1.406 1.093-2.55 2.437-2.55s2.438 1.144 2.438 2.55V6.8H4.061z" fill="#6B7280" />
                  </svg>
                  <input
                    type={showConfirm ? "text" : "password"}
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="bg-transparent text-foreground placeholder-muted-foreground outline-none text-sm w-full h-full"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {/* Password match indicator */}
                {confirmPassword && (
                  <p className={`text-xs px-2 ${password === confirmPassword ? "text-trust" : "text-destructive"}`}>
                    {password === confirmPassword ? "✓ Passwords match" : "✗ Passwords do not match"}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading || (confirmPassword.length > 0 && password !== confirmPassword)}
                  className="mt-2 w-full h-11 rounded-full text-white bg-gradient-primary shadow-glow hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {loading ? "Updating..." : "Update password"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </AuroraBackground>
  );
};

export default ResetPassword;
