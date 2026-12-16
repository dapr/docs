---
type: docs
title: "How-To: Set up LogBrew for distributed tracing"
linkTitle: "LogBrew"
weight: 5100
description: "Set up LogBrew for distributed tracing with the OpenTelemetry Collector"
---

Dapr emits distributed traces, metrics, and logs that you can export to [LogBrew](https://logbrew.co) through the OpenTelemetry Collector over OTLP/HTTP. LogBrew correlates traces with logs, metrics, and error issues in one tool.

## Prerequisites

* A running Kubernetes cluster with `kubectl` installed
* Helm v3+
* [Dapr installed in the cluster]({{% ref kubernetes-deploy %}})
* A LogBrew account and project ([pricing and free tier](https://logbrew.co/en/pricing))
* A LogBrew server ingest key for your project

## Configure the OpenTelemetry Collector

1. Create a namespace for the Collector:

```bash
kubectl create namespace opentelemetry
```

2. Create a Kubernetes Secret with your LogBrew server ingest key:

```bash
kubectl create secret generic logbrew-secrets \
  --from-literal=logbrew-ingest-key="<your_logbrew_ingest_key>" \
  --namespace opentelemetry
```

3. Add the OpenTelemetry Helm repository:

```bash
helm repo add open-telemetry https://open-telemetry.github.io/opentelemetry-helm-charts
helm repo update
```

4. Create `values.yaml` for the Collector. This configuration accepts OTLP over gRPC and HTTP from Dapr and forwards traces, metrics, and logs to LogBrew over OTLP/HTTP with gzip compression:

```yaml
mode: deployment
fullnameOverride: otel-collector
replicaCount: 1

image:
  repository: otel/opentelemetry-collector-k8s

extraEnvs:
  - name: LOGBREW_INGEST_KEY
    valueFrom:
      secretKeyRef:
        name: logbrew-secrets
        key: logbrew-ingest-key

config:
  receivers:
    otlp:
      protocols:
        grpc: {}
        http: {}

  processors:
    batch:
      timeout: 1s

  exporters:
    otlp_http/logbrew:
      endpoint: https://api.logbrew.co
      compression: gzip
      headers:
        x-logbrew-key: ${env:LOGBREW_INGEST_KEY}

  extensions:
    health_check: {}

  service:
    extensions:
      - health_check
    pipelines:
      traces:
        receivers: [otlp]
        processors: [batch]
        exporters: [otlp_http/logbrew]
      metrics:
        receivers: [otlp]
        processors: [batch]
        exporters: [otlp_http/logbrew]
      logs:
        receivers: [otlp]
        processors: [batch]
        exporters: [otlp_http/logbrew]
```

If your Collector version is older than 0.144.0, use `otlphttp/logbrew` in place of `otlp_http/logbrew`.

5. Install the Collector with Helm:

```bash
helm upgrade --install otel-collector open-telemetry/opentelemetry-collector \
  --namespace opentelemetry \
  -f values.yaml
```

## Configure Dapr to send traces to the Collector

1. Create `dapr-config.yaml`:

```yaml
apiVersion: dapr.io/v1alpha1
kind: Configuration
metadata:
  name: tracing
  namespace: default
spec:
  tracing:
    samplingRate: "1"
    otel:
      endpointAddress: "otel-collector.opentelemetry.svc.cluster.local:4317"
      isSecure: false
      protocol: grpc
```

Apply the configuration:

```bash
kubectl apply -f dapr-config.yaml
```

2. Add the tracing annotation to each Deployment or Pod you want Dapr to trace:

```yaml
metadata:
  annotations:
    dapr.io/config: "tracing"
```

## Verify the setup

1. Confirm that the OpenTelemetry Collector pod is running:

```bash
kubectl get pods -n opentelemetry
```

2. Check the Collector logs to verify telemetry export:

```bash
kubectl logs -n opentelemetry deployment/otel-collector
```

3. Send traffic to a traced Dapr service and open the Traces view in LogBrew to inspect the spans, correlated logs, and metrics.

## Cleanup

```bash
helm -n opentelemetry uninstall otel-collector
kubectl -n opentelemetry delete secret logbrew-secrets
kubectl delete ns opentelemetry
```

## Related Links

* [Dapr Kubernetes quickstart tutorial](https://github.com/dapr/quickstarts/tree/master/tutorials/hello-kubernetes)
* [Dapr observability quickstart](https://github.com/dapr/quickstarts/tree/master/tutorials/observability)
* [LogBrew OpenTelemetry guide](https://docs.logbrew.co/guides/opentelemetry)
* [OpenTelemetry Collector documentation](https://opentelemetry.io/docs/collector/)
