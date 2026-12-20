import {
  Badge,
  Box,
  Button,
  Center,
  Checkbox,
  Divider,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  Progress,
  ProgressIndicator,
  Spacer,
  Text,
  VStack,
} from "@hope-ui/solid"
import { createSignal, For, Show } from "solid-js"
import { useT, useFetch } from "~/hooks"
import { CopyTaskStatus, PEmptyResp } from "~/types"
import { handleResp, notify, r } from "~/utils"
import { TaskAttribute, TaskLocalSetter, TasksProps } from "./Tasks"
import { me } from "~/store"
import {
  copyStageColor,
  copyStageKey,
  getCopyTaskProgress,
} from "./copyMonitorUtils"

enum TaskStateEnum {
  Pending,
  Running,
  Succeeded,
  Canceling,
  Canceled,
  Errored,
  Failing,
  Failed,
  WaitingRetry,
  BeforeRetry,
}

const StateMap: Record<
  string,
  | "primary"
  | "accent"
  | "neutral"
  | "success"
  | "info"
  | "warning"
  | "danger"
  | undefined
> = {
  [TaskStateEnum.Failed]: "danger",
  [TaskStateEnum.Succeeded]: "success",
  [TaskStateEnum.Canceled]: "neutral",
}

const Creator = (props: { name: string; role: number }) => {
  if (props.role < 0) return null
  const roleColors = ["info", "neutral", "accent"]
  return (
    <Badge
      colorScheme={roleColors[props.role] as any}
      css={{
        overflow: "hidden",
        whiteSpace: "nowrap",
        textOverflow: "ellipsis",
      }}
    >
      {props.name}
    </Badge>
  )
}

export const TaskState = (props: { state: number }) => {
  const t = useT()
  return (
    <Badge colorScheme={StateMap[props.state] ?? "info"}>
      {t(`tasks.state.${props.state}`)}
    </Badge>
  )
}

export type TaskOrderBy = "name" | "creator" | "state" | "progress"

export interface TaskCol {
  name: TaskOrderBy | "speed" | "operation"
  textAlign: "left" | "right" | "center"
  w: any
}

export const cols: TaskCol[] = [
  {
    name: "name",
    textAlign: "left",
    w: me().role === 2 ? "calc(100% - 660px)" : "calc(100% - 560px)",
  },
  { name: "creator", textAlign: "center", w: me().role === 2 ? "100px" : "0" },
  { name: "state", textAlign: "center", w: "100px" },
  { name: "progress", textAlign: "left", w: "140px" },
  { name: "speed", textAlign: "center", w: "100px" },
  { name: "operation", textAlign: "right", w: "220px" },
]

export interface TaskLocal {
  selected: boolean
  expanded: boolean
}

const toTimeNumber = (n: number) => {
  return Math.floor(n).toString().padStart(2, "0")
}

const getTimeStr = (millisecond: number) => {
  const sec = (millisecond / 1000) % 60
  const min = (millisecond / 1000 / 60) % 60
  const hour = millisecond / 1000 / 3600
  return `${toTimeNumber(hour)}:${toTimeNumber(min)}:${toTimeNumber(sec)}`
}

const copyShowRetry = (status: CopyTaskStatus) =>
  (status.retry ?? 0) > 0 ||
  ((status.max_retry ?? 0) > 0 &&
    ["failed", "failing", "errored", "waiting_retry", "before_retry"].includes(
      status.stage,
    ))

const copyRetryText = (
  t: (key: string, params?: any) => string,
  status: CopyTaskStatus,
) => {
  const retry = status.retry ?? 0
  const max = status.max_retry ?? 0
  return max > 0
    ? t("tasks.copy_monitor.task.retry", { retry, max })
    : t("tasks.copy_monitor.task.retry_short", { retry })
}

const CopyRowProgress = (props: {
  status: CopyTaskStatus
  fallback: number
}) => {
  const t = useT()
  const seg = () => getCopyTaskProgress(props.status, props.fallback)
  return (
    <VStack spacing="$0_5" w="$full" alignItems="stretch">
      <Show
        when={seg().twoStage}
        fallback={
          <Progress
            w="$full"
            trackColor="$info3"
            rounded="$full"
            size="xs"
            value={seg().progress}
            aria-label={t("tasks.copy_monitor.task.phase_hint")}
          >
            <ProgressIndicator color="$info8" rounded="$md" />
          </Progress>
        }
      >
        <HStack spacing="$1" w="$full" alignItems="flex-start">
          <Box flex="1" minW="0">
            <Progress
              w="$full"
              trackColor="$info3"
              rounded="$full"
              size="xs"
              value={seg().prePercent}
              aria-label={t("tasks.copy_monitor.task.progress_pre")}
            >
              <ProgressIndicator
                color={props.status.prehash_cached ? "$success8" : "$info8"}
                rounded="$md"
              />
            </Progress>
            <Text
              fontSize="9px"
              color="$neutral10"
              textAlign="center"
              css={{ lineHeight: 1.3, whiteSpace: "nowrap" }}
            >
              {t("tasks.copy_monitor.task.progress_pre_short")}
            </Text>
          </Box>
          <Box flex="1" minW="0">
            <Progress
              w="$full"
              trackColor="$info3"
              rounded="$full"
              size="xs"
              value={seg().uploadPercent}
              aria-label={t("tasks.copy_monitor.task.progress_upload")}
            >
              <ProgressIndicator color="$warning8" rounded="$md" />
            </Progress>
            <Text
              fontSize="9px"
              color="$neutral10"
              textAlign="center"
              css={{ lineHeight: 1.3, whiteSpace: "nowrap" }}
            >
              {t("tasks.copy_monitor.task.progress_upload_short")}
            </Text>
          </Box>
        </HStack>
      </Show>
      <Flex
        w="$full"
        alignItems="center"
        flexWrap="wrap"
        gap="$1"
        css={{ lineHeight: 1.2 }}
      >
        <Text
          fontSize="10px"
          fontWeight="$semibold"
          color="$neutral12"
          css={{ fontVariantNumeric: "tabular-nums" }}
        >
          {seg().progress.toFixed(1)}%
        </Text>
        <Badge
          colorScheme={props.status.prehash_cached ? "success" : "neutral"}
          css={{
            fontSize: "9px",
            px: "4px",
            py: "0",
            lineHeight: "14px",
          }}
        >
          {props.status.prehash_cached
            ? t("tasks.copy_monitor.task.cache_hit")
            : t("tasks.copy_monitor.task.cache_miss")}
        </Badge>
        <Show when={(props.status.total_parts ?? 0) > 0}>
          <Text
            fontSize="10px"
            color="$neutral10"
            title={t("tasks.copy_monitor.task.upload_parts")}
            css={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}
          >
            {t("tasks.copy_monitor.task.parts_short", {
              current: props.status.current_part ?? 0,
              total: props.status.total_parts ?? 0,
            })}
          </Text>
        </Show>
        <Show when={copyShowRetry(props.status)}>
          <Text
            fontSize="10px"
            color="$warning11"
            css={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}
          >
            {copyRetryText(t, props.status)}
          </Text>
        </Show>
      </Flex>
    </VStack>
  )
}

const CopyDetailProgress = (props: {
  status: CopyTaskStatus
  fallback: number
}) => {
  const t = useT()
  const seg = () => getCopyTaskProgress(props.status, props.fallback)
  return (
    <VStack spacing="$1" w="$full" minW="0" maxW="520px">
      <Show
        when={seg().twoStage}
        fallback={
          <Progress
            w="$full"
            trackColor="$info3"
            rounded="$full"
            size="sm"
            value={seg().progress}
            aria-label={t("tasks.copy_monitor.task.phase_hint")}
          >
            <ProgressIndicator color="$info8" rounded="$md" />
          </Progress>
        }
      >
        <HStack spacing="$2" w="$full">
          <Text
            fontSize="11px"
            color="$neutral10"
            css={{ whiteSpace: "nowrap", width: "112px", flexShrink: 0 }}
          >
            {t("tasks.copy_monitor.task.progress_pre")}
          </Text>
          <Progress
            flex="1"
            minW="0"
            trackColor="$info3"
            rounded="$full"
            size="sm"
            value={seg().prePercent}
          >
            <ProgressIndicator
              color={props.status.prehash_cached ? "$success8" : "$info8"}
              rounded="$md"
            />
          </Progress>
        </HStack>
        <HStack spacing="$2" w="$full">
          <Text
            fontSize="11px"
            color="$neutral10"
            css={{ whiteSpace: "nowrap", width: "112px", flexShrink: 0 }}
          >
            {t("tasks.copy_monitor.task.progress_upload")}
          </Text>
          <Progress
            flex="1"
            minW="0"
            trackColor="$info3"
            rounded="$full"
            size="sm"
            value={seg().uploadPercent}
          >
            <ProgressIndicator color="$warning8" rounded="$md" />
          </Progress>
        </HStack>
      </Show>
      <Text
        fontSize="$xs"
        color="$neutral10"
        css={{ fontVariantNumeric: "tabular-nums" }}
      >
        {seg().progress.toFixed(1)}%
      </Text>
    </VStack>
  )
}

export const Task = (
  props: TaskAttribute &
    TasksProps &
    TaskLocalSetter & { copyStatus?: CopyTaskStatus },
) => {
  const t = useT()
  const operateName = props.done === "undone" ? "cancel" : "delete"
  const copy = () => (props.type === "copy" ? props.copyStatus : undefined)
  const canRetry =
    props.done === "done" &&
    (props.state === TaskStateEnum.Failed ||
      props.state === TaskStateEnum.Canceled)
  const [operateLoading, operate] = useFetch((): PEmptyResp =>
    r.post(`/task/${props.type}/${operateName}?tid=${props.id}`),
  )
  const [retryLoading, retry] = useFetch((): PEmptyResp =>
    r.post(`/task/${props.type}/retry?tid=${props.id}`),
  )
  const [deleted, setDeleted] = createSignal(false)
  const matches: RegExpMatchArray | null = props.name.match(
    props.nameAnalyzer.regex,
  )
  const title =
    matches === null ? props.name : props.nameAnalyzer.title(matches)
  const startTime =
    props.start_time === null ? -1 : new Date(props.start_time).getTime()
  const endTime =
    props.end_time === null
      ? new Date().getTime()
      : new Date(props.end_time).getTime()
  let speedText = "-"
  const parseSpeedText = (timeDelta: number, lengthDelta: number) => {
    let delta = lengthDelta / timeDelta
    const units = ["B/s", "KiB/s", "MiB/s", "GiB/s", "TiB/s", "PiB/s", "EiB/s"]
    const k = 1024
    let unit_i = 0
    while (unit_i < units.length - 1 && delta >= k) {
      delta /= k
      unit_i++
    }
    return `${delta.toFixed(2)} ${units[unit_i]}`
  }
  if (props.done) {
    if (
      props.start_time !== props.end_time &&
      props.progress > 0 &&
      startTime !== -1
    ) {
      const timeDelta = (endTime - startTime) / 1000
      const lengthDelta = (props.total_bytes * props.progress) / 100
      speedText = parseSpeedText(timeDelta, lengthDelta)
    }
  } else if (
    props.prevProgress !== undefined &&
    props.prevFetchTime !== undefined
  ) {
    const timeDelta = (props.curFetchTime - props.prevFetchTime) / 1000
    const lengthDelta =
      ((props.progress - props.prevProgress) * props.total_bytes) / 100
    speedText = parseSpeedText(timeDelta, lengthDelta)
  }
  return (
    <Show when={!deleted()}>
      <HStack w="$full" p="$2">
        <HStack w={cols[0].w} spacing="$1">
          <Checkbox
            // colorScheme="neutral"
            on:click={(e: MouseEvent) => {
              e.stopPropagation()
            }}
            checked={props.local.selected}
            onChange={(e: any) => {
              props.setLocal({
                selected: e.target.checked as boolean,
                expanded: props.local.expanded,
              })
            }}
          />
          <Heading
            size="sm"
            css={{
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {title}
          </Heading>
        </HStack>
        <Show when={me().role === 2}>
          <Center w={cols[1].w}>
            <Creator name={props.creator} role={props.creator_role} />
          </Center>
        </Show>
        <Center w={cols[2].w}>
          <VStack spacing="$1" alignItems="center">
            <TaskState state={props.state} />
            <Show when={copy()}>
              <Badge
                colorScheme={copyStageColor(copy()!.stage)}
                title={t(copyStageKey(copy()!.stage))}
                css={{
                  maxWidth: "100%",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {t(copyStageKey(copy()!.stage))}
              </Badge>
            </Show>
          </VStack>
        </Center>
        <Show
          when={copy()}
          fallback={
            <Progress
              w={cols[3].w}
              trackColor="$info3"
              rounded="$full"
              size="sm"
              value={props.progress}
              mr="$1"
            >
              <ProgressIndicator color="$info8" rounded="$md" />
              {/* <ProgressLabel /> */}
            </Progress>
          }
        >
          {(status) => (
            <Box w={cols[3].w} mr="$1" minW="0">
              <CopyRowProgress status={status()} fallback={props.progress} />
            </Box>
          )}
        </Show>
        <Center w={cols[1].w}>
          <Text
            size="sm"
            css={{
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {speedText}
          </Text>
        </Center>
        <Flex w={cols[5].w} gap="$1">
          <Spacer />
          <Show when={props.canRetry}>
            <Button
              size="sm"
              disabled={!canRetry}
              display={canRetry ? "block" : "none"}
              loading={retryLoading()}
              onClick={async () => {
                const resp = await retry()
                handleResp(resp, () => {
                  notify.info(t("tasks.retry"))
                  setDeleted(true)
                })
              }}
            >
              {t(`tasks.retry`)}
            </Button>
          </Show>
          <Button
            size="sm"
            colorScheme="danger"
            loading={operateLoading()}
            onClick={async () => {
              const resp = await operate()
              handleResp(resp, () => {
                notify.success(t("global.delete_success"))
                setDeleted(true)
              })
            }}
          >
            {t(`global.${operateName}`)}
          </Button>
          <Button
            size="sm"
            colorScheme="neutral"
            onClick={() => {
              props.setLocal({
                selected: props.local.selected,
                expanded: !props.local.expanded,
              })
            }}
          >
            {props.local.expanded ? t(`tasks.fold`) : t(`tasks.expand`)}
          </Button>
        </Flex>
      </HStack>
      <Show when={props.local.expanded}>
        <VStack
          css={{ wordBreak: "break-all", fontSize: "0.8em" }}
          w="$full"
          pl="$2"
          pr="$2"
        >
          <Grid
            templateColumns="min-content 1fr"
            w="$full"
            columnGap="$4"
            mb="$2"
          >
            <Show when={startTime !== -1}>
              <GridItem
                color="$neutral9"
                textAlign="right"
                css={{ whiteSpace: "nowrap" }}
              >
                {t(`tasks.attr.time_elapsed`)}
              </GridItem>
              <GridItem color="$neutral9">
                {getTimeStr(endTime - startTime)}
              </GridItem>
            </Show>
            <Show when={matches !== null}>
              <For each={Object.entries(props.nameAnalyzer.attrs)}>
                {(entry) => {
                  const value = entry[1](matches as RegExpMatchArray)
                  return value === undefined ? null : (
                    <Show when={entry[1] !== undefined}>
                      <GridItem
                        color="$neutral9"
                        textAlign="right"
                        css={{ whiteSpace: "nowrap" }}
                      >
                        {entry[0]}
                      </GridItem>
                      <GridItem color="$neutral9">{value}</GridItem>
                    </Show>
                  )
                }}
              </For>
            </Show>
            <Show when={copy()}>
              {(status) => (
                <>
                  <GridItem
                    color="$neutral9"
                    textAlign="right"
                    css={{ whiteSpace: "nowrap" }}
                  >
                    {t(`tasks.copy_monitor.task.stage`)}
                  </GridItem>
                  <GridItem>
                    <Badge colorScheme={copyStageColor(status().stage)}>
                      {t(copyStageKey(status().stage))}
                    </Badge>
                  </GridItem>
                  <GridItem
                    color="$neutral9"
                    textAlign="right"
                    css={{ whiteSpace: "nowrap" }}
                  >
                    {t(`tasks.copy_monitor.task.prehash_cache`)}
                  </GridItem>
                  <GridItem
                    color={status().prehash_cached ? "$success11" : "$neutral9"}
                  >
                    {status().prehash_cached
                      ? t(`tasks.copy_monitor.task.cache_hit`)
                      : t(`tasks.copy_monitor.task.cache_miss`)}
                  </GridItem>
                  <GridItem
                    color="$neutral9"
                    textAlign="right"
                    css={{ whiteSpace: "nowrap" }}
                  >
                    {t(`tasks.copy_monitor.task.upload_parts`)}
                  </GridItem>
                  <GridItem color="$neutral9">
                    {(status().total_parts ?? 0) > 0
                      ? t(`tasks.copy_monitor.task.parts`, {
                          current: status().current_part ?? 0,
                          total: status().total_parts ?? 0,
                        })
                      : "-"}
                  </GridItem>
                  <GridItem
                    color="$neutral9"
                    textAlign="right"
                    css={{ whiteSpace: "nowrap" }}
                  >
                    {t(`tasks.copy_monitor.task.retry_count`)}
                  </GridItem>
                  <GridItem
                    color={copyShowRetry(status()) ? "$warning11" : "$neutral9"}
                  >
                    {copyRetryText(t, status())}
                  </GridItem>
                  <GridItem
                    color="$neutral9"
                    textAlign="right"
                    css={{ whiteSpace: "nowrap" }}
                  >
                    {t(`tasks.copy_monitor.task.progress_two_stage`)}
                  </GridItem>
                  <GridItem>
                    <CopyDetailProgress
                      status={status()}
                      fallback={props.progress}
                    />
                  </GridItem>
                </>
              )}
            </Show>
            <GridItem
              color="$neutral9"
              textAlign="right"
              css={{ whiteSpace: "nowrap" }}
            >
              {t(`tasks.attr.status`)}
            </GridItem>
            <GridItem color="$neutral9">
              {copy()?.status || props.status}
            </GridItem>
            <Show when={copy() ? copy()!.error : props.error}>
              <GridItem
                color="$danger9"
                textAlign="right"
                css={{ whiteSpace: "nowrap" }}
              >
                {t(`tasks.attr.err`)}
              </GridItem>
              <GridItem color="$danger9">
                {copy() ? copy()!.error : props.error}
              </GridItem>
            </Show>
          </Grid>
          <Divider />
        </VStack>
      </Show>
    </Show>
  )
}
