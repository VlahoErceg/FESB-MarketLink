# MarketLink – Database Documentation

## 1. Overview

This document describes a proposed PostgreSQL schema for the agreed MarketLink workflows. It complements the logical model in [ER-DIAGRAM.md](ER-DIAGRAM.md); it does not claim that the database has already been implemented.

The schema covers buyer, seller and administrator accounts; seller approval; fixed-price sales and auctions; multi-seller orders; simulated payments, returns, reviews and in-app outbid notifications. Support and moderation tables from the original proposal are retained as supporting scope.

## 2. Database Tables

### 2.1 `users`

Stores registered user account information.

| Column        | Data type                   | Constraints                         |
| :------------ | :-------------------------- | :---------------------------------- |
| user_id       | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| email         | character varying           | NOT NULL, UNIQUE                    |
| password_hash | character varying           | NOT NULL                            |
| first_name    | character varying           | NOT NULL                            |
| last_name     | character varying           | NOT NULL                            |
| phone         | character varying           | NULL                                |
| is_active     | boolean                     | NOT NULL, DEFAULT true              |
| created_at    | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at    | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

### 2.2 `roles`

Stores the roles available in the application.

| Column      | Data type         | Constraints                      |
| :---------- | :---------------- | :------------------------------- |
| role_id     | integer           | PK, GENERATED ALWAYS AS IDENTITY |
| role_name   | character varying | NOT NULL, UNIQUE                 |
| description | text              | NULL                             |

### 2.3 `user_roles`

Associates users with their assigned roles.

| Column      | Data type                   | Constraints                         |
| :---------- | :-------------------------- | :---------------------------------- |
| user_id     | integer                     | PK, FK → users.user_id              |
| role_id     | integer                     | PK, FK → roles.role_id              |
| assigned_at | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

The table uses a composite primary key consisting of `user_id` and `role_id`.

### 2.4 `seller_requests`

Stores requests from buyers who want to become sellers.

| Column           | Data type                   | Constraints                         |
| :--------------- | :-------------------------- | :---------------------------------- |
| seller_request_id | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| user_id          | integer                     | FK → users.user_id                  |
| reviewed_by      | integer                     | FK → users.user_id, NULL            |
| request_number   | integer                     | NOT NULL, CHECK 1–3                 |
| status           | character varying           | NOT NULL, DEFAULT 'PENDING', CHECK  |
| submitted_at     | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| reviewed_at      | timestamp without time zone | NULL                                |

Request status can be `PENDING`, `APPROVED` or `REJECTED`. A unique constraint on `(user_id, request_number)` preserves each user's request sequence. A user may submit at most three requests in total; the limit must be enforced transactionally.

### 2.5 `categories`

Stores product categories and their hierarchy.

| Column             | Data type         | Constraints                       |
| :----------------- | :---------------- | :-------------------------------- |
| category_id        | integer           | PK, GENERATED ALWAYS AS IDENTITY  |
| name               | character varying | NOT NULL, UNIQUE                  |
| description        | text              | NULL                              |
| parent_category_id | integer           | FK → categories.category_id, NULL |

A category can have a parent category, allowing hierarchical organization.

### 2.6 `products`

Stores products offered by sellers.

| Column         | Data type                   | Constraints                         |
| :------------- | :-------------------------- | :---------------------------------- |
| product_id     | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| seller_id      | integer                     | FK → users.user_id                  |
| category_id    | integer                     | FK → categories.category_id         |
| name           | character varying           | NOT NULL                            |
| description    | text                        | NOT NULL                            |
| sale_type      | character varying           | NOT NULL, CHECK                     |
| price          | numeric                     | NULL, CHECK >= 0 when fixed-price   |
| stock_quantity | integer                     | NOT NULL, DEFAULT 0, CHECK >= 0     |
| unit           | character varying           | NULL                                |
| location       | character varying           | NOT NULL                            |
| image_url      | character varying           | NOT NULL                            |
| status         | character varying           | NOT NULL, DEFAULT 'ACTIVE', CHECK   |
| created_at     | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at     | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

Sale type can be `FIXED_PRICE` or `AUCTION`. Every product belongs to exactly one category. A `FIXED_PRICE` product requires a non-negative price; an `AUCTION` product has no fixed sale price and uses its auction's starting and current prices. Product status can be `ACTIVE`, `INACTIVE` or `ARCHIVED`; a product may also be permanently deleted.

### 2.7 `auctions`

Stores auction schedules and state for products sold by auction.

| Column            | Data type                   | Constraints                         |
| :---------------- | :-------------------------- | :---------------------------------- |
| auction_id        | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| product_id        | integer                     | FK → products.product_id            |
| starting_price    | numeric                     | NOT NULL, CHECK >= 0                |
| current_price     | numeric                     | NOT NULL, CHECK >= starting_price   |
| minimum_increment | numeric                     | NOT NULL, CHECK > 0                 |
| start_time        | timestamp without time zone | NOT NULL                            |
| end_time          | timestamp without time zone | NOT NULL, CHECK > start_time        |
| status            | character varying           | NOT NULL, CHECK                     |

Auction status can be `SCHEDULED`, `ACTIVE`, `ENDED` or `CANCELLED`. `current_price` starts at `starting_price`. Each auction sells one product unit. A product can have auction history, but only one scheduled or active auction and one unexpired winner offer may reserve it at a time.

### 2.8 `bids`

Stores accepted bids placed by users.

| Column     | Data type                   | Constraints                         |
| :--------- | :-------------------------- | :---------------------------------- |
| bid_id     | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| auction_id | integer                     | FK → auctions.auction_id            |
| bidder_id  | integer                     | FK → users.user_id                  |
| amount     | numeric                     | NOT NULL, CHECK >= 0                |
| created_at | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

The backend validates that the bidder is not the seller, the auction is active and within its scheduled times, and the bid meets the starting-price or minimum-increment rule.

### 2.9 `carts`

Stores customer shopping carts.

| Column      | Data type                   | Constraints                         |
| :---------- | :-------------------------- | :---------------------------------- |
| cart_id     | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| customer_id | integer                     | FK → users.user_id, UNIQUE          |
| created_at  | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at  | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

Each customer can have one shopping cart.

### 2.10 `cart_items`

Stores products and quantities added to shopping carts.

| Column       | Data type                   | Constraints                         |
| :----------- | :-------------------------- | :---------------------------------- |
| cart_item_id | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| cart_id      | integer                     | FK → carts.cart_id                  |
| product_id   | integer                     | FK → products.product_id            |
| quantity     | integer                     | NOT NULL, CHECK > 0                 |
| added_at     | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

A unique constraint on `(cart_id, product_id)` prevents the same product from appearing more than once as a separate cart item.

### 2.11 `orders`

Stores customer orders.

| Column           | Data type                   | Constraints                         |
| :--------------- | :-------------------------- | :---------------------------------- |
| order_id         | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| customer_id      | integer                     | FK → users.user_id                  |
| created_at       | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| status           | character varying           | NOT NULL, DEFAULT 'PENDING_PAYMENT', CHECK |
| total_amount     | numeric                     | NOT NULL, DEFAULT 0, CHECK >= 0     |
| shipping_address | text                        | NOT NULL                            |
| notes            | text                        | NULL                                |

Order status can be `PENDING_PAYMENT`, `CONFIRMED`, `PROCESSING`, `SHIPPED`, `DELIVERED` or `CANCELLED`. Order and payment statuses are tracked separately.

### 2.12 `seller_orders`

Groups an order's items by seller so each seller can manage only their fulfillment portion.

| Column             | Data type                   | Constraints                         |
| :----------------- | :-------------------------- | :---------------------------------- |
| seller_order_id    | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| order_id           | integer                     | FK → orders.order_id                |
| seller_id          | integer                     | FK → users.user_id                  |
| fulfillment_status | character varying           | NOT NULL, CHECK                     |
| created_at         | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

A unique constraint on `(order_id, seller_id)` permits one seller portion per seller in an order. After successful payment, fulfillment status follows `CONFIRMED`, `PROCESSING`, `SHIPPED` and `DELIVERED`.

### 2.13 `order_items`

Stores individual products included in orders.

| Column         | Data type         | Constraints                        |
| :------------- | :---------------- | :--------------------------------- |
| order_item_id  | integer           | PK, GENERATED ALWAYS AS IDENTITY   |
| seller_order_id | integer          | FK → seller_orders.seller_order_id |
| product_id     | integer           | FK → products.product_id           |
| quantity       | integer           | NOT NULL, CHECK > 0                |
| unit_price     | numeric           | NOT NULL, CHECK >= 0               |
| subtotal       | numeric           | NOT NULL, CHECK >= 0               |

The table stores the purchased product, quantity, unit price and subtotal. A unique constraint on `(seller_order_id, product_id)` prevents duplicate product rows in one seller portion. Prices are snapshots and do not change when a product is edited later.

### 2.14 `auction_winners`

Stores sequential purchase offers to the highest remaining valid bidder.

| Column           | Data type                   | Constraints                         |
| :--------------- | :-------------------------- | :---------------------------------- |
| winner_id        | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| auction_id       | integer                     | FK → auctions.auction_id            |
| buyer_id         | integer                     | FK → users.user_id                  |
| winning_bid_id   | integer                     | FK → bids.bid_id                    |
| final_price      | numeric                     | NOT NULL, CHECK >= 0                |
| order_id         | integer                     | FK → orders.order_id, NULL          |
| awarded_at       | timestamp without time zone | NOT NULL                            |
| status           | character varying           | NOT NULL, DEFAULT 'OFFER_PENDING', CHECK |
| offer_expires_at | timestamp without time zone | NOT NULL                            |

Offer status can be `OFFER_PENDING`, `PAYMENT_PENDING`, `PAID`, `PAYMENT_REJECTED`, `PAYMENT_TIMED_OUT` or `EXPIRED`. The order is null until checkout starts. Only one offer may be pending for an auction at a time, and at most one offer may become the paid winner.

### 2.15 `payments`

Stores payment attempts and their results.

| Column                | Data type                   | Constraints                         |
| :-------------------- | :-------------------------- | :---------------------------------- |
| payment_id            | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| order_id              | integer                     | FK → orders.order_id                |
| amount                | numeric                     | NOT NULL, CHECK >= 0                |
| payment_method        | character varying           | NOT NULL, DEFAULT 'simulated'       |
| status                | character varying           | NOT NULL, DEFAULT 'PENDING', CHECK  |
| transaction_reference | character varying           | UNIQUE, NULL                        |
| idempotency_key       | character varying           | NOT NULL, UNIQUE                   |
| created_at            | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

Payment status can be `PENDING`, `SUCCEEDED`, `REJECTED`, `TIMED_OUT` or `REFUNDED`. Payment is simulated; no real money or card data is processed.

### 2.16 `stock_reservations`

Tracks reserved product quantities during order processing.

| Column         | Data type                   | Constraints                         |
| :------------- | :-------------------------- | :---------------------------------- |
| reservation_id | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| order_item_id  | integer                     | FK → order_items.order_item_id      |
| quantity       | integer                     | NOT NULL, CHECK > 0                 |
| status         | character varying           | NOT NULL, DEFAULT 'RESERVED', CHECK |
| reserved_at    | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| expires_at     | timestamp without time zone | NOT NULL                            |

Reservation status can be `RESERVED`, `CONFIRMED`, `RELEASED` or `EXPIRED`. A pending payment reserves stock for 15 minutes.

### 2.17 `shipments`

Stores delivery information for individual order items.

| Column           | Data type                   | Constraints                            |
| :--------------- | :-------------------------- | :------------------------------------- |
| shipment_id      | integer                     | PK, GENERATED ALWAYS AS IDENTITY       |
| order_item_id    | integer                     | FK → order_items.order_item_id, UNIQUE |
| status           | character varying           | NOT NULL, CHECK                        |
| shipped_at       | timestamp without time zone | NULL                                   |
| delivered_at     | timestamp without time zone | NULL                                   |
| created_at       | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP    |

Shipment status can only be `SHIPPED` or `DELIVERED`. Courier integration and additional delivery statuses are out of scope.

### 2.18 `returns`

Stores return requests for delivered order items.

| Column             | Data type                   | Constraints                         |
| :----------------- | :-------------------------- | :---------------------------------- |
| return_id          | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| order_item_id      | integer                     | FK → order_items.order_item_id   |
| quantity           | integer                     | NOT NULL, CHECK > 0                 |
| status             | character varying           | NOT NULL, DEFAULT 'REQUESTED', CHECK |
| requested_at       | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| seller_received_at | timestamp without time zone | NULL                                |
| refunded_at        | timestamp without time zone | NULL                                |

Return status can be `REQUESTED`, `RECEIVED` or `REFUNDED`. The backend validates the 14-day window and that returned quantity does not exceed the delivered quantity. The simulated refund and inventory restoration occur after the seller confirms receipt.

### 2.19 `reviews`

Stores customer reviews of purchased products.

| Column        | Data type                   | Constraints                            |
| :------------ | :-------------------------- | :------------------------------------- |
| review_id     | integer                     | PK, GENERATED ALWAYS AS IDENTITY       |
| customer_id   | integer                     | FK → users.user_id                     |
| product_id    | integer                     | FK → products.product_id               |
| order_item_id | integer                     | FK → order_items.order_item_id, UNIQUE |
| rating        | integer                     | NOT NULL, CHECK 1–5                    |
| comment       | text                        | NULL                                   |
| created_at    | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP    |

The unique constraint on `order_item_id` allows only one review per order item.

### 2.20 `notifications`

Stores notifications sent to users.

| Column          | Data type                   | Constraints                         |
| :-------------- | :-------------------------- | :---------------------------------- |
| notification_id | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| user_id         | integer                     | FK → users.user_id                  |
| title           | character varying           | NOT NULL                            |
| message         | text                        | NOT NULL                            |
| is_read         | boolean                     | NOT NULL, DEFAULT false             |
| created_at      | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

Only in-app outbid notifications are supported; email and push notifications are out of scope.

### 2.21 `audit_logs`

Stores records of important actions performed in the application.

| Column      | Data type                   | Constraints                         |
| :---------- | :-------------------------- | :---------------------------------- |
| log_id      | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| user_id     | integer                     | FK → users.user_id, NULL            |
| action      | character varying           | NOT NULL                            |
| entity_type | character varying           | NOT NULL                            |
| entity_id   | integer                     | NULL                                |
| details     | text                        | NULL                                |
| created_at  | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

### 2.22 `support_tickets`

Stores customer support requests.

| Column      | Data type                   | Constraints                         |
| :---------- | :-------------------------- | :---------------------------------- |
| ticket_id   | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| user_id     | integer                     | FK → users.user_id                  |
| assigned_to | integer                     | FK → users.user_id, NULL            |
| subject     | character varying           | NOT NULL                            |
| description | text                        | NOT NULL                            |
| status      | character varying           | NOT NULL, DEFAULT 'open', CHECK     |
| created_at  | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at  | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

Ticket status can be `open`, `in_progress`, `resolved` or `closed`.

### 2.23 `reports`

Stores reports submitted by users about products or reviews.

| Column      | Data type                   | Constraints                         |
| :---------- | :-------------------------- | :---------------------------------- |
| report_id   | integer                     | PK, GENERATED ALWAYS AS IDENTITY    |
| reported_by | integer                     | FK → users.user_id                  |
| product_id  | integer                     | FK → products.product_id, NULL      |
| review_id   | integer                     | FK → reviews.review_id, NULL        |
| reason      | text                        | NOT NULL                            |
| status      | character varying           | NOT NULL, DEFAULT 'pending', CHECK  |
| created_at  | timestamp without time zone | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

A CHECK constraint ensures that each report refers to exactly one target: either a product or a review.

Report status can be `pending`, `under_review`, `accepted` or `rejected`.

## 3. Relationships

### 3.1 One-to-many relationships

- One user can have multiple orders.
- One user can have multiple products.
- One user can submit seller requests; an administrator may review them.
- One user can receive multiple notifications.
- One category can contain multiple products and subcategories.
- One product can have multiple auctions over time.
- One auction can receive multiple bids and purchase offers.
- One order is divided into seller orders; each seller order contains order items.
- One order can have multiple payment attempts.
- One product can have multiple reviews.
- One order item can have multiple stock reservations.
- An order item can have one shipment and one review, and may have multiple return records.

### 3.2 Many-to-many relationship

- Users and roles are connected through `user_roles`.

### 3.3 Other relationships

- Each buyer can have one cart.
- Each cart can contain multiple cart items.
- Users can create and be assigned support tickets.
- Users can submit reports about products or reviews.

## 4. Database Constraints

The database uses the following constraints:

- **PRIMARY KEY (PK):** uniquely identifies each record.
- **FOREIGN KEY (FK):** connects related tables.
- **NOT NULL:** requires a value in a column.
- **UNIQUE:** prevents duplicate values.
- **CHECK:** ensures that values satisfy defined conditions.
- **DEFAULT:** provides a default value when one is not supplied.

### 4.1 Automatically Generated IDs

Twenty-two tables use PostgreSQL identity columns with `GENERATED ALWAYS AS IDENTITY` for their primary keys.

The `user_roles` table uses a composite primary key and does not have an automatically generated ID column.

### 4.2 Referential Actions

The following `ON DELETE` rules are proposed for foreign keys:

| Table              | Column          | References                    | ON DELETE |
| :----------------- | :-------------- | :---------------------------- | :-------- |
| audit_logs         | user_id         | users.user_id                 | SET NULL  |
| auction_winners    | auction_id      | auctions.auction_id           | RESTRICT  |
| auction_winners    | buyer_id        | users.user_id                 | RESTRICT  |
| auction_winners    | winning_bid_id  | bids.bid_id                   | RESTRICT  |
| auction_winners    | order_id        | orders.order_id               | RESTRICT  |
| auctions           | product_id      | products.product_id           | RESTRICT  |
| bids               | auction_id      | auctions.auction_id           | RESTRICT  |
| bids               | bidder_id       | users.user_id                 | RESTRICT  |
| cart_items         | cart_id         | carts.cart_id                 | CASCADE   |
| cart_items         | product_id      | products.product_id           | CASCADE   |
| carts              | customer_id     | users.user_id                 | CASCADE   |
| categories         | parent_category_id | categories.category_id      | SET NULL  |
| notifications      | user_id         | users.user_id                 | CASCADE   |
| order_items        | product_id      | products.product_id           | RESTRICT  |
| order_items        | seller_order_id | seller_orders.seller_order_id | RESTRICT  |
| orders             | customer_id     | users.user_id                 | NO ACTION |
| payments           | order_id        | orders.order_id               | RESTRICT  |
| products           | category_id     | categories.category_id        | RESTRICT  |
| products           | seller_id       | users.user_id                 | NO ACTION |
| reports            | product_id      | products.product_id           | CASCADE   |
| reports            | reported_by     | users.user_id                 | NO ACTION |
| reports            | review_id       | reviews.review_id             | CASCADE   |
| returns            | order_item_id   | order_items.order_item_id     | RESTRICT  |
| reviews            | customer_id     | users.user_id                 | NO ACTION |
| reviews            | order_item_id   | order_items.order_item_id     | NO ACTION |
| reviews            | product_id      | products.product_id           | NO ACTION |
| seller_orders      | order_id        | orders.order_id               | RESTRICT  |
| seller_orders      | seller_id       | users.user_id                 | RESTRICT  |
| seller_requests    | reviewed_by     | users.user_id                 | SET NULL  |
| seller_requests    | user_id         | users.user_id                 | RESTRICT  |
| shipments          | order_item_id   | order_items.order_item_id     | RESTRICT  |
| stock_reservations | order_item_id   | order_items.order_item_id     | RESTRICT  |
| support_tickets    | assigned_to     | users.user_id                 | SET NULL  |
| support_tickets    | user_id         | users.user_id                 | NO ACTION |
| user_roles         | role_id         | roles.role_id                 | RESTRICT  |
| user_roles         | user_id         | users.user_id                 | CASCADE   |

`ON UPDATE` is proposed as `NO ACTION` for all listed foreign keys.

## 5. Business Rules Requiring Backend Validation

Some business rules require application-level validation and database transactions in addition to the constraints defined above:

- New accounts start as buyers. Only an administrator can approve or reject seller requests; a user may submit at most three requests in total.
- Only administrators can create or edit categories. A product belongs to exactly one category and is managed by its seller or an administrator.
- A `FIXED_PRICE` product requires a non-negative price; an `AUCTION` product uses auction prices and has no fixed sale price. The catalog supports title search, filters by category, sale type, location and fixed-price range, sorts by title or price, and paginates results.
- An auction sells one product unit. A seller can cancel only a `SCHEDULED` auction. A product can have multiple auctions over time, but no more than one `SCHEDULED` or `ACTIVE` auction at once. An auction with no bids ends without a winner; the seller may schedule another auction.
- Bids are accepted only during an active auction, cannot be placed by the seller, and must satisfy the starting-price or minimum-increment rule. Concurrent bids must be serialized so the current price cannot move backwards.
- When a new valid bid raises the price, earlier bidders whose highest bid is now lower receive an in-app notification. This is the only supported notification type; email and push are out of scope.
- The highest valid bidder receives a 24-hour purchase offer. Auction checkout uses the existing order and payment flow; once payment starts, the existing 15-minute timeout applies. If the offer expires or payment is rejected or times out, its order attempt is cancelled and the next-highest bidder receives an offer. The product cannot be sold elsewhere while an offer or its payment is pending.
- A multi-seller checkout creates one order and one payment flow, split into seller-specific order portions. Each seller can manage only their own portion.
- Inventory is reserved atomically while payment is pending. A reservation expires after 15 minutes; rejection, cancellation or expiry releases it no more than once.
- A successful payment confirms the order; a rejected payment cancels it. Repeated requests or payment events must not create another order or apply inventory changes or refunds twice. A late successful payment checks inventory again; if stock is available, the order continues, otherwise it is cancelled and a simulated refund is issued.
- A buyer may cancel a paid, confirmed order within 24 hours if processing has not started. Cancellation triggers a simulated refund and restores inventory once.
- Shipment statuses are only `SHIPPED` and `DELIVERED`. Buyers can view their own orders; sellers can view and update only their own order portions.
- A buyer may request a return for any reason within 14 days of delivery and sends the product to the seller. The seller confirms receipt before the simulated refund and inventory restoration; repeated processing must not apply either effect twice.
- Reviews require a delivered order item, contain a rating from 1 to 5 and an optional comment, and are limited to one per order item.
- Recommendations show active products from the viewed product's category without personal profiling. The number and total value of successful sales are derived from orders and scoped to the seller or administrator.
- The server verifies prices and stores checkout price snapshots. A buyer must confirm a changed price before purchase.

These rules must be enforced by the backend application and, where appropriate, database transactions.

The `updated_at` columns have a `DEFAULT CURRENT_TIMESTAMP` value, which sets their initial value when a row is inserted. This default does not automatically change the value when the row is updated. The backend must update these columns when modifying a record, unless a database trigger is implemented for that purpose.

## 6. Database Summary

- **Database management system:** PostgreSQL
- **Number of tables:** 23
- **Number of columns:** 151
- **Number of foreign keys:** 36
- **Identity primary keys:** 22
- **Composite primary keys:** 1
