import { useState } from "react";
import { Link } from "react-router";
import api, { errorMessage } from "../helpers/api";
import { toast } from "../helpers/toast";
import AuthLayout from "../components/AuthLayout";
import Button from "../components/Button";
import Field from "../components/Field";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const bind = (field) => ({ value: form[field], onChange: (e) => setForm((f) => ({ ...f, [field]: e.target.value })) });

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to save spots, log sessions, and chat with your coach."
      footer={
        <>
          New to SkateBase?{" "}
          <Link to="/register" className="font-semibold text-fg underline-offset-4 hover:text-accent hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {(onAuthenticated) => (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSubmitting(true);
            try {
              const { data } = await api.post("/auth/login", form);
              onAuthenticated(data);
            } catch (err) {
              toast({ text: errorMessage(err, "Sign in failed. Please try again."), type: "error" });
              setSubmitting(false);
            }
          }}
          className="space-y-4 short:space-y-3"
        >
          <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" required {...bind("email")} />
          <Field label="Password" type="password" autoComplete="current-password" placeholder="••••••••" required {...bind("password")} />
          <Button type="submit" loading={submitting} className="w-full">
            Sign in
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
