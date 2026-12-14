---
type: docs
title: "Publishing & subscribing messages without CloudEvents"
linkTitle: "Messages without CloudEvents"
weight: 2200
description: "Learn when you might not use CloudEvents and how to disable them."
---

When adding Dapr to your application, some services may still need to communicate via pub/sub messages not encapsulated in CloudEvents, due to either compatibility reasons or some apps not using Dapr. These are referred to as "raw" pub/sub messages. Dapr enables apps to [publish and subscribe to raw events]({{% ref "pubsub-cloudevents#publishing-raw-messages" %}}) not wrapped in a CloudEvent for compatibility and to send data that is not JSON serializable.

## Publishing raw messages

Dapr apps are able to publish raw events to pub/sub topics without CloudEvent encapsulation, for compatibility with non-Dapr apps.

{{< diagram name="pubsub-publish-raw" width="65" >}}

{{% alert title="Warning" color="warning" %}}
Not using CloudEvents disables support for tracing, event deduplication per messageId, content-type metadata, and any other features built using the CloudEvent schema.
{{% /alert %}}

To disable CloudEvent wrapping, set the `rawPayload` metadata to `true` as part of the publishing request. This allows subscribers to receive these messages without having to parse the CloudEvent schema.

{{< tabpane text=true >}}

{{% tab "curl" %}}
```bash
curl -X "POST" http://localhost:3500/v1.0/publish/pubsub/TOPIC_A?metadata.rawPayload=true -H "Content-Type: application/json" -d '{"order-number": "345"}'
```
{{% /tab %}}

{{% tab ".NET" %}}

```csharp
using Dapr.Client;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers().AddDapr();

var app = builder.Build();

app.MapPost("/publish", async (DaprClient daprClient) =>
{
    var message = new Message(
        Guid.NewGuid().ToString(),
        $"Hello at {DateTime.UtcNow}",
        DateTime.UtcNow
    );

    await daprClient.PublishEventAsync(
        "pubsub",           // pubsub name
        "messages",         // topic name
        message,           // message data
        new Dictionary<string, string> 
        { 
            { "rawPayload", "true" },
            { "content-type", "application/json" }
        }
    );
    
    return Results.Ok(message);
});

app.Run();
```

{{% /tab %}}

{{% tab "Python" %}}
```python
from dapr.clients import DaprClient

with DaprClient() as d:
    req_data = {
        'order-number': '345'
    }
    # Create a typed message with content type and body
    resp = d.publish_event(
        pubsub_name='pubsub',
        topic_name='TOPIC_A',
        data=json.dumps(req_data),
        publish_metadata={'rawPayload': 'true'}
    )
    # Print the request
    print(req_data, flush=True)
```
{{% /tab %}}

{{% tab "PHP" %}}

```php
<?php

require_once __DIR__.'/vendor/autoload.php';

$app = \Dapr\App::create();
$app->run(function(\DI\FactoryInterface $factory) {
    $publisher = $factory->make(\Dapr\PubSub\Publish::class, ['pubsub' => 'pubsub']);
    $publisher->topic('TOPIC_A')->publish('data', ['rawPayload' => 'true']);
});
```

{{% /tab %}}

{{% tab "Java" %}}

```java
@RestController
@PathMapping("/publish")
public class PublishController {

    @Inject
    DaprClient client;

    @PostMapping
    public void sendRawMessage() {

        Map<String, String> metadata = new HashMap<>();
        metatada.put("content-type", "application/json");
        metadata.put("rawPayload", "true");

        Message message = new Message(UUID.random().toString(), "Hello from Dapr");

        client.publishEvent(
            "pubsub", // pubsub name
            "messages", // topic name
            message, // message data
            metadata) // metadata
                .block(); // wait for completion
    }
}
```
{{% /tab %}}

{{< /tabpane >}}

## Subscribing to raw messages

Dapr apps can subscribe to raw messages from pub/sub topics, even if they weren’t published as CloudEvents. Add the `rawPayload` metadata entry to the subscription to tell Dapr that the messages on the topic are not CloudEvents.

The `rawPayload` entry does not remove the CloudEvent envelope. Dapr still wraps each raw message in a CloudEvent before it delivers the message to your app.

{{< diagram name="pubsub-subscribe-raw" width="65" >}}

### What your app receives

For a raw message `{"status":"completed"}`, Dapr delivers a CloudEvent like this one:

```json
{
  "specversion": "1.0",
  "id": "4c9c1f21-1c3e-4f7a-9d6b-2f3b5d6e7a8b",
  "source": "Dapr",
  "type": "com.dapr.event.sent",
  "topic": "deathStarStatus",
  "pubsubname": "pubsub",
  "datacontenttype": "application/octet-stream",
  "data_base64": "eyJzdGF0dXMiOiJjb21wbGV0ZWQifQ=="
}
```

- The original message is in the `data_base64` field, base64 encoded.
- Dapr does not know the content type of a raw message, so `datacontenttype` is always `application/octet-stream`.
- Dapr generates the `id`. If the broker delivers the same message again, your app receives a new `id`.

How your app gets the original message depends on how it receives events:

| Your app receives events through | What your app gets |
| -------------------------------- | ------------------ |
| HTTP | The CloudEvent JSON in the request body, with `Content-Type: application/cloudevents+json`. Decode `data_base64` to get the original message. |
| gRPC, or a [streaming subscription]({{% ref "subscription-methods#streaming-subscriptions" %}}) | Dapr decodes `data_base64` for you. The `data` field of the event holds the original message bytes, and `data_content_type` is `application/octet-stream`. |

Some SDK helpers for HTTP also decode `data_base64` for you. For example, the .NET `UseCloudEvents()` middleware replaces the request body with the decoded message, and the Go SDK HTTP service puts the decoded message in `RawData`.

### Programmatically subscribe to raw events

When you subscribe programmatically, add the `rawPayload` metadata entry to the subscription. If you use the `[Topic]` attribute of the .NET SDK, set its `enableRawPayload` parameter to `true` instead. The SDK then sends the `rawPayload` entry to Dapr.

The following examples use HTTP. The .NET, Python, and Java handlers decode the `data_base64` field.

{{< tabpane text=true >}}

{{% tab ".NET" %}}

```csharp
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.MapGet("/dapr/subscribe", () =>
{
    var subscriptions = new[]
    {
        new
        {
            pubsubname = "pubsub",
            topic = "messages",
            route = "/messages",
            metadata = new Dictionary<string, string>
            {
                { "rawPayload", "true" },
                { "content-type", "application/json" }
            }
        }
    };
    return Results.Ok(subscriptions);
});

app.MapPost("/messages", async (HttpContext context) =>
{
    // Dapr wraps the raw message in a CloudEvent. The message is in data_base64.
    using var cloudEvent = await JsonDocument.ParseAsync(context.Request.Body);
    var dataBase64 = cloudEvent.RootElement.GetProperty("data_base64").GetString();
    var message = Encoding.UTF8.GetString(Convert.FromBase64String(dataBase64!));

    Console.WriteLine($"Raw message received: {message}");

    return Results.Ok();
});

app.Run();
```

{{% /tab %}}

{{% tab "Python" %}}

```python
import base64
import flask
from flask import request, jsonify
from flask_cors import CORS
import json
import sys

app = flask.Flask(__name__)
CORS(app)

@app.route('/dapr/subscribe', methods=['GET'])
def subscribe():
    subscriptions = [{'pubsubname': 'pubsub',
                      'topic': 'deathStarStatus',
                      'route': 'dsstatus',
                      'metadata': {
                          'rawPayload': 'true',
                      } }]
    return jsonify(subscriptions)

@app.route('/dsstatus', methods=['POST'])
def ds_subscriber():
    # Dapr wraps the raw message in a CloudEvent. The message is in data_base64.
    message = base64.b64decode(request.json['data_base64'])
    print(message.decode('utf-8'), flush=True)
    return json.dumps({'success':True}), 200, {'ContentType':'application/json'}

app.run()
```

{{% /tab %}}
{{% tab "PHP" %}}

```php
<?php

require_once __DIR__.'/vendor/autoload.php';

$app = \Dapr\App::create(configure: fn(\DI\ContainerBuilder $builder) => $builder->addDefinitions(['dapr.subscriptions' => [
    new \Dapr\PubSub\Subscription(pubsubname: 'pubsub', topic: 'deathStarStatus', route: '/dsstatus', metadata: [ 'rawPayload' => 'true'] ),
]]));

$app->post('/dsstatus', function(
    #[\Dapr\Attributes\FromBody]
    \Dapr\PubSub\CloudEvent $cloudEvent,
    \Psr\Log\LoggerInterface $logger
    ) {
        $logger->alert('Received event: {event}', ['event' => $cloudEvent]);
        return ['status' => 'SUCCESS'];
    }
);

$app->start();
```
{{% /tab %}}

{{% tab "Java" %}}
```java
@RequestMapping("/consumer")
@RestController
public class MessageConsumerController {

    @PostMapping("/messages")
    @ResponseStatus(HttpStatus.OK)
    @Topic(pubsubName = "pubsub", name = "messages", metadata = "{\"rawPayload\":\"true\", \"content-type\": \"application/json\"}")
    public void consume(@RequestBody CloudEvent<?> cloudEvent) {
        // Dapr wraps the raw message in a CloudEvent.
        // getBinaryData() returns the decoded data_base64 field.
        String message = new String(cloudEvent.getBinaryData(), StandardCharsets.UTF_8);
        System.out.println("Message received: " + message);
    }

    @PostMapping("/another-topic")
    @ResponseStatus(HttpStatus.OK)
    @Topic(pubsubName = "pubsub", name = "another-topic", metadata = """
            {"rawPayload": "true", "content-type": "application/json"}
            """) // Using Java 15 text block
    public void consumeAnother(@RequestBody CloudEvent<?> cloudEvent) {
        String message = new String(cloudEvent.getBinaryData(), StandardCharsets.UTF_8);
        System.out.println("Message received: " + message);
    }
}

```
{{% /tab %}}

{{< /tabpane >}}

## Declaratively subscribe to raw events

Similarly, you can subscribe to raw events declaratively by adding the `rawPayload` metadata entry to your subscription specification.

```yaml
apiVersion: dapr.io/v2alpha1
kind: Subscription
metadata:
  name: myevent-subscription
spec:
  topic: deathStarStatus
  routes: 
    default: /dsstatus
  pubsubname: pubsub
  metadata:
    rawPayload: "true"
scopes:
- app1
- app2
```

## Next steps

- Learn more about [publishing and subscribing messages]({{% ref pubsub-overview %}})
- List of [pub/sub components]({{% ref supported-pubsub %}})
- Read the [API reference]({{% ref pubsub_api %}})
- Read the .NET sample on how to [consume Kafka messages without CloudEvents](https://github.com/dapr/samples/pubsub-raw-payload)
