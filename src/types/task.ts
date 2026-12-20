export interface TaskInfo {
  id: string
  name: string
  creator: string
  creator_role: number
  state: number
  status: string
  progress: number
  start_time: string | null
  end_time: string | null
  total_bytes: number
  error: string
}

export interface CopyTaskStatus {
  id: string
  name: string
  state: number
  state_text: string
  status?: string
  stage: string
  progress: number
  total_bytes: number
  created_at: string | null
  start_time: string | null
  end_time: string | null
  error: string
  retry: number
  max_retry: number
  prehash_cached: boolean
  current_part: number
  total_parts: number
  progress_span?: number
}

export interface PreHashTaskInfo {
  storage_mp?: string
  path?: string
  name: string
  size: number
  stage: string
  progress: number
  read_bytes: number
  total_bytes: number
  cache_hit: boolean
  error?: string
  queued_at?: string | null
  started_at?: string | null
  updated_at?: string | null
}

export interface PreHashCacheStats {
  entries: number
  max_entries: number
  hits: number
  misses: number
  stores: number
}

export interface PreHashQueueStats {
  workers: number
  running_count: number
  queued_count: number
  running: PreHashTaskInfo[]
  queued: PreHashTaskInfo[]
  recent: PreHashTaskInfo[]
  cache: PreHashCacheStats
}

export interface UploadQueueStats {
  workers: number
  running: number
  queued: number
  uploading: number
  waiting_prehash: number
  prehash_cached_tasks: number
  total_tasks: number
  total_speed_bps: number
}

export interface Driver115Status {
  available: boolean
  events: number
  token_refresh_failures: number
  token_refreshed: number
  rate_limit_429: number
  upload_errors: number
  last_event?: string
  last_error?: string
  last_time?: string | null
}

export interface CopyStatusResponse {
  time: string
  copy_tasks: CopyTaskStatus[]
  prehash: PreHashQueueStats
  upload_queue: UploadQueueStats
  driver_115: Driver115Status
}
