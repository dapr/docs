---
type: docs
title: "Authenticating an MCP server"
linkTitle: "Authenticating an MCP server"
weight: 10
description: "How to enable MCP client-side and server-side authentication"
---

## Overview

The [MCP specification](https://modelcontextprotocol.io/specification/) does not mandate any form of authentication between an MCP client and server. The security model is left to the user to plan and implement. This creates a maintenance burden on developers and opens up MCP servers to various attack surfaces.

While MCP servers lack identity, OAuth2 is a well established standard that can be used to properly authenticate MCP clients to MCP servers.

OAuth2 becomes essential when MCP servers are:

* Multi-tenant
* Remote
* Cloud-hosted
* Connected to confidential systems
* Performing privileged actions on behalf of a user
* Exposing tools that must be permission-gated

Dapr enables OAuth2 authentication between MCP clients and servers using [middleware]({{% ref "middleware" %}}) components.

## Types of authentication

Dapr supports two critical authentication mechanisms for production grade deployments of MCP servers - Client-side and Server-side.

### Client-side Authentication

The client initiates OAuth2 to obtain an access token and includes it when connecting to the MCP server.
This proves the user’s identity and permissions and is required for remote, sensitive, or multi-tenant MCP servers.
It ensures the server can trust who is calling and what scopes the client is allowed to use.

### Server-side Authentication

The server validates the client’s token or, if missing or insufficient, triggers an OAuth2 login or scope upgrade.
This is needed for cloud-hosted or shared MCP servers, tenant-aware systems, and integrations that require user-specific authorization.
It enforces access control, isolates users, and protects privileged tools and data.

## How to enable Client-side Authentication

### Define the MCP Server as an HTTPEndpoint

Dapr allows developers and operators to model remote HTTP services as resources that can be governed and invoked using the Dapr [Service Invocation API]({{% ref "service-invocation-overview" %}}).
Create this `HTTPEndpoint` resource to represent the MCP server:

```yaml
apiVersion: dapr.io/v1alpha1
kind: HTTPEndpoint
metadata:
  name: "mcp-server"
spec:
  baseUrl: https://my-mcp-server:443
```

### Define the OAuth2 middleware and configuration components

The following middleware component defines the connection to the OAuth2 provider. It uses the [OAuth2 client credentials middleware]({{% ref middleware-oauth2clientcredentials.md %}}), because an MCP client that runs as a service can't complete the browser login that the [OAuth2 authorization code middleware]({{% ref middleware-oauth2.md %}}) redirects to:

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: oauth2clientcredentials
spec:
  type: middleware.http.oauth2clientcredentials
  version: v1
  metadata:
  - name: clientId
    value: "<client-id>"
  - name: clientSecret
    value: "<client-secret>"
  - name: tokenURL
    value: "<token-url>"
  - name: scopes
    value: "<comma-separated scopes>"
  - name: headerName
    value: "authorization"
```

Next, create the configuration resource which tells Dapr to use the OAuth2 middleware:

```yaml
apiVersion: dapr.io/v1alpha1
kind: Configuration
metadata:
  name: auth
spec:
  tracing:
    samplingRate: "1"
  httpPipeline:
    handlers:
    - name: oauth2clientcredentials # reference the oauth component here
      type: middleware.http.oauth2clientcredentials
```

{{% alert title="Note" color="primary" %}} 
Visit [this link]({{% ref "component-secrets.md" %}}) to read on how to provide secrets to Dapr components
{{% /alert %}}

### Call the MCP server using an MCP client

Install the MCP Python SDK with `pip install mcp`, then copy the following code to a file named `mcpclient.py`:

```python
import asyncio

from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client

# Default address of the Dapr process. Use an environment variable in production.
# "mcp-server" is the HTTPEndpoint defined above and "mcp" is the path of the MCP server.
MCP_URL = "http://localhost:3500/v1.0/invoke/mcp-server/method/mcp"


async def main():
    async with streamable_http_client(MCP_URL) as (read, write, *_):
        async with ClientSession(read, write) as session:
            await session.initialize()

            result = await session.list_tools()
            print("Server tools:", [tool.name for tool in result.tools])


if __name__ == "__main__":
    asyncio.run(main())
```

### Run the MCP client with Dapr

Save the `Configuration` resource as `config.yaml`, put the other YAML files above into a `components` directory, and run Dapr:

```bash
dapr run --app-id mcpclient --resources-path ./components --dapr-http-port 3500 --config ./config.yaml -- python mcpclient.py
```

When the MCP client sends a request, Dapr gets an access token from the OAuth2 provider and adds it to the `authorization` header before calling the MCP server.

## How to enable Server-side Authentication

### Define the OAuth2 middleware and configuration components

Define an [OAuth2 authorization code middleware]({{% ref middleware-oauth2.md %}}) component:

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: oauth2
spec:
  type: middleware.http.oauth2
  version: v1
  metadata:
  - name: clientId
    value: "<client-id>"
  - name: clientSecret
    value: "<client-secret>"
  - name: authURL
    value: "<authorization-url>"
  - name: tokenURL
    value: "<token-url>"
  - name: scopes
    value: "<comma-separated scopes>"
```

Next, create the configuration component, with the modification of an `appHttpPipeline` field. This tells Dapr to apply the middleware for incoming calls.

```yaml
apiVersion: dapr.io/v1alpha1
kind: Configuration
metadata:
  name: auth
spec:
  tracing:
    samplingRate: "1"
  appHttpPipeline:
    handlers:
    - name: oauth2 # reference the oauth component here
      type: middleware.http.oauth2    
```

### Run the MCP server with Dapr

Save the `Configuration` resource as `config.yaml`, put the other YAML file above into a `components` directory, and run Dapr:

```bash
dapr run --app-id mcpclient --resources-path ./components --dapr-http-port 3500 --config ./config.yaml -- python mcpserver.py
```

Dapr will start an OAuth2 pipeline when a request for the MCP server arrives.

### Alternative: inbound JWT validation with bearer middleware

To require that every inbound request to the MCP server carries a valid OAuth 2.0 token — without driving an OAuth2 flow on the server side — attach [`middleware.http.bearer`]({{% ref middleware-bearer.md %}}) to the MCP server's `appHttpPipeline`. The middleware validates the token's signature, issuer, and audience against a JWKS endpoint and rejects requests with missing or invalid tokens (`401 Unauthorized`) before reaching server code.

```yaml
apiVersion: dapr.io/v1alpha1
kind: Component
metadata:
  name: bearer-validator
spec:
  type: middleware.http.bearer
  version: v1
  metadata:
  - name: jwksURL
    value: "https://auth.example.com/.well-known/jwks.json"
  - name: audience
    value: "mcp-server"
  - name: issuer
    value: "https://auth.example.com"
```

```yaml
apiVersion: dapr.io/v1alpha1
kind: Configuration
metadata:
  name: bearer-server
spec:
  appHttpPipeline:
    handlers:
    - name: bearer-validator
      type: middleware.http.bearer
```

Combine bearer validation with [App-ID-keyed access control]({{% ref mcp-access-control.md %}}) for defense in depth: `accessControl` decides *which callers* may reach the server; bearer validation insists they present a live, signed token.

## See also

- [MCP access control]({{% ref mcp-access-control.md %}}) — App-ID-keyed authorization at the service-invocation boundary.
- [MCP security posture]({{% ref mcp-security.md %}}) — threat model and defense-in-depth narrative.
- [Bearer middleware reference]({{% ref middleware-bearer.md %}}).
- [OAuth2 middleware reference]({{% ref middleware-oauth2.md %}}).
