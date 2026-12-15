# Smart Deal Discovery Platform
## Product Requirements Document (PRD)

**Version:** 1.1  
**Date:** 7 December 2026  
**Status:** Working draft — product decisions incorporated; final sign-off pending

---

## 1. Product overview

### 1.1 Product concept

Smart Deal Discovery is an India-focused web platform that helps people discover useful coupons and discounts from legitimate online merchants in one place.

The platform's main differentiation is **quality over quantity**. It will publish offers that meet defined information and merchant-quality standards, make verification status transparent, and show customers the conditions they need before trying an offer.

The platform will not impose an arbitrary fixed number of coupons per store. It will publish as many offers as meet its quality requirements.

### 1.2 Product vision

Help Indian consumers discover useful discounts from trusted online merchants in less time.

### 1.3 Core promise

- Spend less time searching across multiple merchant websites.
- Find offers from both popular brands and smaller legitimate merchants.
- Understand discount conditions, expiry information and verification status before using an offer.
- Avoid misleading claims that every coupon will work for every customer.

### 1.4 Initial market and platform

- Initial market: India.
- Initial experience: responsive website for desktop and mobile browsers.
- Customer account: not required to browse, reveal coupon codes or visit merchant offers.
- Admin access: one authenticated administrator initially.

---

## 2. Problem statement

Consumers often need to visit several websites or search engines to find discounts. This takes time, and coupon information may be incomplete, old, misleading or difficult to verify.

The platform aims to centralise useful offers and make their conditions and verification status easy to understand.

---

## 3. Goals and non-goals

### 3.1 MVP goals

1. Help customers find coupons and deals through search, categories, stores and trending offers.
2. Show clear offer details, eligibility conditions and expiry information when known.
3. Distinguish verified offers from unverified offers.
4. Let customers report offers that do not work.
5. Give the administrator tools to manage stores, coupons, categories and reports.
6. Use recent customer activity to identify trending offers.
7. Provide a responsive and accessible experience on desktop and mobile.
8. Build a maintainable foundation that can be extended with approved data sources and merchant partnerships.

### 3.2 Out of scope for the initial MVP

- Customer accounts, profiles or social login.
- Cashback wallet, reward points or payment processing.
- User-submitted coupons.
- Native Android or iOS applications.
- AI recommendations or an AI chatbot.
- Automated scraping of merchant websites.
- Complex multi-admin permission management.
- Exclusive merchant partnerships as a launch dependency.
- Guaranteed coupon success for every customer.

These may be considered later if they support the product strategy.

---

## 4. Target users

### 4.1 Primary customer

An Indian online shopper who wants to save money but does not have time to search multiple websites for offers.

### 4.2 Customer needs

- Quickly find offers by merchant, keyword or category.
- Understand whether an offer has a coupon code or is a direct deal.
- See expiry and eligibility conditions.
- Know whether an offer has actually been checked.
- Report an offer that does not work without creating an account.

### 4.3 Administrator

Initially, one trusted administrator manages the platform.

Admin responsibilities:
- Maintain store and category information.
- Add, edit, publish, archive and expire coupons.
- Record coupon sources and verification checks.
- Review customer reports.
- Monitor offer activity and trending data.

---

## 5. Product principles

1. **Quality over quantity:** publish offers that meet the platform's quality requirements; do not impose an arbitrary per-store coupon limit.
2. **Transparency:** show expiry, eligibility, source information and verification status clearly.
3. **No false guarantees:** a coupon may be restricted by account, location, product, payment method or other merchant rules.
4. **Low friction:** customers can browse and use the platform without registering.
5. **Responsible sourcing:** use legitimate sources and approved integrations; do not scrape websites without permission.
6. **Mobile and desktop together:** design responsive experiences from the beginning.

---

## 6. Functional requirements

### 6.1 Homepage

The homepage should include:
- Brand header and navigation.
- Prominent search bar near the top.
- Category navigation.
- Trending deals displayed automatically on page load.
- Popular stores.
- Clear coupon and deal labels.
- Footer with relevant informational and policy links.

Trending deals are selected automatically using recent customer activity. The exact calculation and time window will be defined in the analytics design.

### 6.2 Search and discovery

Customers can:
- Search by store or merchant name.
- Search by keyword.
- Browse by category.
- View trending offers.
- Open a store page and see its available offers.

Search should handle empty results gracefully and provide a useful message rather than a blank page.

### 6.3 Categories

Initial example categories:
- Fashion
- Electronics
- Food
- Grocery
- Travel
- Beauty
- Entertainment

The administrator should be able to maintain category records. Final category names and taxonomy may be refined before launch.

### 6.4 Stores

A store record should support:
- Store name.
- Unique slug.
- Logo or image where available.
- Merchant website URL.
- Category association.
- Short description where useful.
- Active/inactive state.

Store pages should display relevant active coupons and deals.

### 6.5 Coupons and deals

The platform supports two offer types:

**Coupon:** an offer with a code the customer enters at merchant checkout.

**Deal:** an offer that does not require a code and takes the customer to the merchant's offer page.

A coupon/deal should support:
- Title and description.
- Store reference.
- Offer type.
- Coupon code, when applicable.
- Discount type and value, when known.
- Minimum order value, when applicable.
- Eligible products or categories.
- User, account, location or payment restrictions, when known.
- Start date, if applicable.
- Expiry date, if known.
- Merchant offer URL.
- Source type and source URL.
- Verification status.
- Last verified date, if checked.
- Active/archive state.

Unknown information must be represented as unknown or omitted. It must not be invented.

### 6.6 Coupon details and reveal flow

For code-based coupons:
1. Customer opens a coupon card or details page.
2. Customer clicks **Get Coupon**.
3. The code is revealed.
4. Customer chooses **Copy**.
5. The interface confirms that the code was copied.
6. Customer can continue to the merchant website.

For code-less deals, use **Get Deal** and direct the customer to the merchant offer page.

Do not require customer registration for these actions.

The platform may record a privacy-conscious coupon reveal event and merchant click event for aggregate analytics. The final event and retention design will be defined before implementation.

### 6.7 Verification statuses

The system should support the following statuses:

| Status | Meaning |
|---|---|
| Pending | Awaiting an administrator's review |
| Verified | Checked under recorded conditions |
| Unverified | Not yet checked; may be displayed with a clear warning |
| Reported | A review state used only after an administrator decides it is appropriate |
| Expired | Offer has passed a known expiry date |
| Rejected | Administrator has decided not to publish the offer |

**Important rules:**
- Only offers that have actually been checked may be labelled Verified.
- Unverified offers may be visible to customers, but must carry a clear **Unverified — not yet tested** warning.
- A customer report does not automatically change the coupon's public verification status.
- The administrator reviews reports and decides whether to recheck, update, mark reported, reject or otherwise change the coupon.
- The interface must not imply that a verified coupon is guaranteed to work for every customer.

### 6.8 Expiry management

- Offers with a known expiry date in the past must not appear in active customer listings.
- Expired offers remain in administrator history.
- Offers without a known expiry date must not automatically be marked expired.
- The backend must enforce expiry rules, not rely only on frontend filtering.
- A scheduled process may update stored expiry status; public queries must also exclude offers whose known expiry date has passed.

### 6.9 Customer reports — Not Working

Customers can report a coupon that does not work without logging in.

Expected behaviour:
1. Customer clicks **Not Working**.
2. The frontend submits the coupon identifier and report information to the backend.
3. The backend validates and rate-limits the request.
4. The report is stored for administrator review.
5. The administrator sees the report in the admin dashboard.
6. The administrator checks the offer and decides whether its public status or details should change.

A report must **not** automatically change the coupon's public status.

The system should include basic abuse prevention, such as rate limiting and duplicate-report controls. The exact anonymous reporting limits will be decided during technical design.

### 6.10 Trending deals and analytics

Trending deals are determined automatically using customer activity, specifically:
- Coupon reveals.
- Merchant clicks.

The initial design should favour recent activity rather than lifetime totals, so old offers do not remain trending indefinitely.

The exact formula is intentionally open for the analytics design stage. It should consider:
- A defined recent time window.
- Reveal and click activity.
- Duplicate or suspicious activity where practical.
- Offer freshness and active/expiry status.

Only active, eligible-to-display offers should appear in customer-facing trending results.

Analytics should be aggregate and privacy-conscious. Customer accounts are not required.

### 6.11 Admin dashboard

The initial platform has one administrator.

Admin capabilities:
- Secure login and logout.
- Create, view, edit and archive stores.
- Create and manage categories.
- Create, edit, publish, reject and archive coupons/deals.
- Set and update verification status.
- Record source and verification information.
- Review customer reports.
- View coupon reveal and merchant click metrics.
- View expired offers and historical records.

All admin endpoints and screens must be protected by server-side authentication and authorization.

---

## 7. Coupon sourcing and quality process

### 7.1 Initial sourcing approach

The MVP should begin with manual administrator management using legitimate sources, such as:
- Merchant official offer pages.
- Direct merchant communications where available.
- Approved affiliate feeds or APIs, where access is granted and their terms permit the intended use.

Affiliate API access is conditional and must not be assumed. API credentials must remain on the server.

### 7.2 Quality review

Before publishing an offer, the administrator should:
1. Check that the merchant is legitimate.
2. Record the original source or offer URL.
3. Read and record the eligibility conditions.
4. Record expiry information when available.
5. Test the offer where practical and lawful, without completing a purchase.
6. Set the correct verification status.
7. Publish only when required quality information is available.

A coupon may work for one customer and fail for another due to merchant restrictions. The platform must display relevant conditions and avoid universal success claims.

### 7.3 Future sourcing options

Potential future additions:
- Approved affiliate integrations.
- Direct merchant partnerships.
- User-submitted offers with administrator approval before publication.

These are not required for the initial MVP.

---

## 8. Non-functional requirements

### 8.1 Performance
- Pages should load quickly on typical Indian mobile connections.
- Search and listing APIs should support pagination.
- Images should be appropriately sized and optimized.
- Avoid unnecessary frontend and backend requests.

### 8.2 Security
- Store secrets and database credentials in server-side environment variables.
- Never expose database credentials or private API keys in browser code.
- Validate and sanitize inputs.
- Protect admin routes and APIs.
- Apply rate limits to anonymous report and event endpoints.
- Use secure password handling for the admin account.
- Use HTTPS in production.

### 8.3 Usability and accessibility
- Responsive layouts for mobile and desktop.
- Clear buttons and readable offer conditions.
- Distinguishable Verified and Unverified labels that do not rely on colour alone.
- Useful empty, loading and error states.
- Keyboard-accessible core interactions.

### 8.4 Maintainability
- Organize backend code into business modules.
- Keep frontend UI components reusable.
- Separate validation, business logic and database access.
- Document API contracts and important product rules.
- Add tests for critical coupon and expiry behaviour.

### 8.5 SEO
- Use meaningful page titles and descriptions.
- Create crawlable store and category pages where appropriate.
- Avoid indexing thin, duplicate or expired offer pages without a deliberate SEO policy.

---

## 9. Proposed technical stack

| Layer | Proposed technology |
|---|---|
| Frontend | Next.js and React |
| Language | JavaScript initially |
| Backend | Node.js and Express.js |
| Database | MongoDB Atlas |
| Testing | Jest; additional API/UI testing tools to be selected |
| Version control | Git and GitHub |
| Frontend hosting | Vercel free tier, subject to current limits and terms |
| Backend hosting | A suitable provider with a free or low-cost tier, to be evaluated |
| Design | Responsive desktop and mobile layouts |

### 9.1 Architecture approach

Use a **modular monolith** for the initial backend rather than microservices.

The frontend and backend will be separate applications in one repository:
- `apps/web` — Next.js customer and admin interface.
- `apps/api` — Express REST API.

The backend should be organized into modules such as:
- Stores
- Categories
- Coupons
- Reports
- Admin
- Analytics

This keeps the system understandable while allowing future growth.

### 9.2 High-level system flow

```text
Customer or Admin Browser
          |
          v
Next.js + React Frontend
          |
          | HTTP / REST API
          v
Node.js + Express Backend
          |
          | validation, authorization,
          | business rules and queries
          v
MongoDB Atlas
```

Approved external merchant or affiliate data sources, if introduced later, must be accessed through backend services and according to provider terms.

### 9.3 Initial API outline

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/stores` | List active stores |
| GET | `/api/v1/categories` | List categories |
| GET | `/api/v1/coupons` | List/search active coupons |
| GET | `/api/v1/coupons/trending` | Get automatically ranked trending offers |
| GET | `/api/v1/coupons/:id` | Get coupon details |
| GET | `/api/v1/stores/:slug/coupons` | Get coupons for a store |
| POST | `/api/v1/coupons/:id/reports` | Submit a Not Working report |
| POST | `/api/v1/coupons/:id/reveals` | Record a coupon reveal |
| POST | `/api/v1/coupons/:id/clicks` | Record a merchant click |
| POST | `/api/v1/admin/coupons` | Admin creates a coupon |
| PATCH | `/api/v1/admin/coupons/:id` | Admin updates a coupon |

This is a proposed starting contract. Request/response schemas, validation rules, pagination and authentication requirements will be documented separately before implementation.

---

## 10. Initial data collections

Proposed MongoDB collections:

| Collection | Purpose |
|---|---|
| `stores` | Merchant information |
| `categories` | Category information |
| `coupons` | Coupons and deals |
| `couponReports` | Customer reports awaiting review |
| `adminUsers` | Administrator account |
| `clickEvents` | Coupon reveals and merchant click events |

A coupon should reference its store using MongoDB `ObjectId`, not an arbitrary store-name string.

Detailed schemas, indexes, relationships and retention rules will be designed in the database-design stage.

---

## 11. Customer journey

### 11.1 Find and use a coupon

1. Customer opens the homepage.
2. Customer sees search, categories and trending offers.
3. Customer searches for a merchant or browses a category.
4. Customer reviews coupon cards, including discount, expiry and verification status.
5. Customer opens an offer.
6. For a coupon, customer clicks Get Coupon, reveals the code and chooses Copy.
7. For a code-less deal, customer clicks Get Deal.
8. Customer visits the merchant website.
9. If the offer does not work, customer may submit a Not Working report.

### 11.2 Important edge cases

- No search results.
- Store has no active coupons.
- Coupon is expired.
- Coupon is unverified.
- Coupon has account or product restrictions.
- Customer submits a duplicate report.
- Merchant URL is unavailable.
- Clipboard copy is blocked by the browser.
- API or database is temporarily unavailable.

Each case should have a clear user-facing message and appropriate recovery action.

---

## 12. MVP acceptance criteria

The MVP is ready for initial release when:

1. A customer can browse the homepage without logging in.
2. Trending deals appear automatically and are based on recent reveal/click activity.
3. A customer can search for stores and coupons.
4. A customer can browse categories and store pages.
5. Coupon cards show relevant discount, expiry and verification information.
6. Unverified offers are visibly labelled as unverified.
7. A customer can reveal and copy a coupon code without registering.
8. A customer can open a code-less deal on the merchant website.
9. A customer can submit a Not Working report.
10. Reports go to the admin for review and do not automatically change public coupon status.
11. The administrator can securely manage stores, categories, coupons and reports.
12. Known expired offers are excluded from active customer listings and retained in admin history.
13. Offers with unknown expiry dates are not automatically marked expired.
14. The website works on desktop and mobile screen sizes.
15. Critical validation, expiry, report and trending logic has automated tests.

---

## 13. Success metrics

Initial product metrics to observe:
- Number of active legitimate stores.
- Number of active quality-approved offers.
- Percentage of offers with clear eligibility and expiry information where available.
- Time since last verification for verified offers.
- Coupon reveal events.
- Merchant click events.
- Search usage and search-result success.
- Customer report volume and administrator review time.
- Percentage of reported offers confirmed as non-working after review.

Metrics should be interpreted carefully. A high click count alone does not prove that an offer is useful or successful.

---

## 14. Hosting and cost approach

The preference is to use free tiers wherever possible during development and the initial MVP.

Hosting choices must be evaluated against:
- Current free-tier limits and terms.
- Sleep/cold-start behaviour.
- Database storage and connection limits.
- Bandwidth and build limits.
- Environment variable and deployment support.
- Backup, reliability and migration options.

Free tiers can change and may not provide production-grade uptime. Before public launch, review the selected providers' current terms and likely costs. Do not commit to a paid plan without understanding the need and obtaining approval.

---

## 15. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Coupons stop working | Show verification dates, conditions and report option; review reports |
| Misleading or illegitimate merchants | Review merchant legitimacy and source before publishing |
| Old offers dominate trending | Use a recent activity window and exclude inactive/expired offers |
| Fake or repeated reports | Validate, rate-limit and review reports |
| Unverified offers are misunderstood | Use explicit Unverified labels and explanatory text |
| Affiliate/API access is unavailable | Start with manual administration and add only approved integrations |
| Free hosting limits are exceeded | Monitor usage and design for migration |
| Customer activity is manipulated | Add basic event abuse controls and avoid relying on raw lifetime totals |

---

## 16. Open decisions and items to finalize

The following are intentionally not treated as settled until detailed design:

1. Exact trending formula, time window and weighting for reveals versus merchant clicks.
2. Whether trending ranking should include an offer-freshness factor and how it is weighted.
3. Anonymous event and report rate limits, duplicate handling and data retention.
4. Whether coupon codes are returned by the public coupon-details API or a separate reveal endpoint.
5. Final store/category taxonomy and required store fields.
6. Final coupon schema, indexes and status-transition rules.
7. Exact hosting providers after reviewing their current free-tier limits.
8. Admin authentication method and password recovery approach.
9. Legal pages, affiliate disclosures and merchant-link tracking requirements.
10. Final SEO rules for expired, duplicate and thin offer pages.

---

## 17. Proposed development sequence

1. Finalize PRD and open product decisions.
2. Create user journeys and responsive wireframes.
3. Finalize system architecture.
4. Design MongoDB collections, relationships and indexes.
5. Define REST API contracts.
6. Set up GitHub repository and frontend/backend applications.
7. Implement backend foundations and database connection.
8. Build admin store, category and coupon management.
9. Build customer homepage, search, store and coupon experiences.
10. Implement reports, trending analytics and expiry handling.
11. Add tests, security checks and responsive refinements.
12. Deploy, monitor and document the MVP.

---

## 18. Change history

| Version | Date | Changes |
|---|---|---|
| 1.0 | Initial draft | Initial product requirements and MVP scope |
| 1.1 | 7 December 2026 | Added automatic trending based on reveals/clicks; admin review for Not Working reports; visible unverified offers with clear warnings; one initial admin; free-tier-first hosting preference; clarified responsive design and no-login customer journey |

---

**Document status:** PRD v1.1 is a working product specification. It incorporates the decisions confirmed so far. Open decisions in Section 16 should be resolved during product and technical design before implementation.
