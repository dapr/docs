---
type: docs
title: Workflow Priority and Fairness
linkTitle: Priority and Fairness
weight: 9100
description: "Order waiting workflow turns and activities by priority level and share capacity between workflows by fairness weight."
---

When an application's slots are full, new workflow turns and activities wait until a slot frees up. By default they go in arrival order, so a burst of low-value work can hold up the work you care about. Priority lets you say which work goes first, and fairness lets you say how the remaining capacity is shared.

Workflow priority is available in Dapr v1.20 and later. Setting a level from code is currently available in the Go SDK and on the Dapr gRPC StartWorkflow API, with the other SDKs following.

## How waiting work is ordered

Every workflow turn and every activity carries a **priority level** and a **fairness weight**. A workflow turn is one step of the workflow itself: its start, the handling of a completed activity, a timer firing, an event arriving. When more work is waiting than there are free slots, the next one to run is picked:

1. By level: `critical`, then `high`, `normal`, `low`, `background`. A higher level always goes first.
2. Within a level, by name in proportion to weight. A name with weight 3 gets three turns for every one turn a name with weight 1 gets. For a workflow turn the name is the workflow's, for an activity it is the activity's.
3. For activities, within a name, round robin across workflow instances, so one instance with many pending activities cannot starve another.
4. Then arrival order.

Work with no level runs at `normal`. Work with no weight runs at weight `1`.

Where the line forms depends on the kind of work:

- **Workflow turns** wait on the replica that owns the workflow, once it is running `maxConcurrentWorkflowInvocations` turns. That replica orders its waiting turns as above, in any dispatch mode. Set `maxConcurrentWorkflowInvocations` for turns to wait in order. Turns held back by `globalMaxConcurrentWorkflowInvocations` or `workflowConcurrencyLimits` wait at the Scheduler in arrival order.
- **Activities** wait at the Scheduler under [pull dispatch](#pull-dispatch), which orders them as above. Under the default hashed dispatch, an activity goes straight to a replica and is never ordered.

## Pull dispatch

Dapr can deliver activities to your replicas in two ways.

- **Hashed dispatch**, the default. When an activity is due, the Scheduler sends it straight to the replica its ID hashes to. Each replica then queues its own activities in arrival order. There is no shared line, so nothing can be ordered across replicas.
- **Pull dispatch.** Each replica tells the Scheduler how many free activity slots it has: `maxConcurrentActivityInvocations` less the activities it is running. The Scheduler only sends an activity to a replica with a free slot, and parks the rest in one queue, ordered as described above. That queue is the line that priority and fairness apply to.

Turn it on in the `workflow` section of the application's Configuration. `pull` requires `maxConcurrentActivityInvocations`, since it is the slot count the Scheduler relies on, and the application fails to start without it.

```yaml
spec:
  workflow:
    activityDispatchMode: pull
    maxConcurrentActivityInvocations: 20
```

A per-name `dispatchMode` entry in `activityConcurrencyLimits` overrides `activityDispatchMode` for one activity, so you can pull a single activity, or keep one on hashed dispatch while the rest pull. Pull dispatch works with either placement setup. It turns off the workflow fast path for the application, so every activity goes through the Scheduler. With more than one Scheduler replica, each replica orders the activities it holds. See [Workflow Concurrency Limits]({{% ref workflow-concurrency.md %}}) for the limits themselves.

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
| `priority.default` | object | Applies to every workflow and activity without an entry of its own. |
| `priority.workflows` | array | Per-workflow-name values. They apply to the workflow's own turns and to the activities it calls. Its level also passes to the child workflows it starts. |
| `priority.activities` | array | Per-activity-name values. These beat the calling workflow's values. |
| `[].name` | string | The workflow or activity name the entry applies to. |
| `[].priorityLevel` | string | One of `critical`, `high`, `normal`, `low` or `background`, in lower case. |
| `[].fairnessWeight` | int | 1 to 1000. |

Both fields are optional in every entry. An entry that sets only a level leaves the weight to the next source in the order below, and the other way round.

The fairness weight is only set here, by name. Code can set a level, but never a weight.

Workflow names and level names are matched exactly, so `Critical` is rejected where `critical` is accepted, the same as `kubectl apply` does.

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

The Dapr gRPC StartWorkflow API (`StartWorkflowBeta1`) takes a level in its `options` map, under `dapr.workflow.priority_level`, as one of the Configuration names:

```json
{
  "workflowComponent": "dapr",
  "workflowName": "OrderWF",
  "options": {
    "dapr.workflow.priority_level": "high"
  }
}
```

Any other value fails the start with `ERR_START_WORKFLOW`. The HTTP start endpoint does not read options.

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
- `OrderWF` started at high runs at `high` with weight 1 from `default`, because it has no entry of its own. Started with no level, it runs at `normal` 1.
- `SendReceipt` called from `PaymentTransfer` runs at `critical` with weight 3: the level from the workflow, the weight from its own entry.

## Inheritance

A workflow passes its level down to the child workflows it starts:

- **Child workflows** start with the level on the call, else the parent's level from its own entry or start. The child's own entry applies on top, then the child's `default`. A child's weight comes only from its own entry or `default`.
- **Continue-as-new** keeps the level of the execution it continues.
- **Reruns and retries** keep the level of the original run, including a start level.
- **Detached workflows** start with the level on the call, and inherit nothing else. They have no parent, so without a level on the call they resolve from their own entry, else `default`.

A parent's `default` is never passed down: the child applies its own. Levels are fixed when the child starts.

## Priority across applications

Each application has its own Configuration, so when a workflow calls an activity or child workflow on another application, the values resolve in two steps: the caller resolves what it was given explicitly, sends it with the call, and the target applies its Configuration on top.

| Order | On the target application |
|-------|---------------------------|
| 1 | The target's own entry for that activity or workflow name |
| 2 | What the caller sent |
| 3 | The target's `default` |

The caller sends the level on the call or from its entries and start, and for an activity, the weight from its entries. It never sends its own `default`, so an unset value falls to the target's `default`. The target's entry always wins, so an application can protect itself from callers by listing its activities in `priority.activities`.

See [Multi Application Workflows]({{% ref workflow-multi-app.md %}}) for how to call across applications.

## Metrics

The Scheduler reports the activities waiting for a slot under pull dispatch in `dapr_scheduler_pull_backlog`, and the ones it has sent to a replica that have not finished in `dapr_scheduler_pull_inflight`. Both are labelled `namespace`, `actor_type` and `priority_level`, so you can see what is waiting at each level.

## Related links

- [Workflow Concurrency Limits]({{% ref workflow-concurrency.md %}})
- [Multi Application Workflows]({{% ref workflow-multi-app.md %}})
- [Dapr Configuration reference]({{% ref configuration-overview.md %}})
- [Workflow overview]({{% ref workflow-overview.md %}})
