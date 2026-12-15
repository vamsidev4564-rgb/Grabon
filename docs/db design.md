# Smart Deal Discovery Platform 

# Database Design Document 

**Document Version:** 1.0 

- **Database:** MongoDB Atlas 

- **ODM:** Mongoose 

- **Market:** India 

- **Currency:** INR 

**Architecture:** Modular Monolith 

# 1. Database Overview 

The Smart Deal Discovery Platform uses MongoDB as its primary database. 

Our database is designed to: 

- Store merchants and their information. 

- Organize merchants and coupons into categories. 

- Manage coupon codes and promotional deals. 

- Track coupon verification and expiry. 

- Collect customer reports. 

- Track anonymous user activity. 

- Support trending and featured coupons. 

- Manage administrator accounts and sessions. 

- Maintain important coupon change history. 

## 1.1 Database Name 

`smart_deal_discovery` 

## 1.2 Collections 

We will initially use nine collections. 

| Collection | Responsibility | 

|---|---| 

| stores | Merchant information | 

- | categories | Main categories and subcategories | 

- | coupons | Coupon codes and deals | 

| couponReports | Customer reports | 

- | adminUsers | Administrator accounts | 

- | adminSessions | Administrator login sessions | 

- | activityEvents | Anonymous customer activity | 

| couponHistory | Important coupon changes | 

**Note:** This design contains eight collections, not nine. 

# 2. Database Relationships 

Our relationships are primarily based on MongoDB ObjectId references. 

## 2.1 Relationship Overview 

- One store can have multiple coupons. 

- One store can belong to multiple categories. 

- One coupon can belong to multiple categories. 

- One category can contain multiple stores and coupons. 

- One coupon can have multiple customer reports. 

- One coupon can have multiple activity events. 

- One coupon can have multiple history records. 

- One administrator can create and update multiple stores, categories and coupons. 

- One administrator can have multiple login sessions. 

## 2.2 Relationship Diagram 

```text ADMIN USERS | +-----------+-----------+ |           |           | Stores    Categories    Coupons |           |           | |           |           | +-----------+-----------+ | Coupons | +-----------+-----------+ |           |           | 

CouponReports ActivityEvents CouponHistory 

ADMIN USERS | AdminSessions 

References use MongoDB ObjectIds. 

# 3. Stores Collection 

Collection name: `stores` 

## 3.1 Purpose 

Stores represent merchants such as: 

- Amazon - Flipkart - Myntra - Ajio - Swiggy - Zomato Merchant information is stored once and reused by multiple coupons. 

## 3.2 Schema 

| Field | Type | Required | Description | |---|---|---|---| | _id | ObjectId | Yes | Unique store ID | | name | String | Yes | Merchant name | | slug | String | Yes | URL-friendly name | | description | String | No | Store description | | logoUrl | String | No | Merchant logo URL | | websiteUrl | String | Yes | Merchant website | | categoryIds | ObjectId[] | No | Associated categories | 

| status | String | Yes | active / inactive | 

| isDeleted | Boolean | Yes | Soft deletion | | createdAt | Date | Yes | Creation date | | updatedAt | Date | Yes | Last update | | createdBy | ObjectId | No | Admin reference | | updatedBy | ObjectId | No | Admin reference | 

## 3.3 Sample Document 

```javascript { _id: ObjectId("675abc123456789012345678"), name: "Amazon", slug: "amazon", description: "Online shopping platform", logoUrl: "https://example.com/amazon-logo.png", websiteUrl: "https://www.amazon.in", 

categoryIds: [ ObjectId("675abc123456789012345679") ], status: "active", isDeleted: false, 

createdBy: ObjectId("675abc123456789012345681"), updatedBy: ObjectId("675abc123456789012345681"), 

createdAt: ISODate("2026-12-01T10:00:00Z"), updatedAt: ISODate("2026-12-01T10:00:00Z") } ``` 

## 3.4 Indexes 

- Unique index on `slug`. - Compound index on `status` and `isDeleted`. - Index on `categoryIds`. 

# 4. Categories Collection 

Collection name: `categories` 

## 4.1 Purpose 

Categories help customers discover coupons by shopping interests. 

Examples: 

- Electronics - Fashion - Grocery - Travel - Food - Beauty 

- Entertainment 

We will initially support two category levels: 

Parent category → Subcategory. 

Example: 

Electronics → Mobiles 

## 4.2 Schema 

| Field | Type | Required | Description | |---|---|---|---| | _id | ObjectId | Yes | Category ID | | name | String | Yes | Category name | | slug | String | Yes | URL-friendly name | | description | String | No | Description | | icon | String | No | Icon identifier | | imageUrl | String | No | Category image | | parentCategoryId | ObjectId / null | No | Parent category | | status | String | Yes | active / inactive | | isDeleted | Boolean | Yes | Soft deletion | | displayOrder | Number | Yes | Display priority | | createdAt | Date | Yes | Creation date | | updatedAt | Date | Yes | Last update | | createdBy | ObjectId | No | Admin reference | | updatedBy | ObjectId | No | Admin reference | 

## 4.3 Sample Parent Category 

```javascript { name: "Electronics", slug: "electronics", description: "Electronic products and gadgets", icon: "smartphone", 

parentCategoryId: null, status: "active", isDeleted: false, displayOrder: 1 } ``` ## 4.4 Sample Subcategory ```javascript { name: "Mobiles", slug: "mobiles", description: "Mobile phones and accessories", icon: "smartphone", parentCategoryId: ObjectId("675abc123456789012345679"), status: "active", isDeleted: false, displayOrder: 1 } ``` ## 4.5 Indexes - Unique index on `slug`. - Index on `parentCategoryId`. - Compound index on `status` and `isDeleted`. - Index on `displayOrder`. 

# 5. Coupons Collection 

Collection name: `coupons` 

## 5.1 Purpose 

This is the most important collection in our platform. 

It stores both: 

1. Code-based coupons. 

2. Deals without coupon codes. 

We will use one collection instead of maintaining separate coupon and deal collections. 

## 5.2 Coupon Types 

| Type | Description | Example | |---|---|---| | code | Requires a coupon code | SAVE20 | | deal | Discount without a coupon code | 30% off selected items | 

Field: 

`couponType: "code" | "deal"` 

## 5.3 Schema 

| Field | Type | Required | Description | |---|---|---|---| | _id | ObjectId | Yes | Coupon ID | 

- | title | String | Yes | Coupon title | 

- | description | String | Yes | Description | 

- | couponType | String | Yes | code / deal | 

- | couponCode | String / null | Conditional | Actual coupon code | 

- | storeId | ObjectId | Yes | Store reference | 

- | categoryIds | ObjectId[] | Yes | Associated categories | 

- | discountType | String | Yes | Discount type | 

- | discountValue | Number / null | No | Numeric discount | 

- | discountText | String | Yes | Display discount | 

- | currency | String | Yes | INR | 

- | minimumOrderValue | Number / null | No | Minimum purchase | 

- | maximumDiscount | Number / null | No | Maximum discount | 

- | eligibility | Object | No | Offer restrictions | 

- | termsAndConditions | String | No | Complete terms | 

- | destinationUrl | String | Yes | Merchant destination | 

- | bannerImageUrl | String / null | No | Coupon banner | 

- | verificationStatus | String | Yes | verified / unverified | 

- | lastVerifiedAt | Date / null | No | Last verification | 

- | verifiedBy | ObjectId / null | No | Admin reference | 

- | startDate | Date | Yes | Offer start date | 

- | expiryDate | Date / null | No | Expiry date | 

- | status | String | Yes | Publishing status | 

- | usageLimit | Number / null | No | Usage limit if known | 

- | usageCount | Number | Yes | Confirmed usage count | 

- | isFeatured | Boolean | Yes | Featured coupon | 

- | featuredAt | Date / null | No | Featured date | 

- | displayPriority | Number | Yes | Admin display priority | 

- | isDeleted | Boolean | Yes | Soft deletion | 

- | deletedAt | Date / null | No | Deletion date | 

- | deletedBy | ObjectId / null | No | Admin reference | 

- | createdAt | Date | Yes | Creation date | 

- | updatedAt | Date | Yes | Update date | 

- | createdBy | ObjectId | Yes | Admin reference | 

- | updatedBy | ObjectId | Yes | Admin reference | 

## 5.4 Discount Types 

We will support: 

- percentage 

- flat 

- buy_get 

- up_to 

- freebie 

- other 

Examples: 

- | Discount Type | Discount Value | Display Text | 

|---|---:|---| 

- | percentage | 20 | 20% OFF | 

- | flat | 500 | ₹500 OFF | 

- | buy_get | null | Buy 1 Get 1 | 

- | up_to | 70 | Up to 70% OFF | 

- | freebie | null | Free Delivery | 

- | other | null | Special Offer | 

`discountValue` is optional when a numeric value is not meaningful. 

## 5.5 Eligibility Object 

Eligibility information will be flexible. 

```javascript 

eligibility: { 

customerType: "new_users", 

paymentMethods: [ 

"HDFC Credit Card", "ICICI Debit Card" ], 

applicableProducts: [ 

"Mobile Phones", "Electronics" ], 

locations: [ "India" ] } ``` 

All eligibility properties are optional. 

## 5.6 Coupon Status 

Publishing status and verification status are separate. 

### Publishing Status 

| Status | Meaning | 

|---|---| 

| draft | Not published | | published | Visible to customers if otherwise eligible | | rejected | Rejected by admin | | archived | No longer actively published | 

### Verification Status 

| Status | Meaning | |---|---| | verified | Recently checked and confirmed | 

| unverified | Not currently confirmed | 

Expiry is calculated separately using `expiryDate`. 

## 5.7 Sample Coupon Document 

```javascript { _id: ObjectId("675abc123456789012345690"), 

title: "Amazon Electronics Discount", description: "Get 20% off on selected electronics", 

couponType: "code", 

couponCode: "SAVE20", 

storeId: ObjectId("675abc123456789012345678"), 

categoryIds: [ 

ObjectId("675abc123456789012345679") ], 

discountType: "percentage", discountValue: 20, discountText: "20% OFF", currency: "INR", 

minimumOrderValue: 1999, maximumDiscount: 500, 

eligibility: { customerType: "all_users", paymentMethods: [], applicableProducts: ["Electronics"], locations: ["India"] }, termsAndConditions: "Applicable on selected products only.", destinationUrl: "https://www.amazon.in/", bannerImageUrl: null, verificationStatus: "verified", lastVerifiedAt: ISODate("2026-12-01T10:00:00Z"), verifiedBy: ObjectId("675abc123456789012345681"), 

startDate: ISODate("2026-12-01T00:00:00Z"), expiryDate: ISODate("2026-12-31T23:59:59Z"), 

status: "published", 

usageLimit: null, 

usageCount: 0, 

isFeatured: true, featuredAt: ISODate("2026-12-01T10:00:00Z"), displayPriority: 1, 

isDeleted: false, deletedAt: null, deletedBy: null, 

createdBy: ObjectId("675abc123456789012345681"), updatedBy: ObjectId("675abc123456789012345681"), 

createdAt: ISODate("2026-12-01T10:00:00Z"), updatedAt: ISODate("2026-12-01T10:00:00Z") } ``` 

## 5.8 Coupon Rules 

1. Each independently usable offer gets its own coupon document. 

2. Coupon codes are stored in the database. 

3. Public listing APIs must never expose `couponCode`. 

4. Coupon code is returned only through the dedicated reveal API after validation. 

5. Deals have `couponType: "deal"` and `couponCode: null`. 

6. Coupons without a known expiry date use `expiryDate: null`. 

7. Expired coupons are excluded from public active listings. 

8. Expired records remain available in the admin dashboard. 

9. Admin changes to expiry dates are recorded in coupon history. 

10. Only verified coupons should display a verified label. 

11. Unverified offers can remain visible with a clear warning. 

12. Usage count increases only when reliable redemption confirmation exists. 

13. Coupon reveals and merchant clicks are not confirmed redemptions. 

14. Destination URLs must be validated and restricted to safe HTTP/HTTPS URLs. 

15. Inactive or deleted stores must not expose their coupons publicly. 

## 5.9 Coupon Indexes 

Initial candidates: 

- `storeId` 

- `categoryIds` 

- `status` + `isDeleted` 

- `verificationStatus` 

- `expiryDate` 

- `isFeatured` + `displayPriority` 

- `createdAt` 

We will finalize compound indexes based on actual API queries. 

- # 6. Coupon Reports Collection 

Collection name: `couponReports` 

## 6.1 Purpose 

Customers can report a coupon when it is not working or has incorrect information. 

Customers do not need an account to report a coupon. 

## 6.2 Report Reasons 

```javascript [ "code_not_working", "offer_expired", "incorrect_terms", "wrong_discount", "other" ] ``` 

## 6.3 Schema 

| Field | Type | Required | Description | |---|---|---|---| | _id | ObjectId | Yes | Report ID | | couponId | ObjectId | Yes | Coupon reference | | sessionId | String | Yes | Anonymous session | | reason | String | Yes | Report reason | 

| message | String | No | Customer message | | status | String | Yes | Review status | | createdAt | Date | Yes | Report date | 

| updatedAt | Date | Yes | Last update | 

Report statuses: 

- pending 

- reviewed 

- resolved 

- rejected 

## 6.4 Sample Document 

```javascript { couponId: ObjectId("675abc123456789012345690"), 

sessionId: "anonymous-session-abc123", 

reason: "code_not_working", 

message: "The coupon code is not accepted.", 

status: "pending", 

createdAt: ISODate("2026-12-01T10:00:00Z"), updatedAt: ISODate("2026-12-01T10:00:00Z") } ``` 

## 6.5 Business Rules 

- Customers can submit reports without logging in. 

- One report per coupon per anonymous session within 24 hours. 

- Duplicate reports must be prevented by backend logic. 

- Reports initially remain pending. 

- Admin reviews reports manually. 

- Customer reports must not automatically change public coupon status. 

- Admin decides whether to verify, update, archive or reject an offer. 

The 24-hour restriction requires application-level logic. A simple unique index cannot enforce a rolling 24-hour window. 

## 6.6 Indexes 

- `couponId` 

- `sessionId` 

- `status` 

- `createdAt` 

# 7. Admin Users Collection 

Collection name: `adminUsers` 

## 7.1 Purpose 

Stores administrator account information. 

Only administrators can manage merchants, categories and coupons. 

There will be no public admin registration. 

## 7.2 Schema 

| Field | Type | Required | Description | |---|---|---|---| | _id | ObjectId | Yes | Admin ID | | name | String | Yes | Admin name | | email | String | Yes | Login email | 

| passwordHash | String | Yes | Hashed password | | role | String | Yes | Admin role | | status | String | Yes | active / inactive | | lastLoginAt | Date / null | No | Last login | | createdAt | Date | Yes | Creation date | | updatedAt | Date | Yes | Update date | 

## 7.3 Sample Document 

```javascript { name: "Platform Admin", email: "admin@example.com", passwordHash: "<secure-password-hash>", role: "admin", status: "active", lastLoginAt: null } ``` 

## 7.4 Security Rules 

- Never store plain-text passwords. 

- Use a suitable password hashing algorithm such as Argon2id or bcrypt. 

- Do not expose password hashes in API responses. 

- Admin accounts are created through a secure initial setup. 

- Future administrators must be added by an authorized administrator. 

- Login attempts must be rate-limited. 

## 7.5 Indexes 

- Unique index on normalized email. - Index on status. 

# 8. Admin Sessions Collection 

Collection name: `adminSessions` 

## 8.1 Purpose 

Stores administrator login sessions. 

We will use server-managed sessions instead of storing authentication tokens in browser localStorage. 

## 8.2 Schema 

| Field | Type | Required | Description | |---|---|---|---| | _id | ObjectId | Yes | Session ID | | adminId | ObjectId | Yes | Admin reference | | sessionTokenHash | String | Yes | Hashed session token | | expiresAt | Date | Yes | Session expiry | | createdAt | Date | Yes | Session creation | | lastActivityAt | Date | Yes | Last activity | | revokedAt | Date / null | No | Revocation date | 

## 8.3 Sample Document 

```javascript 

{ 

adminId: ObjectId("675abc123456789012345681"), 

sessionTokenHash: "<hashed-session-token>", 

expiresAt: ISODate("2026-12-08T10:00:00Z"), 

createdAt: ISODate("2026-12-07T10:00:00Z"), 

lastActivityAt: ISODate("2026-12-07T11:00:00Z"), 

revokedAt: null 

} 

## 8.4 Security Rules 

- Generate unpredictable session tokens. 

- Store only a secure hash of the session token. 

- Send the session token using an HTTP-only cookie. 

- Use Secure cookies in production. 

- Use an appropriate SameSite policy. 

- Validate session expiry on authenticated requests. 

- Revoke sessions on logout. 

- Revoke or invalidate sessions when an administrator is disabled. 

## 8.5 Indexes 

- `adminId` 

- Unique index on `sessionTokenHash`. 

- TTL index on `expiresAt` for automatic cleanup. 

Important: TTL cleanup is asynchronous. The backend must still check `expiresAt` and `revokedAt` during authentication. 

# 9. Activity Events Collection 

Collection name: `activityEvents` 

## 9.1 Purpose 

Tracks anonymous customer activity. 

We use activity data to calculate: 

- Trending coupons. 

- Coupon reveals. 

- Merchant clicks. 

- Basic platform usage analytics. 

Customers do not need accounts. 

## 9.2 Event Types 

Initially: 

- coupon_reveal 

- merchant_click 

## 9.3 Schema 

| Field | Type | Required | Description | 

|---|---|---|---| 

| _id | ObjectId | Yes | Event ID | 

- | couponId | ObjectId | Yes | Coupon reference | 

| storeId | ObjectId | Yes | Store reference | 

| sessionId | String | Yes | Anonymous session | 

| eventType | String | Yes | Activity type | 

| createdAt | Date | Yes | Event date | 

## 9.4 Sample Document 

```javascript 

{ 

couponId: ObjectId("675abc123456789012345690"), 

storeId: ObjectId("675abc123456789012345678"), 

sessionId: "anonymous-session-abc123", 

eventType: "coupon_reveal", 

createdAt: ISODate("2026-12-07T10:00:00Z") 

} 

## 9.5 Trending Calculation 

Trending period: Last 7 days. 

We count unique browser/session activity for each coupon. 

Each coupon can receive: 

- One reveal contribution per session. 

- One merchant click contribution per session. 

Both actions have equal weight. 

Conceptually: 

```text 

Trending Score = 

Unique Reveals in Last 7 Days 

+ 

Unique Merchant Clicks in Last 7 Days 

Example: 

| Coupon | Unique Reveals | Unique Clicks | Score | |---|---:|---:|---:| | Coupon A | 100 | 100 | 200 | | Coupon B | 150 | 20 | 170 | | Coupon C | 50 | 80 | 130 | 

Coupon A has the highest trending score. 

Repeated events from the same session for the same coupon and event type should not increase the unique count. 

## 9.6 Indexes 

- Compound index on `couponId`, `eventType`, `sessionId`, `createdAt`. 

- Index on `createdAt`. 

- Index on `storeId`. 

Activity data retention and cleanup will be decided based on analytics requirements and hosting limits. 

# 10. Coupon History Collection 

Collection name: `couponHistory` 

## 10.1 Purpose 

Maintains a record of important administrator changes to coupons. 

We want to understand: 

- What was changed? 

- What was the old value? 

- What is the new value? 

- Which administrator changed it? 

- When was it changed? 

## 10.2 Schema 

| Field | Type | Required | Description | 

- |---|---|---|---| 

- | _id | ObjectId | Yes | History ID | 

- | couponId | ObjectId | Yes | Coupon reference | 

- | changedField | String | Yes | Changed field | 

| oldValue | Mixed | No | Previous value | | newValue | Mixed | No | New value | | changedBy | ObjectId | Yes | Admin reference | 

| changedAt | Date | Yes | Change date | 

## 10.3 Sample Document 

```javascript 

{ 

couponId: ObjectId("675abc123456789012345690"), 

changedField: "expiryDate", 

oldValue: ISODate("2026-12-15T23:59:59Z"), 

newValue: ISODate("2026-12-31T23:59:59Z"), 

changedBy: ObjectId("675abc123456789012345681"), 

changedAt: ISODate("2026-12-07T10:00:00Z") 

} 

## 10.4 Business Rules 

- Record important coupon changes. 

- Maintain current values in the coupons collection. 

- Do not record every trivial action. 

- Important changes include expiry, discount, coupon code, verification and publishing status. 

- History records should not be casually deleted or modified. 

## 10.5 Indexes 

- `couponId` 

- `changedBy` 

- `changedAt` 

- # 11. Anonymous Customer Session 

- ## 11.1 Purpose 

Customers can browse without creating accounts. 

We need an anonymous session to: 

- Prevent repeated report submissions. 

- Count unique coupon reveals. 

- Count unique merchant clicks. 

- Understand basic anonymous usage patterns. 

# ## 11.2 Session Rules 

1. Generate a cryptographically random session ID. 

2. Store it in a secure cookie. 

3. Use the session ID for activity and report tracking. 

4. Do not ask customers for their name, email or phone number. 

5. Avoid collecting unnecessary personal information. 

6. Apply suitable retention and privacy controls. 

# 12. Coupon Expiry Management 

Expiry is calculated from the coupon dates rather than stored as a separate publishing status. 

## 12.1 Expiry Rules 

| Condition | Behaviour | |---|---| | expiryDate is in future | Not expired | | expiryDate is in past | Expired | | expiryDate is null | Unknown expiry | | Coupon is archived | Not publicly active | | Coupon is draft | Not publicly visible | 

## 12.2 Public Coupon Query 

Conceptual MongoDB query: 

```javascript { status: "published", isDeleted: false, startDate: { $lte: new Date() }, 

$or: [ { expiryDate: null }, { expiryDate: { $gte: new Date() } } ] 

} 

The public query must also ensure the referenced store is active and not deleted. 

# 13. Coupon Deletion Strategy 

We will use soft deletion. 

Instead of permanently deleting records, we update: 

```javascript { isDeleted: true, deletedAt: new Date(), deletedBy: adminId } ``` 

Benefits: 

- Preserve historical records. 

- Avoid losing related information. 

- Support audit and administration. 

- Reduce accidental data loss. 

Deleted coupons must not appear in public APIs. 

# 14. Image Storage Strategy 

We will not store image binary files directly inside MongoDB documents. 

Images will be stored in an external image/file storage service. 

MongoDB stores only URLs. 

Examples: 

- `logoUrl` 

- `bannerImageUrl` 

- `imageUrl` 

This keeps database documents lightweight. 

# 15. Important Index Strategy 

Indexes improve query performance, but too many indexes can slow down writes and consume storage. 

We will create indexes based on real API query patterns. 

## Initial Index Candidates 

- | Collection | Field / Compound Index | 

|---|---| 

| stores | Unique slug | 

| stores | status + isDeleted | 

| stores | categoryIds | 

| categories | Unique slug | 

- | categories | parentCategoryId | 

- | categories | status + isDeleted | 

- | coupons | storeId | 

- | coupons | categoryIds | 

- | coupons | status + isDeleted | 

- | coupons | expiryDate | 

- | coupons | isFeatured + displayPriority | 

- | coupons | createdAt | 

- | couponReports | couponId + createdAt | 

- | couponReports | status | 

- | adminUsers | Unique email | 

- | adminSessions | Unique sessionTokenHash | 

- | adminSessions | expiresAt (TTL) | 

- | activityEvents | couponId + eventType + sessionId + createdAt | 

| activityEvents | createdAt | 

- | couponHistory | couponId + changedAt | 

Final index definitions will be tested against our actual queries before production. 

# 16. Data Validation Rules 

We will enforce validation at both the API and Mongoose schema levels. 

Important rules: 

1. Store name is required. 

2. Store slug must be unique. 

3. Category slug must be unique. 

4. Coupon title is required. 

5. Coupon must reference an existing store. 

6. Coupon category references must be valid. 

7. Code-based coupons require a coupon code. 

8. Deal-based coupons must not contain a coupon code. 

9. Discount type must belong to the supported list. 

10. Monetary values must be non-negative INR amounts. 

11. Expiry date cannot be earlier than start date. 

12. Destination URLs must be valid HTTP/HTTPS URLs. 

13. Publishing status must be valid. 

14. Verification status must be valid. 

15. Admin passwords must be hashed. 

16. Customers cannot modify administrator-only fields. 

17. Public API responses must never expose coupon codes before reveal. 

- # 17. Security Considerations 

## Administrator Security 

- Password hashing. 

- Secure login. 

- Server-managed sessions. 

- HTTP-only cookies. 

- Rate-limited login attempts. 

- Admin authorization middleware. 

- Protected CRUD endpoints. 

## Customer Security 

- No customer account required. - Anonymous session cookies. - Report submission rate limits. - Input validation. - Safe URL validation. - Protection against repeated requests. 

## Coupon Code Security 

Coupon codes must never be returned by ordinary public listing APIs. 

Expected workflow: 

```text Customer clicks Get Coupon | v Frontend calls Reveal API | v 

Backend validates coupon 

| v Backend records reveal event | v Backend returns coupon code | v 

Backend returns coupon code 

Frontend displays Copy option 

# 18. Future Database Improvements 

These features are outside our initial MVP. 

They may be considered later: 

- Affiliate network integrations. 

- Merchant partnership management. 

- User-submitted coupon moderation. 

- Advanced analytics. 

- More detailed audit logging. 

- Personalized recommendations. 

- Cashback and rewards. 

- Additional administrator roles and permissions. 

We should not add unnecessary complexity before the MVP is working. 

# 19. Database Development Sequence 

We will implement the database in this order: 

| Step | Task | 

- |---|---| 

- | 1 | Set up Node.js and Express | 

- | 2 | Connect MongoDB Atlas | 

- | 3 | Create Store model | 

- | 4 | Create Category model | 

- | 5 | Create Coupon model | 

- | 6 | Create AdminUser model | 

- | 7 | Create AdminSession model | 

- | 8 | Create CouponReport model | 

- | 9 | Create ActivityEvent model | 

- | 10 | Create CouponHistory model | 

- | 11 | Add indexes | 

- | 12 | Implement validation | 

- | 13 | Implement APIs | 

- | 14 | Test database operations | 

- # 20. Final Design Principles 

Our database follows these principles: 

1. Quality over quantity for coupon publishing. 

2. One reusable store record for each merchant. 

3. One coupon document per independently usable offer. 

4. Separate publishing and verification statuses. 

5. Keep expired and archived records for history. 

6. No customer login required. 

7. Anonymous activity tracking. 

8. Protect coupon codes through a dedicated reveal API. 

9. Soft deletion instead of permanent deletion. 

10. Keep the initial architecture simple and maintainable. 

11. Use a modular monolith, not microservices. 

12. Add future features only when they are needed. 

- **Document Status:** Database design v1.0 

- **Project:** Smart Deal Discovery Platform 

- **Database:** MongoDB Atlas 

- **Backend:** Node.js + Express.js + Mongoose 

- **Frontend:** Next.js 

- **End of Document** 

