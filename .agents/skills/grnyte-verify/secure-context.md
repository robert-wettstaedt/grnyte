# A secure context on a real phone or simulator

`http://<lan-ip>:3000` is not a secure context, so geolocation, push, the service worker and PWA install are
unavailable there, and that looks like a bug in the feature. Use Tailscale Serve, which puts a real certificate in
front of a local port. The host name and the current ports are in memory (`phone-testing-over-tailscale`).

Check the context before blaming the feature:

```js
() => ({ secure: isSecureContext, geo: typeof navigator.geolocation, push: 'PushManager' in window })
```

There are two origins:

- **Dev** (:443 to `http://127.0.0.1:3000`): for almost everything.
- **Preview** (:9173 to `https+insecure://127.0.0.1:4173`, started with `npm run preview -w @grnyte/web`): only for the
  production bundle, such as the built service worker, PWA install, or what behaves differently unbundled.

Traps:

- **The preview must serve TLS itself**, which the script does with `PREVIEW_HTTPS=1`. Kit takes the protocol from
  `preview.https` alone and ignores `X-Forwarded-Proto`; without it pages load and every remote function answers 403
  ("Cross-site remote requests are forbidden"). The port is not the cause: a mount other than 443 is fine. `csrf.checkOrigin` and `csrf.trustedOrigins` don't reach that check.
- **HMR does not work through the proxy**, the sync does. Reload by hand before you judge a change as failed.
- **Service workers are per origin**: dev has `dev-sw.js`, preview `sw.js`. Neither affects the other, and clearing one
  leaves the other.
- **Cookies are not per port**: signed in on one origin is signed in on the other, and `/auth/signin` redirects away.
- **iOS push needs the PWA on the home screen.** A Safari tab can never get the permission.
- **A home-screen web app has its own storage**, so a Safari sign-in does not carry over. `simctl` cannot launch or end
  one: take a screenshot first to see where you are.
