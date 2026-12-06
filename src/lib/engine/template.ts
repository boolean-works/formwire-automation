import type { Lead } from "./types"

/** Replaces {{name}}, {{firstName}}, {{email}}, {{company}}, {{budget}}, {{message}} in a template. */
export function render(template: string, lead: Lead) {
  const first = lead.name.trim().split(/\s+/)[0] ?? ""
  const values: Record<string, string> = {
    name: lead.name,
    firstName: first,
    email: lead.email,
    phone: lead.phone ?? "",
    company: lead.company ?? "",
    budget: lead.budget != null ? `$${lead.budget.toLocaleString("en-US")}` : "",
    message: lead.message ?? "",
    source: lead.source ?? "",
  }
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => values[k] ?? "")
}
