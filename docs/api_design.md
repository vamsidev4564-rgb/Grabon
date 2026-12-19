# **Smart Deal Discovery Platform** 

**API Design Document v1.0** 

**Project:** Smart Deal Discovery Platform **Document:** API Design **Version:** 1.0 **Initial Market:** India **Currency:** INR **Architecture:** Modular Monolith **Backend:** Node.js + Express.js **Database:** MongoDB Atlas + Mongoose **Frontend:** Next.js + React **API Style:** REST **API Format:** JSON 

# **1. Document Purpose** 

This document defines the REST API architecture and endpoint specifications for the Smart Deal Discovery Platform. 

It acts as the implementation reference for frontend and backend development. 

The API design is based on the approved: 

1. Product Requirements Document (PRD) 

2. System Design Document 

3. Database Design Document 

4. Product decisions confirmed during API design discussions 

The goal is to build secure, maintainable and scalable APIs while keeping the initial application simple. 

# **2. Product Overview** 

The Smart Deal Discovery Platform helps Indian customers discover useful discounts, coupon codes and deals from legitimate online merchants. 

The platform focuses on quality over quantity. 

Customers can: 

- Browse available stores. 

- Browse categories and subcategories. 

- Search for coupons and deals. 

- View coupon details and eligibility. 

- Reveal coupon codes. 

- Copy coupon codes manually. 

- Visit merchant websites. 

- Report coupons that are not working. 

- Discover trending coupons. 

Administrators can: 

- Manage stores. 

- Manage categories. 

- Create and manage coupons. 

- Verify coupons. 

- Publish verified and unverified coupons. 

- Review customer reports. 

- Monitor trending coupons. 

- View dashboard information. 

Customer registration and login are not required. 

Only administrators need authentication. 

# **3. Technology Stack** 

|**Layer**|**Technology**|
|---|---|
|Frontend|Next.js + React|
|Backend|Node.js|
|API Framework|Express.js|
|Database|MongoDB Atlas|
|ODM|Mongoose|
|Authentication|Session-based authentication|



Password Security bcrypt 

|API Testing|Postman|
|---|---|
|Version Control|Git + GitHub|
|Deployment|Vercel + Backend Hosting Provider|



# **4. API Architecture** 

# **4.1 Base URL** 

Development: 

http://localhost:5000/api/v1 

Production: 

https://your-api-domain.com/api/v1 

The production domain will be configured during deployment. 

# **4.2 Architecture Flow** 

Frontend sends requests to the Express API. 

The backend processes requests through routes, middleware, controllers and services before interacting with MongoDB through Mongoose. 

Request flow: 

Next.js Frontend | v Express API | v API Routes | v Middleware | v Controllers | v Services | v Mongoose Models 

| v 

MongoDB Atlas 

# **4.3 API Design Principles** 

- Follow REST conventions. 

- Use meaningful resource-based URLs. 

- Use HTTP methods correctly. 

- Use JSON for request and response bodies. 

- Keep business logic out of route files. 

- Validate incoming request data. 

- Use consistent response structures. 

- Protect admin-only endpoints. 

- Never expose sensitive information through public APIs. 

- Use pagination for list endpoints. 

# **5. Common API Standards** 

# **5.1 Success Response** 

All successful API responses should follow a consistent structure. Example: 

{ "success": true, "message": "Operation completed successfully", "data": {} } 

# **5.2 Error Response** 

Example: 

{ "success": false, "message": "Validation failed", "errors": [ { "field": "email", "message": "Please provide a valid email" } ] } 

The errors array is optional when a general error message is sufficient. 

# **5.3 HTTP Status Codes** 

# **Status Code Meaning** 

- 200 OK 201 Created 400 Bad Request 401 Unauthorized 403 Forbidden 404 Resource Not Found 409 Conflict 422 Unprocessable Entity 429 Too Many Requests 500 Internal Server Error 

# **5.4 Pagination** 

List APIs should support pagination. 

Example: 

GET /api/v1/coupons?page=1&limit=20 

Response metadata: 

{ "page": 1, "limit": 20, "total": 100, "totalPages": 5 } 

Rules: 

- Default page: 1 

- Default limit: 20 

- Maximum limit: 100 

- Invalid pagination values should be validated. 

# **5.5 Sorting** 

Use query parameters for sorting. 

Examples: 

- sort=latest 

- sort=featured 

- sort=discount_high_to_low 

The backend will translate supported values into safe MongoDB sort operations. 

# **6. API Module 1 — Admin Authentication** 

# **6.1 Purpose** 

This module manages administrator authentication and session management. Customers do not need accounts. 

There is no public admin registration. 

The first administrator is created through a protected one-time setup process. 

# **6.2 Endpoints** 

|**Method **|**Endpoint**|**Access**|**Description**|
|---|---|---|---|
|POST|/auth/login|Public|Admin login|
|POST|/auth/logout|Admin|Admin logout|
|GET|/auth/me|Admin|Get logged-in admin|
|POST|/auth/change-password|Admin|Change password|
|POST|/auth/setup|Protected setup  i|Create first admin|



# **6.3 Admin Login** 

# **Endpoint:** 

POST /api/v1/auth/login 

Request: 

{ 

"email": "admin@example.com", 

"password": "AdminPassword123" 

} 

Backend responsibilities: 

1. Validate email and password. 

2. Find administrator by email. 

3. Confirm administrator is active. 

4. Compare the password with the stored password hash. 

5. Generate a cryptographically secure random session token. 

6. Store only a hash of the session token in the database. 

7. Set the original token in an HTTP-only cookie. 

8. Return safe administrator information. 

Response: 

{ "success": true, "message": "Login successful", "data": { "admin": { "id": "675abc123456789012345001", "name": "Platform Admin", "email": "admin@example.com" } } } 

Security: 

- Never return the session token in JSON. 

- Never store passwords in plain text. 

- Use bcrypt for password hashing. 

- Apply login rate limiting. 

- Use Secure and HttpOnly cookies in production. 

- Use appropriate SameSite cookie settings. 

- Implement CSRF protection for cookie-authenticated state-changing requests. 

# **6.4 Admin Logout** 

# **Endpoint:** 

POST /api/v1/auth/logout 

Backend responsibilities: 

1. Read the session cookie. 

2. Identify the active session. 

3. Revoke the session in MongoDB. 

4. Clear the browser cookie. 

Response: 

{ 

"success": true, "message": "Logout successful" } 

# **6.5 Get Logged-in Admin** 

# **Endpoint:** 

GET /api/v1/auth/me 

Response: 

{ "success": true, "data": { "admin": { "id": "675abc123456789012345001", "name": "Platform Admin", "email": "admin@example.com" } } } 

If the session is invalid or expired, return 401. 

# **6.6 Change Password** 

# **Endpoint:** 

POST /api/v1/auth/change-password 

Request: 

{ "oldPassword": "OldPassword123", 

"newPassword": "NewPassword456" } Backend responsibilities: 

- Validate old password. 

- Validate new password requirements. 

- Hash the new password. 

- Update administrator password. 

- Invalidate existing sessions according to the session policy. 

- Require a fresh login. 

# **6.7 Initial Admin Setup** 

# **Endpoint:** 

POST /api/v1/auth/setup 

This endpoint is only for creating the first administrator. 

Rules: 

- No public registration. 

- Require a secret setup credential stored securely in the environment. 

- Allow setup only when no admin account exists. 

- Disable setup permanently after initial administrator creation. 

- Future administrator accounts must be created through a protected admin process. 

# **7. API Module 2 — Store Management** 

# **7.1 Purpose** 

Stores represent merchants such as: 

- Amazon 

- Flipkart 

- Myntra 

- Ajio 

- Swiggy 

- Zomato 

A store is created once and referenced by multiple coupons. 

# **7.2 Store API Access Rules** 

# **Customers:** 

- Can see only active stores. 

- Cannot see inactive stores. 

- Cannot see soft-deleted stores. 

# **Administrators:** 

- Can see active and inactive stores. 

- Can create, update and deactivate stores. 

- Can view deleted records when explicitly requested. 

# **7.3 Endpoints** 

|**Method **|**Endpoint**|**Access i**|**Description**|
|---|---|---|---|
|GET|/stores|Public|List active stores|
|GET|/stores/:id|Public|Get active store|
|GET|/admin/stores|Admin|List stores|
|POST|/admin/stores|Admin|Create store|
|PUT|/admin/stores/:id|Admin|Update store|



DELETE /admin/stores/:id Admin Soft-delete store 

# **7.4 Get Public Stores** 

# **Endpoint:** 

GET /api/v1/stores 

Query parameters: 

- search 

- categoryId 

- page 

- limit 

- sort 

Example: 

GET /api/v1/stores?search=amazon&page=1&limit=20 

Backend rules: 

- Return only active stores. 

- Exclude isDeleted: true. 

- Apply supported filters. 

- Return pagination metadata. 

# **7.5 Get Store Details** 

# **Endpoint:** 

GET /api/v1/stores/:id 

Return store details only if the store is active and not deleted. 

Inactive, deleted or nonexistent stores should return 404 to public customers. 

# **7.6 Admin Store Listing** 

# **Endpoint:** 

GET /api/v1/admin/stores 

Query parameters: 

- search 

- status 

- categoryId 

- includeDeleted 

- page 

- limit 

Administrators can view both active and inactive stores. 

Deleted stores are excluded by default and included only when explicitly requested. 

# **7.7 Create Store** 

# **Endpoint:** 

POST /api/v1/admin/stores 

Request: { "name": "Amazon", "slug": "amazon", "description": "Online shopping platform", "logoUrl": "https://example.com/amazon.png", "websiteUrl": "https://www.amazon.in", "categoryIds": [ "675abc123456789012345101" ], "status": "active" } Backend responsibilities: 

- Validate required fields. 

- Validate URL formats. 

- Validate category references. 

- Ensure slug is unique. 

- Set createdBy from the authenticated admin. 

- Set updatedBy from the authenticated admin. 

Response status: 201 Created. 

If slug already exists, return 409 Conflict. 

# **7.8 Update Store** 

# **Endpoint:** 

PUT /api/v1/admin/stores/:id 

Allowlisted update fields: 

- name 

- slug 

- description 

- logoUrl 

- websiteUrl 

- categoryIds 

- status 

Protected fields such as createdBy, isDeleted and timestamps cannot be modified directly by the client. 

Update updatedBy from the authenticated administrator. 

Validate the new data and handle duplicate slug errors. 

# **7.9 Delete Store** 

# **Endpoint:** 

DELETE /api/v1/admin/stores/:id 

This is a soft-delete operation. 

Update: 

- isDeleted = true 

- deletedAt = current date 

- deletedBy = authenticated admin 

- updatedBy = authenticated admin 

Do not physically delete the store document. 

Business rule: 

Coupons associated with inactive or deleted stores must not appear in public listings or be available for reveal and merchant redirect. 

# **8. API Module 3 — Category Management** 

# **8.1 Purpose** 

Categories help customers discover coupons based on shopping interests. 

Examples: 

- Electronics 

   - Mobiles 

   - Laptops 

- Fashion 

   - Men 

   - Women 

- Grocery 

- Travel 

- Food 

- Beauty 

- Entertainment 

# **8.2 Category Hierarchy** 

Only two levels are supported initially: 

1. Parent category. 

2. Subcategory. 

Third-level categories are not supported in the MVP. 

# **8.3 Endpoints** 

|**Method **|**Endpoint**|**Access Description**|
|---|---|---|
|GET|/categories|Public List active categories|
|GET|/categories/:id|Public Get category details|
|GET|/admin/categories|Admin List all categories|
|POST|/admin/categories|Admin Create category|



PUT /admin/categories/:id Admin Update category 

DELETE /admin/categories/:id Admin Soft-delete category 

# **8.4 Get Public Categories** 

# **Endpoint:** 

GET /api/v1/categories 

Query parameters: 

- parentCategoryId 

- includeSubcategories 

- search 

- page 

- limit 

Rules: 

- Return only active categories. 

- Exclude deleted categories. 

- Support parent and subcategory filtering. 

- Sort by displayOrder. 

- Do not return inactive categories to customers. 

# **8.5 Get Category Details** 

# **Endpoint:** 

GET /api/v1/categories/:id 

Return details only for an active, non-deleted category. 

# **8.6 Admin Category Listing** 

# **Endpoint:** 

GET /api/v1/admin/categories 

Query parameters: 

- search 

- status 

- parentCategoryId 

- includeDeleted 

- page 

- limit 

Administrators can view active and inactive categories. 

# **8.7 Create Category** 

# **Endpoint:** 

POST /api/v1/admin/categories Create parent category: { "name": "Electronics", "slug": "electronics", "description": "Electronic products and gadgets", "parentCategoryId": null, "icon": "smartphone", "displayOrder": 1, "status": "active" } Create subcategory: { "name": "Mobiles", "slug": "mobiles", "description": "Mobile phones and accessories", "parentCategoryId": "675abc123456789012345201", "icon": "smartphone", "displayOrder": 1, "status": "active" } Validation: 

- Category name is required. 

- Slug must be unique. 

- Parent reference must exist. 

- Parent must be active and not deleted. 

- A subcategory cannot have its own subcategory. 

- A category cannot reference itself. 

# **8.8 Update Category** 

# **Endpoint:** 

PUT /api/v1/admin/categories/:id 

Allowlisted fields: 

- name 

- slug 

- description 

- icon 

- imageUrl 

- parentCategoryId 

- status 

- displayOrder 

Validate hierarchy rules before updating. 

# **8.9 Category Deactivation Rule** 

# **Confirmed decision: Option A — Cascade deactivation.** 

When an administrator deactivates a parent category: 

1. Parent category becomes inactive. 

2. All its active subcategories automatically become inactive. 

3. Public category APIs stop returning them. 

When the parent category is reactivated: 

- Subcategories remain inactive. 

- Administrator must explicitly reactivate the required subcategories. 

This prevents unintended public exposure of previously inactive categories. 

# **8.10 Delete Category** 

# **Endpoint:** 

DELETE /api/v1/admin/categories/:id 

Rules: 

- Use soft deletion only. 

- Do not physically delete categories. 

- Parent category cannot be deleted while subcategories remain. 

- Categories referenced by stores or coupons cannot be deleted until relationships are handled or reassigned. 

- Set deletedAt and deletedBy. 

# **9. API Module 4 — Coupon Management** 

# **9.1 Purpose** 

Coupons are the central resource of our application. 

The same coupons collection supports: 

1. Code-based coupons. 

2. Deals without coupon codes. 

Example code coupon: 

"Get 20% OFF using SAVE20." 

Example deal: 

"Flat ₹500 OFF on selected products." 

# **9.2 Coupon Types** 

# **Type Description** 

code Coupon code required 

deal Offer without coupon code 

Both types use the same MongoDB collection. 

# **9.3 Coupon Publishing Status** 

The publishing status is separate from verification status. 

Allowed publishing statuses: 

- draft 

- published 

- rejected 

- archived 

Allowed verification statuses: 

- verified 

- unverified 

Expiry is calculated from the expiryDate and is not a publishing status. 

# **9.4 Confirmed Publishing Rule** 

# **Option A — Both verified and unverified coupons can be published.** 

An administrator may publish: 

- Verified coupons. 

- Unverified coupons. 

Customer display rules: 

- Verified coupons show a Verified label. 

- Unverified coupons show a clear warning: "Unverified – Not yet confirmed." 

Unverified coupons are not automatically hidden. 

All other publishing and availability checks must still pass. 

# **9.5 Endpoints** 

|**Method **|**Endpoint**|**Access Description**|
|---|---|---|
|GET|/coupons|Public List available coupons|
|GET|/coupons/:id|Public Get coupon details|
|GET|/admin/coupons|Admin List all coupons|
|GET|/admin/coupons/:id|Admin Get complete coupon|
|POST|/admin/coupons|Admin Create coupon|
|PATCH|/admin/coupons/:id|Admin Update coupon|
|PATCH|/admin/coupons/:id/status|Admin Update publishing status|
|PATCH|/admin/coupons/:id/verification|ii Admin Update verification|
|DELETE|/admin/coupons/:id|Admin Soft-delete coupon|



# **9.6 Public Coupon Listing** 

# **Endpoint:** 

GET /api/v1/coupons 

Query parameters: 

- search 

- storeId 

- categoryId 

- couponType 

- discountType 

- verificationStatus 

- sort 

- page 

- limit 

The `search` filter matches coupon titles, descriptions and active store names.

Example: 

GET /api/v1/coupons?categoryId=675abc123456789012345201&sort=latest&page=1&limit=20 

Public visibility rules: 

Return coupons only when: 

- status = published 

- isDeleted = false 

- startDate is not in the future 

- expiryDate is null or has not passed 

- associated store is active and not deleted 

- relevant category filters refer to active, non-deleted categories 

Do not expose couponCode in this response. 

Return a hasCode boolean instead. 

Example response: 

{ "success": true, "data": [ { "id": "675abc123456789012345301", "title": "Amazon Electronics Discount", "description": "Get discounts on selected electronics", "couponType": "code", "hasCode": true, "discountType": "percentage", "discountValue": 20, "discountText": "20% OFF", "currency": "INR", "verificationStatus": "verified", "lastVerifiedAt": "2026-12-01T10:00:00.000Z", "expiryDate": "2026-12-31T23:59:59.000Z", 

"store": { "id": "675abc123456789012345101", "name": "Amazon", "slug": "amazon" } } ], "pagination": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 } } 

# **9.7 Public Coupon Details** 

# **Endpoint:** 

GET /api/v1/coupons/:id 

Return full customer-visible coupon information. 

Do not include: 

- couponCode 

- createdBy 

- updatedBy 

- internal admin notes 

- internal history records 

If the coupon is unavailable, return 404. 

# **9.8 Admin Coupon Listing** 

# **Endpoint:** 

GET /api/v1/admin/coupons 

Query parameters: 

- search 

- storeId 

- categoryId 

- status 

- verificationStatus 

- couponType 

- expiry 

- page 

- limit 

Expiry filter values: 

- active 

- expired 

- no_expiry 

Administrators can see draft, published, rejected and archived coupons, including expired coupons and coupons associated with inactive stores. 

Deleted coupons are excluded by default and can be included through an explicit filter if required. 

# **9.9 Admin Coupon Details** 

# **Endpoint:** 

GET /api/v1/admin/coupons/:id 

Return complete coupon details to authenticated administrators. 

This includes the coupon code and internal management fields. 

Never return password hashes or session tokens. 

# **9.10 Create Coupon** 

# **Endpoint:** 

POST /api/v1/admin/coupons 

Example code coupon request: 

{ 

"title": "Amazon Electronics Discount", 

"description": "Get 20% discount on selected electronics", 

"couponType": "code", "couponCode": "SAVE20", 

"storeId": "675abc123456789012345101", "categoryIds": [ 

"675abc123456789012345201" ], "discountType": "percentage", "discountValue": 20, "discountText": "20% OFF", "currency": "INR", "minimumOrderValue": 1000, "maximumDiscount": 500, "eligibility": { "customerType": "all", "paymentMethods": [], "applicableProducts": [], "locations": [] }, "termsAndConditions": "Valid on selected products only.", "destinationUrl": "https://www.amazon.in/", "bannerImageUrl": null, "verificationStatus": "unverified", "startDate": "2026-12-07T00:00:00.000Z", "expiryDate": "2026-12-31T23:59:59.000Z", "usageLimit": null, "isFeatured": false, "displayPriority": 0 } Example deal request: { "title": "Flat ₹500 OFF on Fashion", "description": "Save ₹500 on selected fashion products", "couponType": "deal", "couponCode": null, "storeId": "675abc123456789012345102", 

"categoryIds": [ "675abc123456789012345202" ], "discountType": "flat", "discountValue": 500, "discountText": "Flat ₹500 OFF", "currency": "INR", "minimumOrderValue": 2000, "maximumDiscount": null, "eligibility": { "customerType": "all", "paymentMethods": [], "applicableProducts": [], "locations": [] }, "termsAndConditions": "Valid on selected products.", "destinationUrl": "https://www.example.com/", "bannerImageUrl": null, "verificationStatus": "verified", "startDate": "2026-12-07T00:00:00.000Z", "expiryDate": null, "usageLimit": null, "isFeatured": false, "displayPriority": 0 } Backend responsibilities: 

1. Validate required fields. 

2. Validate couponType. 

3. Require a coupon code when couponType is code. 

4. Require couponCode to be null for deal type. 

5. Validate store existence. 

6. Validate category references. 

7. Validate discount type and values. 

8. Validate date ranges. 

9. Validate destination URL. 

10. Set usageCount to 0. 

11. Set status to draft by default. 

12. Set createdBy and updatedBy from authenticated admin. 

An administrator can subsequently publish the coupon after reviewing it. 

# **9.11 Update Coupon** 

# **Endpoint:** 

PATCH /api/v1/admin/coupons/:id 

Allowlisted fields may include: 

- title 

- description 

- couponCode 

- storeId 

- categoryIds 

- discountType 

- discountValue 

- discountText 

- minimumOrderValue 

- maximumDiscount 

- eligibility 

- termsAndConditions 

- destinationUrl 

- bannerImageUrl 

- startDate 

- expiryDate 

- usageLimit 

- isFeatured 

- displayPriority 

Rules: 

- Do not allow direct modification of protected audit fields. 

- Validate all changed fields. 

- Validate coupon type and coupon code consistency. 

- Validate store and category references. 

- Update updatedBy. 

- Record important changes in couponHistory. 

Important changes include: 

- Coupon code. 

- Discount. 

- Expiry date. 

- Store association. 

- Publishing status. 

- Verification status. 

# **9.12 Update Publishing Status** 

# **Endpoint:** 

PATCH /api/v1/admin/coupons/:id/status 

Request: 

{ 

"status": "published" 

} 

Allowed values: 

- draft 

- published 

- rejected 

- archived 

Before publishing, verify: 

- Coupon data is valid. 

- Store exists, is active and is not deleted. 

- Required categories are valid and active. 

- Start and expiry dates are valid. 

- Destination URL is safe. 

- Coupon code requirements are satisfied. 

Verification status may be either verified or unverified. 

If unverified, the public customer must see the warning. 

# **9.13 Update Verification Status** 

# **Endpoint:** 

PATCH /api/v1/admin/coupons/:id/verification 

Request: 

{ "verificationStatus": "verified" 

} 

Allowed values: 

- verified 

- unverified 

When setting verified: 

- Update lastVerifiedAt. 

- Set verifiedBy to the authenticated administrator. 

When changing to unverified: 

- Preserve the last successful verification date as historical context. 

- The coupon must display the unverified warning. 

Record important verification changes in couponHistory. 

# **9.14 Delete Coupon** 

# **Endpoint:** 

DELETE /api/v1/admin/coupons/:id 

Soft deletion only. 

Update: 

- isDeleted = true 

- deletedAt = current date 

- deletedBy = authenticated admin 

Do not physically delete the coupon. 

Preserve historical records and reports. 

# **10. API Module 5 — Coupon Reveal and Merchant Click** 

# **10.1 Purpose** 

This module handles customer actions on coupon cards and details pages. It also records activity used for trending calculations. 

# **10.2 Endpoints** 

**Method Endpoint** 

**Access Description** 

POST /coupons/:id/reveal Public Reveal coupon code 

GET /coupons/:id/redirect Public Record merchant click and redirect 

# **10.3 Reveal Coupon Code** 

# **Endpoint:** 

POST /api/v1/coupons/:id/reveal 

Request body: Not required. 

Backend workflow: 

1. Validate coupon ID. 

2. Find coupon. 

3. Confirm published status. 

4. Confirm not deleted. 

5. Check start and expiry dates. 

6. Confirm associated store is active. 

7. Confirm couponType is code. 

8. Read anonymous session cookie. 

9. Record coupon reveal activity. 

10. Return coupon code. 

Response: 

{ 

"success": true, 

"message": "Coupon code revealed successfully", 

"data": { 

"couponId": "675abc123456789012345301", 

"couponCode": "SAVE20" 

} 

} 

Rules: 

- Never expose couponCode through normal public listing or detail APIs. 

- Deals without coupon codes cannot use this endpoint. 

- Expired or unavailable coupons cannot be revealed. 

- Apply rate limiting. 

- Frontend displays the code and provides a manual Copy button. 

# **10.4 Merchant Redirect** 

# **Endpoint:** 

GET /api/v1/coupons/:id/redirect 

# Purpose: 

Record the merchant click and redirect customers to the merchant website. 

Frontend example: 

<a 

href="/api/v1/coupons/COUPON_ID/redirect" 

target="_blank" 

rel="noopener noreferrer" 

> 

Visit Store 

</a> 

Backend workflow: 

1. Validate coupon ID. 

2. Confirm coupon is publicly available. 

3. Confirm associated store is active. 

4. Read the saved destinationUrl from the database. 

5. Validate the saved URL. 

6. Record merchant-click activity. 

7. Return HTTP 302 redirect to the saved destination. 

Example: 

HTTP/1.1 302 Found 

Location: https://www.amazon.in/ 

# Security: 

- Never accept an arbitrary redirect destination from the query string. 

- Use the validated destinationUrl stored in the coupon document. 

- Allow only safe HTTP/HTTPS destinations. 

- Do not redirect unavailable coupons. 

Implementation consideration: 

Some browsers, link previews or security scanners may automatically follow links. Therefore, the backend should account for possible automated requests when interpreting click analytics. The activity system should also prevent repeated counting from the same session. 

# **11. API Module 6 — Coupon Reports** 

# **11.1 Purpose** 

Customers can report coupons that are not working or contain incorrect information. 

Administrators review reports and decide whether a coupon needs updating, unpublishing or another action. 

A customer report must never automatically change a coupon's public status. 

# **11.2 Allowed Report Reasons** 

|**Reason**|**Description**|
|---|---|
|code_not_working|Coupon code is not accepted|
|offer_expired|Offer appears expired|
|incorrect_terms|Terms and conditions are incorrect|
|wrong_discount|Displayed discount is incorrect|
|other|Other issue|



Report statuses: 

   - pending 

   - reviewed  resolved 

- rejected 

- **11.3 Endpoints** 

# **Method Endpoint** 

# **Access Description** 

POST /coupons/:id/reports Public Submit report GET /admin/reports Admin List reports 

GET /admin/reports/:id Admin Get report details 

PATCH /admin/reports/:id/status Admin Update report status 

**11.4 Submit Coupon Report** 

# **Endpoint:** 

POST /api/v1/coupons/:id/reports 

Request: 

{ 

"reason": "code_not_working", 

"message": "The coupon code is not accepted at checkout." } 

The message is optional. 

Backend responsibilities: 

1. Validate coupon ID. 

2. Validate reason. 

3. Validate optional message. 

4. Read anonymous session cookie. 

5. Check duplicate report rules. 

6. Save report with pending status. 

7. Return report confirmation. 

Response: 

{ 

"success": true, 

"message": "Your report has been submitted successfully", "data": { 

"reportId": "675abc123456789012345401", 

"status": "pending" 

} } 

Duplicate report rule: 

One report per coupon per browser/session within 24 hours. 

If a duplicate report is submitted within this period, return 409 Conflict. 

This rolling 24-hour rule must be enforced by backend logic, not assumed to be guaranteed by a simple unique database index. 

# **11.5 Admin Report Listing** 

# **Endpoint:** 

GET /api/v1/admin/reports 

Query parameters: 

- status 

- reason 

- couponId 

- page 

- limit 

- sort 

Example: 

GET /api/v1/admin/reports?status=pending&page=1&limit=20 

Return reports with relevant coupon information. 

# **11.6 Admin Report Details** 

# **Endpoint:** 

GET /api/v1/admin/reports/:id 

Return: 

- Report ID. 

- Coupon reference. 

- Report reason. 

- Customer message. 

- Report status. 

- Created date. 

- Review information, if available. 

# **11.7 Update Report Status** 

# **Endpoint:** 

PATCH /api/v1/admin/reports/:id/status 

Request: 

{ 

"status": "resolved" 

# } 

Allowed values: 

- pending 

- reviewed 

- resolved 

- rejected 

Rules: 

- Only administrators can update report status. 

- Record review information. 

- Do not automatically change coupon status. 

- If coupon information requires correction, update the coupon through Coupon Management APIs. 

# **12. API Module 7 — Trending** 

# **12.1 Purpose** 

Trending helps customers discover coupons that are receiving the most genuine interest. 

Trending is calculated using the last seven days of activity. 

# **12.2 Confirmed Trending Formula** 

Trending Score = 

Unique Coupon Reveals 

# + 

Unique Merchant Clicks 

Both activities have equal weight. 

# **12.3 Counting Rules** 

Count each browser/session once per coupon for each event type during the seven-day window. 

Example: 

**Activity Session Contribution** Reveal coupon A Session 1 1 Reveal coupon A again Session 1 0 additional Reveal coupon A Session 2 1 Click merchant A Session 1 1 

Click merchant A again Session 1 0 additional 

For coupon A: 

- Unique reveals = 2 

- Unique merchant clicks = 1 

- Trending score = 3 

# **12.4 Endpoints** 

**Method Endpoint Access Description** GET /trending Public Get trending coupons 

GET /admin/analytics/trending Admin View trending analytics 

# **12.5 Public Trending API** 

# **Endpoint:** 

GET /api/v1/trending 

Query parameters: 

- limit 

- categoryId 

- storeId 

Example: 

GET /api/v1/trending?limit=10 

Backend responsibilities: 

1. Consider activity from the previous seven days. 

2. Count unique reveals. 

3. Count unique merchant clicks. 

4. Calculate total score. 

5. Exclude unpublished coupons. 

6. Exclude deleted coupons. 

7. Exclude expired coupons. 

8. Exclude coupons associated with inactive or deleted stores. 

9. Return coupons ordered by score. 

Example response: 

{ 

"success": true, 

"data": [ { "couponId": "675abc123456789012345301", "title": "Amazon Electronics Discount", "discountText": "20% OFF", "storeName": "Amazon", "verificationStatus": "verified", "trendingScore": 200 } ], "period": "last_7_days" 

} 

If two coupons have the same score, use a consistent secondary sort, such as latest activity. 

# **12.6 Admin Trending Analytics** 

# **Endpoint:** 

GET /api/v1/admin/analytics/trending 

Return: 

- Coupon ID. 

- Coupon title. 

- Unique reveals. 

- Unique merchant clicks. 

- Trending score. 

- Ranking. 

This endpoint is intended for administrator analytics. 

# **13. API Module 8 — Admin Dashboard** 

# **13.1 Purpose** 

The admin dashboard provides an overview of platform activity. 

The administrator should be able to understand the platform without opening every individual management module. 

# **13.2 Endpoints** 

**Method Endpoint** 

**Access Description** 

GET /admin/dashboard/summary Admin Summary metrics GET /admin/dashboard/recent-coupons Admin Recently created coupons 

GET /admin/dashboard/expiring-coupons Admin Coupons expiring soon GET /admin/dashboard/recent-reports Admin Latest customer reports 

# **13.3 Dashboard Summary** 

# **Endpoint:** 

GET /api/v1/admin/dashboard/summary 

Example response: { "success": true, "data": { "totalStores": 25, "activeStores": 22, "totalCategories": 12, "totalCoupons": 150, "publishedCoupons": 100, "verifiedCoupons": 75, "unverifiedCoupons": 25, "expiredCoupons": 15, "pendingReports": 8 } } 

Rules: 

- Calculate values from MongoDB. 

- Exclude soft-deleted records from ordinary counts. 

- Keep the meaning of each metric consistent. 

- Published and expired counts should be defined using publishing status and date rules. 

# **13.4 Recent Coupons** 

# **Endpoint:** 

GET /api/v1/admin/dashboard/recent-coupons 

Return the latest coupons created by administrators. 

Support limit and pagination if needed. 

# **13.5 Expiring Coupons** 

# **Endpoint:** 

GET /api/v1/admin/dashboard/expiring-coupons 

Example: 

GET /api/v1/admin/dashboard/expiring-coupons?days=7 

Return published coupons that: 

- Are not deleted. 

- Have an expiry date. 

- Expire within the requested number of days. 

- Belong to active stores. 

Unknown expiry dates should not be treated as expired. 

# **13.6 Recent Reports** 

# **Endpoint:** 

GET /api/v1/admin/dashboard/recent-reports 

Return the latest submitted customer reports. 

Pending reports should be easy for administrators to identify. 

# **14. Anonymous Session Management** 

# **14.1 Purpose** 

Customers do not need accounts. 

However, the application needs anonymous session identification for: 

- Duplicate report prevention. 

- Unique coupon reveal counting. 

- Unique merchant click counting. 

- Basic anonymous activity analytics. 

# **14.2 Session Creation** 

The backend should generate a cryptographically secure random session identifier. 

Store it in an HTTP-only cookie. 

Suggested cookie configuration: 

- HttpOnly: true 

- Secure: true in production 

- SameSite: Lax or stricter where compatible 

- Appropriate expiration period 

- Path: / 

Use a consistent session cookie across the frontend and backend deployment. 

The session identifier must not contain personal information. 

# **14.3 Activity Event Types** 

Initial event types: 

- coupon_reveal 

- merchant_click 

Activity records should contain: 

- couponId 

- sessionId or a privacy-preserving session hash 

- eventType 

- createdAt 

Use database queries or aggregation to count unique sessions per coupon and event type. 

# **15. API Security and Validation** 

# **15.1 Authentication Security** 

- Admin routes require valid sessions. 

- Session tokens are stored as hashes in the database. 

- Passwords are hashed with bcrypt. 

- Admin authorization is checked on protected routes. 

- Sessions can be revoked. 

- Login attempts are rate-limited. 

# **15.2 Request Validation** 

Validate: 

- Required fields. 

- String lengths. 

- Email format. 

- MongoDB ObjectId format. 

- URL format. 

- Enum values. 

- Date formats and ranges. 

- Numeric ranges. 

- Array contents. 

- Nested eligibility objects. 

Reject unexpected protected fields rather than allowing users to update them. 

# **15.3 Coupon Security** 

- Public coupon listing must never return couponCode. 

- Coupon reveal must validate availability. 

- Merchant redirects must use stored validated URLs. 

- Never trust a destination URL supplied by the customer. 

- Rate-limit public actions where appropriate. 

# **15.4 Admin Security** 

- Store and category CRUD operations are admin-only. 

- Coupon management is admin-only. 

- Report review is admin-only. 

- Dashboard and analytics are admin-only. 

- Admin audit fields must be set by backend middleware or controller logic. 

# **15.5 CORS** 

Allow requests only from configured frontend origins. 

Do not use unrestricted origins with credentialed cookies. 

# **15.6 Error Handling** 

Use centralized Express error-handling middleware. 

Avoid exposing: 

- Database connection details. 

- Internal stack traces in production. 

- Password hashes. 

- Session token hashes. 

- Sensitive environment variables. 

# **16. Business Rules Summary** 

**Area** 

# **Confirmed Rule** 

Customer account Not required 

|Admin account|Required|
|---|---|
|Store visibility|Customers see active stores only|
|Admin store visibility|Active and inactive|
|Category hierarchy|Two levels only|
|Parent deactivation|Automatically deactivates active subcategories|
|Parent reactivation|Does not reactivate subcategories|
|Coupon types|Code and deal|
|Coupon code storage|Stored in coupons collection|
|Coupon code exposure|Only through reveal API|
|Publishing|Verified and unverified can both be published|
|Unverified display|Clear warning to customers|
|Expiry|Backend automatically excludes expired coupons|
|Unknown expiry|Does not automatically expire|
|Coupon deletion|Soft deletion|
|Store deletion|Soft deletion|
|Category deletion|Soft deletion|
|Coupon reports|Admin review required|
|Duplicate reports|One per coupon/session within 24 hours|
|Trending period|Last seven days|
|Trending formula|Unique reveals + unique merchant clicks|
|Reveal and click weights|Equal|
|Customer analytics|Anonymous session tracking|
|Merchant redirect|Use stored validated destination URL|
|Currency|INR|
|Monetary storage|Numeric rupee values|



# **17. API Endpoint Summary** 

The following table lists all proposed endpoints. 

**Authentication** 

# **Method Endpoint** 

POST /auth/login POST /auth/logout GET /auth/me POST /auth/change-password POST /auth/setup 

# **Stores** 

# **Method Endpoint** 

GET /stores 

GET /stores/:id 

GET /admin/stores POST /admin/stores PUT /admin/stores/:id 

DELETE /admin/stores/:id 

# **Categories** 

# **Method Endpoint** 

GET /categories GET /categories/:id GET /admin/categories POST /admin/categories PUT /admin/categories/:id 

DELETE /admin/categories/:id 

# **Coupons** 

# **Method Endpoint** 

|GET|/coupons|
|---|---|
|GET|/coupons/:id|
|GET|/admin/coupons|
|GET|/admin/coupons/:id|
|POST|/admin/coupons|



PATCH /admin/coupons/:id 

PATCH /admin/coupons/:id/status 

PATCH /admin/coupons/:id/verification 

DELETE /admin/coupons/:id 

# **Coupon Actions** 

# **Method Endpoint** 

POST /coupons/:id/reveal 

- GET /coupons/:id/redirect 

# **Reports** 

# **Method Endpoint** 

POST /coupons/:id/reports 

GET /admin/reports 

GET /admin/reports/:id 

PATCH /admin/reports/:id/status 

# **Trending** 

# **Method Endpoint** 

GET /trending 

GET /admin/analytics/trending 

# **Admin Dashboard** 

# **Method Endpoint** 

GET /admin/dashboard/summary 

GET /admin/dashboard/recent-coupons GET /admin/dashboard/expiring-coupons 

- GET /admin/dashboard/recent-reports 

# **Total: 38 proposed endpoints across 8 modules.** 

# **18. Backend Implementation Sequence** 

We should not implement all APIs at once. 

Build the backend incrementally and test every module before moving to the next one. 

# **Phase 1 — Project Setup** 

- Create backend project. 

- Initialize npm. 

- Install Express and required packages. 

- Configure environment variables. 

- Configure MongoDB Atlas connection. 

- Create Express application. 

- Create health-check API. 

# **Phase 2 — Database Models** 

Create Mongoose models: 

1. Store 

2. Category 

3. Coupon 

4. AdminUser 

5. AdminSession 

6. CouponReport 

7. ActivityEvent 

8. CouponHistory 

Add indexes based on the actual query patterns and uniqueness requirements. 

# **Phase 3 — Authentication** 

- First admin setup. 

- Admin login. 

- Session creation. 

- Authentication middleware. 

- Admin authorization. 

- Logout. 

- Change password. 

# **Phase 4 — Store APIs** 

- Create store. 

- List public stores. 

- List admin stores. 

- Get store details. 

- Update store. 

- Soft-delete store. 

# **Phase 5 — Category APIs** 

- Create parent category. 

- Create subcategory. 

- List public categories. 

- List admin categories. 

- Update category. 

- Cascade deactivation. 

- Soft-delete category. 

# **Phase 6 — Coupon APIs** 

- Create coupon. 

- List public coupons. 

- List admin coupons. 

- Get coupon details. 

- Update coupon. 

- Publish coupon. 

- Update verification status. 

- Soft-delete coupon. 

# **Phase 7 — Coupon Actions** 

- Anonymous session management. 

- Reveal coupon code. 

- Record merchant click. 

- Safe merchant redirect. 

- Activity tracking. 

# **Phase 8 — Reports** 

- Submit report. 

- Prevent duplicate reports. 

- List admin reports. 

- Update report status. 

# **Phase 9 — Trending** 

- Calculate unique activity. 

- Calculate seven-day trending score. 

- Return trending coupons. 

- Admin trending analytics. 

# **Phase 10 — Dashboard** 

- Dashboard summary. 

- Recent coupons. 

- Expiring coupons. 

- Recent reports. 

# **Phase 11 — Testing and Frontend Integration** 

- Test APIs using Postman. 

- Test authentication and authorization. 

- Test validation and error cases. 

- Test public coupon visibility. 

- Test reveal and redirect. 

- Test reports and duplicate prevention. 

- Integrate APIs with Next.js frontend. 

# **19. API Testing Strategy** 

Every API should be tested for: 

1. Successful request. 

2. Missing required fields. 

3. Invalid field values. 

4. Invalid MongoDB IDs. 

5. Unauthorized requests. 

6. Forbidden requests. 

7. Missing resources. 

8. Duplicate resources. 

9. Expired resources. 

10. Soft-deleted resources. 

11. Database errors. 

Example testing scenarios: 

**Scenario** 

**Expected Result** 

|Customer requests active stores|200|
|---|---|
|Customer requests inactive store|404|
|Admin creates duplicate store slug|409|
|Customer requests inactive category|404|
|Admin deactivates parent category|Active subcategories also deactivate|
|Customer requests published coupon|200|
|Customer requests draft coupon|404|
|Customer requests expired coupon|404|
|Customer requests coupon details|Coupon code not included|
|Customer reveals valid code coupon|Code returned|
|Customer reveals deal without code|400|
|Customer reports same coupon twice within 2|4 hours Second request returns 409|
|Customer accesses admin API|401 or 403|
|Customer redirects unavailable coupon|No redirect|
|Admin publishes unverified coupon|Allowed, with customer-facing warning|



# **20. Future Enhancements — Not MVP** 

The following features are intentionally excluded from the initial API implementation: 

- Customer registration and login. 

- User-submitted coupons. 

- Cashback and wallet systems. 

- Payment processing. 

- AI-based recommendations. 

- AI chatbot. 

- Mobile application. 

- Complex analytics. 

- Affiliate integrations. 

- Direct merchant partnerships. 

These can be introduced in future versions after the core platform is stable. 

# **21. Final Architecture Decision** 

The Smart Deal Discovery Platform will use: 

- A modular monolithic backend. 

- REST APIs using Express.js. 

- MongoDB Atlas for data storage. 

- Mongoose for database interaction. 

- Session-based authentication for administrators. 

- Anonymous sessions for customer activity. 

- Separate public and admin API routes. 

- Centralized validation and error handling. 

- Soft deletion for important business records. 

Microservices are not required for the MVP. 

The initial priority is to build a clean, secure and understandable application with maintainable code. 

# **22. Next Development Step** 

API Design v1.0 is the implementation reference for the backend development stage. 

Our next step is: 

# **Backend Project Setup and MongoDB Connection.** 

We will start from scratch, understand every folder and file, connect MongoDB Atlas, create the Express server and verify the health-check API. 

After that, we will implement Mongoose models and build the APIs module by module. 

# **End of API Design Document v1.0** 

