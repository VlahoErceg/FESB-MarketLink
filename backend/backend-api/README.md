<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## PostgreSQL connection

The API connects to PostgreSQL through TypeORM at startup. From `backend/backend-api`, copy `.env.example` to `.env` and set `DATABASE_URL` for your local PostgreSQL instance. The example uses PostgreSQL's default port, `5432`. The real `.env` file is ignored by Git.

Start the API from the monorepo root with:

```bash
pnpm --filter backend-api dev
```

The server validates the connection settings before connecting. TypeORM schema synchronization is disabled, so starting the API will not create or alter tables. Test runs skip the database module, which keeps the current unit and e2e tests independent of a running PostgreSQL server.

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Demo authentication

The API uses PostgreSQL for users, Bearer sessions, categories, fixed-price listings, auctions, bids, orders and notifications. Run the API on port `3000` and the frontend on port `5173`.

| Role | Email | Password |
| --- | --- | --- |
| Buyer | `kupac@marketlink.test` | `Kupac123!` |
| Seller | `prodavac@marketlink.test` | `Prodavac123!` |
| Administrator | `admin@marketlink.test` | `Admin123!` |

Available authentication endpoints:

- `POST /auth/register` creates a buyer account and starts a session.
- `POST /auth/login` returns an opaque Bearer token.
- `GET /auth/me` returns the authenticated user.
- `POST /auth/logout` invalidates the current session.
- `PUT /users/me` updates the authenticated profile.
- `GET /categories` returns database-backed categories.
- `GET /listings` returns active fixed-price listings.
- `GET /listings/manage` returns all fixed-price listings managed by the authenticated seller or administrator.
- `GET /cart`, `PUT /cart` and `POST /cart/merge` manage an account-specific cart.
- `GET /orders`, `POST /orders/checkout` and `POST /orders/:id/cancel` return or update persisted orders. Checkout requires `shippingAddress` and a UUID `idempotencyKey`.
- `GET /notifications`, `POST /notifications`, `PATCH /notifications/read-all` and `PATCH /notifications/:id/read` manage account-specific notifications and read state.
- `GET /favorites`, `POST /favorites/:productId` and `DELETE /favorites/:productId` read or update the authenticated user's saved products.
- `GET /auctions` and `GET /auctions/:id` return persisted auctions. `POST /auctions` lets a seller create an auction with a 1-, 3- or 7-day duration and optional opening/buy-now prices. Buyers use `POST /auctions/:id/bids` to bid, `POST /auctions/:id/buy-now` for an unbid auction's buy-now price, and `POST /auctions/:id/checkout` to pay for a winning bid. Both purchase endpoints require `shippingAddress` and a UUID `idempotencyKey`.

The first bid must meet the opening price, or be positive when no opening price is set. Later bids must be at least 5% above the current bid, rounded up to cents. Buy-now is available only before the first bid. When an auction ends, the highest bidder has 24 hours to complete the simulated checkout; a failed payment attempt does not close the auction. Outbid and winner messages are saved to the affected buyer's notifications.

Use the token as `Authorization: Bearer <token>` for protected endpoints. The API also documents its endpoints at `/api` (Swagger). Listing writes require the seller or administrator role; checkout requires the buyer role, while category writes require the administrator role.

Registering creates a buyer account. Demo credentials are inserted by `database/seeds/development_seed.sql` and are available only in the development database. Passwords continue to use Node.js `scrypt`; the database stores a SHA-256 hash of each opaque Bearer token, and sessions remain valid until logout. Sessions, listings, auctions, bids, orders and favorites survive API restarts. Apply migrations `001` through `004` before starting the API, then run the development seed; see [`database/migrations/README.md`](../../database/migrations/README.md). Unit tests use in-memory repositories. Sellers can update or remove only their own fixed-price listings; administrators can manage all listings.

The frontend defaults to `http://localhost:3000`; set `VITE_API_URL` to override it. The API allows `http://localhost:5173` and `http://127.0.0.1:5173` by default; set `FRONTEND_URL` to a comma-separated list to change the allowed frontend origins. `FRONTEND_ORIGIN` is still accepted as a compatibility fallback.

## Project setup

```bash
$ pnpm install
```

## Compile and run the project

```bash
# development
$ pnpm run start

# watch mode
$ pnpm run start:dev

# production mode
$ pnpm run start:prod
```

## Run tests

```bash
# unit tests
$ pnpm run test

# e2e tests
$ pnpm run test:e2e

# test coverage
$ pnpm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ pnpm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observer](https://observer.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
