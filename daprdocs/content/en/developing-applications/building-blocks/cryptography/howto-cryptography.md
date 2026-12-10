---
type: docs
title: "How to: Use the cryptography APIs"
linkTitle: "How to: Use cryptography"
weight: 2000
description: "Learn how to encrypt and decrypt files"
---

Now that you've read about [Cryptography as a Dapr building block]({{% ref cryptography-overview %}}), let's walk through using the cryptography APIs with the SDKs.

{{% alert title="Note" color="primary" %}}
Dapr cryptography is currently in alpha.

{{% /alert %}}

## Encrypt

{{< tabpane text=true >}}

{{% tab "Python" %}}

<!--Python-->

Using the Dapr SDK in your project, with the gRPC APIs, you can encrypt a stream of data, such as a file or a string:

```python
# When passing data (a buffer or string), `encrypt` returns a Buffer with the encrypted message
def encrypt_decrypt_string(dapr: DaprClient):
    message = 'The secret is "passw0rd"'

    # Encrypt the message
    resp = dapr.encrypt(
        data=message.encode(),
        options=EncryptOptions(
            # Name of the cryptography component (required)
            component_name=CRYPTO_COMPONENT_NAME,
            # Key stored in the cryptography component (required)
            key_name=RSA_KEY_NAME,
            # Algorithm used for wrapping the key, which must be supported by the key named above.
            # Options include: "RSA", "AES"
            key_wrap_algorithm='RSA',
        ),
    )

    # The method returns a readable stream, which we read in full in memory
    encrypt_bytes = resp.read()
    print(f'Encrypted the message, got {len(encrypt_bytes)} bytes')
```

{{% /tab %}}

{{% tab "JavaScript" %}}

<!--JavaScript-->

With **`@dapr/dapr` 3.19.0 or later**, `client.crypto` supports both HTTP and gRPC. You can encrypt data in a buffer or a UTF-8 string. Prefer gRPC for large payloads and production streaming, because Dapr buffers HTTP cryptography output until it has consumed the request.

Follow the [JavaScript Cryptography how-to guide]({{% ref js-cryptography-howto.md %}}) for installation, component and key setup, client configuration, and runnable examples.

```js
// When passing data (a buffer or string), `encrypt` returns a Buffer with the encrypted message
const ciphertext = await client.crypto.encrypt(plaintext, {
    // Name of the Dapr component (required)
    componentName: "mycryptocomponent",
    // Name of the key stored in the component (required)
    keyName: "mykey",
    // Algorithm used for wrapping the key, which must be supported by the key named above.
    // Options include: "RSA", "AES"
    keyWrapAlgorithm: "RSA",
});
```

The APIs can also be used with streams, to encrypt data more efficiently when it comes from a stream. The example below encrypts a file, writing to another file, using streams:

```js
// `encrypt` can be used as a Duplex stream
await pipeline(
    fs.createReadStream("plaintext.txt"),
    await client.crypto.encrypt({
        // Name of the Dapr component (required)
        componentName: "mycryptocomponent",
        // Name of the key stored in the component (required)
        keyName: "mykey",
        // Algorithm used for wrapping the key, which must be supported by the key named above.
        // Options include: "RSA", "AES"
        keyWrapAlgorithm: "RSA",
    }),
    fs.createWriteStream("ciphertext.out"),
);
```

{{% /tab %}}

{{% tab ".NET" %}}

<!-- .NET -->
Using the Dapr SDK in your project, with the gRPC APIs, you can encrypt data in a string or a byte array:

```csharp
using var client = new DaprClientBuilder().Build();

const string componentName = "azurekeyvault"; //Change this to match your cryptography component
const string keyName = "myKey"; //Change this to match the name of the key in your cryptographic store

const string plainText = "This is the value we're going to encrypt today";

//Encode the string to a UTF-8 byte array and encrypt it
var plainTextBytes = Encoding.UTF8.GetBytes(plainText);
var encryptedBytesResult = await client.EncryptAsync(componentName, plaintextBytes, keyName, new EncryptionOptions(KeyWrapAlgorithm.Rsa));
```

{{% /tab %}}

{{% tab "Go" %}}

<!--go-->

Using the Dapr SDK in your project, you can encrypt a stream of data, such as a file.

```go
out, err := sdkClient.Encrypt(context.Background(), rf, dapr.EncryptOptions{
	// Name of the Dapr component (required)
	ComponentName: "mycryptocomponent",
	// Name of the key stored in the component (required)
	KeyName:       "mykey",
	// Algorithm used for wrapping the key, which must be supported by the key named above.
	// Options include: "RSA", "AES"
	Algorithm:     "RSA",
})
```

The following example puts the `Encrypt` API in context, with code that reads the file, encrypts it, then stores the result in another file.

```go
// Input file, clear-text
rf, err := os.Open("input")
if err != nil {
	panic(err)
}
defer rf.Close()

// Output file, encrypted
wf, err := os.Create("output.enc")
if err != nil {
	panic(err)
}
defer wf.Close()

// Encrypt the data using Dapr
out, err := sdkClient.Encrypt(context.Background(), rf, dapr.EncryptOptions{
	// These are the 3 required parameters
	ComponentName: "mycryptocomponent",
	KeyName:       "mykey",
	Algorithm:     "RSA",
})
if err != nil {
	panic(err)
}

// Read the stream and copy it to the out file
n, err := io.Copy(wf, out)
if err != nil {
	panic(err)
}
fmt.Println("Written", n, "bytes")
```

The following example uses the `Encrypt` API to encrypt a string.

```go
// Input string
rf := strings.NewReader("Amor, ch’a nullo amato amar perdona, mi prese del costui piacer sì forte, che, come vedi, ancor non m’abbandona")

// Encrypt the data using Dapr
enc, err := sdkClient.Encrypt(context.Background(), rf, dapr.EncryptOptions{
	ComponentName: "mycryptocomponent",
	KeyName:       "mykey",
	Algorithm:     "RSA",
})
if err != nil {
	panic(err)
}

// Read the encrypted data into a byte slice
enc, err := io.ReadAll(enc)
if err != nil {
	panic(err)
}
```

{{% /tab %}}

{{< /tabpane >}}


## Decrypt

When Dapr encrypts data, it records the name of the key it used in the header of the encrypted document. On decrypt, Dapr reads that name and uses the matching key, so in most cases you only need to pass the component name.

Pass a key name on decrypt only when:

- The document was encrypted with `omitDecryptionKeyName` set, so it has no key name in its header.
- You need to override the key name stored in the document.

A key name passed on decrypt **overrides** the one stored in the document. If your app always passes its current key name, it can't decrypt data encrypted with an earlier key, which makes [rotating keys](#rotate-keys) harder.

{{< tabpane text=true >}}

{{% tab "Python" %}}

<!--python-->

To decrypt a stream of data, use `decrypt`.

```python
def encrypt_decrypt_string(dapr: DaprClient):
    message = 'The secret is "passw0rd"'

    # ...

    # Decrypt the encrypted data
    resp = dapr.decrypt(
        data=encrypt_bytes,
        options=DecryptOptions(
            # Name of the cryptography component (required)
            component_name=CRYPTO_COMPONENT_NAME,
            # key_name is optional: Dapr uses the key name stored in the encrypted document
        ),
    )

    # The method returns a readable stream, which we read in full in memory
    decrypt_bytes = resp.read()
    print(f'Decrypted the message, got {len(decrypt_bytes)} bytes')

    print(decrypt_bytes.decode())
    assert message == decrypt_bytes.decode()
```

{{% /tab %}}

{{% tab "JavaScript" %}}

<!--JavaScript-->

Using the Dapr SDK over HTTP or gRPC, you can decrypt binary data in a buffer or using streams. By default, the runtime uses the key reference embedded in the encrypted document. Pass `keyName` explicitly when the document omits that reference or when you need to override it.

```js
// When passing data as a buffer, `decrypt` returns a Buffer with the decrypted message
const plaintext = await client.crypto.decrypt(ciphertext, {
    // keyName is optional when the encrypted document includes a key reference
    componentName: "mycryptocomponent",
});

// `decrypt` can also be used as a Duplex stream
await pipeline(
    fs.createReadStream("ciphertext.out"),
    await client.crypto.decrypt({
        // keyName is optional when the encrypted document includes a key reference
        componentName: "mycryptocomponent",
    }),
    fs.createWriteStream("plaintext.out"),
);
```

Finish encryption before starting decryption. Runtimes affected by [dapr/kit#170](https://github.com/dapr/kit/issues/170) can fail when decryption overlaps other cryptography operations. See the [JavaScript client usage guidance]({{% ref js-cryptography-client-usage.md %}}) for all encryption options, stream behavior, and limitations.

{{% /tab %}}

{{% tab ".NET" %}}

<!-- .NET -->
To decrypt a string, use the 'DecryptAsync' gRPC API in your project.

In the following example, we'll take a byte array (such as from the example above) and decrypt it to a UTF-8 encoded string.

```csharp
public async Task<string> DecryptBytesAsync(byte[] encryptedBytes)
{
  using var client = new DaprClientBuilder().Build();

  const string componentName = "azurekeyvault"; //Change this to match your cryptography component
  const string keyName = "myKey"; //Change this to match the name of the key in your cryptographic store

  var decryptedBytes = await client.DecryptAsync(componentName, encryptedBytes, keyName);
  var decryptedString = Encoding.UTF8.GetString(decryptedBytes.ToArray());
  return decryptedString;
}
```

{{% alert title="Note" color="primary" %}}
The .NET SDK currently requires a `keyName` on decrypt, and that name overrides the key name stored in the encrypted document. Pass the name of the key the data was encrypted with, not your app's current encryption key, or decrypting older data fails after you [rotate keys](#rotate-keys).
{{% /alert %}}

{{% /tab %}}

{{% tab "Go" %}}

<!--go-->

To decrypt a file, use the `Decrypt` gRPC API to your project.

In the following example, `out` is a stream that can be written to file or read in memory, as in the examples above.

```go
out, err := sdkClient.Decrypt(context.Background(), rf, dapr.EncryptOptions{
	// Only required option is the component name
	ComponentName: "mycryptocomponent",
})
```

{{% /tab %}}

{{< /tabpane >}}

## Rotate keys

Because each encrypted document records the name of the key that encrypted it, you can rotate keys without breaking existing data:

1. Add the new key to the cryptography component alongside the existing key, using a different key name.
2. Make sure apps don't pass a key name on decrypt, so each document is decrypted with the key named in its header.
3. Change your apps' encryption key name to the new key. New data uses the new key, and existing data still decrypts with the old one.
4. Re-encrypt existing data with the new key: decrypt it, then encrypt it again.
5. Remove the old key from the component once no data encrypted with it remains, including in backups you might need to restore.

The key name and key wrap algorithm are stored in plain text in the encrypted document's header, so you can find data that still uses the old key without decrypting it.

## Next steps
[Cryptography component specs]({{% ref supported-cryptography %}})
