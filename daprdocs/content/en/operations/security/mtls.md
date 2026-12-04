---
type: docs
title: "Setup & configure mTLS certificates"
linkTitle: "Setup & configure mTLS certificates"
weight: 1000
description: "Encrypt communication between applications using self-signed or user supplied x.509 certificates"
---

Dapr supports in-transit encryption of communication between Dapr instances using the Dapr control plane, Sentry service, which is a central Certificate Authority (CA).

Dapr allows operators and developers to bring in their own certificates, or instead let Dapr automatically create and persist self-signed root and issuer certificates.

For detailed information on mTLS, read the [security concepts section]({{% ref "security-concept.md" %}}).

## Key algorithms {#workload-identity-key-algorithm}

When Sentry generates a new CA, its root and issuer keys are ECDSA P-384. Sidecars and control plane services generate ECDSA P-384 workload keys. The injector and operator webhook keys, and a JWT signing key that Sentry generates, are RSA 3072. This is the default from Dapr [1.19.N]. Dapr 1.18, and 1.19 before [1.19.N], used Ed25519 for the CA and workload keys and RSA 2048 for the others. An upgrade never replaces a stored CA.

ECDSA P-384 adds about 2 ms of CPU time to each new mTLS connection compared with Ed25519 (a full handshake took about 2.5 ms instead of 0.5 ms), because each handshake verifies several P-384 signatures. Requests on a connection that is already open are not slower. These figures come from an in-memory benchmark on one arm64 machine.

For the full table, the reasons, what happens on upgrade, the public keys Sentry accepts, and FIPS notes, see [Certificate key algorithms]({{% ref "security-concept.md#workload-identity-key-algorithm" %}}) in the security concepts page.

{{% alert title="Bringing your own CA" color="primary" %}}
When you supply your own root and issuer certificates, Sentry signs workload CSRs using the algorithm of the **issuer key you provide**. If your CA key is RSA or ECDSA, workload certs will be signed with that algorithm. Every certificate in the issuer chain, and the root it chains to, must use an [allowed public key]({{% ref "security-concept.md#allowed-public-keys" %}}).
{{% /alert %}}

### Sentry CA key algorithm

From Dapr [1.19.N], set the algorithm of the root and issuer keys that Sentry generates with the Sentry `--ca-key-algorithm` flag, or on Kubernetes with the Helm value `dapr_sentry.tls.keyAlgorithm`. Values are case-insensitive.

| Value | Key |
|---|---|
| `ecdsa-p384` (default) | ECDSA P-384 |
| `ecdsa-p256` (alias `ecdsa`) | ECDSA P-256 |
| `ed25519` | Ed25519 |
| `rsa-2048` (alias `rsa`) | RSA 2048 |
| `rsa-3072` | RSA 3072 |
| `rsa-4096` | RSA 4096 |
| `mldsa65` (alias `ml-dsa-65`) | ML-DSA-65, self-hosted mode only, see [Post-quantum certificates (ML-DSA)](#post-quantum-certificates-ml-dsa) |
| `mldsa87` (alias `ml-dsa-87`) | ML-DSA-87, self-hosted mode only, see [Post-quantum certificates (ML-DSA)](#post-quantum-certificates-ml-dsa) |

For example, on Kubernetes:

```bash
helm install \
  --set dapr_sentry.tls.keyAlgorithm=rsa-3072 \
  --namespace dapr-system \
  dapr \
  dapr/dapr
```

In self-hosted mode:

```bash
./sentry --issuer-credentials $HOME/.dapr/certs --trust-domain cluster.local --ca-key-algorithm rsa-3072
```

The setting only applies when Sentry generates a new CA. Sentry does that when the stored CA is incomplete, and then overwrites what is stored:

- In self-hosted mode, when `ca.crt`, `issuer.crt` or `issuer.key` is missing from the `--issuer-credentials` directory.
- On Kubernetes, when the `dapr-trust-bundle` Secret lacks `ca.crt`, `issuer.crt` or `issuer.key`, or when `ca.crt` in the `dapr-trust-bundle` ConfigMap is missing or is not identical to `ca.crt` in the Secret. This also applies to a CA you provide, so keep the two objects in sync (see [Custom certificates (bring your own)](#custom-certificates-bring-your-own)).

Sentry keeps a complete stored CA, whatever the setting says. If you set the flag and the stored issuer key uses a different algorithm, Sentry keeps the stored CA and logs a warning. An empty Helm value leaves the flag unset and does not log this warning. To move an existing cluster to another algorithm, [rotate the CA](#rotating-to-a-new-ca-key-algorithm).

### Workload key algorithm

Each sidecar generates its own private key and sends Sentry a certificate signing request. From Dapr [1.19.N], choose the key algorithm with the daprd `--workload-key-algorithm` flag or the `DAPR_WORKLOAD_KEY_ALGORITHM` environment variable. The flag takes precedence over the environment variable. Values are case-insensitive.

Dapr 1.19 has no annotation for this setting. On Kubernetes, set the environment variable on the sidecar with the `dapr.io/env` annotation:

```yaml
annotations:
  dapr.io/env: "DAPR_WORKLOAD_KEY_ALGORITHM=ecdsa-p256"
```

| Value | Key |
|---|---|
| `ecdsa-p384` (default) | ECDSA P-384 |
| `ecdsa-p256` (alias `ecdsa`) | ECDSA P-256 |
| `ed25519` | Ed25519 |
| `mldsa65` (alias `ml-dsa-65`) | ML-DSA-65, see [Post-quantum certificates (ML-DSA)](#post-quantum-certificates-ml-dsa) |
| `mldsa87` (alias `ml-dsa-87`) | ML-DSA-87, see [Post-quantum certificates (ML-DSA)](#post-quantum-certificates-ml-dsa) |

RSA values are refused. daprd exits at startup with `invalid value for 'workload-key-algorithm' option` for any value it does not accept; the injector does not check the value. Components that authenticate with AWS IAM Roles Anywhere need an ECDSA workload key.

The Sentry, Placement and Scheduler keys always use the default, and the injector and operator always use RSA 3072. None of them can be changed.

{{% alert title="Mixed daprd versions" color="warning" %}}
Dapr versions before [1.19.N] have no workload key setting: they ignore the environment variable (1.18, and 1.19 before [1.19.N], always use Ed25519 sidecar keys). A daprd that has the setting but predates the names `ecdsa-p256`, `ecdsa-p384`, `mldsa65` and `mldsa87` accepts only `ed25519` and `ecdsa`, and exits at startup on any other value. If the environment variable can reach such a sidecar, use `ecdsa` (ECDSA P-256) where P-256 is acceptable.
{{% /alert %}}

### Rotating to a new CA key algorithm

A new CA key algorithm means a new root key, so moving an existing cluster to it is a root rotation. Use the existing procedures, and read their downtime warnings and the [workflow history signing]({{% ref "workflow-history-signing.md#long-running-workflows-and-root-ca-expiry" %}}) guidance first:

- **Dapr-generated CA on Kubernetes:** set `dapr_sentry.tls.keyAlgorithm` if you want something other than the default, then follow [Dapr-generated self-signed certificates](#dapr-generated-self-signed-certificates). Sentry generates the new CA with the configured algorithm when it finds the trust bundle empty.
- **Dapr CLI on Kubernetes:** `dapr mtls renew-certificate -k --valid-until <days> --restart` generates an ECDSA P-384 root and issuer from [CLI 1.19.N], and a P-256 root before that (see [Root and issuer certificate upgrade using CLI](#root-and-issuer-certificate-upgrade-using-cli-recommended)). With `--private-key`, the root key can be Ed25519, ECDSA P-256, P-384 or P-521, or RSA from 2048 to 8192 bits, in SEC 1, PKCS #1 or PKCS #8 PEM; the issuer is always ECDSA P-384.
- **Your own CA:** generate the root and issuer with the new algorithm and install them as in [Bringing your own certificates](#bringing-your-own-certificates).
- **Self-hosted, Dapr-generated CA:** stop Sentry, move `ca.crt`, `issuer.crt` and `issuer.key` out of the `--issuer-credentials` directory, start Sentry (with `--ca-key-algorithm` if needed), and give every sidecar and control plane service the new `ca.crt` as its trust anchors. See [Updating root or issuer certificates](#updating-root-or-issuer-certificates).

To avoid a period where peers do not trust each other, you can also provide a trust bundle (`ca.crt`) that holds both the old and the new root. Sentry accepts a bundle with several roots, as long as the issuer chains to one of them. Install the bundle with both roots and the old issuer, restart so that every sidecar and control plane service trusts both roots, then switch to an issuer signed by the new root, let every workload certificate renew, and finally remove the old root.

{{% alert title="Kubernetes: change the Secret and the ConfigMap together" color="warning" %}}
On Kubernetes, `ca.crt` is stored in both the `dapr-trust-bundle` Secret and the `dapr-trust-bundle` ConfigMap. Every time this procedure changes `ca.crt` (adding the new root, and later removing the old one), write the identical PEM to both objects, as described in [Custom certificates (bring your own)](#custom-certificates-bring-your-own). If the two differ, Sentry discards the stored CA and generates a new self-signed one, which replaces your roots and issuer for the whole cluster. Helm and the Dapr CLI update both objects for you. Afterwards, check the Sentry logs: `Root and issuer certs not found: generating self signed CA` means the CA was replaced.
{{% /alert %}}

### Post-quantum certificates (ML-DSA) {#post-quantum-certificates-ml-dsa}

From Dapr [1.19.N], Sentry can generate an ML-DSA (FIPS 204) CA, and sidecars can use ML-DSA workload keys. Both are opt-in, and the defaults stay classical:

| Setting | ML-DSA values |
|---|---|
| Sentry `--ca-key-algorithm` (Helm `dapr_sentry.tls.keyAlgorithm`) | `mldsa65`, `mldsa87` |
| daprd `--workload-key-algorithm` (`DAPR_WORKLOAD_KEY_ALGORITHM`) | `mldsa65`, `mldsa87` |

The two settings are independent: an ML-DSA CA signs certificates for classical workload keys, and a classical CA signs certificates for ML-DSA workload keys. Placement, Scheduler and Sentry keep their default keys, so under an ML-DSA CA their certificates carry ML-DSA signatures but classical keys. Authentication only resists a quantum attacker once the trust bundle holds no classical root.

To move a cluster to an ML-DSA CA, [rotate the CA](#rotating-to-a-new-ca-key-algorithm), for example by starting a self-hosted Sentry on an empty credentials directory with `--ca-key-algorithm mldsa65`, or with both roots in the trust bundle during the change.

Before you turn ML-DSA on, check the following:

- **Every Dapr binary must be built with Go 1.27 or later.** This includes every sidecar and every control plane service that verifies an ML-DSA certificate or signature. Binaries built with older Go versions cannot verify ML-DSA certificates, so their handshakes and certificate requests fail. You can see which Go version built a binary with `go version <path-to-binary>`.
- **Self-hosted mode only for now.** On Kubernetes, the API server calls the injector and operator webhooks, whose certificates are signed by the Sentry issuer, so the API server must verify an ML-DSA certificate chain. This has not been confirmed for any Kubernetes version. If the API server cannot verify it, the injector webhook call fails and, with the injector's default `failurePolicy` of `Ignore` (Helm value `dapr_sidecar_injector.webhookFailurePolicy`), **pods are created without a Dapr sidecar and no error is shown**. Sentry logs a warning when it runs with an ML-DSA CA in Kubernetes mode.
- **TLS 1.3 only.** Go refuses an ML-DSA leaf certificate over TLS 1.2. Dapr-to-Dapr mTLS requires TLS 1.3, so this only matters for other TLS clients.
- **ML-DSA-44 is refused.** Sentry does not accept it in a CA or CSR you provide, and Dapr does not generate ML-DSA-44 keys.
- **The JWT signing key cannot be ML-DSA.** Sentry refuses to start with `ML-DSA keys are not supported for JWT signing`. The JWT key is separate from the CA, so with an ML-DSA CA Sentry still generates an RSA JWT key, or you provide an RSA or ECDSA key.
- **Workflow history signing** works with ML-DSA workload keys, but signed workflows add their own version and storage constraints. See [ML-DSA signing keys]({{% ref "workflow-history-signing.md#ml-dsa-signing-keys" %}}).

ML-DSA certificates are much larger than classical ones. Measured on chains issued by Sentry:

| CA key / workload key | Certificate chain (leaf and issuer, PEM) | Root certificate (PEM) |
|---|---|---|
| Ed25519 / Ed25519 | 1,051 bytes | 453 bytes |
| ECDSA P-384 / ECDSA P-384 | 1,393 bytes | 623 bytes |
| ML-DSA-65 / Ed25519 | 12,495 bytes | 7,481 bytes |
| ML-DSA-65 / ML-DSA-65 | 15,107 bytes | 7,481 bytes |
| ML-DSA-87 / ML-DSA-87 | 20,413 bytes | 10,134 bytes |

Each side of an mTLS handshake sends its chain. In an in-memory benchmark on one arm64 machine, a full handshake with ML-DSA-65 used about three times the CPU time of Ed25519 and less than ECDSA P-384, and ML-DSA-87 about the same as ECDSA P-384. With an ML-DSA-65 CA and ML-DSA-65 workload keys, a handshake sends about 16 KB in each direction, against about 2.5 KB with ECDSA P-384. That is more than a typical TCP initial congestion window (about 14.5 KB), so on a real network it can add a round trip to each new connection. An ML-DSA-65 [workflow history signature]({{% ref "workflow-history-signing.md#ml-dsa-signing-keys" %}}) takes about 3.4 KB in the state store, against about 140 bytes for Ed25519.

{{% alert title="ML-DSA keys created with OpenSSL" color="primary" %}}
If you bring your own ML-DSA CA, note that Go, and so Sentry, reads ML-DSA private keys only in the PKCS #8 seed-only form. Recent OpenSSL versions can write keys that hold both the seed and the expanded key (OpenSSL 3.6 does by default), and Sentry then fails with an error from Go: `ML-DSA private keys with both seed and expanded key are not supported, use e.g. "openssl pkey -provparam ml-dsa.output_formats=seed-only" to convert to a seed-only key`. To convert a key:

```bash
openssl pkey -in issuer.key -provparam ml-dsa.output_formats=seed-only -out issuer-seed.key
```
{{% /alert %}}

## TLS versions and key exchange {#tls-versions-and-key-exchange}

From Dapr [1.19.N], Dapr-to-Dapr mTLS only accepts TLS 1.3 with a hybrid post-quantum key exchange. A hybrid key exchange combines ML-KEM (FIPS 203) with a classical elliptic curve, so a recorded session stays confidential unless both are broken. This applies to:

- Sidecar to sidecar traffic, such as service invocation, actors and workflows.
- Traffic between sidecars and the control plane: Sentry, Placement, Scheduler and the Operator API.
- Placement Raft peers, and certificate requests from every Dapr process to Sentry.

The accepted key exchange groups are `X25519MLKEM768`, `SecP256r1MLKEM768` and `SecP384r1MLKEM1024`. Programs built with Go 1.24 or later offer `X25519MLKEM768` by default (the other two need Go 1.26). A peer that only offers TLS 1.2, or only classical groups, cannot connect, and the Dapr server logs a warning such as:

```
Refusing TLS handshake from 10.0.0.12:50250: Dapr mTLS requires TLS 1.3 with a post-quantum hybrid key exchange (peer built with Go 1.24 or later), peer offers TLS 1.3: true, key exchange groups: [X25519 CurveP256]. This warning is logged at most once every 10s
```

Each process logs this warning at most once every 10 seconds, so one line can stand for many refused connections.

There is no setting to allow classical key exchange. In a cluster that runs several Dapr versions, every sidecar and control plane service must be built with Go 1.24 or later. You can see which Go version built a binary with `go version <path-to-binary>`.

Dapr sets the hybrid groups explicitly, so the Go setting `GODEBUG=tlsmlkem=0` does not turn them off. A Dapr process that uses mTLS checks at startup that it can negotiate a hybrid group, and if it cannot, it exits with this error:

```
mTLS requires TLS 1.3 with a post-quantum hybrid key exchange, which this process cannot negotiate
```

Go's FIPS 140-3 mode (`GODEBUG=fips140=on`) allows all three hybrid groups.

The Scheduler's embedded etcd peers require TLS 1.3. etcd has no setting for key exchange groups, so etcd peers use Go's default groups, which prefer `X25519MLKEM768` but do not refuse a classical group.

Dapr does not restrict TLS on connections to other software: the app channel, the Kubernetes webhooks served by the injector and operator, the Sentry OIDC server, and component connections to databases, brokers and cloud services. Go's TLS defaults offer hybrid key exchange first, so these connections use it when the other side supports it, unless a component's client library chooses otherwise.

### TLS between apps, SDKs and remote Dapr endpoints {#app-and-sdk-tls}

By default, the Dapr SDKs talk to the sidecar's HTTP and gRPC APIs in plaintext over localhost. daprd does not serve TLS on its API ports.

An SDK uses TLS when the app points `DAPR_GRPC_ENDPOINT` or `DAPR_HTTP_ENDPOINT` at an `https://` endpoint, such as a remote Dapr endpoint behind a TLS proxy. The key exchange on that connection is decided by the TLS server at the endpoint and by the TLS library under the SDK. No Dapr SDK sets TLS groups, so each one uses its runtime's defaults, and Dapr does not require a hybrid key exchange here. The connection uses the hybrid `X25519MLKEM768` only when both sides offer it, and otherwise falls back to classical X25519. A server built with Go 1.24 or later accepts `X25519MLKEM768` by default. Other servers and proxies may need it turned on: for example, Envoy 1.38 accepts only X25519 and P-256 unless `X25519MLKEM768` is added to `ecdh_curves`.

| SDK | TLS library | Offers `X25519MLKEM768` by default | Classical only |
|---|---|---|---|
| Python, gRPC calls | BoringSSL bundled in `grpcio` | Yes, on any image | |
| Python, HTTP calls | The OpenSSL that Python's `ssl` module uses (the system one on Linux) | OpenSSL 3.5 or later, for example Debian 13 images | OpenSSL 3.0, for example Debian 12 images |
| JavaScript | OpenSSL bundled in Node.js | Node.js 22 and 24 | Node.js 18 and 20 |
| .NET on Linux | The system OpenSSL | OpenSSL 3.5 or later, for example Alpine 3.24 images | OpenSSL 3.0, which Microsoft's default Debian 12 and Ubuntu 24.04 .NET images ship |
| Java | The JDK's TLS (JSSE) | Java 25 or later | Java 17 and 21 |
| Go | Go `crypto/tls` | Go 1.24 or later | Go 1.23 and earlier |

These results were measured on Linux (arm64) with Python `dapr` 1.19.0 (`grpcio` 1.86.0), JavaScript `@dapr/dapr` 3.19.0, .NET `Dapr.Client` 1.19.1, Java `io.dapr:dapr-sdk` 1.19.1, and `go-sdk` v1.12.0 to v1.16.0. Windows and macOS clients were not measured. A Go app also needs a `go` line of 1.24 or later in its `go.mod`, because Go keeps the older classical default for modules that declare an earlier version.

For the Rust SDK, TLS support for remote endpoints is being added in [PR link: rust-sdk TLS support].

In the other direction, when daprd calls the app with `--app-protocol https` or `grpcs`, daprd is the TLS client. It uses Go's TLS defaults and offers `X25519MLKEM768` first, so the app's TLS server decides the key exchange. daprd does not verify the app's certificate; see `--app-protocol` in [Dapr arguments and annotations]({{% ref arguments-annotations-overview %}}).

## Container image references in workload certificates (Kubernetes, Dapr 1.19+) {#container-image-references}

On Kubernetes, Sentry embeds the requesting pod's container image references (the daprd sidecar image and all application container images, with best effort resolved digests) into every workload certificate as a non-critical X.509 extension under OID `1.3.6.1.4.1.57683.100.1`. The data comes from the pod object Sentry reads from its pod cache or the Kubernetes API server, not from the workload, so it cannot be forged by the certificate requestor.

No configuration is needed: the extension is always present in certificates issued via the Kubernetes validator. Certificates issued in self-hosted mode (insecure validator) or via the JWKS validator omit the extension. Existing consumers are unaffected because the extension is non-critical.

For the trust model, the exact wire format, and how to decode the extension, see [Container image references in workload certificates]({{% ref "security-concept.md#container-image-references-in-workload-certificates" %}}) in the security concepts page.

To see the raw extension on an issued certificate, inspect the workload certificate with OpenSSL; the extension appears under its OID in the output:

```bash
openssl x509 -in workload-cert.pem -noout -text
```

```
X509v3 extensions:
    ...
    1.3.6.1.4.1.57683.100.1:
        .z[{"role":"daprd","containerName":"daprd","image":"ghcr.io/dapr/daprd:1.19.0","digest":"sha256:..."},...
```

The leading bytes before the JSON are the inner DER OCTET STRING header; decode as described in the concepts page for programmatic use.

If custom certificates have not been provided, Dapr automatically creates and persist self-signed certs valid for one year.
In Kubernetes, the certs are persisted to a secret that resides in the namespace of the Dapr system pods, accessible only to them.
In self-hosted mode, the certs are persisted to disk.

## Control plane Sentry service configuration
The mTLS settings reside in a Dapr control plane configuration file. For example when you deploy the Dapr control plane to Kubernetes this configuration file is automatically created and then you can edit this. The following file shows the available settings for mTLS in a configuration resource, deployed in the `daprsystem` namespace:

```yaml
apiVersion: dapr.io/v1alpha1
kind: Configuration
metadata:
  name: daprsystem
  namespace: default
spec:
  mtls:
    enabled: true
    workloadCertTTL: "24h"
    allowedClockSkew: "15m"
```

The file here shows the default `daprsystem` configuration settings. The examples below show you how to change and apply this configuration to the control plane Sentry service either in Kubernetes and self-hosted modes.

## Kubernetes

### Setting up mTLS with the configuration resource

In Kubernetes, Dapr creates a default control plane configuration resource with mTLS enabled.
The Sentry service, the certificate authority system pod, is installed both with Helm and with the Dapr CLI using `dapr init --kubernetes`.

You can view the control plane configuration resource with the following command:

`kubectl get configurations/daprsystem --namespace <DAPR_NAMESPACE> -o yaml`.

To make changes to the control plane configuration resource, run the following command to edit it:

```
kubectl edit configurations/daprsystem --namespace <DAPR_NAMESPACE>
```

Once the changes are saved, perform a rolling update to the control plane:

```
kubectl rollout restart deploy/dapr-sentry -n <DAPR_NAMESPACE>
kubectl rollout restart deploy/dapr-operator -n <DAPR_NAMESPACE>
kubectl rollout restart statefulsets/dapr-placement-server -n <DAPR_NAMESPACE>
```

> **Note:** When actor placement is served by the Scheduler service (`global.scheduler.placement.enabled=true`), the `dapr-placement-server` StatefulSet is not deployed: skip its restart command above and run `kubectl rollout restart statefulsets/dapr-scheduler-server -n <DAPR_NAMESPACE>` instead.

*Note: the control plane Sidecar Injector service does not need to be redeployed*

### Disabling mTLS with Helm
*The control plane will continue to use mTLS*

```bash
kubectl create ns dapr-system

helm install \
  --set global.mtls.enabled=false \
  --namespace dapr-system \
  dapr \
  dapr/dapr
```

### Disabling mTLS with the CLI
*The control plane will continue to use mTLS*

```
dapr init --kubernetes --enable-mtls=false
```

### Viewing logs

In order to view the Sentry service logs, run the following command:

```
kubectl logs --selector=app=dapr-sentry --namespace <DAPR_NAMESPACE>
```
### Bringing your own certificates

Using Helm, you can provide the PEM encoded root cert, issuer cert and private key that will be populated into the Kubernetes secret used by the Sentry service.

{{% alert title="Avoiding downtime" color="warning" %}}
To avoid downtime when rotating expiring certificates always sign your certificates with the same private root key.
{{% /alert %}}

_Note: This example uses the OpenSSL command line tool, this is a widely distributed package, easily installed on Linux via the package manager. On Windows OpenSSL can be installed [using chocolatey](https://community.chocolatey.org/packages/openssl). On MacOS it can be installed using brew `brew install openssl`_

Create config files for generating the certificates, this is necessary for generating v3 certificates with the SAN (Subject Alt Name) extension fields. First save the following to a file named `root.conf`:

```ini
[req]
distinguished_name = req_distinguished_name
x509_extensions = v3_req
prompt = no
[req_distinguished_name]
C = US
ST = VA
L = Daprville
O = dapr.io/sentry
OU = dapr.io/sentry
CN = cluster.local
[v3_req]
basicConstraints = critical, CA:true
keyUsage = critical, digitalSignature, cRLSign, keyCertSign
extendedKeyUsage = serverAuth, clientAuth
subjectAltName = @alt_names
[alt_names]
DNS.1 = cluster.local
```

Repeat this for `issuer.conf`, paste the same contents into the file, but add `pathlen:0` to the end of the basicConstraints line, as shown below:

```ini
basicConstraints = critical, CA:true, pathlen:0
```

Run the following to generate the root cert and key

{{% alert title="Key types" color="primary" %}}
The example below generates ECDSA P-384 keys, the same algorithm Sentry uses for a CA it generates. RSA keys (`openssl genrsa 3072`) are also accepted. Sentry only accepts [allowed public keys]({{% ref "security-concept.md#allowed-public-keys" %}}) in the issuer chain and its root. When you supply your own CA, Sentry signs workload CSRs using the algorithm of the issuer key you provide. ECDSA P-384 and RSA are the recommended choices for FIPS-compliant environments.
{{% /alert %}}

```bash
# skip the following line to reuse an existing root key, required for rotating expiring certificates
openssl ecparam -genkey -name secp384r1 | openssl ec -out root.key
openssl req -new -nodes -sha384 -key root.key -out root.csr -config root.conf -extensions v3_req
openssl x509 -req -sha384 -days 365 -in root.csr -signkey root.key -outform PEM -out root.pem -extfile root.conf -extensions v3_req
```

Next run the following to generate the issuer cert and key:

```bash
# skip the following line to reuse an existing issuer key, required for rotating expiring certificates
openssl ecparam -genkey -name secp384r1 | openssl ec -out issuer.key
openssl req -new -sha384 -key issuer.key -out issuer.csr -config issuer.conf -extensions v3_req
openssl x509 -req -in issuer.csr -CA root.pem -CAkey root.key -CAcreateserial -outform PEM -out issuer.pem -days 365 -sha384 -extfile issuer.conf -extensions v3_req
```

Install Helm and pass the root cert, issuer cert and issuer key to Sentry via configuration:

```bash
kubectl create ns dapr-system

helm install \
  --set-file dapr_sentry.tls.issuer.certPEM=issuer.pem \
  --set-file dapr_sentry.tls.issuer.keyPEM=issuer.key \
  --set-file dapr_sentry.tls.root.certPEM=root.pem \
  --namespace dapr-system \
  dapr \
  dapr/dapr
```
### Root and issuer certificate upgrade using CLI (Recommended)
The CLI commands below can be used to renew root and issuer certificates in your Kubernetes cluster. 

#### Generate brand new certificates

Without `--private-key`, the CLI generates the new root key as ECDSA P-384 (`ECDSAWithSHA384`), whatever algorithm Sentry uses for a CA it generates itself. The new issuer key is always ECDSA P-384. With `--private-key`, the root key can be Ed25519, ECDSA P-256, P-384 or P-521, or RSA from 2048 to 8192 bits, in SEC 1, PKCS #1 or PKCS #8 PEM. CLI versions before [CLI 1.19.N] generate an ECDSA P-256 root key and accept only an ECDSA key in SEC 1 PEM (`-----BEGIN EC PRIVATE KEY-----`) for `--private-key`.

1. The command below generates brand new root and issuer certificates, signed by a newly generated private root key.

> **Note: The `Dapr sentry service` followed by rest of the control plane services must be restarted for them to be able to read the new certificates. This can be done by supplying `--restart` flag to the command.**

```bash
dapr mtls renew-certificate -k --valid-until <days> --restart
```
2. The command below generates brand new root and issuer certificates, signed by provided private root key.

> **Note: If your existing deployed certificates are signed by this same private root key, the `Dapr Sentry service` can then read these new certificates without restarting.**

```bash
dapr mtls renew-certificate -k --private-key <private_key_file_path> --valid-until <days>
```
#### Renew certificates by using provided custom certificates
To update the provided certificates in the Kubernetes cluster, the CLI command below can be used.

> **Note - It does not support `valid-until` flag to specify validity for new certificates.**

```bash
dapr mtls renew-certificate -k --ca-root-certificate <ca.crt> --issuer-private-key <issuer.key> --issuer-public-certificate <issuer.crt> --restart
```

{{% alert title="Restart Dapr-enabled pods" color="warning" %}}
Irrespective of which command was used to renew the certificates, you must restart all Dapr-enabled pods.
Due to certificate mismatches, you might experience some downtime till all deployments have successfully been restarted.
{{% /alert %}}
The recommended way to do this is to perform a rollout restart of your deployment:
```
kubectl rollout restart deploy/myapp
```

### Updating root or issuer certs using Kubectl

If the Root or Issuer certs are about to expire, you can update them and restart the required system services.

> **Note:** When actor placement is served by the Scheduler service (`global.scheduler.placement.enabled=true`), the `dapr-placement-server` StatefulSet is not deployed: skip its restart commands below.

{{% alert title="Avoiding downtime when rotating certificates" color="warning" %}}
To avoid downtime when rotating expiring certificates your new certificates must be signed with the same private root key as the previous certificates. This is not currently possible using self-signed certificates generated by Dapr.
{{% /alert %}}

#### Dapr-generated self-signed certificates

1. Clear the existing Dapr Trust Bundle secret by saving the following YAML to a file (e.g. `clear-trust-bundle.yaml`) and applying this secret.
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: dapr-trust-bundle
  labels:
    app: dapr-sentry
data:
```

```bash
kubectl apply -f `clear-trust-bundle.yaml` -n <DAPR_NAMESPACE>
```

2. Restart the Dapr Sentry service. This will generate a new certificate bundle and update the `dapr-trust-bundle` Kubernetes secret.

```bash
kubectl rollout restart -n <DAPR_NAMESPACE> deployment/dapr-sentry
```

3. Once the Sentry service has been restarted, restart the rest of the Dapr control plane to pick up the new Dapr Trust Bundle.

```bash
kubectl rollout restart deploy/dapr-operator -n <DAPR_NAMESPACE>
kubectl rollout restart statefulsets/dapr-placement-server -n <DAPR_NAMESPACE>
kubectl rollout restart deploy/dapr-sidecar-injector -n <DAPR_NAMESPACE>
if kubectl get statefulset.apps/dapr-scheduler-server -n <DAPR_NAMESPACE> >/dev/null 2>&1; then
  kubectl rollout restart statefulsets/dapr-scheduler-server -n <DAPR_NAMESPACE>
fi
```

4. Restart your Dapr applications to pick up the latest trust bundle.

{{% alert title="Potential application downtime with mTLS enabled." color="warning" %}}
Restarts of deployments using service to service invocation using mTLS will fail until the callee service has also been restarted (thereby loading the new Dapr Trust Bundle). Additionally, the placement service will not be able to assign new actors (while existing actors remain unaffected) until applications have been restarted to load the new Dapr Trust Bundle.
{{% /alert %}}

```bash
kubectl rollout restart deployment/mydaprservice1 kubectl deployment/myotherdaprservice2
```

#### Custom certificates (bring your own)

First, issue new certificates using the step above in [Bringing your own certificates](#bringing-your-own-certificates).

Now that you have the new certificates, use Helm to upgrade the certificates:

```bash
helm upgrade \
  --set-file dapr_sentry.tls.issuer.certPEM=issuer.pem \
  --set-file dapr_sentry.tls.issuer.keyPEM=issuer.key \
  --set-file dapr_sentry.tls.root.certPEM=root.pem \
  --namespace dapr-system \
  dapr \
  dapr/dapr
```

Alternatively, you can update the Kubernetes objects that hold them. The trust bundle is stored in two objects in the Dapr system namespace: the `dapr-trust-bundle` **Secret** holds the root certificate, issuer certificate, and issuer key, while the `dapr-trust-bundle` **ConfigMap** distributes the public root certificate to the rest of the system. Sentry validates them as a pair: if the root certificate in the ConfigMap does not match the one in the Secret, Sentry discards the bundle and generates a new self-signed 1-year CA in its place, overwriting the certificates you just applied. Helm and the Dapr CLI keep both objects in sync automatically; when updating with `kubectl` you must update both yourself.

1. Update the Secret:

    ```bash
    kubectl edit secret dapr-trust-bundle -n <DAPR_NAMESPACE>
    ```

    Replace the `ca.crt`, `issuer.crt` and `issuer.key` keys in the Kubernetes secret with their corresponding values from the new certificates.
    *__Note: The values must be base64 encoded__*

2. If you replaced the root certificate (`ca.crt`), update the ConfigMap with the identical root certificate. Note the ConfigMap value is plain PEM, not base64:

    ```bash
    kubectl create configmap dapr-trust-bundle --from-file=ca.crt=root.pem \
      --dry-run=client -o yaml | kubectl apply -n <DAPR_NAMESPACE> -f -
    ```

    The ConfigMap only contains the root certificate, so if `ca.crt` did not change — for example, you only renewed the issuer certificate and key — skip this step.

If you signed the new cert root with the **same private key** the Dapr Sentry service will pick up the new certificates automatically. You can restart your application deployments using `kubectl rollout restart` with zero downtime. It is not necessary to restart all deployments at once, as long as deployments are restarted before original certificate expiration.

If you signed the new cert root with a **different private key**, you must restart the Dapr Sentry service, followed by the remainder of the Dapr control plane service.

{{% alert title="Workflow history signing: protect long-running workflows during CA rotation" color="warning" %}}
If you rotate to a completely new root CA (different private key), any running workflows with [signed history]({{% ref "workflow-history-signing.md" %}}) will fail signature verification because their signing certificates were issued by the old CA. Those workflows will be reported as FAILED with error type `SignatureVerificationFailed`.

For long-running workflows (anything that may outlive your CA's validity period, typically one year for the Dapr-generated self-signed root), plan ahead:

- **Preferred:** Sign your renewed issuer cert with the **same root private key** you used previously. Existing signed workflows continue to verify against the same root, so you can rotate the leaf/issuer without downtime. The CLI command `dapr mtls renew-certificate -k --private-key <existing-root-key> --valid-until <days>` does this.
- **Bring your own CA:** Generate your own root key, store it securely (HSM or secret store), and reuse it across all issuer renewals. Self-signed Dapr-generated roots cannot be reused this way.
- **Last resort:** If you must rotate to a new root key, complete or [purge]({{% ref "howto-manage-workflow.md" %}}) all signed in-flight workflows first. Signing is a one-way commitment, so there is no re-sign path under the new root.

See [long-running workflows and root CA expiry]({{% ref "workflow-history-signing.md#long-running-workflows-and-root-ca-expiry" %}}) for the full guidance.
{{% /alert %}}

```bash
kubectl rollout restart deploy/dapr-sentry -n <DAPR_NAMESPACE>
```

After Sentry reloads or restarts, check its logs to confirm your certificates were accepted. If you see `Root and issuer certs not found: generating self signed CA`, the root certificate in the ConfigMap does not match the Secret, and Sentry has replaced your certificates with a new self-signed CA.

Once Sentry has been completely restarted run:

```bash
kubectl rollout restart deploy/dapr-operator -n <DAPR_NAMESPACE>
kubectl rollout restart statefulsets/dapr-placement-server -n <DAPR_NAMESPACE>
if kubectl get statefulset.apps/dapr-scheduler-server -n <DAPR_NAMESPACE> >/dev/null 2>&1; then
  kubectl rollout restart statefulsets/dapr-scheduler-server -n <DAPR_NAMESPACE>
fi
```

Next, you must restart all Dapr-enabled pods.
The recommended way to do this is to perform a rollout restart of your deployment:

```
kubectl rollout restart deploy/myapp
```

You will experience potential downtime due to mismatching certificates until all deployments have successfully been restarted (and hence loaded the new Dapr certificates).

### Kubernetes video demo 
Watch this video to show how to update mTLS certificates on Kubernetes

{{< youtube id=_U9wJqq-H1g start=872 >}}

### Set up monitoring for Dapr control plane mTLS certificate expiration

Beginning 30 days prior to mTLS root certificate expiration the Dapr sentry service will emit hourly warning level logs indicating that the root certificate is about to expire.

As an operational best practice for running Dapr in production we recommend configuring monitoring for these particular sentry service logs so that you are aware of the upcoming certificate expiration.

```bash
"Dapr root certificate expiration warning: certificate expires in 2 days and 15 hours"
```

Once the certificate has expired you will see the following message:

```bash
"Dapr root certificate expiration warning: certificate has expired."
```

In Kubernetes you can view the sentry service logs like so:

```bash
kubectl logs deployment/dapr-sentry -n dapr-system
```

The log output will appear like the following:"

```bash
{"instance":"dapr-sentry-68cbf79bb9-gdqdv","level":"warning","msg":"Dapr root certificate expiration warning: certificate expires in 2 days and 15 hours","scope":"dapr.sentry","time":"2022-04-01T23:43:35.931825236Z","type":"log","ver":"1.6.0"}
```

As an additional tool to alert you to the upcoming certificate expiration beginning with release 1.7.0 the CLI now prints the certificate expiration status whenever you interact with a Kubernetes-based deployment.

Example:
```bash
dapr status -k

  NAME                   NAMESPACE    HEALTHY  STATUS   REPLICAS  VERSION   AGE  CREATED
  dapr-operator          dapr-system  True     Running  1         1.15.1    4m   2025-02-19 17:36.26
  dapr-placement-server  dapr-system  True     Running  1         1.15.1    4m   2025-02-19 17:36.27
  dapr-sentry            dapr-system  True     Running  1         1.15.1    4m   2025-02-19 17:36.26
  dapr-scheduler-server  dapr-system  True     Running  3         1.15.1    4m   2025-02-19 17:36.27
  dapr-sidecar-injector  dapr-system  True     Running  1         1.15.1    4m   2025-02-19 17:36.26
⚠  Dapr root certificate of your Kubernetes cluster expires in 2 days. Expiry date: Mon, 04 Apr 2025 15:01:03 UTC.
 Please see docs.dapr.io for certificate renewal instructions to avoid service interruptions.
```

## Self hosted
### Running the control plane Sentry service

In order to run the Sentry service, you can either build from source, or download a release binary from [here](https://github.com/dapr/dapr/releases).

When building from source, please refer to [this](https://github.com/dapr/dapr/blob/master/docs/development/developing-dapr.md#build-the-dapr-binaries) guide on how to build Dapr.

Second, create a directory for the Sentry service to create the self signed root certs:

```
mkdir -p $HOME/.dapr/certs
```

Run the Sentry service locally with the following command:

```bash
./sentry --issuer-credentials $HOME/.dapr/certs --trust-domain cluster.local
```

If successful, the Sentry service runs and creates the root certs in the given directory.
This command uses default configuration values as no custom config file was given. See below on how to start the Sentry service with a custom configuration.

### Setting up mTLS with the configuration resource

#### Dapr instance configuration

When running Dapr in self hosted mode, mTLS is disabled by default. you can enable it by creating the following configuration file:

```yaml
apiVersion: dapr.io/v1alpha1
kind: Configuration
metadata:
  name: daprsystem
  namespace: default
spec:
  mtls:
    enabled: true
```

In addition to the Dapr configuration, you also need to provide the TLS certificates to each Dapr sidecar instance. You can do so by setting the following environment variables before running the Dapr instance:

{{< tabpane text=true >}}

{{% tab "Linux/MacOS" %}}
```bash
export DAPR_TRUST_ANCHORS=`cat $HOME/.dapr/certs/ca.crt`
export DAPR_CERT_CHAIN=`cat $HOME/.dapr/certs/issuer.crt`
export DAPR_CERT_KEY=`cat $HOME/.dapr/certs/issuer.key`
export NAMESPACE=default
```

{{% /tab %}}

{{% tab "Windows" %}}
```powershell
$env:DAPR_TRUST_ANCHORS=$(Get-Content -raw $env:USERPROFILE\.dapr\certs\ca.crt)
$env:DAPR_CERT_CHAIN=$(Get-Content -raw $env:USERPROFILE\.dapr\certs\issuer.crt)
$env:DAPR_CERT_KEY=$(Get-Content -raw $env:USERPROFILE\.dapr\certs\issuer.key)
$env:NAMESPACE="default"
```

{{% /tab %}}

{{< /tabpane >}}

If using the Dapr CLI, point Dapr to the config file above to run the Dapr instance with mTLS enabled:

```
dapr run --app-id myapp --config ./config.yaml node myapp.js
```

If using `daprd` directly, use the following flags to enable mTLS:

```bash
daprd --app-id myapp --enable-mtls --sentry-address localhost:50001 --config=./config.yaml
```

#### Sentry service configuration

Here's an example of a configuration for Sentry that changes the workload cert TTL to 25 seconds:

```yaml
apiVersion: dapr.io/v1alpha1
kind: Configuration
metadata:
  name: daprsystem
  namespace: default
spec:
  mtls:
    enabled: true
    workloadCertTTL: "25s"
```

In order to start Sentry service with a custom config, use the following flag:

```
./sentry --issuer-credentials $HOME/.dapr/certs --trust-domain cluster.local --config=./config.yaml
```

### Bringing your own certificates

In order to provide your own credentials, create PEM encoded root and issuer certificates with [allowed public keys]({{% ref "security-concept.md#allowed-public-keys" %}}) (RSA, ECDSA, or Ed25519) and place them on the file system.
Tell the Sentry service where to load the certificates from using the `--issuer-credentials` flag.

The next examples creates root and issuer certs and loads them with the Sentry service.

*Note: This example uses the step tool to create the certificates. You can install step tool from [here](https://smallstep.com/docs/step-cli/installation). Windows binaries available [here](https://github.com/smallstep/cli/releases)*

Create the root certificate:

```bash
step certificate create cluster.local ca.crt ca.key --profile root-ca --no-password --insecure
```

Create the issuer certificate:

```bash
step certificate create cluster.local issuer.crt issuer.key --ca ca.crt --ca-key ca.key --profile intermediate-ca --not-after 8760h --no-password --insecure
```

This creates the root and issuer certs and keys.
Place `ca.crt`, `issuer.crt` and `issuer.key` in a desired path (`$HOME/.dapr/certs` in the example below), and launch Sentry:

```bash
./sentry --issuer-credentials $HOME/.dapr/certs --trust-domain cluster.local
```

### Updating root or issuer certificates

If the Root or Issuer certs are about to expire, you can update them and restart the required system services.

To have Dapr generate new certificates, delete the existing certificates at `$HOME/.dapr/certs` and restart the sentry service to generate new certificates.

```bash
./sentry --issuer-credentials $HOME/.dapr/certs --trust-domain cluster.local --config=./config.yaml
```

To replace with your own certificates, first generate new certificates using the step above in [Bringing your own certificates](#bringing-your-own-certificates).

Copy `ca.crt`, `issuer.crt` and `issuer.key` to the filesystem path of every configured system service, and restart the process or container.
By default, system services will look for the credentials in `/var/run/dapr/credentials`. The examples above use `$HOME/.dapr/certs` as a custom location.

*Note: If you signed the cert root with a different private key, restart the Dapr instances.*

{{% alert title="Workflow history signing: protect long-running workflows during CA rotation" color="warning" %}}
If you rotate to a completely new root CA (different private key), any running workflows with [signed history]({{% ref "workflow-history-signing.md" %}}) will fail signature verification. To avoid this in self-hosted mode, renew the issuer with the **same root private key** (reuse `ca.key`), or complete and purge signed in-flight workflows before rotating to a new root key. See [long-running workflows and root CA expiry]({{% ref "workflow-history-signing.md#long-running-workflows-and-root-ca-expiry" %}}) for the full guidance.
{{% /alert %}}

## Community call video on certificate rotation
Watch this [video](https://www.youtube.com/watch?v=Hkcx9kBDrAc&feature=youtu.be&t=1400) on how to perform certificate rotation if your certificates are expiring.

{{< youtube id=Hkcx9kBDrAc start=1400 >}}

## Sentry Token Validators

Tokens are often used for authentication and authorization purposes.
Token validators are components responsible for verifying the validity and authenticity of these tokens.
For example in Kubernetes environments, a common approach to token validation is through the Kubernetes bound service account mechanism.
This validator checks bound service account tokens against Kubernetes to ensure their legitimacy.

Sentry service can be configured to:
- Enable extra token validators beyond the Kubernetes bound Service Account validator
- Replace the `insecure` validator enabled by default in self hosted mode

Sentry token validators are used for joining extra non-Kubernetes clients to the Dapr cluster running in Kubernetes mode, or replace the insecure "allow all" validator in self hosted mode to enable proper identity validation.
It is not expected that you will need to configure a token validator unless you are using an exotic deployment scenario.

> The only token validator currently supported is the `jwks` validator.

### JWKS

The `jwks` validator enables Sentry service to validate JWT tokens using a JWKS endpoint.
The contents of the token _must_ contain the `sub` claim which matches the SPIFFE identity of the Dapr client, in the same Dapr format `spiffe://<trust-domain>/ns/<namespace>/<app-id>`.
The audience of the token must by the SPIFFE ID of the Sentry identity, For example, `spiffe://cluster.local/ns/dapr-system/dapr-sentry`.
Other basic JWT rules regarding signature, expiry etc. apply.

The `jwks` validator can accept either a remote source to fetch the public key list or a static array for public keys.

The configuration below enables the `jwks` token validator with a remote source.
This remote source uses HTTPS so the `caCertificate` field contains the root of trust for the remote source.

```yaml
kind: Configuration
apiVersion: dapr.io/v1alpha1
metadata:
  name: sentryconfig
spec:
  mtls:
    enabled: true
    tokenValidators:
      - name: jwks
        options:
          minRefreshInterval: 2m
          requestTimeout: 1m
          source: "https://localhost:1234/"
          caCertificate: "<optional ca certificate bundle string>"
```

The configuration below enables the `jwks` token validator with a static array of public keys.

```yaml
kind: Configuration
apiVersion: dapr.io/v1alpha1
metadata:
  name: sentryconfig
spec:
  mtls:
    enabled: true
    tokenValidators:
      - name: jwks
        options:
          minRefreshInterval: 2m
          requestTimeout: 1m
          source: |
            {"keys":[ "12345.." ]}
```

## Related links

- [Security concepts]({{% ref security-concept.md %}})
- [How-To: Apply workflow access policies]({{% ref workflow-access-policy.md %}}): mTLS is required for cross-app workflow access enforcement, because the caller's identity is taken from the SPIFFE ID in the mTLS certificate.
