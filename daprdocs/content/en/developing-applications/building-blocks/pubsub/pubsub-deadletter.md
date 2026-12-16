---
type: docs
title: "Dead Letter Topics"
linkTitle: "Dead Letter Topics"
weight: 4000
description: "Use subscription dead letter topics to forward undeliverable messages"
---

## Introduction

There are times when applications might not be able to handle messages for a variety of reasons. For example, there could be transient issues retrieving data needed to process a message or the app business logic fails returning an error.  Dead letter topics are used to forward messages that cannot be delivered to a subscribing app. This eases the pressure on app by freeing them from dealing with these failed messages, allowing developers to write code that reads from the dead letter topic and either fixes the message and resends this, or abandons it completely.

Dead letter topics are typically used in along with a retry resiliency policy and a dead letter subscription that handles the required logic for dealing with the messages forwarded from the dead letter topic.

When a dead letter topic is set, any message that failed to be delivered to an app for a configured topic is put on the dead letter topic to be forwarded to a subscription that handles these messages. This could be the same app or a completely different one.

Dapr enables dead letter topics for all of it's pub/sub components, even if the underlying system does not support this feature natively. For example the [AWS SNS Component]({{% ref "setup-aws-snssqs" %}}) has a dead letter queue and [RabbitMQ]({{% ref "setup-rabbitmq" %}}) has the dead letter topics. You will need to ensure that you configure components like this appropriately.

The diagram below is an example of how dead letter topics work. First a message is sent from a publisher on an `orders` topic. Dapr receives the message on behalf of a subscriber application, however the orders topic message fails to be delivered to the `/checkout` endpoint on the application, even after retries. As a result of the failure to deliver, the message is forwarded to the `poisonMessages` topic which delivers this to the `/failedMessages` endpoint to be processed, in this case on the same application. The `failedMessages` processing code could drop the message or resend a new message.

<img src="/images/pubsub_deadletter.png" width=1200>

## Configuring a dead letter topic with a declarative subscription

The following YAML shows how to configure a subscription with a dead letter topic named `poisonMessages` for messages consumed from the `orders` topic. This subscription is scoped to an app with a `checkout` ID.

```yaml
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: order
spec:
  topic: orders
  routes: 
    default: /checkout
  pubsubname: pubsub
  deadLetterTopic: poisonMessages
scopes:
- checkout
```

## Configuring a dead letter topic with a streaming subscription

```go
	var deadLetterTopic = "poisonMessages"
	sub, err := cl.Subscribe(context.Background(), client.SubscriptionOptions{
		PubsubName:      "pubsub",
		Topic:           "orders",
		DeadLetterTopic: &deadLetterTopic,
	})
```

## Configuring a dead letter topic with programmatic subscription

The JSON returned from the `/subscribe` endpoint shows how to configure a dead letter topic named `poisonMessages` for messages consumed from the `orders` topic.

```javascript
app.get('/dapr/subscribe', (_req, res) => {
    res.json([
        {
            pubsubname: "pubsub",
            topic: "orders",
            route: "/checkout",
            deadLetterTopic: "poisonMessages"
        }
    ]);
});
```

## Retries and dead letter topics

By default, when a dead letter topic is set, any failing message immediately goes to the dead letter topic.  As a result it is recommend to always have a retry policy set when using dead letter topics in a subscription.
To enable the retry of a message before sending it to the dead letter topic, apply a [retry resiliency policy]({{% ref "retries-overview" %}}) to the pub/sub component.

This example shows how to set a constant retry policy named `pubsubRetry`, with 10 maximum delivery attempts applied every 5 seconds for the `pubsub` pub/sub component.

```yaml
apiVersion: dapr.io/v1alpha1
kind: Resiliency
metadata:
  name: myresiliency
spec:
  policies:
    retries:
      pubsubRetry:
        policy: constant
        duration: 5s
        maxRetries: 10
  targets:
    components:
      pubsub:
        inbound:
          retry: pubsubRetry
```

## Attaching error details to dead letter messages

{{% alert title="Preview" color="primary" %}}
Attaching app error details to dead-letter messages is a [preview feature]({{% ref support-preview-features.md %}}). Enable `PubsubDeadLetterErrorDetails` in your [Configuration]({{% ref preview-features.md %}}), and set subscription metadata `deadLetterErrorDetails: "true"`.
{{% /alert %}}

When a subscriber returns `DROP` (or retries are exhausted and the message is forwarded to a dead letter topic), the application can include an optional error/detail string. Dapr can forward that text onto the dead-letter publish so downstream DLQ handlers can inspect why the message failed.

### Enable the preview feature

```yaml
apiVersion: dapr.io/v1alpha1
kind: Configuration
metadata:
  name: featureconfig
spec:
  features:
    - name: PubsubDeadLetterErrorDetails
      enabled: true
```

### Opt in on the subscription

Both the Configuration feature and subscription metadata must be set. Optionally override the truncation limit with `deadLetterErrorDetailsMaxLen` (default `1024` bytes; maximum `65536`). Details written as publish metadata or broker/HTTP headers are further capped at `8192` bytes so they stay within common single-header limits.

```yaml
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: order
spec:
  topic: orders
  routes:
    default: /checkout
  pubsubname: pubsub
  deadLetterTopic: poisonMessages
  metadata:
    deadLetterErrorDetails: "true"
    # deadLetterErrorDetailsMaxLen: "2048"
scopes:
- checkout
```

### Return a detail message from the app

**HTTP** — include an optional string `message` in the JSON status response:

```json
{
  "status": "DROP",
  "message": "validation failed: missing orderId"
}
```

The same optional `message` field is supported on bulk subscribe entry statuses.

**gRPC / streaming** — set the optional `message` field on `TopicEventResponse` (or each bulk response entry).

### How details appear on the dead letter message

| Payload type | Where the detail is attached |
| --- | --- |
| CloudEvents (structured) | `errordetails` CloudEvent extension on the event body |
| CloudEvents (binary mode) | `ce_errordetails` publish metadata |
| Raw payload (`rawPayload: true`) | `errordetails` publish metadata (for example, a Kafka record header) |
| Non-CloudEvent JSON | `errordetails` publish metadata (the body is left unchanged) |

If the detail exceeds `deadLetterErrorDetailsMaxLen` (or the 8 KiB metadata-path cap), Dapr truncates it and appends `...[truncated]`.

Metadata and header values (`errordetails`, `ce_errordetails`) are escaped to printable ASCII with Go's `strconv.QuoteToASCII` so they are safe as broker headers, HTTP headers, and gRPC metadata. Decode them with `strconv.Unquote` (wrap the value in double quotes first) or an equivalent unescaper before displaying or logging the original text. The CloudEvent `errordetails` extension is a normal JSON string and does not need this decoding step.

The metadata key name deliberately avoids underscores. Proxies such as nginx and gunicorn drop request headers whose names contain `_` by default; `errordetails` still reaches the dead-letter subscriber in those environments.

### Component support

Enrichment runs in the Dapr runtime before the dead-letter publish, so behavior depends on the payload path rather than a per-component feature flag:

- **CloudEvents (structured):** The `errordetails` extension is written into the event body. Any pub/sub component that publishes the CloudEvent payload as-is carries the detail.
- **Raw payload / binary CloudEvents / non-CloudEvent JSON:** The detail is set as publish metadata (`errordetails` or `ce_errordetails`). It only reaches the broker (and then the DLQ subscriber) if the component maps publish metadata to broker headers or properties.

[Apache Kafka]({{% ref "setup-apache-kafka.md#message-headers" %}}) maps non-reserved publish metadata to message headers, so `errordetails` appears as a Kafka header on the dead-letter record and as an HTTP header (or gRPC metadata) when Dapr delivers that record to a subscriber. Other brokers may do the same when they forward publish metadata; check the component reference for that broker.

## Configuring a subscription for handling the dead letter topics

Remember to now configure a subscription to handling the dead letter topics. For example you can create another declarative subscription to receive these on the same or a different application. The example below shows the checkout application subscribing to the `poisonMessages` topic with another subscription and sending these to be handled by the `/failedmessages` endpoint.

```yaml
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: deadlettertopics
spec:
  topic: poisonMessages
  routes:
    rules:
      - match:
        path: /failedMessages
  pubsubname: pubsub
scopes:
- checkout
```

## Demo

Watch [this video for an overview of the dead letter topics](https://youtu.be/wLYYOJLt_KQ?t=69):

{{< youtube id=wLYYOJLt_KQ start=69 >}}

## Next steps

- For more information on resiliency policies, read [Resiliency overview]({{% ref resiliency-overview %}}).
- For more information on topic subscriptions, read [Declarative, streaming, and programmatic subscription methods]({{% ref "pubsub-overview#message-subscription" %}}).
