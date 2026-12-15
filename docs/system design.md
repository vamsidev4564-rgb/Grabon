# Smart Deal Discovery Platform 

## System Design Document – Version 1.0 

**Project:** Smart Deal Discovery Platform 

- **Document:** System Design 

**Version:** 1.0 **Initial Market:** India 

**Architecture:** Modular Monolith 

**Status:** Initial Design 

# 1. Introduction 

## 1.1 Purpose 

This document describes the technical architecture and system design of the Smart Deal Discovery Platform. 

It explains how the frontend, backend, database, APIs, authentication, coupon management, customer activity tracking and admin operations work together. 

This document will serve as the technical reference during application development. 

## 1.2 Product Overview 

The Smart Deal Discovery Platform helps Indian customers discover useful discounts, coupon codes and offers from legitimate online merchants. 

The platform focuses on quality over quantity. 

Customers should be able to: 

- Discover available coupons and deals. - Search for stores and offers. - Browse offers by category. - View coupon verification status. 

- Reveal and copy coupon codes. - Visit merchant websites. - Report coupons that are not working. - Discover trending offers. 

Customer registration is not required. 

Administrators manage stores, categories, coupons and customer reports through a protected admin dashboard. 

# 2. Technology Stack 

| Layer | Technology | |---|---| | Frontend | Next.js | | UI | React.js | | Language | JavaScript | | Backend | Node.js | | Backend Framework | Express.js | | Database | MongoDB Atlas | | Database ODM | Mongoose | | API Style | REST API | | Authentication | Email and Password | 

| Session Management | Secure HTTP-only cookies | 

| Frontend Hosting | Vercel | 

| Backend Hosting | Free-tier Node.js hosting | 

- | Version Control | Git and GitHub | 

Technology choices may be reviewed during implementation if a service's free-tier limitations change. 

# 3. System Architecture 

## 3.1 Architecture Pattern 

The application will follow a **Modular Monolith Architecture**. 

A modular monolith means that the application has multiple independent functional modules, but they are maintained and deployed as one backend application. 

We will not use microservices for the initial version. 

### Why Modular Monolith? 

- Easier to understand and maintain. 

- Lower infrastructure costs. 

- Simpler deployment. 

- Less network communication between modules. 

- Easier debugging. 

- Suitable for an initial product and portfolio project. 

- Modules can be separated into services in the future if necessary. 

## 3.2 High-Level Architecture 

```text 

CUSTOMERS | | NEXT.JS FRONTEND | | REST APIs | | NODE.JS + EXPRESS | +------------+-------------+ |            |             | |            |             | STORES       COUPONS       REPORTS |            |             | |            |             | CATEGORIES    ANALYTICS       ADMIN |            |             | +------------+-------------+ | | MONGODB ATLAS 

The frontend communicates with the backend through REST APIs. 

The backend validates requests, applies business rules and communicates with MongoDB. 

# 4. Application Structure 

We will maintain two applications in one GitHub repository. 

1. Frontend application. 

2. Backend application. 

This is a simple monorepo structure. 

```text 

- smart-deal-discovery/ │ ├── apps/ │   │ │   ├── web/ 

- │   │   ├── app/ 

- │   │   ├── components/ 

- │   │   ├── features/ 

- │   │   ├── hooks/ 

- │   │   ├── lib/ 

- │   │   ├── services/ 

- │   │   ├── styles/ 

- │   │   └── public/ │   │ 

- │   └── api/ 

- │       ├── src/ 

- │       │   ├── config/ 

- │       │   ├── modules/ 

- │       │   │   ├── stores/ 

- │       │   │   ├── categories/ 

- │       │   │   ├── coupons/ 

- │       │   │   ├── reports/ 

- │       │   │   ├── admin/ 

- │       │   │   └── analytics/ 

- │       │   │ 

- │       │   ├── middleware/ 

- │       │   ├── routes/ 

- │       │   ├── utils/ 

- │       │   ├── app.js 

- │       │   └── server.js 

- │       │ 

- │       └── package.json 

- │ 

- ├── docs/ 

- │   ├── PRD.md 

- │   ├── system-design.md 

- │   ├── database-design.md 

- │   ├── api-design.md 

- │   └── user-journeys.md 

- │ 

- ├── .gitignore 

└── README.md 

## 4.1 Frontend Responsibilities 

The frontend application is responsible for: 

- Homepage. 

- Search functionality. 

- Store listing and store details. 

- Category listing. 

- Coupon cards. 

- Coupon details. 

- Coupon code reveal and copy. 

- Trending deals. 

- Not Working report form. 

- Admin login. 

- Admin dashboard. 

- Coupon management screens. 

- Store and category management. 

- Responsive desktop and mobile layouts. 

- Loading, empty and error states. 

## 4.2 Backend Responsibilities 

The backend application is responsible for: 

- REST API development. 

- Request validation. 

- Database operations. 

- Coupon business rules. 

- Coupon expiry management. 

- Coupon verification status. 

- Coupon reveal functionality. 

- Merchant click tracking. 

- Trending calculation. 

- Customer report management. 

- Admin authentication. 

- Admin authorization. 

- Anonymous activity tracking. 

- Rate limiting and security. 

# 5. Functional Modules 

The backend will contain the following modules. 

## 5.1 Store Module 

Responsibilities: 

- Create stores. 

- Update store information. 

- Retrieve store details. 

- Activate or deactivate stores. 

- Display coupons belonging to a store. 

Example stores: 

- Amazon 

- Flipkart 

- Myntra 

- Ajio 

- Swiggy 

- Zomato 

Each store will have a unique slug. 

Example: 

`/stores/amazon` 

## 5.2 Category Module 

Responsibilities: 

- Create categories. 

- Update categories. 

- Retrieve categories. 

- Activate or deactivate categories. 

- Associate stores and coupons with relevant categories. 

Example categories: 

- Electronics 

- Fashion 

- Food 

- Grocery 

- Travel 

- Beauty 

- Entertainment 

- ## 5.3 Coupon Module 

Responsibilities: 

- Create coupons. 

- Update coupons. 

- Retrieve coupon details. 

- Filter coupons. 

- Search coupons. 

- Reveal coupon codes. 

- Track coupon activity. 

- Manage coupon expiry. 

- Manage verification status. 

- Activate or deactivate coupons. 

Coupon types: 

1. Code-based coupons. 

2. Deals without coupon codes. 

For code-based offers, customers will see the Get Coupon action. 

For offers without codes, customers will see the Get Deal action. 

## 5.4 Report Module 

Responsibilities: 

- Receive customer reports. 

- Prevent repeated reports from the same browser/session. 

- Display reports to administrators. 

- Allow administrators to review reports. 

- Allow administrators to mark reports as resolved or rejected. 

Customer reports must not automatically change the public coupon status. 

## 5.5 Admin Module 

Responsibilities: 

- Admin login. 

- Admin logout. 

- Authentication validation. 

- Session management. 

- Admin dashboard. 

- Coupon management. 

- Store management. 

- Category management. 

- Report management. 

One administrator will manage the application initially. 

## 5.6 Analytics Module 

Responsibilities: 

- Track coupon reveals. 

- Track merchant clicks. 

- Generate trending coupon lists. 

- Maintain anonymous activity records. 

- Prevent repeated activity from the same session from dominating trending results. 

# 6. Database Overview 

Database: MongoDB Atlas 

The initial database will contain these collections: 

| Collection | Purpose | 

|---|---| 

| stores | Merchant information | 

| categories | Coupon categories | 

| coupons | Coupon and deal information | 

| couponReports | Customer reports | 

| adminUsers | Administrator accounts | 

| adminSessions | Secure admin sessions | 

- | activityEvents | Anonymous customer activity | 

Detailed fields, data types, relationships, indexes and validations will be documented separately in `database-design.md`. 

## 6.1 Database Relationships 

```text 

# STORES 

| 

| One store can have many coupons | +---------- COUPONS | | CATEGORIES 

# COUPONS 

| 

+---------- COUPON REPORTS 

| 

+---------- ACTIVITY EVENTS 

ADMIN USERS 

| 

+---------- ADMIN SESSIONS 

MongoDB references will be used where separate documents need to be connected. 

For example, each coupon will reference its store using the store's MongoDB ObjectId. 

# 7. Coupon Status Management 

The system will maintain clear coupon statuses. 

| Status | Meaning | |---|---| 

| Pending | Coupon is awaiting admin review | 

| Verified | Coupon has been manually checked | 

| Unverified | Coupon is available but has not been recently checked | 

| Expired | Coupon validity has ended | 

- | Rejected | Coupon has been rejected by the administrator | 

A customer report will create a report record for admin review. 

It will not automatically change the coupon's public status. 

### Important Business Rules 

1. Only manually checked coupons can become Verified. 

2. Unverified coupons can remain visible with a clear warning. 

3. Expired coupons must not appear in active coupon listings. 

4. Expired coupons must remain available in admin history. 

5. Unknown expiry dates must not automatically make coupons expired. 

6. Removed merchant offers should be marked inactive, not permanently deleted. 

7. Rejected coupons should not appear in customer-facing listings. 

# 8. Important Customer Workflows 

## 8.1 Homepage Workflow 

```text 

Customer visits website 

| | 

Homepage 

| | 

Search and Categories 

| | 

Trending Coupons 

| | 

Available Coupons 

| | 

Customer selects coupon 

| | 

Coupon Details 

Trending coupons will load automatically when the homepage is opened. 

Trending period: Last 7 days. 

## 8.2 Get Coupon Workflow 

```text 

Customer selects Get Coupon 

| | 

Frontend calls reveal API 

| | | | 

Backend validates coupon 

Backend records reveal event | | 

Backend returns coupon code 

| | 

Frontend displays coupon code 

| | 

Customer manually clicks Copy 

Important: 

The coupon code must not be returned in the normal public coupon listing API. 

It should only be returned after the customer clicks Get Coupon and the separate reveal API successfully validates the request. 

The customer can copy the code manually. 

## 8.3 Get Deal Workflow 

```text 

Customer selects Get Deal 

| | 

Frontend opens redirect URL 

in a new browser tab 

| | 

Backend records merchant click 

| | 

Backend redirects to merchant 

website 

The merchant website will open in a new tab. 

The destination URL must be taken from trusted, administrator-managed coupon data. 

## 8.4 Not Working Report Workflow 

```text 

Customer selects Not Working 

| | | | | | 

Customer submits report 

Backend checks session 

Duplicate report check 

| | 

Report saved in database 

| | 

Report visible in Admin Dashboard 

| | 

Admin reviews report 

| | 

Admin resolves the report 

# ### Duplicate Report Rule 

A customer can submit one report for the same coupon per browser/session within 24 hours. 

If the same session tries to report again within that period, the backend rejects the duplicate. 

The frontend displays an appropriate message. 

# 9. Trending Calculation 

## 9.1 Trending Period 

Last 7 days. 

## 9.2 Activity Types 

Two activities will contribute equally: 

1. Coupon reveals. 

2. Merchant clicks. 

## 9.3 Duplicate Activity Prevention 

A single browser/session should not repeatedly increase the same coupon's trending score by performing the same action many times. 

For the initial implementation, count at most one reveal and one merchant click per coupon per session within the trending window. 

A session can therefore contribute: 

- One reveal. 

- One merchant click. 

Both activities have equal weight. 

## 9.4 Trending Formula 

```text 

Trending Score = Unique Coupon Reveals 

+ 

Unique Merchant Clicks 

Example: 

| Coupon | Unique Reveals | Unique Clicks | Score | |---|---:|---:|---:| 

| Coupon A | 120 | 80 | 200 | | Coupon B | 90 | 60 | 150 | | Coupon C | 50 | 70 | 120 | 

Coupon A will appear above Coupon B because it has the highest score. 

Only active, non-expired coupons should appear in trending results. 

The initial implementation can calculate trending from activity records in MongoDB. 

If traffic increases, we can introduce precomputed trending statistics to improve performance. 

# 10. Anonymous Customer Analytics 

Customer registration is not required. 

However, the application can track anonymous activity. 

## Events to Track 

- Coupon revealed. 

- Merchant clicked. 

- Coupon reported. 

A random anonymous session identifier will be used to associate activity with a browser session. 

The session identifier should not contain personal information. 

The system should avoid unnecessary personal data collection and browser fingerprinting. 

Anonymous activity will help us understand: 

- Popular coupons. 

- Popular stores. 

- Trending offers. 

- Customer engagement. 

- Coupon performance. 

# 11. API Design Overview 

All APIs will use the following base path: 

`/api/v1` 

## 11.1 Store APIs 

| Method | Endpoint | Purpose | |---|---|---| | GET | /stores | Retrieve stores | | GET | /stores/:slug | Retrieve store details | | GET | /stores/:slug/coupons | Retrieve store coupons | | POST | /admin/stores | Create store | | PATCH | /admin/stores/:id | Update store | 

## 11.2 Category APIs 

| Method | Endpoint | Purpose | |---|---|---| | GET | /categories | Retrieve categories | | POST | /admin/categories | Create category | | PATCH | /admin/categories/:id | Update category | 

## 11.3 Coupon APIs 

| Method | Endpoint | Purpose | 

|---|---|---| 

- | GET | /coupons | Retrieve coupons | 

- | GET | /coupons/trending | Retrieve trending coupons | | GET | /coupons/:id | Retrieve coupon details | | POST | /coupons/:id/reveals | Reveal coupon code | | GET | /coupons/:id/redirect | Record click and redirect | | POST | /coupons/:id/reports | Submit coupon report | | POST | /admin/coupons | Create coupon | 

- | PATCH | /admin/coupons/:id | Update coupon | 

## 11.4 Admin Authentication APIs 

| Method | Endpoint | Purpose | 

|---|---|---| 

- | POST | /admin/auth/login | Admin login | 

- | POST | /admin/auth/logout | Admin logout | 

- | GET | /admin/auth/me | Validate current admin session | 

## 11.5 Admin Report APIs 

| Method | Endpoint | Purpose | 

|---|---|---| 

- | GET | /admin/reports | Retrieve reports | 

| PATCH | /admin/reports/:id | Update report status | 

All admin endpoints must require valid administrator authentication. 

Detailed request and response structures will be documented separately in `api-design.md`. 

- # 12. Admin Authentication and Security 

Admin authentication will use email and password. 

## Security Requirements 

1. Passwords must be hashed before storing in MongoDB. 

2. Passwords must never be stored as plain text. 

3. Admin sessions must be managed securely on the server. 

4. Session cookies must use HTTP-only, Secure and appropriate SameSite settings. 

5. Admin APIs must verify authentication and authorization. 

6. Login endpoints must use rate limiting. 

7. Secrets must be stored in environment variables. 

8. Production communication must use HTTPS. 

9. Coupon and merchant URLs must be validated. 

10. Public APIs must not expose private admin information. 

We will avoid storing authentication tokens in browser localStorage. 

# 13. API Error Handling 

The backend should return consistent error responses. 

Example: 

```json { "success": false, "message": "Coupon has expired", "data": null } 

Example successful response: 

```json { 

"success": true, "message": "Coupon retrieved successfully", 

"data": { "id": "coupon123", "title": "Flat 20% Off" } } ``` Common HTTP status codes: 

| Status | Meaning | |---|---| | 200 | Successful request | | 201 | Resource created | | 400 | Invalid request | | 401 | Authentication required | | 403 | Access denied | | 404 | Resource not found | | 409 | Duplicate request | | 422 | Validation error | | 429 | Too many requests | | 500 | Internal server error | 

# 14. Coupon Data Management 

## Initial Coupon Sourcing 

Initially, coupons will be added manually through the admin dashboard. 

The administrator will review: 

- Merchant legitimacy. 

- Discount details. 

- Coupon code. 

- Eligibility. 

- Expiry date. 

- Terms and conditions. 

- Merchant destination URL. 

- Verification status. 

# ## Future Improvements 

Future integrations may include: 

- Approved affiliate APIs. 

- Merchant feeds. 

- Direct merchant partnerships. 

Automated coupon collection must respect the merchant's terms and applicable website policies. 

Unauthorized scraping will not be part of the initial system. 

- # 15. Deployment Architecture 

The initial deployment will use free-tier services wherever possible. 

```text 

CUSTOMER BROWSER 

| 

| VERCEL 

NEXT.JS FRONTEND 

| | BACKEND API | | NODE.JS + EXPRESS | | MONGODB ATLAS 

## Deployment Responsibilities 

| Component | Proposed Service | 

|---|---| 

- | Frontend | Vercel | 

- | Backend | Free-tier Node.js hosting provider | 

- | Database | MongoDB Atlas | 

- | Source Code | GitHub | 

Free-tier hosting may have: 

- Usage limits. 

- Cold starts. 

- Limited storage. 

- Limited bandwidth. 

- Sleep or inactivity restrictions. 

- Restrictions on background jobs. 

These limitations are acceptable for the initial development stage. 

The final hosting provider will be selected after reviewing its current free-tier terms and compatibility with the application. 

# 16. Environment Variables 

Sensitive information must not be hardcoded. 

Example backend `.env`: 

```env PORT=5000 

NODE_ENV=development 

MONGODB_URI=your_mongodb_connection_string 

SESSION_SECRET=your_secure_session_secret 

FRONTEND_URL=http://localhost:3000 

Example frontend `.env.local`: 

```env NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1 

The `.env` files must be excluded from Git using `.gitignore`. 

Never commit database passwords, session secrets or other credentials to GitHub. 

# 17. Performance and Scalability 

The initial application should be simple but prepared for future growth. 

## Initial Performance Considerations 

- Use database indexes for frequently searched fields. 

- Implement pagination for coupon listings. 

- Avoid retrieving unnecessary database fields. 

- Use efficient search queries. 

- Limit the number of records returned by APIs. 

- Cache suitable public data where appropriate. 

- Avoid calculating unnecessary analytics on every page request. 

## Future Scalability 

If customer traffic increases, we can consider: 

- Redis caching. 

- Precomputed trending scores. 

- Background processing. 

- CDN optimization. 

- Database query optimization. 

- Dedicated analytics storage. 

- Separating individual modules into services if justified. 

These are future improvements, not MVP requirements. 

- # 18. Important Business Rules 

The following rules must be enforced by the backend. 

1. Customers do not need to log in. 

2. Only administrators can create or modify coupons. 

3. Coupon codes are revealed only through the reveal API. 

4. Merchant clicks and coupon reveals count equally for trending. 

5. Trending uses activity from the last seven days. 

6. Repeated activity from the same session must not dominate trending. 

7. One session can report the same coupon only once within 24 hours. 

8. Customer reports require admin review. 

9. Unverified coupons must show a clear warning. 

10. Only verified coupons can display Verified status. 

11. Expired coupons must not appear in active listings. 

12. Expired and inactive offers must remain available in admin history. 

13. Merchant websites open in a new tab. 

14. Anonymous customer activity tracking is allowed. 

15. Customer personal registration is not required. 

- # 19. Development Sequence 

We will develop the application in the following order. 

| Step | Development Stage | 

|---|---| 

| 1 | PRD finalization | 

| 2 | System design | 

| 3 | Database design | 

| 4 | API design | 

| 5 | User journeys and UI planning | 

| 6 | GitHub repository setup | 

- | 7 | Frontend project setup | 

- | 8 | Backend project setup | 

| 9 | MongoDB connection | 

- | 10 | Store and category modules | 

| 11 | Coupon management | 

| 12 | Customer-facing coupon pages | 

- | 13 | Coupon reveal and merchant click tracking | 

| 14 | Trending calculation | 

| 15 | Customer reporting | 

- | 16 | Admin authentication | 

- | 17 | Admin dashboard | 

- | 18 | Testing and bug fixing | 

- | 19 | Deployment | 

- | 20 | Production validation | 

# 20. Testing Strategy 

Testing will be introduced throughout development. 

## Frontend Testing 

- Component rendering. 

- Search functionality. 

- Coupon card behaviour. 

- Coupon reveal behaviour. - Copy functionality. - Form validation. - Responsive layouts. 

## Backend Testing 

- API validation. 

- Coupon creation and updates. 

- Coupon expiry logic. 

- Coupon reveal restrictions. 

- Duplicate report prevention. 

- Trending calculation. 

- Admin authentication. 

- Unauthorized request handling. 

## Integration Testing 

- Frontend and backend communication. 

- Backend and MongoDB communication. 

- Coupon reveal workflow. 

- Merchant redirect workflow. 

- Report submission and admin review. 

# 21. Future Scope 

The following features are intentionally excluded from the initial MVP. 

They can be considered after the first version is stable. 

- Affiliate integrations. 

- Merchant partnerships. 

- Automated coupon feeds. 

- Advanced analytics dashboard. 

- More administrator roles. 

- Email notifications. 

- Customer accounts. 

- Personalized recommendations. 

- AI-based deal discovery. 

- Native mobile application. 

- # 22. Final Architecture Summary 

The Smart Deal Discovery Platform will initially use: 

- Next.js and React for the frontend. 

- Node.js and Express.js for the backend. 

- MongoDB Atlas for database storage. 

- REST APIs for frontend/backend communication. 

- Modular monolith architecture. 

- Secure email/password administrator authentication. 

- Anonymous customer activity tracking. 

- Separate coupon reveal API. 

- Seven-day trending calculation. 

- Manual coupon review and management. 

- Free-tier deployment wherever possible. 

The primary objective is to build a reliable, maintainable and production-minded coupon discovery platform while keeping the initial architecture simple and affordable. 

- **Document Status:** System Design v1.0 

**Next Document:** Database Design v1.0 

