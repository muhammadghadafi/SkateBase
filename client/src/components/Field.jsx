import { useId } from "react";
import Icon from "./Icon";

export const controlClass =
  "w-full rounded-xl border border-line bg-panel-2 px-4 text-sm text-fg placeholder:text-mute transition-colors hover:border-line-strong focus:border-accent focus:shadow-[0_0_0_4px_rgb(200_245_58/0.12)] focus:outline-none";

/**
 * Labelled form control.
 * <Field label="Name" value={…} onChange={…} />            → input
 * <Field as="select" label="Category">…options</Field>     → select
 * <Field as="textarea" label="Notes" rows={4} />            → textarea
 */
export default function Field({ label, hint, as = "input", className = "", children, ...props }) {
  const id = useId();
  const control =
    as === "select" ? (
      <div className="relative">
        <select id={id} className={`${controlClass} h-12 appearance-none pr-10`} {...props}>
          {children}
        </select>
        <Icon name="chevronDown" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-mute" />
      </div>
    ) : as === "textarea" ? (
      <textarea id={id} className={`${controlClass} resize-y py-3 leading-relaxed`} {...props} />
    ) : (
      <input id={id} className={`${controlClass} h-12`} {...props} />
    );

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-xs font-semibold tracking-wide text-dim">
          {label}
        </label>
      )}
      {control}
      {hint && <p className="text-xs text-mute">{hint}</p>}
    </div>
  );
}
