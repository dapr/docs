---
type: docs
title: "Supported runtime and SDK releases"
linkTitle: "Supported releases"
weight: 2000
description: "Runtime and SDK release support and upgrade policies "
---

## Introduction
This topic details the supported versions of Dapr releases, the upgrade policies and how deprecations and breaking changes are communicated in all Dapr repositories (runtime, CLI, SDKs, etc) at versions 1.x and above.

Dapr releases use `MAJOR.MINOR.PATCH` versioning. For example, 1.0.0.

| Versioning | Description |
| ---------- | ----------- |
| `MAJOR`    | Updated when there’s a non-backward compatible change to the runtime, such as an API change. A `MAJOR` release can also occur then there is a considered a significant addition/change of functionality that needs to differentiate from the previous version. |
| `MINOR`    | Updated as part of the regular release cadence, including new features, bug, and security fixes. |
| `PATCH`    | Incremented for a critical issue (P0) and security hot fixes. |

A supported release means:

- A hotfix patch is released if the release has a critical issue such as a mainline broken scenario or a security issue. Each of these are reviewed on a case by case basis.
- Issues are investigated for the supported releases. If a release is no longer supported, you need to upgrade to a newer release and determine if the issue is still relevant.

From the 1.8.0 release onwards three (3) versions of Dapr are supported; the current and previous two (2) versions. Typically these are `MINOR`release updates. This means that there is a rolling window that moves forward for supported releases and it is your operational responsibility to remain up to date with these supported versions. If you have an older version of Dapr you may have to do intermediate upgrades to get to a supported version.

There will be at least 13 weeks (3 months) between major.minor version releases giving users at least a 9 month rolling window for upgrading from a non-supported version. For more details on the release process read [release cycle and cadence](https://github.com/dapr/community/blob/master/release-process.md)

Patch support is for supported versions (current and previous).

## Build variations

The Dapr's sidecar image is published to both [GitHub Container Registry](https://github.com/dapr/dapr/pkgs/container/daprd) and [Docker Registry](https://hub.docker.com/r/daprio/daprd/tags). The default image contains all components. From version 1.11, Dapr also offers a variation of the sidecar image, containing only stable components.

* Default sidecar images: `daprio/daprd:<version>` or `ghcr.io/dapr/daprd:<version>` (for example `ghcr.io/dapr/daprd:1.11.1`)
* Sidecar images for stable components: `daprio/daprd:<version>-stablecomponents` or `ghcr.io/dapr/daprd:<version>-stablecomponents` (for example `ghcr.io/dapr/daprd:1.11.1-stablecomponents`)

On Kubernetes, the sidecar image can be overwritten for the application Deployment resource with the `dapr.io/sidecar-image` annotation. See more about [Dapr's arguments and annotations]({{% ref "arguments-annotations-overview.md" %}}). The default 'daprio/daprd:latest' image is used if not specified.

The `latest` tag always points at the highest `MAJOR.MINOR.PATCH` version released so far, not simply the most recently published one. A patch release on an older, still-supported minor version (for example 1.17.x after 1.19.0 has shipped) does not move the `latest` tag.

Learn more about [Dapr components' certification lifecycle]({{% ref "certification-lifecycle.md" %}}).

## Supported versions

The table below shows the versions of Dapr releases that have been tested together and form a "packaged" release. Any other combinations of releases are not supported.

| Release date | Runtime     | CLI  | SDKs  | Dashboard  | Status | Release notes |
|--------------------|:--------:|:--------|---------|---------|---------|------------|
| Dec 2nd 2026 | 1.19.3</br> | 1.19.1 | Java 1.19.1 </br>Go 1.16.0 </br>PHP 1.2.0 </br>Python 1.19.0 </br>.NET 1.19.1 </br>JS 3.19.0 </br>Rust 0.20.0 | - | Supported (current) | [v1.19.3 release notes](https://github.com/dapr/dapr/releases/tag/v1.19.3)   |
| Nov 19th 2026 | 1.19.2</br> | 1.19.1 | Java 1.19.1 </br>Go 1.16.0 </br>PHP 1.2.0 </br>Python 1.19.0 </br>.NET 1.19.1 </br>JS 3.19.0 </br>Rust 0.20.0 | - | Supported | [v1.19.2 release notes](https://github.com/dapr/dapr/releases/tag/v1.19.2)   |
| Oct 30th 2026 | 1.19.1</br> | 1.19.1 | Java 1.19.0 </br>Go 1.16.0 </br>PHP 1.2.0 </br>Python 1.19.0 </br>.NET 1.19.0 </br>JS 3.19.0 </br>Rust 0.20.0 | - | Supported | [v1.19.1 release notes](https://github.com/dapr/dapr/releases/tag/v1.19.1)   |
| Oct 22nd 2026 | 1.19.0</br> | 1.19.0 | Java 1.19.0 </br>Go 1.16.0 </br>PHP 1.2.0 </br>Python 1.19.0 </br>.NET 1.19.0 </br>JS 3.19.0 </br>Rust 0.20.0 | - | Supported | [v1.19.0 release notes](https://github.com/dapr/dapr/releases/tag/v1.19.0)   |
| Dec 2nd 2026 | 1.18.12</br> | 1.18.3 | Java 1.18.2 </br>Go 1.15.0 </br>PHP 1.2.0 </br>Python 1.18.3 </br>.NET 1.18.10 </br>JS 3.18.0 </br>Rust 0.19.0 | - | Supported | [v1.18.12 release notes](https://github.com/dapr/dapr/releases/tag/v1.18.12)   |
| Nov 19th 2026 | 1.18.11</br> | 1.18.3 | Java 1.18.2 </br>Go 1.15.0 </br>PHP 1.2.0 </br>Python 1.18.3 </br>.NET 1.18.10 </br>JS 3.18.0 </br>Rust 0.19.0 | - | Supported | [v1.18.11 release notes](https://github.com/dapr/dapr/releases/tag/v1.18.11)   |
| Oct 30th 2026 | 1.18.10</br> | 1.18.3 | Java 1.18.2 </br>Go 1.15.0 </br>PHP 1.2.0 </br>Python 1.18.3 </br>.NET 1.18.10 </br>JS 3.18.0 </br>Rust 0.19.0 | - | Supported | [v1.18.10 release notes](https://github.com/dapr/dapr/releases/tag/v1.18.10)   |
| Oct 21st 2026 | 1.18.9</br> | 1.18.2 | Java 1.18.1 </br>Go 1.15.0 </br>PHP 1.2.0 </br>Python 1.18.3 </br>.NET 1.18.10 </br>JS 3.18.0 </br>Rust 0.19.0 | - | Supported | [v1.18.9 release notes](https://github.com/dapr/dapr/releases/tag/v1.18.9)   |
| Oct 21st 2026 | 1.18.8</br> | 1.18.2 | Java 1.18.1 </br>Go 1.15.0 </br>PHP 1.2.0 </br>Python 1.18.3 </br>.NET 1.18.10 </br>JS 3.18.0 </br>Rust 0.19.0 | - | Supported | [v1.18.8 release notes](https://github.com/dapr/dapr/releases/tag/v1.18.8)   |
| Oct 9th 2026 | 1.18.7</br> | 1.18.2 | Java 1.18.1 </br>Go 1.15.0 </br>PHP 1.2.0 </br>Python 1.18.3 </br>.NET 1.18.10 </br>JS 3.18.0 </br>Rust 0.19.0 | - | Supported | [v1.18.7 release notes](https://github.com/dapr/dapr/releases/tag/v1.18.7)   |
| Oct 9th 2026 | 1.18.6</br> | 1.18.2 | Java 1.18.1 </br>Go 1.15.0 </br>PHP 1.2.0 </br>Python 1.18.3 </br>.NET 1.18.10 </br>JS 3.18.0 </br>Rust 0.19.0 | - | Supported | [v1.18.6 release notes](https://github.com/dapr/dapr/releases/tag/v1.18.6)   |
| Oct 8th 2026 | 1.18.5</br> | 1.18.2 | Java 1.18.1 </br>Go 1.15.0 </br>PHP 1.2.0 </br>Python 1.18.3 </br>.NET 1.18.10 </br>JS 3.18.0 </br>Rust 0.19.0 | - | Supported | [v1.18.5 release notes](https://github.com/dapr/dapr/releases/tag/v1.18.5)   |
| Sep 9th 2026 | 1.18.4</br> | 1.18.2 | Java 1.18.1 </br>Go 1.15.0 </br>PHP 1.2.0 </br>Python 1.18.3 </br>.NET 1.18.5 </br>JS 3.18.0 </br>Rust 0.19.0 | - | Supported | [v1.18.4 release notes](https://github.com/dapr/dapr/releases/tag/v1.18.4)   |
| Aug 14th 2026 | 1.18.3</br> | 1.18.1 | Java 1.18.1 </br>Go 1.15.0 </br>PHP 1.2.0 </br>Python 1.18.3 </br>.NET 1.18.5 </br>JS 3.18.0 </br>Rust 0.19.0 | - | Supported | [v1.18.3 release notes](https://github.com/dapr/dapr/releases/tag/v1.18.3)   |
| Jul 21st 2026 | 1.18.2</br> | 1.18.0 | Java 1.18.1 </br>Go 1.15.0 </br>PHP 1.2.0 </br>Python 1.18.3 </br>.NET 1.18.4 </br>JS 3.18.0 </br>Rust 0.19.0 | - | Supported | [v1.18.2 release notes](https://github.com/dapr/dapr/releases/tag/v1.18.2)   |
| Jun 16th 2026 | 1.18.1</br> | 1.18.0 | Java 1.18.0 </br>Go 1.15.0 </br>PHP 1.2.0 </br>Python 1.18.0 </br>.NET 1.18.4 </br>JS 3.18.0 </br>Rust 0.17.0 | - | Supported | [v1.18.1 release notes](https://github.com/dapr/dapr/releases/tag/v1.18.1)   |
| Jun 10th 2026 | 1.18.0</br> | 1.18.0 | Java 1.18.0 </br>Go 1.15.0 </br>PHP 1.2.0 </br>Python 1.18.0 </br>.NET 1.18.1 </br>JS 3.18.0 </br>Rust 0.17.0 | - | Supported | [v1.18.0 release notes](https://github.com/dapr/dapr/releases/tag/v1.18.0)   |
| Dec 2nd 2026 | 1.17.21</br> | 1.17.1 | Java 1.17.6 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.5 </br>.NET 1.17.9 </br>JS 3.17.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.21 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.21)   |
| Nov 18th 2026 | 1.17.20</br> | 1.17.1 | Java 1.17.6 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.5 </br>.NET 1.17.9 </br>JS 3.17.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.20 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.20)   |
| Oct 30th 2026 | 1.17.19</br> | 1.17.1 | Java 1.17.6 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.5 </br>.NET 1.17.9 </br>JS 3.17.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.19 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.19)   |
| Oct 21st 2026 | 1.17.18</br> | 1.17.1 | Java 1.17.5 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.5 </br>.NET 1.17.9 </br>JS 3.17.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.18 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.18)   |
| Oct 21st 2026 | 1.17.17</br> | 1.17.1 | Java 1.17.5 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.5 </br>.NET 1.17.9 </br>JS 3.17.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.17 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.17)   |
| Oct 9th 2026 | 1.17.16</br> | 1.17.1 | Java 1.17.5 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.5 </br>.NET 1.17.9 </br>JS 3.17.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.16 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.16)   |
| Oct 8th 2026 | 1.17.15</br> | 1.17.1 | Java 1.17.5 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.5 </br>.NET 1.17.9 </br>JS 3.17.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.15 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.15)   |
| Sep 10th 2026 | 1.17.14</br> | 1.17.1 | Java 1.17.5 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.5 </br>.NET 1.17.9 </br>JS 3.17.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.14 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.14)   |
| Aug 14th 2026 | 1.17.13</br> | 1.17.1 | Java 1.17.5 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.5 </br>.NET 1.17.9 </br>JS 3.17.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.13 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.13)   |
| Aug 6th 2026 | 1.17.12</br> | 1.17.1 | Java 1.17.5 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.5 </br>.NET 1.17.9 </br>JS 3.17.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.12 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.12)   |
| Jul 17th 2026 | 1.17.11</br> | 1.17.1 | Java 1.17.4 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.5 </br>.NET 1.17.9 </br>JS 3.17.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.11 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.11)   |
| Jun 15th 2026 | 1.17.10</br> | 1.17.1 | Java 1.17.3 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.5 </br>.NET 1.17.9 </br>JS 3.17.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.10 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.10)   |
| Jun 1st 2026 | 1.17.9</br> | 1.17.1 | Java 1.17.2 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.4 </br>.NET 1.17.9 </br>JS 3.17.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.9 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.9)   |
| May 28th 2026 | 1.17.8</br> | 1.17.1 | Java 1.17.2 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.4 </br>.NET 1.17.9 </br>JS 3.17.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.8 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.8)   |
| May 15th 2026 | 1.17.7</br> | 1.17.1 | Java 1.17.2 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.4 </br>.NET 1.17.8 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.7 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.7)   |
| Apr 28th 2026 | 1.17.6</br> | 1.17.1 | Java 1.17.2 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.4 </br>.NET 1.17.8 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.6 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.6)   |
| Apr 16th 2026 | 1.17.5</br> | 1.17.1 | Java 1.17.2 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.4 </br>.NET 1.17.8 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.5 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.5)   |
| Apr 10th 2026 | 1.17.4</br> | 1.17.1 | Java 1.17.0 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.0 </br>.NET 1.17.5 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.4 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.4)   |
| Mar 26th 2026 | 1.17.3</br> | 1.17.1 | Java 1.17.0 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.0 </br>.NET 1.17.5 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.3 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.3)   |
| Mar 19th 2026 | 1.17.2</br> | 1.17.0 | Java 1.17.0 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.0 </br>.NET 1.17.5 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.2 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.2)   |
| Mar 9th 2026 | 1.17.1</br> | 1.17.0 | Java 1.17.0 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.0 </br>.NET 1.17.3 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.1 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.1)   |
| Feb 27th 2026 | 1.17.0</br> | 1.17.0 | Java 1.17.0 </br>Go 1.14.2 </br>PHP 1.2.0 </br>Python 1.17.0 </br>.NET 1.17.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Supported | [v1.17.0 release notes](https://github.com/dapr/dapr/releases/tag/v1.17.0)   |
| Oct 21st 2026 | 1.16.21</br> | 1.16.5 | Java 1.16.2 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.3 </br>.NET 1.16.1 </br>JS 3.6.1 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.21 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.21)   |
| Sep 10th 2026 | 1.16.20</br> | 1.16.5 | Java 1.16.2 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.3 </br>.NET 1.16.1 </br>JS 3.6.1 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.20 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.20)   |
| Aug 15th 2026 | 1.16.19</br> | 1.16.5 | Java 1.16.2 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.3 </br>.NET 1.16.1 </br>JS 3.6.1 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.19 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.19)   |
| Aug 6th 2026 | 1.16.18</br> | 1.16.5 | Java 1.16.2 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.3 </br>.NET 1.16.1 </br>JS 3.6.1 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.18 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.18)   |
| Jul 10th 2026 | 1.16.17</br> | 1.16.5 | Java 1.16.2 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.3 </br>.NET 1.16.1 </br>JS 3.6.1 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.17 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.17)   |
| Jun 15th 2026 | 1.16.16</br> | 1.16.5 | Java 1.16.2 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.3 </br>.NET 1.16.1 </br>JS 3.6.1 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.16 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.16)   |
| Jun 11th 2026 | 1.16.15</br> | 1.16.5 | Java 1.16.2 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.3 </br>.NET 1.16.1 </br>JS 3.6.1 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.15 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.15)   |
| Apr 16th 2026 | 1.16.14</br> | 1.16.5 | Java 1.16.2 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.14 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.14)   |
| Apr 15th 2026 | 1.16.13</br> | 1.16.5 | Java 1.16.0 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.13 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.13)   |
| Mar 30th 2026 | 1.16.12</br> | 1.16.5 | Java 1.16.0 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.12 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.12)   |
| Mar 26th 2026 | 1.16.11</br> | 1.16.5 | Java 1.16.0 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.11 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.11)   |
| Mar 6th 2026 | 1.16.10</br> | 1.16.5 | Java 1.16.0 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.10 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.10)   |
| Feb 12th 2026 | 1.16.9</br> | 1.16.5 | Java 1.16.0 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.9 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.9)   |
| Jan 26th 2026 | 1.16.8</br> | 1.16.5 | Java 1.16.0 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.8 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.8)   |
| Jan 20th 2026 | 1.16.7</br> | 1.16.5 | Java 1.16.0 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.7 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.7)   |
| Jan 9th 2026 | 1.16.6</br> | 1.16.5 | Java 1.16.0 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.6 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.6)   |
| Dec 19th 2025 | 1.16.5</br> | 1.16.5 | Java 1.16.0 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.5 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.5)   |
| Dec 8th 2025 | 1.16.4</br> | 1.16.5 | Java 1.16.0 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.4 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.4)   |
| Nov 21st 2025| 1.16.3</br> | 1.16.4 | Java 1.16.0 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.3 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.3)   |
| Oct 30th 2025 | 1.16.2</br>  | 1.16.3 | Java 1.16.0 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.2 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.2) |
| Oct 6th 2025 | 1.16.1</br>  | 1.16.1 | Java 1.16.0 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.1 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.1) |
| Sep 16th 2025 | 1.16.0</br>  | 1.16.0 | Java 1.16.0 </br>Go 1.13.0 </br>PHP 1.2.0 </br>Python 1.16.0 </br>.NET 1.16.0 </br>JS 3.6.0 </br>Rust 0.17.0 | 0.15.0 | Unsupported | [v1.16.0 release notes](https://github.com/dapr/dapr/releases/tag/v1.16.0) |
| Apr 16th 2026 | 1.15.14</br>  | 1.15.0 | Java 1.15.2 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.4 </br>JS 3.5.2 </br>Rust 0.16.1 | 0.15.0 | Unsupported | [v1.15.14 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.14) |
| Oct 30th 2025 | 1.15.13</br>  | 1.15.0 | Java 1.14.2, 1.15.0 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.4 </br>JS 3.5.2 </br>Rust 0.16.1 | 0.15.0 | Unsupported | [v1.15.13 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.13) |
| Sep 17th 2025 | 1.15.12</br>  | 1.15.0 | Java 1.14.2, 1.15.0 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.4 </br>JS 3.5.2 </br>Rust 0.16.1 | 0.15.0 | Unsupported | [v1.15.12 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.12) |
| Aug 28th 2025 | 1.15.11</br>  | 1.15.0 | Java 1.14.2, 1.15.0 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.4 </br>JS 3.5.2 </br>Rust 0.16.1 | 0.15.0 | Unsupported | [v1.15.11 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.11) |
| Aug 21st 2025 | 1.15.10</br>  | 1.15.0 | Java 1.14.2, 1.15.0 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.4 </br>JS 3.5.2 </br>Rust 0.16.1 | 0.15.0 | Unsupported | [v1.15.10 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.10) |
| Jul 31st 2025 | 1.15.9</br>  | 1.15.0 | Java 1.14.2, 1.15.0 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.4 </br>JS 3.5.2 </br>Rust 0.16.1 | 0.15.0 | Unsupported | [v1.15.9 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.9) |
| Jul 18th 2025 | 1.15.8</br>  | 1.15.0 | Java 1.14.2, 1.15.0 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.4 </br>JS 3.5.2 </br>Rust 0.16.1 | 0.15.0 | Unsupported | [v1.15.8 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.8) |
| Jul 16th 2025 | 1.15.7</br>  | 1.15.0 | Java 1.14.1, 1.15.0 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.4 </br>JS 3.5.2 </br>Rust 0.16.1 | 0.15.0 | Unsupported | [v1.15.7 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.7) |
| Jun 30th 2025 | 1.15.6</br>  | 1.15.0 | Java 1.14.1, 1.15.0 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.4 </br>JS 3.5.2 </br>Rust 0.16.1 | 0.15.0 | Unsupported | [v1.15.6 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.6) |
| May 16th 2025 | 1.15.5</br>  | 1.15.0 | Java 1.14.1, 1.15.0 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.4 </br>JS 3.5.2 </br>Rust 0.16.1 | 0.15.0 | Unsupported | [v1.15.5 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.5) |
| Apr 4th 2025 | 1.15.4</br>  | 1.15.0 | Java 1.14.0, 1.15.0 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.4 </br>JS 3.5.2 </br>Rust 0.16.1 | 0.15.0 | Unsupported | [v1.15.4 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.4) |
| Mar 5th 2025 | 1.15.3</br>  | 1.15.0 | Java 1.14.0, 1.15.0 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.4 </br>JS 3.5.2 </br>Rust 0.16.1 | 0.15.0 | Unsupported | [v1.15.3 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.3) |
| Mar 3rd 2025 | 1.15.2</br>  | 1.15.0 | Java 1.14.0, 1.15.0 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.0 </br>JS 3.5.0 </br>Rust 0.16 | 0.15.0 | Unsupported | [v1.15.2 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.2) |
| Feb 28th 2025 | 1.15.1</br>  | 1.15.0 | Java 1.14.0, 1.15.0 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.0 </br>JS 3.5.0 </br>Rust 0.16 | 0.15.0 | Unsupported | [v1.15.1 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.1) |
| Feb 27th 2025 | 1.15.0</br>  | 1.15.0 | Java 1.14.0, 1.15.0 </br>Go 1.12.0 </br>PHP 1.2.0 </br>Python 1.15.0 </br>.NET 1.15.0 </br>JS 3.5.0 </br>Rust 0.16 | 0.15.0 | Unsupported | [v1.15.0 release notes](https://github.com/dapr/dapr/releases/tag/v1.15.0) |
| September 16th 2024 | 1.14.4</br>  | 1.14.1 | Java 1.12.0 </br>Go 1.11.0 </br>PHP 1.2.0 </br>Python 1.14.0 </br>.NET 1.14.0 </br>JS 3.3.1 | 0.15.0 | Unsupported | [v1.14.4 release notes](https://github.com/dapr/dapr/releases/tag/v1.14.4) |
| September 13th 2024 | 1.14.3</br>  | 1.14.1 | Java 1.12.0 </br>Go 1.11.0 </br>PHP 1.2.0 </br>Python 1.14.0 </br>.NET 1.14.0 </br>JS 3.3.1 | 0.15.0 | ⚠️ Recalled | [v1.14.3 release notes](https://github.com/dapr/dapr/releases/tag/v1.14.3) |
| September 6th 2024 | 1.14.2</br>  | 1.14.1 | Java 1.12.0 </br>Go 1.11.0 </br>PHP 1.2.0 </br>Python 1.14.0 </br>.NET 1.14.0 </br>JS 3.3.1 | 0.15.0 | Unsupported | [v1.14.2 release notes](https://github.com/dapr/dapr/releases/tag/v1.14.2) |
| August 14th 2024 | 1.14.1</br>  | 1.14.1 | Java 1.12.0 </br>Go 1.11.0 </br>PHP 1.2.0 </br>Python 1.14.0 </br>.NET 1.14.0 </br>JS 3.3.1 | 0.15.0 | Unsupported | [v1.14.1 release notes](https://github.com/dapr/dapr/releases/tag/v1.14.1) |
| August 14th 2024 | 1.14.0</br>  | 1.14.0 | Java 1.12.0 </br>Go 1.11.0 </br>PHP 1.2.0 </br>Python 1.14.0 </br>.NET 1.14.0 </br>JS 3.3.1 | 0.15.0 | Unsupported | [v1.14.0 release notes](https://github.com/dapr/dapr/releases/tag/v1.14.0) |
| May 29th 2024 | 1.13.4</br>  | 1.13.0 | Java 1.11.0 </br>Go 1.10.0 </br>PHP 1.2.0 </br>Python 1.13.0 </br>.NET 1.13.0 </br>JS 3.3.0 | 0.14.0 | Unsupported  | [v1.13.4 release notes](https://github.com/dapr/dapr/releases/tag/v1.13.4) |
| May 21st 2024 | 1.13.3</br>  | 1.13.0 | Java 1.11.0 </br>Go 1.10.0 </br>PHP 1.2.0 </br>Python 1.13.0 </br>.NET 1.13.0 </br>JS 3.3.0 | 0.14.0 | Unsupported | [v1.13.3 release notes](https://github.com/dapr/dapr/releases/tag/v1.13.3) |
| April 3rd 2024 | 1.13.2</br>  | 1.13.0 | Java 1.11.0 </br>Go 1.10.0 </br>PHP 1.2.0 </br>Python 1.13.0 </br>.NET 1.13.0 </br>JS 3.3.0 | 0.14.0 | Unsupported | [v1.13.2 release notes](https://github.com/dapr/dapr/releases/tag/v1.13.2) |
| March 26th 2024 | 1.13.1</br>  | 1.13.0 | Java 1.11.0 </br>Go 1.10.0 </br>PHP 1.2.0 </br>Python 1.13.0 </br>.NET 1.13.0 </br>JS 3.3.0 | 0.14.0 | Unsupported | [v1.13.1 release notes](https://github.com/dapr/dapr/releases/tag/v1.13.1) |
| March 6th 2024 | 1.13.0</br>  | 1.13.0 | Java 1.11.0 </br>Go 1.10.0 </br>PHP 1.2.0 </br>Python 1.13.0 </br>.NET 1.13.0 </br>JS 3.3.0 | 0.14.0 | Unsupported | [v1.13.0 release notes](https://github.com/dapr/dapr/releases/tag/v1.13.0) |
| January 17th 2024 | 1.12.4</br>  | 1.12.0 | Java 1.10.0 </br>Go 1.9.1 </br>PHP 1.2.0 </br>Python 1.12.0 </br>.NET 1.12.0 </br>JS 3.2.0 | 0.14.0 | Unsupported | [v1.12.4 release notes](https://github.com/dapr/dapr/releases/tag/v1.12.4) |
| January 2nd 2024 | 1.12.3</br>  | 1.12.0 | Java 1.10.0 </br>Go 1.9.1 </br>PHP 1.2.0 </br>Python 1.12.0 </br>.NET 1.12.0 </br>JS 3.2.0 | 0.14.0 | Unsupported | [v1.12.3 release notes](https://github.com/dapr/dapr/releases/tag/v1.12.3) |
| November 18th 2023 | 1.12.2</br>  | 1.12.0 | Java 1.10.0 </br>Go 1.9.1 </br>PHP 1.2.0 </br>Python 1.12.0 </br>.NET 1.12.0 </br>JS 3.2.0 | 0.14.0 | Unsupported | [v1.12.2 release notes](https://github.com/dapr/dapr/releases/tag/v1.12.2) |
| November 16th 2023 | 1.12.1</br>  | 1.12.0 | Java 1.10.0 </br>Go 1.9.1 </br>PHP 1.2.0 </br>Python 1.12.0 </br>.NET 1.12.0 </br>JS 3.2.0 | 0.14.0 | Unsupported | [v1.12.1 release notes](https://github.com/dapr/dapr/releases/tag/v1.12.1) |
| October 11th 2023 | 1.12.0</br>  | 1.12.0 | Java 1.10.0 </br>Go 1.9.0 </br>PHP 1.1.0 </br>Python 1.11.0 </br>.NET 1.12.0 </br>JS 3.1.2 | 0.14.0 | Unsupported | [v1.12.0 release notes](https://github.com/dapr/dapr/releases/tag/v1.12.0) |
| November 18th 2023 | 1.11.6</br>  | 1.11.0 | Java 1.9.0 </br>Go 1.8.0 </br>PHP 1.1.0 </br>Python 1.10.0 </br>.NET 1.11.0 </br>JS 3.1.0 | 0.13.0 | Unsupported | [v1.11.6 release notes](https://github.com/dapr/dapr/releases/tag/v1.11.6) |
| November 3rd 2023 | 1.11.5</br>  | 1.11.0 | Java 1.9.0 </br>Go 1.8.0 </br>PHP 1.1.0 </br>Python 1.10.0 </br>.NET 1.11.0 </br>JS 3.1.0 | 0.13.0 | Unsupported | [v1.11.5 release notes](https://github.com/dapr/dapr/releases/tag/v1.11.5) |
| October 5th 2023 | 1.11.4</br>  | 1.11.0 | Java 1.9.0 </br>Go 1.8.0 </br>PHP 1.1.0 </br>Python 1.10.0 </br>.NET 1.11.0 </br>JS 3.1.0 | 0.13.0 | Unsupported | [v1.11.4 release notes](https://github.com/dapr/dapr/releases/tag/v1.11.4) |
| August 31st 2023 | 1.11.3</br>  | 1.11.0 | Java 1.9.0 </br>Go 1.8.0 </br>PHP 1.1.0 </br>Python 1.10.0 </br>.NET 1.11.0 </br>JS 3.1.0 | 0.13.0 | Unsupported | [v1.11.3 release notes](https://github.com/dapr/dapr/releases/tag/v1.11.3) |
| July 20th 2023 | 1.11.2</br>  | 1.11.0 | Java 1.9.0 </br>Go 1.8.0 </br>PHP 1.1.0 </br>Python 1.10.0 </br>.NET 1.11.0 </br>JS 3.1.0 | 0.13.0 | Unsupported | [v1.11.2 release notes](https://github.com/dapr/dapr/releases/tag/v1.11.2) |
| June 22nd 2023 | 1.11.1</br>  | 1.11.0 | Java 1.9.0 </br>Go 1.8.0 </br>PHP 1.1.0 </br>Python 1.10.0 </br>.NET 1.11.0 </br>JS 3.1.0 | 0.13.0 | Unsupported | [v1.11.1 release notes](https://github.com/dapr/dapr/releases/tag/v1.11.1) |
| June 12th 2023 | 1.11.0</br>  | 1.11.0 | Java 1.9.0 </br>Go 1.8.0 </br>PHP 1.1.0 </br>Python 1.10.0 </br>.NET 1.11.0 </br>JS 3.1.0 | 0.13.0 | Unsupported | [v1.11.0 release notes](https://github.com/dapr/dapr/releases/tag/v1.11.0) |
| November 18th 2023 | 1.10.10</br>  | 1.10.0 | Java 1.8.0 </br>Go 1.7.0 </br>PHP 1.1.0 </br>Python 1.9.0 </br>.NET 1.10.0 </br>JS 3.0.0 | 0.11.0 | Unsupported |  |
| July 20th 2023 | 1.10.9</br>  | 1.10.0 | Java 1.8.0 </br>Go 1.7.0 </br>PHP 1.1.0 </br>Python 1.9.0 </br>.NET 1.10.0 </br>JS 3.0.0 | 0.11.0 | Unsupported |  |
| June 22nd 2023 | 1.10.8</br>  | 1.10.0 | Java 1.8.0 </br>Go 1.7.0 </br>PHP 1.1.0 </br>Python 1.9.0 </br>.NET 1.10.0 </br>JS 3.0.0 | 0.11.0 | Unsupported |  |
| May 15th 2023 | 1.10.7</br>  | 1.10.0 | Java 1.8.0 </br>Go 1.7.0 </br>PHP 1.1.0 </br>Python 1.9.0 </br>.NET 1.10.0 </br>JS 3.0.0 | 0.11.0 | Unsupported |  |
| May 12th 2023 | 1.10.6</br>  | 1.10.0 | Java 1.8.0 </br>Go 1.7.0 </br>PHP 1.1.0 </br>Python 1.9.0 </br>.NET 1.10.0 </br>JS 3.0.0 | 0.11.0 | Unsupported |  |
| April 13 2023 |1.10.5</br>  | 1.10.0 | Java 1.8.0 </br>Go 1.6.0 </br>PHP 1.1.0 </br>Python 1.9.0 </br>.NET 1.10.0 </br>JS 3.0.0 | 0.11.0 | Unsupported  |  |
| March 16 2023 | 1.10.4</br>  | 1.10.0 | Java 1.8.0 </br>Go 1.6.0 </br>PHP 1.1.0 </br>Python 1.9.0 </br>.NET 1.10.0 </br>JS 2.5.0 | 0.11.0 | Unsupported |  |
| March 14 2023 | 1.10.3</br>  | 1.10.0 | Java 1.8.0 </br>Go 1.6.0 </br>PHP 1.1.0 </br>Python 1.9.0 </br>.NET 1.10.0 </br>JS 2.5.0 | 0.11.0 | Unsupported |  |
| February 24 2023 | 1.10.2</br>  | 1.10.0 | Java 1.8.0 </br>Go 1.6.0 </br>PHP 1.1.0 </br>Python 1.9.0 </br>.NET 1.10.0 </br>JS 2.5.0 | 0.11.0 | Unsupported |  |
| February 20 2023 | 1.10.1</br>  | 1.10.0 | Java 1.8.0 </br>Go 1.6.0 </br>PHP 1.1.0 </br>Python 1.9.0 </br>.NET 1.10.0 </br>JS 2.5.0 | 0.11.0 | Unsupported |  |
| February 14 2023 | 1.10.0</br>  | 1.10.0 | Java 1.8.0 </br>Go 1.6.0 </br>PHP 1.1.0 </br>Python 1.9.0 </br>.NET 1.10.0 </br>JS 2.5.0 | 0.11.0 | Unsupported |  |
| December 2nd 2022 | 1.9.5</br>  | 1.9.1 | Java 1.7.0 </br>Go 1.6.0 </br>PHP 1.1.0 </br>Python 1.8.3 </br>.NET 1.9.0 </br>JS 2.4.2 | 0.11.0 | Unsupported |  |
| November 17th 2022 | 1.9.4</br>  | 1.9.1 | Java 1.7.0 </br>Go 1.6.0 </br>PHP 1.1.0 </br>Python 1.8.3 </br>.NET 1.9.0 </br>JS 2.4.2 | 0.11.0 | Unsupported |  |
| November 4th 2022 | 1.9.3</br>  | 1.9.1 | Java 1.7.0 </br>Go 1.6.0 </br>PHP 1.1.0 </br>Python 1.8.3 </br>.NET 1.9.0 </br>JS 2.4.2 | 0.11.0 | Unsupported |  |
| November 1st 2022 | 1.9.2</br>  | 1.9.1 | Java 1.7.0 </br>Go 1.6.0 </br>PHP 1.1.0 </br>Python 1.8.1 </br>.NET 1.9.0 </br>JS 2.4.2 | 0.11.0 | Unsupported |  |
| October 26th 2022 | 1.9.1</br>  | 1.9.1 | Java 1.7.0 </br>Go 1.6.0 </br>PHP 1.1.0 </br>Python 1.8.1 </br>.NET 1.9.0 </br>JS 2.4.2 | 0.11.0 | Unsupported |  |
| October 13th 2022 | 1.9.0</br>  | 1.9.1 | Java 1.7.0 </br>Go 1.6.0 </br>PHP 1.1.0 </br>Python 1.8.3 </br>.NET 1.9.0 </br>JS 2.4.2 | 0.11.0 | Unsupported |  |
| October 26th 2022 | 1.8.6</br>  | 1.8.1 | Java 1.6.0 </br>Go 1.5.0 </br>PHP 1.1.0 </br>Python 1.7.0 </br>.NET 1.8.0 </br>JS 2.3.0 | 0.11.0 | Unsupported |  |
| October 13th 2022 | 1.8.5</br>  | 1.8.1 | Java 1.6.0 </br>Go 1.5.0 </br>PHP 1.1.0 </br>Python 1.7.0 </br>.NET 1.8.0 </br>JS 2.3.0 | 0.11.0 | Unsupported |  |
| August 10th 2022 | 1.8.4</br>  | 1.8.1 | Java 1.6.0 </br>Go 1.5.0 </br>PHP 1.1.0 </br>Python 1.7.0 </br>.NET 1.8.0 </br>JS 2.3.0 | 0.11.0 | Unsupported |  |
| July 29th 2022 | 1.8.3</br>  | 1.8.0 | Java 1.6.0 </br>Go 1.5.0 </br>PHP 1.1.0 </br>Python 1.7.0 </br>.NET 1.8.0 </br>JS 2.3.0 | 0.11.0 | Unsupported |  |
| July 21st 2022 | 1.8.2</br>  | 1.8.0 | Java 1.6.0 </br>Go 1.5.0 </br>PHP 1.1.0 </br>Python 1.7.0 </br>.NET 1.8.0 </br>JS 2.3.0 | 0.11.0 | Unsupported |  |
| July 20th 2022 | 1.8.1</br>  | 1.8.0 | Java 1.6.0 </br>Go 1.5.0 </br>PHP 1.1.0 </br>Python 1.7.0 </br>.NET 1.8.0 </br>JS 2.3.0 | 0.11.0 | Unsupported |  |
| July 7th 2022 | 1.8.0</br>   | 1.8.0 | Java 1.6.0 </br>Go 1.5.0 </br>PHP 1.1.0 </br>Python 1.7.0 </br>.NET 1.8.0 </br>JS 2.3.0 | 0.11.0 | Unsupported |  |
| October 26th 2022 | 1.7.5</br>   | 1.7.0 | Java 1.5.0 </br>Go 1.4.0 </br>PHP 1.1.0 </br>Python 1.6.0 </br>.NET 1.7.0 </br>JS 2.2.1 | 0.10.0 | Unsupported |  |
| May 31st 2022 | 1.7.4</br>   | 1.7.0 | Java 1.5.0 </br>Go 1.4.0 </br>PHP 1.1.0 </br>Python 1.6.0 </br>.NET 1.7.0 </br>JS 2.2.1 | 0.10.0 | Unsupported |  |
| May 17th 2022 | 1.7.3</br>   | 1.7.0 | Java 1.5.0 </br>Go 1.4.0 </br>PHP 1.1.0 </br>Python 1.6.0 </br>.NET 1.7.0 </br>JS 2.2.1 | 0.10.0 | Unsupported |  |
| Apr 22th 2022 | 1.7.2</br>   | 1.7.0 | Java 1.5.0 </br>Go 1.4.0 </br>PHP 1.1.0 </br>Python 1.6.0 </br>.NET 1.7.0 </br>JS 2.1.0 | 0.10.0 | Unsupported |  |
| Apr 20th 2022 | 1.7.1</br>   | 1.7.0 | Java 1.5.0 </br>Go 1.4.0 </br>PHP 1.1.0 </br>Python 1.6.0 </br>.NET 1.7.0 </br>JS 2.1.0 | 0.10.0 | Unsupported |  |
| Apr 7th 2022 | 1.7.0</br>   | 1.7.0 | Java 1.5.0 </br>Go 1.4.0 </br>PHP 1.1.0 </br>Python 1.6.0 </br>.NET 1.7.0 </br>JS 2.1.0 | 0.10.0 | Unsupported |  |
| Apr 20th 2022 | 1.6.2</br>   | 1.6.0 | Java 1.4.0 </br>Go 1.3.1 </br>PHP 1.1.0 </br>Python 1.5.0 </br>.NET 1.6.0 </br>JS 2.0.0 | 0.9.0 | Unsupported |  |
| Mar 25th 2022 | 1.6.1</br>   | 1.6.0 | Java 1.4.0 </br>Go 1.3.1 </br>PHP 1.1.0 </br>Python 1.5.0 </br>.NET 1.6.0 </br>JS 2.0.0 | 0.9.0 | Unsupported |  |
| Jan 25th 2022 | 1.6.0</br>   | 1.6.0 | Java 1.4.0 </br>Go 1.3.1 </br>PHP 1.1.0 </br>Python 1.5.0 </br>.NET 1.6.0 </br>JS 2.0.0 | 0.9.0 | Unsupported |  |

## SDK compatibility
The SDKs and runtime are committed to non-breaking changes other than those required for security issues.  All breaking changes are announced if required in the release notes. 

**SDK and runtime forward compatibility**  
Newer Dapr SDKs support the latest version of Dapr runtime and two previous versions (N-2). 

**SDK and runtime backward compatibility**  
For a new Dapr runtime, the current SDK version and two previous versions (N-2) are supported. 

## Upgrade paths

After the 1.0 release of the runtime there may be situations where it is necessary to explicitly upgrade through an additional release to reach the desired target. For example, an upgrade from v1.0 to v1.2 may need to pass through v1.1.

{{% alert title="Note" color="primary" %}}
Dapr only has a seamless guarantee when upgrading patch versions in a single minor version, or upgrading from one minor version to the next. For example, upgrading from `v1.6.0` to `v1.6.4` or `v1.6.4` to `v1.7.0` is guaranteed tested. Upgrading more than one minor version at a time is untested and treated as best effort.
{{% /alert %}}

The table below shows the tested upgrade paths for the Dapr runtime. Any other combinations of upgrades have not been tested.

General guidance on upgrading can be found for [self hosted mode]({{% ref self-hosted-upgrade %}}) and [Kubernetes]({{% ref kubernetes-upgrade %}}) deployments. It is best to review the target version release notes for specific guidance.

|  Current Runtime version | Must upgrade through  | Target Runtime version   |
|--------------------------|-----------------------|------------------------- |
| 1.5.0 to 1.5.2           |                   N/A |                    1.6.0 |
|                          |                 1.6.0 |                    1.6.2 |
|                          |                 1.6.2 |                    1.7.5 |
|                          |                 1.7.5 |                    1.8.6 |
|                          |                 1.8.6 |                    1.9.6 |
|                          |                 1.9.6 |                   1.10.7 |
| 1.6.0 to 1.6.2           |                   N/A |                    1.7.5 |
|                          |                 1.7.5 |                    1.8.6 |
|                          |                 1.8.6 |                    1.9.6 |
|                          |                 1.9.6 |                   1.10.7 |
| 1.7.0 to 1.7.5           |                   N/A |                    1.8.6 |
|                          |                 1.8.6 |                    1.9.6 |
|                          |                 1.9.6 |                   1.10.7 |
| 1.8.0 to 1.8.6           |                   N/A |                    1.9.6 |
| 1.9.0 to 1.9.6           |                   N/A |                   1.10.8 |
| 1.10.0 to 1.10.8         |                   N/A |                   1.11.4 |
| 1.11.0 to 1.11.4         |                   N/A |                   1.12.4 |
| 1.12.0 to 1.12.4         |                   N/A |                   1.13.5 |
| 1.13.0 to 1.13.5         |                   N/A |                   1.14.0 |
| 1.14.0 to 1.14.4         |                   N/A |                   1.14.4 |
| 1.15.0 to 1.15.12        |                   N/A |                   1.16.9 |
| 1.16.0 to 1.16.9         |                   N/A |                   1.17.2 |

## Upgrade on Hosting platforms

Dapr can support multiple hosting platforms for production. With the 1.0 release the two supported platforms are Kubernetes and physical machines. For Kubernetes upgrades see [Production guidelines on Kubernetes]({{% ref kubernetes-production.md %}})

### Supported versions of dependencies

Below is a list of software that the latest version of Dapr (v{{% dapr-latest-version long="true" %}}) has been tested against.

| Dependency            |   Supported Version                                                                                                              |
|-----------------------|----------------------------------------------------------------------------------------------------------------------------------|
| Kubernetes                                                |  Dapr support for Kubernetes is aligned with [Kubernetes Version Skew Policy](https://kubernetes.io/releases/version-skew-policy/) |
| [Open Telemetry collector (OTEL)](https://github.com/open-telemetry/opentelemetry-collector/releases)|                                                                                                                              v0.101.0|
| [Prometheus](https://prometheus.io/download/)             |                                                                                                                              v2.28 |

{{< dapr-support-pro variant="main" >}}

## Related links

- Read the [Versioning Policy]({{% ref support-versioning.md %}})
- Read the [Breaking Changes and Deprecation Policy]({{% ref breaking-changes-and-deprecations.md %}})
