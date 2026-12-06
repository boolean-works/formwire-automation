import type { MetadataRoute } from "next"
import { siteUrl } from "@/lib/site"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/app", "/app/runs", "/app/leads", "/app/integrations"].map((p) => ({ url: `${siteUrl}${p}` }))
}
