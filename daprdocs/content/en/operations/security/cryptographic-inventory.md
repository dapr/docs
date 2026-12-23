---
type: docs
title: "Cryptographic inventory"
linkTitle: "Cryptographic inventory"
weight: 6000
description: "The cryptographic algorithms Dapr uses, their defaults, and where Dapr uses post-quantum cryptography"
---

This page lists the cryptography that the Dapr runtime and control plane use from Dapr [1.19.N], as a cryptographic bill of materials for security reviews and procurement questions. It covers the algorithms Dapr chooses or offers itself. Connections from components to databases, brokers and cloud services use whatever the component's client library and the remote service negotiate.

## Where Dapr uses post-quantum cryptography

| Area | Post-quantum algorithm | Default |
|---|---|---|
| Dapr-to-Dapr mTLS key exchange | Hybrid ML-KEM key exchange (`X25519MLKEM768`, `SecP256r1MLKEM768`, `SecP384r1MLKEM1024`) | Required, always on |
| Sentry CA and workload certificates | ML-DSA-65 or ML-DSA-87 | Off: opt-in, self-hosted mode only, every Dapr binary built with Go 1.27 or later |
| Workflow history signing | ML-DSA-65 or ML-DSA-87, when the workload key is ML-DSA | Off: follows the workload key |
| Cryptography API key wrap | Hybrid KEMs `MLKEM768-X25519` and `MLKEM1024-P384` | Off: chosen per request |

Everything else uses classical public-key algorithms or symmetric algorithms.

## Transport

| Connection | Algorithms | Configurable |
|---|---|---|
| Sidecar to sidecar, sidecar to control plane (Sentry, Placement, Scheduler, Operator API), Placement Raft peers, certificate requests to Sentry | mTLS, TLS 1.3 only. Key exchange `X25519MLKEM768`, `SecP256r1MLKEM768` or `SecP384r1MLKEM1024`. Go's TLS 1.3 cipher suites (AES-GCM, ChaCha20-Poly1305) | No |
| Scheduler embedded etcd peers | mTLS, TLS 1.3 only. Go's default key exchange, which prefers `X25519MLKEM768` | No |
| Injector and operator webhooks, Sentry OIDC server, app channel, components | Not restricted by Dapr: Go's TLS defaults, which offer hybrid key exchange first, or the component's client library | By the peer or component |

See [TLS versions and key exchange]({{% ref "mtls.md#tls-versions-and-key-exchange" %}}).

## Identity and certificates

| Item | Default | Configurable |
|---|---|---|
| Root and issuer CA keys that Sentry generates | ECDSA P-384, certificates signed with ECDSA and SHA-384. The root is valid for one year | `--ca-key-algorithm` or `dapr_sentry.tls.keyAlgorithm`: Ed25519, ECDSA P-256 or P-384, RSA 2048, 3072 or 4096, ML-DSA-65 or ML-DSA-87. Or bring your own CA |
| Root and issuer that `dapr mtls renew-certificate` generates | ECDSA P-384 from [CLI 1.19.N] (an ECDSA P-256 root before) | Root key with `--private-key` |
| Sidecar workload certificates | ECDSA P-384 key, signed by the issuer key, valid for 24 hours | `--workload-key-algorithm`: Ed25519, ECDSA P-256 or P-384, ML-DSA-65 or ML-DSA-87. Validity with `workloadCertTTL` |
| Sentry, Placement and Scheduler certificates | ECDSA P-384 key, signed by the issuer key | No |
| Injector and operator certificates (Kubernetes webhooks) | RSA 3072 key, signed by the issuer key | No |
| Keys Sentry accepts in CSRs and in a CA you provide | Ed25519; ECDSA P-256, P-384 or P-521; RSA from 2048 to 8192 bits; ML-DSA-65 or ML-DSA-87 | No |
| JWT-SVID signing by Sentry (off by default) | RSA 3072 key, RS256 | Your own RSA or ECDSA key with RS256, RS384, RS512, PS256, PS384, PS512, ES256, ES384 or ES512. EdDSA and ML-DSA are refused |

Clusters upgraded from Dapr 1.18, or from 1.19 before [1.19.N], keep their Ed25519 CA until it is rotated. See [Certificate key algorithms]({{% ref "security-concept.md#workload-identity-key-algorithm" %}}).

## Data protection and signing

| Feature | Algorithms | Configurable |
|---|---|---|
| [State store encryption]({{% ref howto-encrypt-state %}}) | AES-GCM with a 128, 192 or 256-bit key (256-bit recommended) | Key provided by you |
| [Cryptography API]({{% ref howto-cryptography %}}), payload | Random 256-bit file key per message; AES-256-GCM (default) or ChaCha20-Poly1305; HKDF-SHA-256 key derivation; HMAC-SHA-256 header authentication | Cipher per request |
| Cryptography API, key wrap | `A256KW`, AES-CBC without padding (128, 192 or 256-bit), `RSA-OAEP-256`, hybrid KEMs `MLKEM768-X25519` and `MLKEM1024-P384` (HPKE with AES-256-GCM) | Per request |
| Subtle cryptography APIs (not in the default build) | The component's algorithms. Dapr's own components offer AES and ChaCha20 algorithms, RSA-OAEP with SHA-1 to SHA-512, `RSA1_5` (deprecated), and RSA, ECDSA and EdDSA signatures | Per request |
| [Workflow history signing]({{% ref workflow-history-signing.md %}}) (preview, off by default) | Signatures over SHA-256 digests with the workload key: ECDSA (P-384 by default), Ed25519, RSA PKCS #1 v1.5, ML-DSA-65 or ML-DSA-87 | Follows the workload key |
| [API token]({{% ref api-token %}}) (app to Dapr) | Shared secret, compared in constant time | Token provided by you |

## Not covered

- Components: TLS and authentication to external services are set by each component's client library and the remote service, for example cloud SDKs and identity providers.
- Traffic between an application and its sidecar is normally on localhost. When it uses TLS, the runtime of the application's language chooses the algorithms. See [TLS between apps, SDKs and remote Dapr endpoints]({{% ref "mtls.md#app-and-sdk-tls" %}}).
