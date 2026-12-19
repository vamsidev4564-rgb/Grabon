# SmartDeals

SmartDeals is an India-focused website for discovering useful coupons and deals from legitimate merchants. The product and technical decisions are documented in [`docs/`](docs/).

This repository uses npm workspaces to keep the Next.js website and Express API in one repository while keeping them as separate applications.

## Prerequisites

- Node.js 24 or newer
- npm

## Local setup

1. Install the dependencies from the repository root with `npm install`.
2. Create local environment files from `apps/web/.env.example` and `apps/api/.env.example`.
3. Start the API with `npm run dev:api`.
4. Start the website in another terminal with `npm run dev:web`.

## Connect MongoDB Atlas

1. Open [MongoDB Atlas](https://cloud.mongodb.com/) and select or create a project and a cluster. The free tier is suitable for local development.
2. Create a database user with read/write access to `smart_deal_discovery`. Add your current IP address to the project's Network Access list.
3. In the cluster, select **Connect**, then **Drivers**. Copy the Node.js connection string and replace its password placeholder. Use URL encoding for special characters in the password.
4. Put the connection string in `MONGODB_URI` in `apps/api/.env`. Include `smart_deal_discovery` as the database name in the URI.
5. Run `npm run dev:api` from the repository root. The API logs `MongoDB connected.` after a successful connection.
6. Open `http://localhost:5000/api/v1/health/ready` to check database readiness. It returns HTTP 200 when connected and HTTP 503 when disconnected.

The liveness endpoint at `/api/v1/health` works without a database in development. Production startup requires `MONGODB_URI`. See the [Atlas connection guide](https://www.mongodb.com/docs/atlas/driver-connection/) for details.

If Node.js cannot resolve Atlas SRV records, you can set `MONGODB_DNS_SERVERS` to a comma-separated list of DNS server IP addresses in the local API settings. Leave it blank when the default resolver works. This option changes DNS resolution for the API process.

Do not commit local `.env` files or credentials. The `.env.example` files contain configuration names and safe local defaults only.

## Free personal preview deployment

The Vercel Hobby project hosts `apps/web` for personal, non-commercial previews. The API is a separate Render web service configured by the repository's `render.yaml`; import the Blueprint from the repository root and choose the Free plan in Singapore. Render prompts for `MONGODB_URI` during initial Blueprint creation. Enter the URI directly in Render's environment form; never add it to this repository.

The Blueprint sets `NODE_ENV=production`, `NODE_VERSION=24.22.1`, and `FRONTEND_URL=https://grabon-omega.vercel.app`. After Render creates the service, copy its outbound ranges from **Connect → Outbound** and add those exact ranges to Atlas Network Access. Render's ranges are shared with services in the same region, so keep database authentication enabled.

After the API is running, set these variables in the Vercel `grabon` project:

- `NEXT_PUBLIC_API_URL=/api/v1` so browser requests use the website's own origin.
- `API_SERVER_URL=https://<render-service-host>/api/v1` for server-side data requests and the website's API proxy.
- `SITE_URL=https://grabon-omega.vercel.app` for the sitemap and robots file.

Check `https://<render-service-host>/api/v1/health/ready`; it should report `ready` and `connected`. If the first admin still needs setup, temporarily set `ADMIN_SETUP_SECRET`, create the admin, and then remove the secret. Set `MONGODB_DNS_SERVERS` only if the deployed runtime needs a custom DNS resolver.

Render Free services sleep after 15 minutes without traffic and can take about a minute to wake, so this configuration is for a personal preview rather than a production launch.

## Initial administrator setup

Set `ADMIN_SETUP_SECRET` to a securely generated secret of at least 32 characters in the API environment. Restart the API after changing it. Send a `POST` request to `/api/v1/auth/setup` with the secret in the `X-Admin-Setup-Secret` header and a JSON body containing `name`, `email` and `password`. Passwords must have at least 12 characters and at most 72 UTF-8 bytes.

The endpoint creates the first admin and records a permanent setup lock. Further valid, authorized attempts return HTTP 409. Remove the setup secret from the environment after successful creation. If creation fails after the lock is recorded, inspect the database before an operator deliberately recovers the setup state. Keep the secret and password out of URLs, logs and source control.

## Administrator login

Send `POST /api/v1/auth/login` with JSON containing `email` and `password`. A successful response sets an HttpOnly session cookie and returns safe administrator details. Sessions expire after eight hours. Use `GET /api/v1/auth/me` to check the current session. Browser requests to the API should include credentials.

Production uses a Secure, host-only cookie with SameSite=Lax. Serve the frontend and API over HTTPS on the same site. Cookie-authenticated writes require an `Origin` matching `FRONTEND_URL`. Login rate limits are per IP and per API process. A shared rate-limit store is needed when running multiple API instances.

Send `POST /api/v1/auth/logout` with the session cookie and the trusted frontend origin to revoke the current session and clear its cookie. Invalid or expired sessions return HTTP 401.

Send `POST /api/v1/auth/change-password` with the session cookie, trusted origin, and JSON containing `oldPassword` and `newPassword`. The new password follows the setup password rules. A successful change invalidates all existing sessions and clears the current cookie, so the administrator must sign in again.

The website provides `/admin/login` for administrator sign-in and `/admin` for an authenticated dashboard summary. The browser sends the HttpOnly session cookie directly to the API with credentials enabled; admin data endpoints validate that session on every request. Initial admin creation remains a one-time API setup operation.

For a development database, run `npm run seed:catalogue` to add the standard categories and stores from the project scaffold. The command is idempotent, preserves existing records, refuses to run when `NODE_ENV=production`, and does not create coupons. Add accurate, current offer details through the admin tools before publishing live deals; the website's built-in sample offers are illustrative preview content only.

Sessions carry an authentication version that changes with the password. This also invalidates sessions created by a login racing with the password change. Existing records without a version are treated as version zero.

## Create a store

Send `POST /api/v1/admin/stores` with an administrator session, trusted origin, and JSON containing `name`, `slug` and `websiteUrl`. Optional fields are `description`, `logoUrl`, `categoryIds` and `status` (`active` or `inactive`). Category IDs must reference existing, non-deleted categories. Duplicate slugs return HTTP 409. Audit fields are assigned from the authenticated administrator.

Use `GET /api/v1/admin/stores` to list stores with an administrator session. Filters are `search`, `status`, `categoryId` and `includeDeleted=true`. Pagination defaults to `page=1&limit=20` with a maximum limit of 100. Results include `stores` and `pagination` and are sorted newest first. Deleted stores are excluded by default.

Use `PUT /api/v1/admin/stores/:id` with an administrator session and trusted origin to update any of the create-store fields. Send `null` for `description` or `logoUrl` to remove it. Deleted or missing stores return 404, and duplicate slugs return 409. Audit fields remain server-managed.

Use `DELETE /api/v1/admin/stores/:id` with an administrator session and trusted origin to soft-delete a store. The record retains its deletion timestamp and administrator ID. Missing or already-deleted stores return 404.

Use `GET /api/v1/stores` for the public directory. It returns active, non-deleted stores with public fields only. Supported filters are `search`, `categoryId`, `page`, `limit` and `sort` (`name_asc`, `name_desc` or `latest`). The default sort is `name_asc` and the maximum limit is 100.

Use `GET /api/v1/stores/:id` for public store details. Inactive, deleted, missing and malformed IDs return 404.

The admin store screen is available at `/admin/stores`. It supports search, status filters, deleted-store visibility, pagination and the store create, update and soft-delete operations.

## Create a category

Send `POST /api/v1/admin/categories` with an administrator session, trusted origin, and JSON containing `name` and `slug`. Optional fields include `description`, `icon`, `imageUrl`, `parentCategoryId`, `displayOrder` and `status`. A subcategory must reference an active, non-deleted root category. Duplicate slugs return 409.

Use `GET /api/v1/admin/categories` with an administrator session to list categories. Filters are `search`, `status`, `parentCategoryId` and `includeDeleted=true`. Use `parentCategoryId=null` for root categories. Pagination defaults to `page=1&limit=20`, with a maximum limit of 100. Results are ordered by display order.

Use `PUT /api/v1/admin/categories/:id` with an administrator session and trusted origin to update category fields. Deactivating a parent also deactivates its active children. Reactivating the parent leaves children inactive until explicitly reactivated. Category updates and subcategory creation use MongoDB transactions, which require a replica set such as MongoDB Atlas.

Use `DELETE /api/v1/admin/categories/:id` with an administrator session and trusted origin to soft-delete a category. Deletion returns 409 if non-deleted subcategories remain or any store or coupon references the category, including soft-deleted records. Reassign references before deleting. Store writes with category IDs use the same transaction coordination. Future coupon writes must use the category reference lock as well.

Use `GET /api/v1/categories` for the public category directory. It lists active, non-deleted root categories by default. Set `includeSubcategories=true` for a flat list of roots and their visible children, or pass `parentCategoryId` to list one root's children. `search`, `page` and `limit` are supported. Results are sorted by display order, with a default limit of 20 and maximum of 100.

Use `GET /api/v1/categories/:id` for public category details. Unavailable categories and children of unavailable parents return 404.

The admin category screen is available at `/admin/categories`. It supports root categories and one level of subcategories, status and parent filters, deleted-category visibility, pagination, and category create, update and soft-delete operations. Deletion is blocked while child categories, stores or coupons reference the category.

## Create a coupon

Send `POST /api/v1/admin/coupons` with an administrator session and trusted origin. Required fields include `title`, `description`, `couponType`, `storeId`, `categoryIds`, `discountType`, `discountText`, `destinationUrl` and `startDate`. Code coupons require `couponCode`; deals use `null` or omit it. Numeric discount types require `discountValue`.

Creation always starts in `draft` with `usageCount=0`. The server assigns audit fields and records the administrator and timestamp when `verificationStatus=verified`. Store and category references must exist and be non-deleted. Publishing will require the additional active-reference checks described in the API design.

Use `GET /api/v1/admin/coupons` with an administrator session to list coupons. Filters include `search`, `storeId`, `categoryId`, `status`, `verificationStatus`, `couponType`, `expiry` and `includeDeleted=true`. Pagination defaults to `page=1&limit=20`, with a maximum limit of 100. `expiry=active` selects future or current expiry dates, `expired` selects past dates, and `no_expiry` selects null dates. Listing omits coupon codes.

Use `GET /api/v1/admin/coupons/:id` with an administrator session for complete coupon details, including the code. Deleted records require `includeDeleted=true`. Responses use `Cache-Control: no-store`.

Use `PATCH /api/v1/admin/coupons/:id` with an administrator session and trusted origin to update allowlisted coupon fields. The API validates the complete updated coupon and its references. Published coupons require active store and category references. Important changes and the coupon update are committed together in a MongoDB transaction. Code changes are recorded without storing the code values in history. Publishing and verification use separate endpoints.

Use `PATCH /api/v1/admin/coupons/:id/status` with an administrator session, trusted origin and JSON such as `{"status":"published"}`. Allowed statuses are `draft`, `published`, `rejected` and `archived`. Publishing validates the coupon and requires an active, non-deleted store and categories. Verified and unverified coupons can both be published. Status changes are recorded in coupon history.

Use `PATCH /api/v1/admin/coupons/:id/verification` with an administrator session, trusted origin and JSON such as `{"verificationStatus":"verified"}`. Allowed values are `verified` and `unverified`. Verifying records the administrator and current time, including when a coupon is verified again. Marking it unverified preserves the last successful verification details. Changes are recorded in coupon history in the same transaction.

Use `DELETE /api/v1/admin/coupons/:id` with an administrator session and trusted origin to soft-delete a coupon. The API records the deletion time and administrator alongside a history entry in one transaction. The coupon, reports and existing history remain stored. Deleted coupons are hidden from normal listings and details and can be inspected with `includeDeleted=true`. Repeating the deletion returns 404.

The admin coupon screen is available at `/admin/coupons`. It supports coupon and deal creation, editing, list filters, verification changes, publishing status changes and soft deletion. New offers start as drafts. Coupon codes are excluded from the list response and loaded only when an administrator opens the edit form.

The admin dashboard includes an expiring-offers panel with 7, 14, 30, 60 and 90-day windows. It lists published offers with known expiry dates at active stores and links to coupon management.

The dashboard also shows recent offers and customer reports in newest-first order, with each item linking to its admin list. Reports include their reason and review status; coupon codes are not displayed.

## Public coupon listing

Use `GET /api/v1/coupons` to browse published, non-deleted coupons within their date range at active stores. Optional filters are `search`, `storeId`, `categoryId`, `couponType`, `discountType` and `verificationStatus`. Search matches offer titles, descriptions and active store names. Category filters require a public category. Sorting supports `latest` (default), `featured` and `discount_high_to_low`. Pagination defaults to `page=1&limit=20`, with a maximum limit of 100. The response contains a `data` array and `pagination`. Coupon codes are withheld and represented by `hasCode`.

Use `GET /api/v1/coupons/:id` for customer-facing details, including eligibility, terms, dates, source information and active categories. Unavailable coupons return 404. Details omit coupon codes, administrator fields and the direct merchant destination. Unverified offers include a warning. Responses use `Cache-Control: no-store`.

## Anonymous customer sessions

Send `POST /api/v1/sessions/anonymous` with browser credentials enabled to create or reuse an anonymous session. The API sets an HTTP-only, SameSite=Lax cookie for 30 days and enables Secure in production. The response contains no session token. The reusable `ensureAnonymousSession` middleware supplies a SHA-256 hash for future activity and report tracking. Use the same API host for customer actions and configure the frontend origin in `FRONTEND_URL`.

## Coupon code reveal

Send `POST /api/v1/coupons/:id/reveal` with browser credentials enabled. Available code coupons return `data.couponId` and `data.couponCode` with `Cache-Control: no-store`. Deals and unavailable coupons return 404. The offer details page requests this endpoint only after the customer selects **Reveal coupon code**, then offers a copy action. The API records each successful reveal with the anonymous session hash before returning the code. Trending counts distinct session hashes within its seven-day window. Reveals do not increase confirmed redemption usage. The endpoint limits requests to 30 per minute per IP using a process-local limiter.

## Merchant redirects

Open `GET /api/v1/coupons/:id/redirect` to record a merchant click and redirect to the coupon's stored destination. The API checks availability and permits HTTP/HTTPS destinations without credentials. Local hostnames and private IP literals are rejected. Query-string destinations are ignored. Recognized prefetch requests return 204, and HEAD requests return 405 without recording a click. Other requests are recorded with the anonymous session hash. Trending should count distinct hashes per coupon within its seven-day window. The redirect uses a process-local limit of 120 requests per minute per IP.

## Unique activity counts

The analytics service counts distinct anonymous session hashes per coupon and event type within a caller-supplied time window. Reveal and merchant-click events contribute equally. Repeated requests from one session count once per event type, and the service returns counts, a combined score and the latest activity time. Use a seven-day window for trending.

## Public trending offers

Use `GET /api/v1/trending` to return available published coupons ranked by distinct reveal and merchant-click activity from the past seven days. The homepage uses this endpoint for its live trending section. Ties use latest activity, then coupon creation time and ID. Optional `categoryId` and `storeId` filters are supported. `limit` defaults to 10 and accepts values up to 100. Draft, deleted, expired and inactive-store coupons are excluded. The response includes `data` and `period: "last_7_days"`.

## Admin trending analytics

Use `GET /api/v1/admin/analytics/trending` with an administrator session to view each coupon's unique reveals, unique merchant clicks, combined score and rank for the past seven days. The report includes coupons with recent activity, including archived or soft-deleted coupons for historical context. Responses use `Cache-Control: no-store`.

The admin activity table is available at `/admin/analytics/trending` and displays the rank, offer status, unique reveals, unique merchant clicks, combined score and latest activity time.

## Admin dashboard summary

Use `GET /api/v1/admin/dashboard/summary` with an administrator session for store, category, coupon and pending-report counts. Soft-deleted stores, categories and coupons are excluded. `publishedCoupons` reflects the coupon's published status. `expiredCoupons` counts non-deleted published coupons whose expiry date has passed, so it may overlap with `publishedCoupons`.

Use `GET /api/v1/admin/dashboard/recent-coupons` with an administrator session to list the newest non-deleted coupons. An optional `limit` defaults to 10 and can be set up to 100. Results include basic offer, status and date fields and omit the coupon code.

Use `GET /api/v1/admin/dashboard/expiring-coupons?days=7` with an administrator session to list published, non-deleted coupons expiring within the next 7 days at active stores. `days` defaults to 7 and accepts values through 90. Offers with unknown expiry dates are excluded. Results are sorted by soonest expiry and omit coupon codes.

Use `GET /api/v1/admin/dashboard/recent-reports` with an administrator session to show the latest customer reports and their statuses, with the associated coupon title. An optional `limit` defaults to 10 and can be set up to 100. Anonymous session identifiers are omitted.

## Submit a coupon report

Send `POST /api/v1/coupons/:id/reports` with a reason (`code_not_working`, `offer_expired`, `incorrect_terms`, `wrong_discount` or `other`) and optional message up to 1,000 characters. The API accepts reports only for currently available coupons at active stores, creates or reuses the anonymous session cookie, and saves the report as pending. A browser session can report the same coupon once in a rolling 24-hour period. Duplicates return 409. Reports never change coupon status. Requests are limited to 5 per 15 minutes per IP using a process-local limiter.

The website's **All Deals** page requests published offers from the API, with filters for store, category, offer type, discount type and verification status, plus newest, featured and highest-discount sorting. The search page uses the same listing endpoint to find offers by title, description or store name and can load additional result pages. Selecting **View offer** opens the offer details page, where customers can follow the tracked merchant link or submit a report. Set `NEXT_PUBLIC_API_URL` in `apps/web/.env` to the API base URL (the local default is `http://localhost:5000/api/v1`). The API must be reachable from both the website server and the customer's browser. If the database or API is unavailable, the live listing shows an unavailable message while the sample preview remains visible.

Category detail pages resolve an active public category by slug, then request its current offers from `GET /api/v1/coupons?categoryId=...`. Deactivated categories show an unavailable message, and categories with no active offers show an empty state.

The homepage category rail uses active root categories from the public API. **All Categories** lists active roots and visible subcategories, with additional pages available when the catalogue exceeds 100 entries. Category links support public categories maintained by an administrator.

The homepage store rail lists the latest active stores. `/stores` lists active stores alphabetically with pagination, and each store page loads its active offers from the public coupon API.

The homepage **Latest Deals** section loads the newest published offers from the public coupon API and links to the complete deals listing.

The homepage Fashion, Food & Dining, and Electronics panels resolve their active public categories and display current offers from the same API. The original editorial images remain category artwork.

Public category and store pages use catalogue-backed titles and descriptions and are indexable only while their records are active. Search results, filtered deal URLs, offer details and administrator pages are marked `noindex` until the SEO policy for those pages is finalized. The sitemap includes the home, deals, store directory, category directory and active store/category pages. Set `SITE_URL` in `apps/web/.env` to the production HTTPS origin so the sitemap and robots file use the correct public domain; local development defaults to `http://localhost:3000`.

## Admin report listing

Use `GET /api/v1/admin/reports` with an administrator session to review coupon reports with related coupon and store names. Optional filters are `status`, `reason` and `couponId`. Sorting supports `latest` (default) and `oldest`. Pagination defaults to `page=1&limit=20`, with a maximum limit of 100. Anonymous session identifiers are omitted.

Use `GET /api/v1/admin/reports/:id` with an administrator session for a report's message, status, submission time, related coupon and store, and review information when available. Anonymous session identifiers are omitted.

Use `PATCH /api/v1/admin/reports/:id/status` with an administrator session and JSON such as `{"status":"resolved"}`. Allowed statuses are `pending`, `reviewed`, `resolved` and `rejected`. Non-pending statuses record the reviewing administrator and time. Setting a report back to pending clears those review fields. This action does not change coupon status.

The admin report inbox is available at `/admin/reports`. It defaults to pending reports and supports status and reason filters, sorting, pagination and status updates.
