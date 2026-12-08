# API Reference

Base URL: `http://localhost:3000`

All endpoints return JSON. Authentication endpoints are public; user and store endpoints require a valid token (coming soon).

---

## Admin

All admin endpoints require a valid admin token.

### List Seller Requests

`GET /admin/seller-requests`

**Example**

```
http://localhost:3000/admin/seller-requests
```

**Response `200`**

```json
{
  "message": "This action lists all seller requests"
}
```

---

### Review Seller Request

Approve or reject a pending seller request.

`PUT /admin/seller-requests/:id`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Seller request ID |

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `status` | string | Yes | `approved` or `rejected` |
| `reason` | string | No | Optional note |

**Example**

```powershell
$body = '{"status":"approved"}'
Invoke-RestMethod -Uri "http://localhost:3000/admin/seller-requests/1" -Method PUT -ContentType "application/json" -Body $body
```

**Response `200`**

```json
{
  "message": "This action reviews seller request 1 with status: approved"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Invalid status value |
| `404` | Request not found |

---

### List Users

`GET /admin/user`

**Example**

```
http://localhost:3000/admin/user
```

**Response `200`**

```json
{
  "message": "This action lists all user"
}
```

> **Planned:** Will return `[{ id, email, firstName, lastName, phone, roles }]`.

---

### Update User Roles

`PUT /admin/user/:id/roles`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | User ID |

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `roles` | string[] | Yes | Array of role names, e.g. `["admin", "seller"]` |

**Example**

```powershell
$body = '{"roles":["user","seller"]}'
Invoke-RestMethod -Uri "http://localhost:3000/admin/user/5/roles" -Method PUT -ContentType "application/json" -Body $body
```

**Response `200`**

```json
{
  "message": "This action updates roles for user 5 to: buyer, seller"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Empty roles array |
| `404` | User not found |

---

### Get Audit Logs

`GET /admin/audit-logs`

**Example**

```
http://localhost:3000/admin/audit-logs
```

**Response `200`**

```json
{
  "message": "This action returns audit logs"
}
```

> **Planned:** Will return `[{ id, userId, action, entityType, entityId, createdAt }]`.

---

### List Reports

`GET /admin/reports`

**Example**

```
http://localhost:3000/admin/reports
```

**Response `200`**

```json
{
  "message": "This action returns all reports"
}
```

> **Planned:** Will return `[{ id, reportedBy, productId, reviewId, reason, status }]`.

---

### Update Report

`PUT /admin/reports/:id`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Report ID |

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `status` | string | Yes | `resolved` or `dismissed` |
| `note` | string | No | Admin's note |

**Example**

```powershell
$body = '{"status":"resolved","note":"Removed duplicate listing"}'
Invoke-RestMethod -Uri "http://localhost:3000/admin/reports/2" -Method PUT -ContentType "application/json" -Body $body
```

**Response `200`**

```json
{
  "message": "This action updates report 2"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Invalid status value |
| `404` | Report not found |

---

## Auctions

Auction endpoints are scoped to a listing. Bid and offer endpoints are scoped to an auction.

### Get Current Auction

Return the active or scheduled auction for a listing.

`GET /listing/:id/auction`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Listing ID |

**Example**

```
http://localhost:3000/listing/1/auction
```

**Response `200`**

```json
{
  "message": "This action returns the active auction for product 1"
}
```

> **Planned:** Will return `{ id, productId, startingPrice, currentPrice, minimumIncrement, startTime, endTime, status }`.

**Errors**

| Status | Condition |
|---|---|
| `404` | No auction for this listing |

---

### Create Auction

Create a new auction for a listing. Seller only.

`POST /listing/:id/auction`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Listing ID |

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `startingPrice` | number | Yes | Minimum 1 |
| `minimumIncrement` | number | Yes | Minimum 1 |
| `startTime` | string (ISO 8601) | Yes | Auction start time |
| `endTime` | string (ISO 8601) | Yes | Auction end time |

**Example**

```powershell
$body = '{"startingPrice":50,"minimumIncrement":5,"startTime":"2025-01-15T10:00:00Z","endTime":"2025-01-15T18:00:00Z"}'
Invoke-RestMethod -Uri "http://localhost:3000/listing/1/auction" -Method POST -ContentType "application/json" -Body $body
```
> **Note**: Auth isnt fully implemented yet so you will get a 403 error unless you remove the seller guard for testing

**Response `201`**

```json
{
  "message": "This action creates an auction for product 1"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Invalid dates, missing fields |
| `403` | Not the listing owner |
| `409` | Listing already has an active auction |

---

### Update Auction

Update auction details before start. Seller only.

`PUT /listing/:id/auction`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Listing ID |

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `startingPrice` | number | No | New starting price |
| `minimumIncrement` | number | No | New minimum increment |
| `startTime` | string (ISO 8601) | No | New start time |
| `endTime` | string (ISO 8601) | No | New end time |

**Example**

```powershell
$body = '{"endTime":"2025-01-16T18:00:00Z"}'
Invoke-RestMethod -Uri "http://localhost:3000/listing/1/auction" -Method PUT -ContentType "application/json" -Body $body
```
> **Note**: Auth isnt fully implemented yet so you will get a 403 error unless you remove the seller guard for testing

**Response `200`**

```json
{
  "message": "This action updates the auction for product 1"
}
```

**Errors**

| Status | Condition |
|---|---|
| `403` | Not the listing owner |
| `409` | Auction already started |

---

### Cancel Auction

Cancel a scheduled auction. Seller only.

`DELETE /listing/:id/auction`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Listing ID |

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/listing/1/auction" -Method DELETE
```
> **Note**: Auth isnt fully implemented yet so you will get a 403 error unless you remove the seller guard for testing

**Response `200`**

```json
{
  "message": "This action cancels the auction for product 1"
}
```

**Errors**

| Status | Condition |
|---|---|
| `403` | Not the listing owner |
| `404` | No auction for this listing |
| `409` | Auction already active or ended |

---

### Place Bid

Place a bid on an active auction.

`POST /auction/:id/bids`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Auction ID |

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `amount` | number | Yes | Bid amount (must exceed current price by minimum increment) |

**Example**

```powershell
$body = '{"amount":75}'
Invoke-RestMethod -Uri "http://localhost:3000/auction/1/bids" -Method POST -ContentType "application/json" -Body $body
```

**Response `201`**

```json
{
  "message": "This action places a bid of 75 on auction 1"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Bid below minimum increment |
| `403` | Bidding on own listing |
| `409` | Auction not active |

---

### Get Bids

Return bid history for an auction. Participants only.

`GET /auction/:id/bids`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Auction ID |

**Example**

```
http://localhost:3000/auction/1/bids
```

**Response `200`**

```json
{
  "message": "This action returns bid history for auction 1"
}
```

> **Planned:** Will return `[{ id, bidderId, amount, createdAt }]`.

**Errors**

| Status | Condition |
|---|---|
| `403` | Not a participant in this auction |
| `404` | Auction not found |

---

### Get Offer

Return the current offer status for an auction.

`GET /auction/:id/offer`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Auction ID |

**Example**

```
http://localhost:3000/auction/1/offer
```

**Response `200`**

```json
{
  "message": "This action returns the current offer status for auction 1"
}
```

> **Planned:** Will return `{ id, buyerId, finalPrice, status, awardedAt, offerExpiresAt }`.

**Errors**

| Status | Condition |
|---|---|
| `404` | No offer for this auction |

---

### Accept Offer

Accept the purchase offer and start checkout. Winner only.

`PUT /auction/:id/offer/accept`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Auction ID |

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/auction/1/offer/accept" -Method PUT
```

**Response `200`**

```json
{
  "message": "This action accepts the offer on auction 1 and starts checkout"
}
```

**Errors**

| Status | Condition |
|---|---|
| `403` | Not the winning bidder |
| `409` | Offer already expired or accepted |

---

## Authentication

### Register

Create a new user account.

`POST /auth/register`

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `email` | string | Yes | Valid email address |
| `password` | string | Yes | Minimum 8 characters |
| `firstName` | string | Yes | First name |
| `lastName` | string | Yes | Last name |

**Example**

Windows (PowerShell):

```powershell
$body = '{"email":"nelit@test.com","password":"secret123","firstName":"Nelit","lastName":"Vlorzas","phone":"12345"}'
Invoke-RestMethod -Uri "http://localhost:3000/auth/register" -Method POST -ContentType "application/json" -Body $body
```

Linux / macOS:

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"nelit@test.com","password":"secret123","firstName":"Nelit","lastName":"Vlorzas","phone":"12345"}'
```

**Response `201`**

```json
{
  "message": "This action registers a new user"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Missing required field, invalid email, etc. |

---

### Login

Authenticate an existing user.

`POST /auth/login`

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `email` | string | Yes | Registered email |
| `password` | string | Yes | Account password |

**Example**

Windows (PowerShell):

```powershell
$body = '{"email":"nelit@test.com","password":"secret123"}'
Invoke-RestMethod -Uri "http://localhost:3000/auth/login" -Method POST -ContentType "application/json" -Body $body
```

Linux / macOS:

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"nelit@test.com","password":"secret123"}'
```

**Response `200`**

```json
{
  "message": "This action logs in a user"
}
```

> **Planned:** Will return a JWT token and user object.

**Errors**

| Status | Condition |
|---|---|
| `400` | Missing field, invalid email format |
| `401` | Invalid credentials *(planned)* |

---

### Logout

Revoke the current session token.

`POST /auth/logout`

**Headers**

| Header | Required | Description |
|---|---|---|
| `Authorization` | Yes | `Bearer <token>` |

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/auth/logout" -Method POST -Headers @{Authorization="Bearer <token>"}
```

**Response `200`**

```json
{
  "message": "This action logs out a user"
}
```

**Errors**

| Status | Condition |
|---|---|
| `401` | Missing or invalid token |

---

## Cart

All cart endpoints require a valid user token.

### Get Cart

Return the current user's cart.

`GET /cart`

**Example**

```
http://localhost:3000/cart
```

**Response `200`**

```json
{
  "message": "This action returns the current cart"
}
```

> **Planned:** Will return `{ cartId, items: [{ id, quantity }] }`.

---

### Add Item

Add a product to the cart.

`POST /cart/items`

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `listingId` | integer | Yes | Product to add |
| `quantity` | integer | Yes | Quantity (minimum 1) |

**Example**

```powershell
$body = '{"listingId":1,"quantity":2}'
Invoke-RestMethod -Uri "http://localhost:3000/cart/items" -Method POST -ContentType "application/json" -Body $body
```

**Response `201`**

```json
{
  "message": "This action adds an item to the cart"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Missing fields, quantity < 1 |
| `404` | Product not found |

---

### Update Item

Update the quantity of a cart item.

`PATCH /cart/items/:id`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Cart item ID |

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `quantity` | integer | Yes | New quantity (minimum 1) |

**Example**

```powershell
$body = '{"quantity":5}'
Invoke-RestMethod -Uri "http://localhost:3000/cart/items/1" -Method PATCH -ContentType "application/json" -Body $body
```

**Response `200`**

```json
{
  "message": "This action updates cart item 1"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Quantity < 1 |
| `404` | Cart item not found |

---

### Remove Item

Remove a single item from the cart.

`DELETE /cart/items/:id`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Cart item ID |

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/cart/items/1" -Method DELETE
```

**Response `200`**

```json
{
  "message": "This action removes cart item 1"
}
```

**Errors**

| Status | Condition |
|---|---|
| `404` | Cart item not found |

---

### Clear Cart

Remove all items from the cart.

`DELETE /cart`

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/cart" -Method DELETE
```

**Response `200`**

```json
{
  "message": "This action clears the entire cart"
}
```

---

## Category

Create, update, and delete require admin access. Listing and viewing are public.

### List Categories

`GET /category`

**Example**

```
http://localhost:3000/category
```

**Response `200`**

```json
{
  "message": "This action returns all category"
}
```

> **Planned:** Will return `[{ id, name, parentCategoryId }]`.

---

### Get Category

`GET /category/:id`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Category ID |

**Example**

```
http://localhost:3000/category/1
```

**Response `200`**

```json
{
  "message": "This action returns a #1 category"
}
```

> **Planned:** Will return `{ id, name, parentCategoryId }`.

**Errors**

| Status | Condition |
|---|---|
| `404` | Category not found |

---

### Create Category

Admin only.

`POST /category`

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | Category name |
| `parentCategoryId` | integer | No | Parent category for subcategories |

**Example**

```powershell
$body = '{"name":"Electronics"}'
Invoke-RestMethod -Uri "http://localhost:3000/category" -Method POST -ContentType "application/json" -Body $body
```
> **Note**: Auth isnt fully implemented yet so you will get a 403 error unless you remove the admin guard for testing

**Response `201`**

```json
{
  "message": "This action adds a new category"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Missing or empty `name` |
| `403` | Not an admin |
| `404` | `parentCategoryId` does not exist |

---

### Update Category

Admin only. All fields optional.

`PATCH /category/:id`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Category ID |

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `name` | string | No | New category name |
| `parentCategoryId` | integer | No | New parent category |

**Example**

```powershell
$body = '{"name":"Consumer Electronics"}'
Invoke-RestMethod -Uri "http://localhost:3000/category/1" -Method PATCH -ContentType "application/json" -Body $body
```
> **Note**: Auth isnt fully implemented yet so you will get a 403 error unless you remove the admin guard for testing

**Response `200`**

```json
{
  "message": "This action updates a #1 category"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Empty `name` |
| `403` | Not an admin |
| `404` | Category not found |

---

### Delete Category

Admin only.

`DELETE /category/:id`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Category ID |

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/category/3" -Method DELETE
```
> **Note**: Auth isnt fully implemented yet so you will get a 403 error unless you remove the admin guard for testing

**Response `200`**

```json
{
  "message": "This action removes a #3 category"
}
```

**Errors**

| Status | Condition |
|---|---|
| `403` | Not an admin |
| `404` | Category not found |

---

# Listing

Create, update, and delete require seller access. Listing and viewing are public.

### List Listings

`GET /listing`

> **Planned:** Query params for filtering — `?categoryId=1&status=active&search=iphone&page=1&limit=20`

**Example**

```
http://localhost:3000/listing
```

**Response `200`**

```json
{
  "message": "This action returns all listing"
}
```

> **Planned:** Will return `[{ id, sellerId, name, description, saleType, price, categoryId, location, imageUrl, stockQuantity, status }]`.

---

### Get Listing

`GET /listing/:id`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Listing ID |

**Example**

```
http://localhost:3000/listing/1
```

**Response `200`**

```json
{
  "message": "This action returns a #1 listing"
}
```

> **Planned:** Will return `{ id, sellerId, name, description, saleType, price, categoryId, location, imageUrl, stockQuantity, status }`.

**Errors**

| Status | Condition |
|---|---|
| `404` | Listing not found |

---

### Create Listing

Seller only.

`POST /listing`

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `name` | string | Yes | Listing title |
| `description` | string | Yes | Item description |
| `saleType` | string | Yes | `FIXED_PRICE` or `AUCTION` |
| `price` | number | No | Price (required for FIXED_PRICE, ≥ 0) |
| `stockQuantity` | integer | Yes | Available units (≥ 0) |
| `categoryId` | integer | Yes | Must reference an existing category |
| `location` | string | Yes | Location of the item |
| `imageUrl` | string | No | URL to item photo |

**Example**

```powershell
$body = '{"title":"Herman Miller Aeron","description":"Size B, great condition","saleType":"FIXED_PRICE","price":450,"stockQuantity":1,"categoryId":2,"location":"Munich"}'
Invoke-RestMethod -Uri "http://localhost:3000/listing" -Method POST -ContentType "application/json" -Body $body
```
> **Note**: No seller guard implemented

**Response `201`**

```json
{
  "message": "This action adds a new listing"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Missing required field, negative price/stock |
| `403` | Not a seller |
| `404` | Category not found |

---

### Update Listing

Seller only. All fields optional.

`PATCH /listing/:id`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Listing ID |

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `name` | string | No | New title |
| `description` | string | No | New description |
| `price` | number | No | New price (≥ 0) |
| `stockQuantity` | integer | No | New stock (≥ 0) |
| `categoryId` | integer | No | New category |
| `location` | string | No | New location |
| `imageUrl` | string | No | New image URL |

**Example**

```powershell
$body = '{"price":380}'
Invoke-RestMethod -Uri "http://localhost:3000/listing/2" -Method PATCH -ContentType "application/json" -Body $body
```
> **Note**: No seller guard implemented

**Response `200`**

```json
{
  "message": "This action updates a #2 listing"
}
```

**Errors**

| Status | Condition |
|---|---|
| `403` | Not the listing owner |
| `404` | Listing not found |

---

### Delete Listing

Seller only.

`DELETE /listing/:id`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Listing ID |

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/listing/2" -Method DELETE
```
> **Note**: No seller guard implemented

**Response `200`**

```json
{
  "message": "This action removes a #2 listing"
}
```

**Errors**

| Status | Condition |
|---|---|
| `403` | Not the listing owner |
| `404` | Listing not found |

---

### Report Listing

Report a listing as spam, fake, or inappropriate.

`POST /listing/:id/reports`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Listing ID |

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `reason` | string | Yes | `spam`, `fake`, `inappropriate`, or `other` |
| `description` | string | No | Additional details |

**Example**

```powershell
$body = '{"reason":"fake","description":"Seller does not respond, photo is stolen"}'
Invoke-RestMethod -Uri "http://localhost:3000/listing/5/reports" -Method POST -ContentType "application/json" -Body $body
```

**Response `201`**

```json
{
  "message": "This action reports product 5"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Invalid reason |
| `404` | Listing not found |

---

### Get Reviews for Listing

`GET /listing/:id/reviews`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Listing ID |

**Example**

```
http://localhost:3000/listing/1/reviews
```

**Response `200`**

```json
{
  "message": "This action returns reviews for product 1"
}
```

> **Planned:** Will return `[{ reviewId, userId, id, rating, comment, createdAt }]`.

---

### Get Single Review

`GET /listing/:id/reviews/:reviewId`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Listing ID |
| `reviewId` | integer | Review ID |

**Example**

```
http://localhost:3000/listing/1/reviews/3
```

**Response `200`**

```json
{
  "message": "This action returns review 3"
}
```

**Errors**

| Status | Condition |
|---|---|
| `404` | Review not found |

---

## Orders

Order creation and viewing require a valid user token. Shipment actions require seller access.

### Create Order

Checkout from cart or accept an auction offer.

`POST /order`

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `source` | string | Yes | `cart` or `auction` |
| `auctionId` | integer | No | Required if source is `auction` |

**Example**

```powershell
$body = '{"source":"cart"}'
Invoke-RestMethod -Uri "http://localhost:3000/order" -Method POST -ContentType "application/json" -Body $body
```

**Response `201`**

```json
{
  "message": "This action adds a new order"
}
```

> **Planned:** Will return `{ id, status, totalAmount, createdAt, items: [...] }`.

**Errors**

| Status | Condition |
|---|---|
| `400` | Invalid source, missing auctionId |
| `409` | Insufficient stock |

---

### List Orders

Return the authenticated user's orders.

`GET /order`

**Example**

```
http://localhost:3000/order
```

**Response `200`**

```json
{
  "message": "This action returns all order"
}
```

> **Planned:** Will return `[{ id, status, totalAmount, createdAt }]`.

---

### Get Order

`GET /order/:id`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Order ID |

**Example**

```
http://localhost:3000/order/1
```

**Response `200`**

```json
{
  "message": "This action returns a #1 order"
}
```

> **Planned:** Will return `{ id, status, totalAmount, createdAt, sellerOrders: [...] }`.

**Errors**

| Status | Condition |
|---|---|
| `404` | Order not found |

---

### Get Order Items

`GET /order/:id/items`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Order ID |

**Example**

```
http://localhost:3000/order/1/items
```

**Response `200`**

```json
{
  "message": "This action returns items for order 1"
}
```

> **Planned:** Will return `[{ id, productId, quantity, unitPrice, subtotal }]`.

---

### Initiate Payment

Start the payment process for an order.

`POST /order/:id/payments`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Order ID |

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/order/1/payments" -Method POST
```

**Response `201`**

```json
{
  "message": "This action initiates payment for order 1"
}
```

**Errors**

| Status | Condition |
|---|---|
| `404` | Order not found |
| `409` | Payment already in progress |

---

### Get Payments

Return payment history for an order.

`GET /order/:id/payments`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Order ID |

**Example**

```
http://localhost:3000/order/1/payments
```

**Response `200`**

```json
{
  "message": "This action returns payment history for order 1"
}
```

> **Planned:** Will return `[{ id, amount, status, createdAt }]`.

---

### Get Shipment

Return shipment details for an order.

`GET /order/:id/shipment`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Order ID |

**Example**

```
http://localhost:3000/order/1/shipment
```

**Response `200`**

```json
{
  "message": "This action returns shipment details for order 1"
}
```

> **Planned:** Will return `{ id, status, shippedAt, deliveredAt }`.

---

### Mark Shipped

Seller only. Mark the order as shipped.

`PUT /order/:id/shipment`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Order ID |

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/order/1/shipment" -Method PUT
```

**Response `200`**

```json
{
  "message": "This action marks order 1 as shipped"
}
```

**Errors**

| Status | Condition |
|---|---|
| `403` | Not the seller |
| `404` | Order not found |
| `409` | Order not in PROCESSING status |

---

### Mark Delivered

Seller only. Mark the order as delivered.

`PUT /order/:id/shipment/deliver`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Order ID |

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/order/1/shipment/deliver" -Method PUT
```
> **Note**: Auth isnt fully implemented yet so you will get a 403 error unless you remove the seller guard for testing

**Response `200`**

```json
{
  "message": "This action marks order 1 as delivered"
}
```

**Errors**

| Status | Condition |
|---|---|
| `403` | Not the seller |
| `404` | Order not found |
| `409` | Order not in SHIPPED status |

---

### Request Return

Buyer requests a return for an order item.

`POST /order/:id/items/:itemId/returns`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Order ID |
| `itemId` | integer | Order item ID |

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/order/1/items/3/returns" -Method POST
```

**Response `201`**

```json
{
  "message": "This action requests a return for item 3 in order 1"
}
```

**Errors**

| Status | Condition |
|---|---|
| `403` | Not the buyer |
| `404` | Order item not found |
| `409` | Return window expired, already returned |

---

### Get Return Status

`GET /order/:id/items/:itemId/returns`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Order ID |
| `itemId` | integer | Order item ID |

**Example**

```
http://localhost:3000/order/1/items/3/returns
```

**Response `200`**

```json
{
  "message": "This action returns the return status for item 3 in order 1"
}
```

> **Planned:** Will return `{ id, status, requestedAt, sellerReceivedAt, refundedAt }`.

---

### Confirm Return Receipt

Seller only. Confirm the returned item was received.

`PUT /order/:id/items/:itemId/returns`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Order ID |
| `itemId` | integer | Order item ID |

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/order/1/items/3/returns" -Method PUT
```
> **Note**: Auth isnt fully implemented yet so you will get a 403 error unless you remove the seller guard for testing

**Response `200`**

```json
{
  "message": "This action confirms receipt of return for item 3 in order 1"
}
```

**Errors**

| Status | Condition |
|---|---|
| `403` | Not the seller |
| `404` | Return not found |
| `409` | Already confirmed |

---

### Write Review

Buyer reviews a delivered order item.

`POST /order/:id/items/:itemId/reviews`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Order ID |
| `itemId` | integer | Order item ID |

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `rating` | integer | Yes | 1 to 5 |
| `comment` | string | No | Optional review text |

**Example**

```powershell
$body = '{"rating":5,"comment":"Great condition, fast shipping"}'
Invoke-RestMethod -Uri "http://localhost:3000/order/1/items/3/reviews" -Method POST -ContentType "application/json" -Body $body
```

**Response `201`**

```json
{
  "message": "This action creates a review for item 3 in order 1"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Rating out of range |
| `403` | Not the buyer, order not delivered |
| `409` | Already reviewed this item |

---

### Cancel Order

Buyer cancels an order within 24 hours of payment.

`PUT /order/:id/cancel`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Order ID |

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/order/1/cancel" -Method PUT
```

**Response `200`**

```json
{
  "message": "This action cancels order 1"
}
```

**Errors**

| Status | Condition |
|---|---|
| `403` | Not the buyer |
| `404` | Order not found |
| `409` | Past 24h window, seller already processing |

---

## Review

### Get Review

`GET /reviews/:id`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Review ID |

**Example**

```
http://localhost:3000/reviews/1
```

**Response `200`**

```json
{
  "message": "This action returns review 1"
}
```

> **Planned:** Will return `{ id, rating, comment, productId, createdAt }`.

**Errors**

| Status | Condition |
|---|---|
| `404` | Review not found |

---

### Report Review

Report a review as spam, fake, or inappropriate.

`POST /reviews/:id/reports`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Review ID |

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `reason` | string | Yes | `spam`, `fake`, `inappropriate`, or `other` |
| `description` | string | No | Additional details |

**Example**

```powershell
$body = '{"reason":"spam","description":"Obvious fake review for competition"}'
Invoke-RestMethod -Uri "http://localhost:3000/reviews/3/reports" -Method POST -ContentType "application/json" -Body $body
```

**Response `201`**

```json
{
  "message": "This action reports review 3"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Invalid reason |
| `404` | Review not found |

---

## Support

### Create Ticket

Submit a support ticket.

`POST /support/tickets`

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `subject` | string | Yes | Ticket subject |
| `message` | string | Yes | Description of the issue |
| `orderId` | integer | No | Related order (if applicable) |

**Example**

```powershell
$body = '{"subject":"Item never arrived","message":"Order was marked delivered 3 days ago but I have not received it","orderId":5}'
Invoke-RestMethod -Uri "http://localhost:3000/support/tickets" -Method POST -ContentType "application/json" -Body $body
```

**Response `201`**

```json
{
  "message": "This action creates a support ticket"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Missing subject or message |

---

### List Tickets

Return the authenticated user's tickets.

`GET /support/tickets`

**Example**

```
http://localhost:3000/support/tickets
```

**Response `200`**

```json
{
  "message": "This action returns tickets for the current user"
}
```

> **Planned:** Will return `[{ id, subject, status, createdAt }]`.

---

### Get Ticket

`GET /support/tickets/:id`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Ticket ID |

**Example**

```
http://localhost:3000/support/tickets/1
```

**Response `200`**

```json
{
  "message": "This action returns ticket 1"
}
```

> **Planned:** Will return `{ id, subject, message, status, assignedTo, createdAt }`.

**Errors**

| Status | Condition |
|---|---|
| `404` | Ticket not found |

---

## User

All user endpoints require a valid user token.

### Get Profile

Return the authenticated user's profile.

`GET /users/me`

**Example**

```
http://localhost:3000/users/me
```

**Response `200`**

```json
{
  "message": "This action returns the user profile with id: 1"
}
```

> **Planned:** Will return `{ id, email, firstName, lastName, phone, storeId }`.

---

### Update Profile

Update the authenticated user's profile. All fields optional.

`PUT /users/me`

**Request Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `firstName` | string | No | First name |
| `lastName` | string | No | Last name |
| `email` | string | No | Valid email address |
| `phone` | string | No | Phone number |

**Example**

Windows (PowerShell):

```powershell
$body = '{"firstName":"Nelly"}'
Invoke-RestMethod -Uri "http://localhost:3000/users/me" -Method PUT -ContentType "application/json" -Body $body
```

Linux / macOS:

```bash
curl -X PUT http://localhost:3000/users/me \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Nelly"}'
```

**Response `200`**

```json
{
  "message": "This action updates the user profile with id: 1"
}
```

**Errors**

| Status | Condition |
|---|---|
| `400` | Invalid email format |

---

### Get Notifications

`GET /user/me/notifications`

**Example**

```
http://localhost:3000/user/me/notifications
```

**Response `200`**

```json
{
  "message": "This action returns notifications for the current user"
}
```

> **Planned:** Will return `[{ id, title, message, isRead, createdAt }]`.

---

### Get Unread Count

`GET /user/me/notifications/unread/count`

**Example**

```
http://localhost:3000/user/me/notifications/unread/count
```

**Response `200`**

```json
{
  "message": "This action returns the unread notification count"
}
```

> **Planned:** Will return `{ count: 3 }`.

---

### Mark Notification Read

`PUT /user/me/notifications/:id/read`

**Path Parameters**

| Param | Type | Description |
|---|---|---|
| `id` | integer | Notification ID |

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/user/me/notifications/5/read" -Method PUT
```
> **Note**: Returns 500 until auth middleware is implemented. The endpoint reads req.user.id which is not yet set by a JWT guard.

**Response `200`**

```json
{
  "message": "This action marks notification 5 as read"
}
```

**Errors**

| Status | Condition |
|---|---|
| `404` | Notification not found |

---

### Request Seller Role

Submit a request to become a seller. Maximum 3 attempts.

`POST /user/seller-request`

**Example**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/user/seller-request" -Method POST
```
> **Note**: Returns 500 until auth middleware is implemented. The endpoint reads req.user.id which is not yet set by a JWT guard.

**Response `201`**

```json
{
  "message": "Seller role requested for user 1"
}
```

**Errors**

| Status | Condition |
|---|---|
| `409` | Already a seller, pending request exists, or 3 rejections reached |

---

### Get Seller Request Status

`GET /user/seller-request`

**Example**

```
http://localhost:3000/user/seller-request
```
> **Note**: Returns 500 until auth middleware is implemented. The endpoint reads req.user.id which is not yet set by a JWT guard.

**Response `200`**

```json
{
  "message": "This action returns the seller request for user 1"
}
```

> **Planned:** Will return `{ id, status, submittedAt, reviewedAt }`.

**Errors**

| Status | Condition |
|---|---|
| `404` | No seller request found |
