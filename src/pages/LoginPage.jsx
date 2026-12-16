import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "../hooks/AuthProvider";
import { Button, inputClass } from "../components/ui";
import { ContactDetails } from "../components/ContactDetails";

export default function LoginPage() {
  const { isAuthenticated, isLoading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isLoading && isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Sign-in failed. Please check your credentials.");
    } finally {
      setSubmitting(false);
      setPassword("");
    }
  };

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Left Branded Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#10251d] p-10 text-white lg:flex xl:p-14">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-[#e6b94f]/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3.5">
          <img
            src="/gnag-zone5-logo.jpg"
            alt="GNAG Zone 5 Logo"
            className="h-12 w-12 rounded-full border border-white/20 bg-white object-contain p-0.5"
          />
          <div>
            <p className="text-base font-bold tracking-wide text-white">
              GNAG <span className="text-[#e6b94f]">ZONE 5</span>
            </p>
            <p className="text-xs text-emerald-100/75">GNAG/GAR-ZONE 5 OFANKOR</p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-200">
            <ShieldCheck size={13} />
            Restricted executive workspace
          </span>
          <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
            Zone 5 association records, for authorised officers only.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-emerald-100/75">
            Access is granted by the association to named officers. If you need an account, contact the secretariat.
          </p>
        </div>

        <div className="relative z-10">
          <div className="kente-rule mb-3 h-1 w-32 rounded-full opacity-80" />
          <p className="text-[11px] text-emerald-100/60">
            GNAG/GAR-ZONE 5 OFANKOR · Zone 5 Workspace
          </p>
          <ContactDetails className="mt-2 text-[11px] text-emerald-100/70" />
        </div>
      </div>

      {/* Right Sign-in Panel */}
      <div className="flex min-h-screen flex-col justify-center px-5 py-10 sm:px-10 lg:px-14">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="mb-7 flex items-center gap-3 lg:hidden">
            <img
              src="/gnag-zone5-logo.jpg"
              alt="GNAG Zone 5 Logo"
              className="h-11 w-11 rounded-full border border-line bg-white object-contain p-0.5"
            />
            <div>
              <p className="text-sm font-bold tracking-wide text-ink">
                GNAG/GAR-ZONE 5 OFANKOR <span className="text-brand">ZONE 5(Greater Accra Region)</span>
              </p>
              <p className="text-[11px] text-muted">Association Workspace</p>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
            <div className="mb-5">
              <h2 className="text-xl font-bold tracking-tight text-ink">Sign in</h2>
              <p className="mt-1 text-xs text-muted">Enter your officer credentials to open the workspace.</p>
            </div>

            {error && (
              <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-800">
                <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block text-xs font-semibold text-slate-700">
                Email Address
                <div className="relative mt-1.5">
                  <Mail size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${inputClass} mt-0 pl-9`}
                  />
                </div>
              </label>

              <label className="block text-xs font-semibold text-slate-700">
                Password
                <div className="relative mt-1.5">
                  <Lock size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} mt-0 pl-9 pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </label>

              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? "Signing in…" : "Sign In to Workspace"}
                {!submitting && <ArrowRight size={15} />}
              </Button>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
