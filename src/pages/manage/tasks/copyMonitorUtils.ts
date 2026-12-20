import { CopyTaskStatus } from "~/types"
import { formatDate, getFileSize } from "~/utils"

export type CopyStageColor =
  "primary" | "accent" | "neutral" | "success" | "info" | "warning" | "danger"

export const copyStageColor = (stage?: string): CopyStageColor => {
  switch (stage) {
    case "done":
      return "success"
    case "failed":
    case "failing":
    case "errored":
      return "danger"
    case "hash_ready":
    case "rapid_check":
      return "accent"
    case "uploading":
    case "finalizing":
      return "warning"
    case "waiting_retry":
    case "before_retry":
    case "retrying":
      return "warning"
    case "canceled":
    case "canceling":
    case "pending":
    case "queued":
    case "unknown":
      return "neutral"
    case "wait_prehash":
    case "prehash":
    case "hashing":
    case "resolving":
    case "linking":
    case "preparing":
    case "listing":
      return "info"
    default:
      return "neutral"
  }
}

export const copyStageKey = (stage?: string) => {
  if (!stage) return "tasks.copy_monitor.stage.unknown"
  return `tasks.copy_monitor.stage.${stage}`
}

export const clampPercent = (value: number) => {
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0) return 0
  if (n > 100) return 100
  return n
}

export interface CopyTaskProgressSegments {
  progress: number
  prePercent: number
  uploadPercent: number
  twoStage: boolean
  preDone: boolean
}

/**
 * Backend reports progress in the destination driver's range. 115 Cloud maps
 * upload progress to 50-100 (progress_span=50): 0-50 is pre-hash/hash-ready,
 * 50-100 is upload. Other destinations report a plain 0-100 progress.
 */
export const getCopyTaskProgress = (
  status: CopyTaskStatus,
  fallback = 0,
): CopyTaskProgressSegments => {
  const raw =
    typeof status.progress === "number" && Number.isFinite(status.progress)
      ? status.progress
      : fallback
  const progress = clampPercent(raw)
  const stage = status.stage || ""
  const succeeded =
    status.state_text === "succeeded" || status.state === 2 || stage === "done"
  const twoStage = status.progress_span === 50
  if (!twoStage) {
    const value = succeeded ? 100 : progress
    return {
      progress: value,
      prePercent: 0,
      uploadPercent: value,
      twoStage: false,
      preDone: succeeded,
    }
  }
  const preDone =
    succeeded ||
    status.prehash_cached ||
    progress >= 50 ||
    stage === "hash_ready" ||
    stage === "rapid_check" ||
    stage === "uploading" ||
    stage === "finalizing" ||
    stage === "done"
  const prePercent = preDone ? 100 : clampPercent((progress / 50) * 100)
  const uploadPercent =
    succeeded || progress >= 100
      ? 100
      : clampPercent(((progress - 50) / 50) * 100)
  return {
    progress: succeeded ? 100 : progress,
    prePercent,
    uploadPercent,
    twoStage: true,
    preDone,
  }
}

export const formatSpeedText = (bps: number) => {
  const n = Number(bps)
  if (!Number.isFinite(n) || n <= 0) return "0 B/s"
  return `${getFileSize(n)}/s`
}

export const formatBytesText = (bytes: number) => {
  const n = Number(bytes)
  if (!Number.isFinite(n) || n <= 0) return "-"
  return getFileSize(n)
}

export const formatMonitorTime = (value?: string | null) => {
  if (!value) return "-"
  const date = new Date(value)
  if (Number.isNaN(date.getTime()) || date.getFullYear() <= 1) return "-"
  return formatDate(value)
}
