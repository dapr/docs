---
type: docs
title: Workflow priority and fairness
linkTitle: Priority and fairness
weight: 9100
description: "Order waiting workflow turns and activities by priority level and share capacity between workflow and activity names by fairness weight."
---

When an application's slots are full, new workflow turns and activities wait until a slot frees up. By default they go in arrival order, so a burst of low-value work can hold up the work you care about. Priority lets you say which work goes first, and fairness lets you say how the remaining capacity is shared.

Workflow priority is available in Dapr v1.20 and later. Setting a level from code is currently available in the Go SDK, with the other SDKs following.

## How waiting work is ordered

Every workflow turn and every activity carries a **priority level** and a **fairness weight**. A workflow turn is one step of the workflow itself: its start, the handling of a completed activity, a timer firing, an event arriving. When more work is waiting than there are free slots, the next one to run is picked:

1. By level: `critical`, then `high`, `normal`, `low`, `background`. Among the work that can run now, a higher level always goes first. An activity held back by its own per-name limit is passed over, and lower-level work runs in its place. Levels are strict: lower-level work waits for as long as higher-level work keeps arriving.
2. Within a level, by name in proportion to weight. A name with weight 3 gets three turns for every one turn a name with weight 1 gets. For a workflow turn the name is the workflow's, for an activity it is the activity's.
3. For activities, within a name, round robin across workflow instances, so one instance with many pending activities cannot starve another.
4. Then arrival order.

Work with no level runs at `normal`. Work with no weight runs at weight `1`.

Where the line forms depends on the kind of work:

- **Workflow turns** wait on the replica that owns the workflow, once it is running `maxConcurrentWorkflowInvocations` turns. That replica orders its waiting turns as above, in any dispatch mode. Set `maxConcurrentWorkflowInvocations` for turns to wait in order. Turns held back by `globalMaxConcurrentWorkflowInvocations` or `workflowConcurrencyLimits` wait at the Scheduler in arrival order.
- **Activities** wait at the Scheduler under [pull dispatch](#pull-dispatch), which orders them as above. Under the default hashed dispatch, activities are never ordered: each runs on the replica that owns it, and one held back by `globalMaxConcurrentActivityInvocations` or `activityConcurrencyLimits` waits at the Scheduler in arrival order.

## Pull dispatch

Dapr can deliver activities to your replicas in two ways.

- **Hashed dispatch**, the default. When an activity is due, it runs on the replica its ID hashes to. Each replica then queues its own activities in arrival order. There is no shared line, so nothing can be ordered across replicas.
- **Pull dispatch.** Each replica tells the Scheduler how many free activity slots it has: `maxConcurrentActivityInvocations` less the activities it is running. The Scheduler only sends an activity to a replica with a free slot, and parks the rest in one queue, ordered as described above. That queue is the line that priority and fairness apply to.

Turn it on in the `workflow` section of the application's Configuration. `pull`, for the whole application or for one activity, requires `maxConcurrentActivityInvocations`, since it is the slot count the Scheduler relies on, and the application fails to start without it.

```yaml
spec:
  workflow:
    activityDispatchMode: pull
    maxConcurrentActivityInvocations: 20
```

A per-name `dispatchMode` entry in `activityConcurrencyLimits` overrides `activityDispatchMode` for one activity, so you can pull a single activity, or keep one on hashed dispatch while the rest pull. When hashed and pulled activities share a limit, such as `globalMaxConcurrentActivityInvocations`, a freed slot goes to the waiting hashed activities first, so pulled activities of any level wait until no hashed activity is waiting for that limit. Pull dispatch works with either placement setup. It turns off the [workflow fast path]({{% ref workflow-fast-path.md %}}) preview feature for the application, so every activity goes through the Scheduler. With more than one Scheduler replica, each replica orders the activities it holds. See [Workflow Concurrency Limits]({{% ref workflow-concurrency.md %}}) for the limits themselves.

Pull dispatch is used only while every Scheduler replica supports it. While one does not, for example during an upgrade from a Dapr version without pull dispatch, activities use hashed dispatch and the sidecar logs a warning that pull activity dispatch is configured but not every scheduler supports it. Upgrade the Scheduler before the sidecars.

## Configure priority

Priority is set in the `workflow` section of the application's [Configuration]({{% ref configuration-overview.md %}}). You can set a default for the whole application, and override it per workflow name or per activity name.

```yaml
apiVersion: dapr.io/v1alpha1
kind: Configuration
metadata:
  name: appconfig
spec:
  workflow:
    activityDispatchMode: pull
    maxConcurrentWorkflowInvocations: 20
    maxConcurrentActivityInvocations: 20
    priority:
      default:
        priorityLevel: normal
        fairnessWeight: 1
      workflows:
        - name: PaymentTransfer
          priorityLevel: critical
          fairnessWeight: 10
        - name: MonthlyStatements
          priorityLevel: background
      activities:
        - name: SendReceipt
          fairnessWeight: 3
```

| Property | Type | Description |
|----------|------|-------------|
| `priority.default` | object | The last fallback: applies to each field that no entry and no value from code sets. See [Which value wins](#which-value-wins). |
| `priority.workflows` | array | Per-workflow-name values. They apply to the workflow's own turns and to the activities it calls. Its level also passes to the child workflows it starts. |
| `priority.activities` | array | Per-activity-name values. These beat the calling workflow's values. |
| `[].name` | string | The workflow or activity name the entry applies to. |
| `[].priorityLevel` | string | One of `critical`, `high`, `normal`, `low` or `background`, in lower case. |
| `[].fairnessWeight` | int | 1 to 1000. |

Both fields are optional in every entry. An entry that sets only a level leaves the weight to the next source in the order below, and the other way round.

The fairness weight is only set here, by name. Code can set a level, but never a weight.

Level names are case sensitive: `Critical` is rejected, by `kubectl apply` on Kubernetes and otherwise when the application starts. Workflow and activity names are matched exactly too, but a name that matches nothing is not an error: an entry for `paymenttransfer` loads, and never applies to `PaymentTransfer`.

## Set a level from code

Code can set a level when it starts a workflow, calls an activity, starts a child workflow or schedules a detached workflow. This is the right place for a priority that depends on the request, such as a paying customer's order, that the operator cannot know ahead of time.

```go
import "github.com/dapr/durabletask-go/workflow"

id, err := client.ScheduleWorkflow(ctx, "OrderWF",
	workflow.WithInput(order),
	workflow.WithPriority(workflow.PriorityLevelHigh))
```

Inside a workflow:

```go
ctx.CallActivity(ChargeCard, workflow.WithActivityPriority(workflow.PriorityLevelCritical))
ctx.CallChildWorkflow(ShipOrder, workflow.WithChildWorkflowPriority(workflow.PriorityLevelHigh))
ctx.ScheduleNewDetachedWorkflow(AuditOrder, workflow.WithDetachedWorkflowPriority(workflow.PriorityLevelLow))
```

The levels are `PriorityLevelCritical`, `PriorityLevelHigh`, `PriorityLevelNormal`, `PriorityLevelLow` and `PriorityLevelBackground`, the same five as the Configuration names. `PriorityLevelUnspecified` leaves the level unset. The same options are in the `api` package as `api.WithPriority`, and in the `task` package as `task.WithActivityPriority`, `task.WithChildWorkflowPriority` and `task.WithDetachedWorkflowPriority`. The options reject a level the enum does not have before anything is sent, and a start that carries one anyway is rejected with `InvalidArgument`. A call level the runtime does not know, sent by another SDK, counts as unset.

The Dapr workflow start APIs, HTTP and gRPC (`StartWorkflowBeta1`), do not take a level.

## Which value wins

Level and weight are resolved separately. For each field, the first source that sets it wins:

| Order | Level of a workflow | Level of an activity | Weight |
|-------|---------------------|----------------------|--------|
| 1 | Its own entry in `workflows` | Its own entry in `activities` | Its own entry in `workflows` or `activities` |
| 2 | The level it was started with, or the level its parent passed down | The level on the call | For an activity, its calling workflow's entry |
| 3 | `default` | Its calling workflow's entry | `default` |
| 4 | | The level its calling workflow was started with | |
| 5 | | `default` | |

So an entry in Configuration always beats a level from code, a level from code beats `default`, and a workflow with neither gets `default`. With the example above:

- `PaymentTransfer` runs at `critical` with weight 10, whatever the start request said.
- `OrderWF` started at `high` runs at `high` with weight 1 from `default`, because it has no entry of its own. Started with no level, it runs at `normal` with weight 1.
- `SendReceipt` called from `PaymentTransfer` runs at `critical` with weight 3: the level from the workflow, the weight from its own entry.

## Inheritance

A workflow passes its level down to the child workflows it starts:

- **Child workflows** start with the level on the call, else the parent's level from its own entry or start. The child's own entry applies on top, then the child's `default`. A child's weight comes only from its own entry or `default`.
- **Continue-as-new** keeps the level of the execution it continues.
- **Reruns and retries** keep the level of the original run, including a start level.
- **Detached workflows** start with the level on the call, and inherit nothing else. They have no parent, so without a level on the call they resolve from their own entry, else `default`.

A parent's `default` is never passed down: the child applies its own. The level a child is given is fixed when it starts.

What is kept is the level set from code or passed down from a parent. Configuration entries and `default` are applied again on every turn and every activity, from the Configuration the sidecar loaded. After a Configuration change and a restart, running workflows and the activities they call next use the new entries.

## Priority across applications

Each application has its own Configuration, so when a workflow calls an activity or child workflow on another application, the values resolve in two steps: the caller resolves what it was given explicitly, sends it with the call, and the target applies its Configuration on top.

| Order | On the target application |
|-------|---------------------------|
| 1 | The target's own entry for that activity or workflow name |
| 2 | What the caller sent |
| 3 | The target's `default` |

The caller sends the level on the call or from its entries and start, and for an activity, the weight from its entries. It never sends its own `default`, so an unset value falls to the target's `default`. A workflow that a client starts on another application with a level resolves the same way on the target: the target's entry, then the start level, then the target's `default`.

The target's entry wins for each field it sets. A field the entry leaves out still comes from the caller, and the target's `default` never overrides what a caller sent. So an application protects itself from callers with entries that set both `priorityLevel` and `fairnessWeight`: in `priority.activities` for its activities, and in `priority.workflows` for the workflows other applications start on it.

Work is ordered by the application that runs it, under that application's settings. An activity is ordered only if the target application pulls it, and a child workflow's turns only if the target application sets `maxConcurrentWorkflowInvocations`. The caller's dispatch mode and limits do not matter.

See [Multi Application Workflows]({{% ref workflow-multi-app.md %}}) for how to call across applications.

## Metrics

The Scheduler reports the activities waiting for a slot under pull dispatch in `dapr_scheduler_pull_backlog`, and the ones it has sent to a replica that have not finished in `dapr_scheduler_pull_inflight`. Both are labelled `namespace`, `actor_type` and `priority_level`, so you can see what is waiting at each level.

## Related links

- [Workflow Concurrency Limits]({{% ref workflow-concurrency.md %}})
- [Multi Application Workflows]({{% ref workflow-multi-app.md %}})
- [Detached workflows]({{% ref workflow-detached.md %}})
- [Workflow fast path]({{% ref workflow-fast-path.md %}})
- [Dapr Configuration reference]({{% ref configuration-overview.md %}})
- [Workflow overview]({{% ref workflow-overview.md %}})
