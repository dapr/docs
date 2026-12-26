---
type: docs
title: "DaprMQ Topics"
linkTitle: "DaprMQ Topics"
description: "Detailed documentation on the DaprMQ Topics pubsub component"
---

## Component format

To set up DaprMQ Topics pub/sub, create a component of type `pubsub.daprmq.topics`. See the [pub/sub broker component file]({{% ref setup-pubsub.md %}}) to learn how ConsumerID is automatically generated. Read the [How-to: Publish and Subscribe guide]({{% ref "howto-publish-subscribe.md#step-1-setup-the-pubsub-component" %}}) on how to create and apply a pub/sub configuration.

> [DaprMQ](https://github.com/olitomlinson/dapr-mq) is a message queue built on Dapr actors. This component maps each Dapr topic to a DaprMQ topic. Each consumer ID subscribed to the topic gets its own DaprMQ queue, `{topic}-sub-{consumerID}`, and receives a copy of every message published after it subscribed. Instances that share a consumer ID compete for the messages in that queue.
> For a single queue where every subscriber competes for the messages, see the [DaprMQ Queues pubsub component]({{% ref "setup-daprmq-queues" %}}).

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: daprmq-pubsub
spec:
  type: pubsub.daprmq.topics
  version: v1
  metadata:
  - name: httpEndpoint
    value: "http://daprmq-gateway.daprmq.svc.cluster.local:8080"
  - name: grpcEndpoint
    value: "daprmq-gateway.daprmq.svc.cluster.local:8081"
  # - name: consumerID # Optional
  #   value: "orders-service"
  # - name: receiveMode # Optional
  #   value: "stream"
  # - name: lockTTL # Optional
  #   value: "30s"
  # - name: maxActiveMessages # Optional
  #   value: 100
  # - name: allowCompetingConsumers # Optional
  #   value: "true"
  # - name: concurrencyMode # Optional
  #   value: "parallel"
  # - name: maxConcurrentHandlers # Optional
  #   value: 0
  # - name: maxRetriableErrorsPerSec # Optional
  #   value: 10
  # - name: payloadMode # Optional
  #   value: "buffer"
  # - name: maxBufferedPayloadBytes # Optional
  #   value: 16777216
```

## Spec metadata fields

| Field              | Required | Details | Example |
|--------------------|:--------:|---------|---------|
| `httpEndpoint` | Y | Base URL of the DaprMQ REST API. | `"http://localhost:8002"` |
| `grpcEndpoint` | Y | Address of the DaprMQ gRPC API. | `"localhost:8102"` |
| `consumerID` | N | Consumer ID (consumer group) for the subscription. Each consumer ID receives its own copy of every message; instances with the same consumer ID share the messages between them. If the `consumerID` is not provided, the Dapr runtime sets it to the Dapr application ID (`appID`) value. | Can be set to string value (such as `"orders-service"` in the example above) or string format value (such as `"{podName}"`, etc.). [See all of template tags you can use in your component metadata.]({{% ref "component-schema.md#templated-metadata-values" %}})
| `receiveMode` | N | How messages are received. `"stream"` holds a gRPC stream open: the server keeps up to `maxActiveMessages` delivered, refills as they are settled, and renews their locks. `"poll"` polls the queue in batches of `dequeueCount` and renews locks from the component. Default: `"stream"` | `"stream"`, `"poll"` |
| `lockTTL` | N | How long a delivered message stays locked to this instance. Locks are renewed until the message is settled; if this instance goes away without settling, the message is redelivered once its lock runs out. Default: `"30s"` | `"2m"` |
| `maxActiveMessages` | N | Stream mode: the most messages delivered to this instance and not yet settled (1-1000). Forced to `1` when `allowCompetingConsumers` is `false` or `concurrencyMode` is `"single"`, to keep order. Default: `100` | `20` |
| `lockRenewalInterval` | N | Poll mode: how often the locks of messages taken but not yet settled are extended. Must be less than `lockTTL`. Set to `"0s"` to disable renewal, in which case `lockTTL` must exceed the time a message waits for and spends in its handler. Default: `"10s"` | `"20s"` |
| `dequeueCount` | N | Poll mode: the most messages taken from the queue per poll (1-1000). Default: `10` | `100` |
| `pollInterval` | N | Poll mode: how long to wait before polling again when the queue is empty or locked. Default: `"1s"` | `"250ms"` |
| `allowCompetingConsumers` | N | Lets each instance of a subscriber hold its own locks, so replicas sharing a consumer ID consume concurrently. When `false`, one instance at a time holds locks on the subscriber queue, which keeps delivery strictly in order. Default: `"true"` | `"true"`, `"false"` |
| `concurrencyMode` | N | Calls the subscriber for one message at a time (`"single"`) or several at once (`"parallel"`). Default: `"parallel"` | `"single"`, `"parallel"` |
| `maxConcurrentHandlers` | N | The most messages handled at once when `concurrencyMode` is `"parallel"`. `0` is unlimited, which in stream mode means up to `maxActiveMessages`. Default: `0` | `20` |
| `maxRetriableErrorsPerSec` | N | The most failed messages returned for redelivery per second, so a message that keeps failing can't be redelivered in a tight loop. `0` is unlimited. Default: `10` | `5` |
| `payloadMode` | N | How a payload too large to deliver inline reaches your application. `"buffer"` reads it into the message, up to `maxBufferedPayloadBytes`. `"claimToken"` doesn't read it, and your application fetches it instead. See [Large payloads](#large-payloads). Default: `"buffer"` | `"buffer"`, `"claimToken"` |
| `maxBufferedPayloadBytes` | N | Buffer mode: the largest offloaded payload read into a message. A larger one is moved to the dead-letter queue. Payloads up to the server's inline delivery limit (4 MiB by default) arrive inline whatever this is, so a value at or below it buffers nothing. Each message being handled holds its payload in memory, up to `maxActiveMessages` of them. The sidecar's `max-body-size` doesn't limit what it delivers to your application. Default: `16777216` (16 MiB) | `67108864` |

## Subscription metadata

Every field except `httpEndpoint`, `grpcEndpoint` and `consumerID` sets a default for all subscriptions on the component. To change it for one subscription, set it in that subscription's metadata; fields it doesn't set keep the component's values. For example, this subscription receives `orders` strictly in order while other topics on the same component keep consuming concurrently:

```yaml
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: orders
spec:
  pubsubname: daprmq-pubsub
  topic: orders
  routes:
    default: /orders
  metadata:
    allowCompetingConsumers: "false"
    concurrencyMode: "single"
```

The same keys work in the metadata of a programmatic or streaming subscription.

## Ordering

Each subscriber queue is FIFO. To receive messages strictly in the order they were published, set `allowCompetingConsumers` to `"false"`, which lets one instance per consumer ID at a time hold locks on its queue, and `concurrencyMode` to `"single"`, either on the component or in the metadata of the subscriptions that need it.

## Message metadata

### Sending a message with metadata

To set DaprMQ metadata when publishing a message, set the query parameters on the HTTP request or the gRPC metadata as documented [here]({{% ref "pubsub_api.md#metadata" %}}).

- `metadata.priority`: a non-negative integer. Lower values are delivered first; `0` is a fast lane ahead of all other messages. Default: `1`
- `metadata.deliverAt`: an RFC 3339 time, for example `2026-11-10T09:00:00Z`. The message is published no sooner than this time, normally within about a second after it, and until then no subscriber can receive it. URL-encode it in a query parameter (a `+` offset as `%2B`). An invalid value fails the publish. In a bulk publish, if any entry has a future `deliverAt`, all the entries are held and published together, so entries without one arrive about a second later. A message scheduled this way can't be cancelled: Dapr's publish response doesn't return the schedule id that DaprMQ's cancel API needs. Default: delivered at once

```bash
curl -X POST "http://localhost:3500/v1.0/publish/daprmq-pubsub/orders?metadata.deliverAt=2026-11-10T09:00:00Z" \
  -H "Content-Type: application/json" \
  -d '{"orderId": 42}'
```

### Receiving a message with metadata

In stream mode, Dapr attaches the following metadata when it calls your application:

- `metadata.DeliveryCount`: how many times this message has been delivered, including this delivery.
- `metadata.daprmq.claimToken`, `metadata.daprmq.payloadSize` and `metadata.daprmq.contentType`: in either receive mode, with `payloadMode` set to `"claimToken"`, the claim for a payload that wasn't delivered inline. See [Large payloads](#large-payloads).

## Sending multiple messages

DaprMQ Topics supports the bulk publish API. All entries in a bulk publish request are published in a single call, so they succeed or fail together.

## Retries and dead-letter queues

When your application fails to process a message, the component returns it to its original position in the subscriber queue and DaprMQ increments its delivery count. Once the count exceeds the server's maximum delivery count (`DAPRMQ_MAX_DELIVERY_COUNT`, default `10`), DaprMQ moves the message to the subscriber queue's dead-letter queue instead, so each consumer ID has its own: for the topic `orders` and the consumer ID `billing`, that is the queue `orders-sub-billing-deadletter`. A message that can't be decoded is moved to the dead-letter queue straight away.

You can also use Dapr's own [dead-letter topics]({{% ref pubsub-deadletter %}}) with a resiliency policy that controls how to retry.

## Large payloads

DaprMQ stores a payload over 64 KiB (by default) in its Binary Store, and one over its inline delivery limit (4 MiB by default) doesn't come back with the message. `payloadMode` sets how such a payload reaches your application.

- **`"buffer"`** (default): the component reads the payload and delivers it in the message, as for any other. A payload larger than `maxBufferedPayloadBytes` is moved to the dead-letter queue.
- **`"claimToken"`**: the component doesn't read the payload. Your application receives a CloudEvent without its data, or a `rawPayload` message without a body, and fetches the payload from DaprMQ with `GET /object/{token}` before its handler returns. The claim arrives as message metadata:
  - `metadata.daprmq.claimToken`: the token to fetch the payload with.
  - `metadata.daprmq.payloadSize`: the payload's size in bytes.
  - `metadata.daprmq.contentType`: the payload's content type.

  A CloudEvent also carries the claim as the extension attributes `daprmqclaimtoken`, `daprmqpayloadsize` and `daprmqcontenttype`. Use these with a streaming subscription, which receives no metadata. The component sets them after the publisher's own attributes, so a publisher can't forge them. A `rawPayload` streaming subscription has no way to receive the claim, so use `"buffer"` for it.

A CloudEvent your application publishes itself, with an extension attribute that isn't a string or with no `data`, is always delivered in full, even in `"claimToken"` mode. Set `payloadMode` and `maxBufferedPayloadBytes` in a subscription's metadata to use different values for that subscription.

### Example: receiving a large payload with a claim token

This subscription asks for claim tokens:

```yaml
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: invoices
spec:
  pubsubname: daprmq-pubsub
  topic: invoices
  routes:
    default: /invoices
  metadata:
    payloadMode: "claimToken"
```

A publisher sends a 10 MiB PDF. To publish more than 4 MiB, raise [`dapr.io/max-body-size`]({{% ref "arguments-annotations-overview.md" %}}) on the publisher's sidecar.

```bash
curl -X POST http://localhost:3500/v1.0/publish/daprmq-pubsub/invoices \
  -H "Content-Type: application/pdf" \
  --data-binary @invoice.pdf
```

Your application's `/invoices` route receives the CloudEvent with no `data`, and the claim in its extension attributes. Without the tracing attributes Dapr also adds, it looks like this:

```json
{
  "specversion": "1.0",
  "id": "5f3c2a1e-8d4b-4c3a-9e1f-2b7d6a0c9e11",
  "source": "checkout",
  "type": "com.dapr.event.sent",
  "topic": "invoices",
  "pubsubname": "daprmq-pubsub",
  "datacontenttype": "application/pdf",
  "daprmqclaimtoken": "eyJrIjoicS1pbnZvaWNlcy8yZjRh...",
  "daprmqpayloadsize": 10485760,
  "daprmqcontenttype": "application/pdf"
}
```

To get the payload, your application calls DaprMQ's REST API, the component's `httpEndpoint`, with the token:

```bash
curl -o invoice.pdf "http://localhost:8002/object/eyJrIjoicS1pbnZvaWNlcy8yZjRh..."
```

The response body is the payload, with `daprmqcontenttype` as its `Content-Type`. An invalid token returns `400`, an expired one `410`, and a payload that has been deleted `404`. Fetch the payload before your handler returns, and return an error if the fetch fails, so that the message is redelivered.

## Create a DaprMQ instance

{{< tabpane text=true >}}

{{% tab "Self-Hosted" %}}
Clone the [DaprMQ repository](https://github.com/olitomlinson/dapr-mq) and start it with Docker Compose:

```bash
docker compose up -d
```

The REST API listens on `localhost:8002` and the gRPC API on `localhost:8102`.
{{% /tab %}}

{{% tab "Kubernetes" %}}
DaprMQ needs the Dapr control plane and a Dapr state store that supports actors in the namespace it is installed into. See the [chart documentation](https://github.com/olitomlinson/dapr-mq/blob/main/helm/README.md) for setting one up, then install DaprMQ with Helm:

```bash
helm install daprmq oci://ghcr.io/olitomlinson/charts/daprmq \
  -n daprmq \
  --set dapr.stateStoreName=statestore
```

The REST API is served on `daprmq-gateway.daprmq.svc.cluster.local:8080` and the gRPC API on `daprmq-gateway.daprmq.svc.cluster.local:8081`.
{{% /tab %}}

{{< /tabpane >}}

## Related links

- [Basic schema for a Dapr component]({{% ref component-schema %}})
- [Pub/Sub building block]({{% ref pubsub %}})
- Read [this guide]({{% ref "howto-publish-subscribe.md#step-2-publish-a-topic" %}}) for instructions on configuring pub/sub components
