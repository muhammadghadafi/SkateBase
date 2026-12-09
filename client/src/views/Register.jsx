import { useState } from "react";
import { Link } from "react-router";
import api, { errorMessage } from "../helpers/api";
import { toast } from "../helpers/toast";
import AuthLayout from "../components/AuthLayout";
import Button from "../components/Button";
import Field from "../components/Field";

export default function Register() {
  const [form, setForm] = useState({ fullName: "", email: "", password: "", confirm: "" });
  const [submitting, setSubmitting] = useState(false);
  const bind = (field) => ({ value: form[field], onChange: (e) => setForm((f) => ({ ...f, [field]: e.target.value })) });
  const mismatch = form.confirm.length > 0 && form.confirm !== form.password;

  return (
    <AuthLayout
      title="Join SkateBase"
      subtitle="Free forever. Takes less than a minute."
      footer={
        <>
          Already skating with us?{" "}
          <Link to="/login" className="font-semibold text-fg underline-offset-4 hover:text-accent hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {(onAuthenticated) => (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (mismatch) return toast({ text: "Passwords don't match.", type: "error" });
            setSubmitting(true);
            try {
              const { fullName, email, password } = form;
              const { data } = await api.post("/auth/register", { fullName, email, password });
              onAuthenticated(data);
            } catch (err) {
              toast({ text: errorMessage(err, "Registration failed. Please try again."), type: "error" });
              setSubmitting(false);
            }
          }}
          className="space-y-4 short:space-y-3"
        >
          <Field label="Name" autoComplete="name" placeholder="Alex Morgan" {...bind("fullName")} />
          <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" required {...bind("email")} />
          <div className="grid gap-4 short:gap-3 sm:grid-cols-2">
            <Field label="Password" type="password" autoComplete="new-password" minLength={5} placeholder="Min. 5 characters" required {...bind("password")} />
            <Field label="Confirm" type="password" autoComplete="new-password" placeholder="Repeat it" required {...bind("confirm")} />
          </div>
          {mismatch && <p className="-mt-2 text-sm text-danger">Passwords don't match.</p>}
          <Button type="submit" loading={submitting} className="w-full">
            Create account
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
