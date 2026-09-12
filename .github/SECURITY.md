# Security policy

## Reporting a vulnerability

Mail **zdenek.gebauer@gmail.com**. Czech, Slovak and English are all fine.

Please do not open a public issue for anything that lets somebody read, write or delete files they
should not reach. Mail first; the issue can follow once there is a fix to point at.

There is no bug bounty. What you get is an answer, credit in the changelog if you want it, and a
fix.

Useful in a report, roughly in order of how much it helps:

- which package and version, and whether the problem is in the client or the connector
- the request that triggers it — the `action`, the parameters, the storage configuration
- what you expected to happen and what happened instead

## Supported versions

| Version | Supported |
| ------- | --------- |
| 1.0.x   | yes       |
| 0.0.x   | no        |

`0.0.3` was published in July 2021 and predates every security fix in this repository — path
traversal, the upload allowlist, content verification, the access-control layer. Treat it as
unmaintained and upgrade.

## Scope

The file manager is two packages that have to be judged together, because most of what matters
happens on the server:

- **[`@zdenekgebauer/dosiero`](https://github.com/zdenekgebauer/dosiero)** — the client. Runs in the
  visitor's browser and enforces nothing; every limit it displays is a convenience.
- **[`zdenekgebauer/dosiero`](https://github.com/zdenekgebauer/dosiero-php)** — the PHP connector.
  This is where path resolution, upload rules and access control live, so it is where a report
  usually belongs.

## Not vulnerabilities

Three things get reported that are working as designed:

- **The demo at dosiero.zdenekgebauer.cz accepts uploads from anyone.** That is the point of it. It
  is a shared, publicly writable folder whose contents are deleted within twenty minutes, and the
  page says so before you upload anything. Being able to upload there, or to delete somebody else's
  file, is the demo working.
- **The client can be made to send any request.** It runs in the browser, so of course it can. The
  connector never trusts it: names, paths, sizes and types are all re-checked on the server, and the
  limits the client shows exist only to save a pointless transfer.
- **An unconfigured connector refuses everything.** That is deliberate — a `Config` with no check
  set is not "open by default", it serves nobody until you call `allowAnonymous()` or configure a
  real check.

A report that the connector is insecure **when deployed against its documented advice** is still
worth sending, though. If the README recommends something that turns out to be wrong, that is a bug
in the README and we would like to know.
