---
type: docs
title: "How-To: Set up Azure Monitor to search logs and collect metrics"
linkTitle: "Azure Monitor"
weight: 7000
description: "Enable Dapr metrics and logs with Azure Monitor for Azure Kubernetes Service (AKS)"
---

Azure Monitor collects Dapr metrics with [Azure Monitor managed service for Prometheus](https://learn.microsoft.com/azure/azure-monitor/metrics/prometheus-metrics-overview) (Managed Prometheus), which stores them in an Azure Monitor workspace. Logs are collected by [Container insights](https://learn.microsoft.com/azure/azure-monitor/containers/container-insights-overview) into a Log Analytics workspace.

{{% alert title="Note" color="primary" %}}
Earlier versions of this guide sent Prometheus metrics to a Log Analytics workspace with the `container-azm-ms-agentconfig` config map. Azure Monitor now recommends Managed Prometheus for Prometheus metrics. See [Enable monitoring for Kubernetes clusters](https://learn.microsoft.com/azure/azure-monitor/containers/kubernetes-monitoring-enable).
{{% /alert %}}

## Prerequisites

- [Azure Kubernetes Service](https://learn.microsoft.com/azure/aks/)
- [Azure CLI](https://learn.microsoft.com/cli/azure/install-azure-cli)
- [kubectl](https://kubernetes.io/docs/tasks/tools/)
- [Helm 3](https://helm.sh/)

## Enable Managed Prometheus and Container insights

1. Enable Managed Prometheus on your AKS cluster. This creates a default Azure Monitor workspace, or you can pass `--azure-monitor-workspace-resource-id` to use an existing one. To view the metrics in Grafana, also pass `--grafana-resource-id` to link an Azure Managed Grafana workspace.

   ```bash
   az aks update --enable-azure-monitor-metrics --name <cluster-name> --resource-group <cluster-resource-group>
   ```

1. Enable Container insights to collect logs.

   ```bash
   az aks enable-addons --addon monitoring --name <cluster-name> --resource-group <cluster-resource-group>
   ```

1. Make sure that the Azure Monitor metrics agents are running.

   ```bash
   $ kubectl get pods -n kube-system | grep ama-metrics
   ama-metrics-5f8b9c6d4-x7k2p                           2/2     Running   0          2d13h
   ama-metrics-ksm-6d8f7b9c5-q4w8z                       1/1     Running   0          2d13h
   ama-metrics-node-8xk2m                                2/2     Running   0          2d13h
   ama-metrics-node-r9p4t                                2/2     Running   0          2d13h
   ama-metrics-operator-targets-7c9d8f6b5-m2n4v          2/2     Running   0          2d13h
   ```

## Scrape Dapr metrics with pod annotations

By default, Managed Prometheus does not scrape application pods. Turn on annotation-based scraping for the namespaces that run Dapr: pods there that have the `prometheus.io/scrape: "true"` annotation are scraped.

1. Download the [`ama-metrics-settings-configmap` template](https://aka.ms/azureprometheus-addon-settings-configmap) and set `podannotationnamespaceregex` to the Dapr control plane namespace and your application namespaces. For example:

   ```yaml
   ...
   pod-annotation-based-scraping: |-
     podannotationnamespaceregex = "dapr-system|default"
   ...
   ```

   If you installed Dapr to a different namespace, change the regular expression to match it. Avoid broad patterns such as `.*`: scraping many namespaces can produce a very large volume of metrics.

1. Apply the config map:

   ```bash
   kubectl apply -f ./ama-metrics-settings-configmap.yaml
   ```

## Install Dapr with JSON formatted logs

1. Install Dapr with enabling JSON-formatted logs.

   ```bash
   helm install dapr dapr/dapr --namespace dapr-system --set global.logAsJson=true
   ```

1. Enable JSON formatted log in Dapr sidecar and add Prometheus annotations.

  > Note: Managed Prometheus only scrapes the pods that have the Prometheus annotations.

  Add `dapr.io/log-as-json: "true"` annotation to your deployment yaml.

  Example:

   ```yaml
   apiVersion: apps/v1
   kind: Deployment
   metadata:
     name: pythonapp
     namespace: default
     labels:
       app: python
   spec:
     replicas: 1
     selector:
       matchLabels:
         app: python
     template:
       metadata:
         labels:
           app: python
         annotations:
           dapr.io/enabled: "true"
           dapr.io/app-id: "pythonapp"
           dapr.io/log-as-json: "true"
           prometheus.io/scrape: "true"
           prometheus.io/port: "9090"
           prometheus.io/path: "/"
   
   ...
   ```

## Search metrics and logs with Azure Monitor

1. Go to your AKS cluster's **Logs** in the Azure portal.

1. Search Dapr **Logs**. 

  Here is an example query, to parse JSON formatted logs and query logs from Dapr system processes.

   ```
   ContainerLog
   | extend parsed=parse_json(LogEntry)
   | project Time=todatetime(parsed['time']), app_id=parsed['app_id'], scope=parsed['scope'],level=parsed['level'], msg=parsed['msg'], type=parsed['type'], ver=parsed['ver'], instance=parsed['instance']
   | where level != ""
   | sort by Time
   ```

1. Search **Metrics**.

  Query Dapr metrics with PromQL in Azure Managed Grafana, using the Azure Monitor workspace as the data source. See [Connect Grafana to an Azure Monitor workspace](https://learn.microsoft.com/azure/managed-grafana/how-to-connect-azure-monitor-workspace).

  This query shows the resident memory of each pod in the Dapr control plane namespace:

   ```
   sum by (pod) (process_resident_memory_bytes{namespace="dapr-system"})
   ```

## References

- [Enable monitoring for Kubernetes clusters](https://learn.microsoft.com/azure/azure-monitor/containers/kubernetes-monitoring-enable)
- [Customize scraping of Prometheus metrics in Azure Monitor managed service for Prometheus](https://learn.microsoft.com/azure/azure-monitor/containers/prometheus-metrics-scrape-configuration)
- [Azure Monitor workspace overview](https://learn.microsoft.com/azure/azure-monitor/metrics/azure-monitor-workspace-overview)
- [Log queries in Azure Monitor](https://learn.microsoft.com/azure/azure-monitor/logs/log-query-overview)
