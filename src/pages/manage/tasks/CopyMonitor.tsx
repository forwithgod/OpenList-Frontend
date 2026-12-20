import {
  Badge,
  Box,
  Button,
  Collapse,
  Flex,
  Heading,
  HStack,
  SimpleGrid,
  Spacer,
  Text,
  VStack,
} from "@hope-ui/solid"
import { For, JSX, Show, createSignal } from "solid-js"
import { useT } from "~/hooks"
import {
  CopyStatusResponse,
  Driver115Status,
  PreHashQueueStats,
  UploadQueueStats,
} from "~/types"
import {
  clampPercent,
  copyStageColor,
  copyStageKey,
  formatMonitorTime,
  formatSpeedText,
} from "./copyMonitorUtils"

export interface CopyMonitorPanelProps {
  status?: CopyStatusResponse
  loading?: boolean
  error?: string
  onRefresh?: () => void
}

const Metric = (props: {
  label: string
  value: JSX.Element
  color?: string
  title?: string
}) => {
  return (
    <Box
      border="1px solid $neutral6"
      rounded="$md"
      bg="$neutral2"
      px="$2"
      py="$1_5"
      minW="0"
    >
      <Text
        fontSize="11px"
        color="$neutral10"
        css={{
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
        title={props.label}
      >
        {props.label}
      </Text>
      <Text
        mt="$0_5"
        fontSize="$md"
        fontWeight="$bold"
        color={props.color ?? "$neutral12"}
        title={props.title}
        css={{
          fontVariantNumeric: "tabular-nums",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {props.value}
      </Text>
    </Box>
  )
}

const CardShell = (props: { children: JSX.Element }) => {
  return (
    <Box
      border="1px solid $neutral6"
      rounded="$md"
      bg="$neutral1"
      p="$3"
      minW="0"
    >
      {props.children}
    </Box>
  )
}

const PreHashCard = (props: { ph: PreHashQueueStats }) => {
  const t = useT()
  const cache = () => props.ph.cache
  const lookups = () => (cache()?.hits ?? 0) + (cache()?.misses ?? 0)
  const hitRate = () =>
    lookups() > 0
      ? `${(((cache()?.hits ?? 0) * 100) / lookups()).toFixed(1)}%`
      : "-"
  const active = () => [...(props.ph.running ?? []), ...(props.ph.queued ?? [])]
  return (
    <CardShell>
      <Flex alignItems="center" gap="$2" flexWrap="wrap" mb="$2">
        <Heading size="sm">{t("tasks.copy_monitor.prehash_title")}</Heading>
        <Badge colorScheme="info">
          {t("tasks.copy_monitor.workers", { count: props.ph.workers ?? 0 })}
        </Badge>
      </Flex>
      <SimpleGrid columns={3} gap="$2">
        <Metric
          label={t("tasks.copy_monitor.metric.running")}
          value={props.ph.running_count ?? 0}
          color="$info11"
        />
        <Metric
          label={t("tasks.copy_monitor.metric.queued")}
          value={props.ph.queued_count ?? 0}
        />
        <Metric
          label={t("tasks.copy_monitor.metric.cache_hits")}
          value={cache()?.hits ?? 0}
          color="$success11"
        />
        <Metric
          label={t("tasks.copy_monitor.metric.cache_entries")}
          value={cache()?.entries ?? 0}
          title={
            cache()?.max_entries
              ? `${cache()?.entries ?? 0} / ${cache()?.max_entries}`
              : undefined
          }
        />
        <Metric
          label={t("tasks.copy_monitor.metric.cache_rate")}
          value={hitRate()}
        />
        <Metric
          label={t("tasks.copy_monitor.metric.cache_stores")}
          value={cache()?.stores ?? 0}
        />
      </SimpleGrid>
      <Text mt="$2" fontSize="11px" color="$neutral10">
        {t("tasks.copy_monitor.cache_footer", {
          hits: cache()?.hits ?? 0,
          lookups: lookups(),
          stores: cache()?.stores ?? 0,
        })}
      </Text>
      <Show when={active().length > 0}>
        <Box mt="$2" pt="$2" borderTop="1px solid $neutral6">
          <Text fontSize="$xs" color="$neutral10" mb="$1">
            {t("tasks.copy_monitor.prehash_active", {
              count: active().length,
            })}
          </Text>
          <VStack spacing="$1" alignItems="stretch">
            <For each={active().slice(0, 4)}>
              {(item) => (
                <HStack spacing="$2" w="$full">
                  <Badge
                    colorScheme={copyStageColor(item.stage)}
                    flexShrink="0"
                    css={{ fontSize: "10px", px: "6px" }}
                  >
                    {t(copyStageKey(item.stage))}
                  </Badge>
                  <Text
                    fontSize="$xs"
                    flex="1"
                    minW="0"
                    css={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                    title={item.path}
                  >
                    {item.name || item.path || "-"}
                  </Text>
                  <Text
                    fontSize="$xs"
                    color="$neutral10"
                    css={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {clampPercent(item.progress).toFixed(0)}%
                  </Text>
                </HStack>
              )}
            </For>
          </VStack>
        </Box>
      </Show>
    </CardShell>
  )
}

const UploadCard = (props: { up: UploadQueueStats }) => {
  const t = useT()
  return (
    <CardShell>
      <Flex alignItems="center" gap="$2" flexWrap="wrap" mb="$2">
        <Heading size="sm">{t("tasks.copy_monitor.upload_title")}</Heading>
        <Badge colorScheme="accent">
          {t("tasks.copy_monitor.workers", { count: props.up.workers ?? 0 })}
        </Badge>
      </Flex>
      <SimpleGrid columns={3} gap="$2">
        <Metric
          label={t("tasks.copy_monitor.metric.running")}
          value={props.up.running ?? 0}
          color="$info11"
        />
        <Metric
          label={t("tasks.copy_monitor.metric.queued")}
          value={props.up.queued ?? 0}
        />
        <Metric
          label={t("tasks.copy_monitor.metric.uploading")}
          value={props.up.uploading ?? 0}
          color="$warning11"
        />
        <Metric
          label={t("tasks.copy_monitor.metric.waiting_prehash")}
          value={props.up.waiting_prehash ?? 0}
        />
        <Metric
          label={t("tasks.copy_monitor.metric.total_speed")}
          value={formatSpeedText(props.up.total_speed_bps)}
          color="$success11"
        />
        <Metric
          label={t("tasks.copy_monitor.metric.total_tasks")}
          value={props.up.total_tasks ?? 0}
        />
      </SimpleGrid>
      <Text mt="$2" fontSize="11px" color="$neutral10">
        {t("tasks.copy_monitor.upload_footer", {
          cached: props.up.prehash_cached_tasks ?? 0,
        })}
      </Text>
    </CardShell>
  )
}

const driverEventColor = (
  event?: string,
): "success" | "warning" | "danger" | "neutral" => {
  switch (event) {
    case "token_refreshed":
      return "success"
    case "rate_limit_429":
      return "warning"
    case "token_refresh_failed":
    case "upload_error":
      return "danger"
    default:
      return "neutral"
  }
}

const Driver115Card = (props: { d: Driver115Status }) => {
  const t = useT()
  const eventLabel = () => {
    const event = props.d.last_event
    if (!event) return ""
    const key = `tasks.copy_monitor.event.${event}`
    return t(key, undefined, event)
  }
  return (
    <CardShell>
      <Flex alignItems="center" gap="$2" flexWrap="wrap" mb="$2">
        <Heading size="sm">{t("tasks.copy_monitor.driver_title")}</Heading>
        <Show when={props.d.available}>
          <Badge colorScheme={driverEventColor(props.d.last_event)}>
            {eventLabel()}
          </Badge>
        </Show>
        <Show when={props.d.available && props.d.last_time}>
          <Text fontSize="11px" color="$neutral10">
            {formatMonitorTime(props.d.last_time)}
          </Text>
        </Show>
      </Flex>
      <Show
        when={props.d.available}
        fallback={
          <Text fontSize="$sm" color="$neutral10">
            {t("tasks.copy_monitor.driver_unavailable")}
          </Text>
        }
      >
        <SimpleGrid columns={2} gap="$2">
          <Metric
            label={t("tasks.copy_monitor.metric.rate_limit_429")}
            value={props.d.rate_limit_429 ?? 0}
            color={(props.d.rate_limit_429 ?? 0) > 0 ? "$warning11" : undefined}
          />
          <Metric
            label={t("tasks.copy_monitor.metric.token_refreshed")}
            value={props.d.token_refreshed ?? 0}
            color={
              (props.d.token_refreshed ?? 0) > 0 ? "$success11" : undefined
            }
          />
          <Metric
            label={t("tasks.copy_monitor.metric.token_refresh_failures")}
            value={props.d.token_refresh_failures ?? 0}
            color={
              (props.d.token_refresh_failures ?? 0) > 0
                ? "$danger11"
                : undefined
            }
          />
          <Metric
            label={t("tasks.copy_monitor.metric.upload_errors")}
            value={props.d.upload_errors ?? 0}
            color={(props.d.upload_errors ?? 0) > 0 ? "$danger11" : undefined}
          />
        </SimpleGrid>
        <Show when={props.d.last_event}>
          <Text mt="$2" fontSize="11px" color="$neutral10">
            {t("tasks.copy_monitor.driver_last_event", {
              event: eventLabel(),
            })}
          </Text>
        </Show>
        <Show when={props.d.last_error}>
          <Box
            mt="$2"
            p="$2"
            rounded="$sm"
            border="1px solid $danger6"
            bg="$danger2"
          >
            <Text fontSize="11px" fontWeight="$medium" color="$danger10">
              {t("tasks.copy_monitor.last_error")}
            </Text>
            <Text
              fontSize="$xs"
              color="$danger11"
              css={{ wordBreak: "break-all", overflowWrap: "anywhere" }}
              title={props.d.last_error}
            >
              {props.d.last_error}
            </Text>
          </Box>
        </Show>
      </Show>
    </CardShell>
  )
}

export const CopyMonitorPanel = (props: CopyMonitorPanelProps) => {
  const t = useT()
  const [expanded, setExpanded] = createSignal(true)
  return (
    <Box
      w="$full"
      border="1px solid $neutral6"
      rounded="$lg"
      bg="$neutral2"
      p="$3"
      shadow="$sm"
    >
      <Flex w="$full" alignItems="center" gap="$2" flexWrap="wrap">
        <Heading size="lg">{t("tasks.copy_monitor.title")}</Heading>
        <Badge
          colorScheme={
            props.error ? "danger" : props.status ? "success" : "neutral"
          }
        >
          {props.error
            ? t("tasks.copy_monitor.error_badge")
            : props.status
              ? t("tasks.copy_monitor.live")
              : t("tasks.copy_monitor.connecting")}
        </Badge>
        <Show when={props.status?.time}>
          <Text fontSize="$xs" color="$neutral10">
            {t("tasks.copy_monitor.updated_at", {
              time: formatMonitorTime(props.status?.time),
            })}
          </Text>
        </Show>
        <Spacer />
        <HStack spacing="$2">
          <Button
            size="xs"
            variant="subtle"
            colorScheme="neutral"
            loading={!!props.loading}
            onClick={() => props.onRefresh?.()}
          >
            {t("global.refresh")}
          </Button>
          <Button
            size="xs"
            variant="subtle"
            colorScheme="neutral"
            onClick={() => setExpanded(!expanded())}
          >
            {expanded() ? t("tasks.fold") : t("tasks.expand")}
          </Button>
        </HStack>
      </Flex>
      <Show when={props.error}>
        <Text
          mt="$2"
          fontSize="$xs"
          color="$danger10"
          css={{ wordBreak: "break-word" }}
        >
          {t("tasks.copy_monitor.refresh_error", {
            message: props.error ?? "",
          })}
        </Text>
      </Show>
      <Collapse expanded={expanded()}>
        <Show
          when={props.status}
          fallback={
            <Text mt="$3" fontSize="$sm" color="$neutral10">
              {props.loading
                ? t("tasks.copy_monitor.connecting")
                : t("tasks.copy_monitor.waiting_data")}
            </Text>
          }
        >
          {(status) => (
            <SimpleGrid
              mt="$3"
              w="$full"
              columns={{ "@initial": 1, "@lg": 3 }}
              gap="$3"
            >
              <PreHashCard ph={status().prehash} />
              <UploadCard up={status().upload_queue} />
              <Driver115Card d={status().driver_115} />
            </SimpleGrid>
          )}
        </Show>
      </Collapse>
    </Box>
  )
}

export default CopyMonitorPanel
