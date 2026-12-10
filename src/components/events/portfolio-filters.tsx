"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

export type FilterableItem = {
  key: string;
  city: string | null;
  year: string;
  type: string | null;
  node: ReactNode;
};

type Field = "city" | "year" | "type";
type Option = { value: string; label: string };

type Props = {
  items: FilterableItem[];
  options: Record<Field, Option[]>;
  labels: Record<Field | "all" | "reset" | "empty", string>;
  /** Rendered before search params are available (prerender): no filtering. */
  staticMode?: boolean;
};

const FIELDS: Field[] = ["city", "year", "type"];

export function PortfolioFilters(props: Props) {
  return props.staticMode ? <FilterView {...props} params={null} /> : <WithParams {...props} />;
}

function WithParams(props: Props) {
  const params = useSearchParams();
  return <FilterView {...props} params={params} />;
}

function FilterView({ items, options, labels, params }: Props & { params: URLSearchParams | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const active = Object.fromEntries(FIELDS.map((f) => [f, params?.get(f) ?? ""])) as Record<Field, string>;
  const visible = items.filter((i) => FIELDS.every((f) => !active[f] || i[f] === active[f]));
  const anyActive = FIELDS.some((f) => active[f]);

  const update = (field: Field, value: string) => {
    const next = new URLSearchParams(params?.toString());
    if (value) next.set(field, value);
    else next.delete(field);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <>
      <form className="flex flex-wrap items-end gap-4" onSubmit={(e) => e.preventDefault()}>
        {FIELDS.map((field) => (
          <label key={field} className="flex flex-col gap-1 text-sm">
            <span className="text-muted">{labels[field]}</span>
            <select
              value={active[field]}
              onChange={(e) => update(field, e.target.value)}
              className="min-w-40 rounded-lg border border-border bg-surface px-3 py-2 text-text"
            >
              <option value="">{labels.all}</option>
              {options[field].map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        ))}
        {anyActive && (
          <button
            type="button"
            onClick={() => router.replace(pathname, { scroll: false })}
            className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-white/5"
          >
            {labels.reset}
          </button>
        )}
      </form>
      <p className="sr-only" aria-live="polite">
        {visible.length}
      </p>
      {visible.length === 0 ? (
        <p className="mt-10 text-muted">{labels.empty}</p>
      ) : (
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((i) => (
            <li key={i.key}>{i.node}</li>
          ))}
        </ul>
      )}
    </>
  );
}
