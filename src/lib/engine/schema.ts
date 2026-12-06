import { z } from "zod"
import { NODE_KINDS } from "./types"

/** Validates flows and leads arriving over HTTP. Configs are checked per kind by the connectors. */
export const leadSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email().max(200),
  phone: z.string().max(40).optional(),
  company: z.string().max(160).optional(),
  message: z.string().max(4000).optional(),
  budget: z.coerce.number().min(0).max(10_000_000).optional(),
  source: z.string().max(80).optional(),
})

export const flowSchema = z.object({
  id: z.string().max(64),
  name: z.string().max(120),
  nodes: z
    .array(
      z.object({
        id: z.string().max(64),
        kind: z.enum(NODE_KINDS),
        label: z.string().max(120),
        config: z.record(z.string(), z.unknown()),
        position: z.object({ x: z.number(), y: z.number() }),
      }),
    )
    .min(1)
    .max(30),
  edges: z.array(z.object({ id: z.string().max(140), source: z.string().max(64), target: z.string().max(64) })).max(60),
})
