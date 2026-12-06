# Campus Lost and Found Portal

Sai University | School of Computing and Data Science | Web Technology and Internet Programming (Individual Project)

**Author:** [YOUR NAME], [ROLL NO.]  
**Live app:** [DEPLOYED URL]  
**Repository:** [GITHUB URL]

A full-stack web app where students report lost or found items, search and filter listings, submit ownership claims, and track recovery. Owners and admins approve or reject claims.

## Tech stack
HTML5, CSS3, JavaScript ES6+ modules (Fetch API, async/await) | Node.js + Express.js | MongoDB + Mongoose | JWT + bcrypt | Postman | Git/GitHub

## Features
- Home page with recent listings, keyword search, filters (category, location, type) and sorting
- Registration, login, logout, JWT-protected routes, role-based access (user / admin)
- Report lost/found items with optional image upload (JPG/PNG/WEBP, max 2 MB)
- Claim workflow: submit, approve, reject; approving a claim marks the item *claimed* and rejects other pending claims
- User dashboard (my listings, claims on my listings, my claims)
- Admin dashboard: statistics, category chart, manage listings, status and claims
- **Custom feature: duplicate-item alert.** While reporting, the form calls `GET /api/items/duplicates` and warns about similar open listings. *(Confirm with your instructor that this feature is approved.)*
- Date sorting is also included.

## Run locally
```bash
npm install
cp .env.example .env     # set MONGO_URI and JWT_SECRET
npm run seed             # WARNING: clears the database, then adds 3 users, 12 items, 3 claims
npm start                # http://localhost:3000
```
Seeded logins: `admin@sai.edu / Admin@123`, `student1@sai.edu / Student@123`, `student2@sai.edu / Student@123`

## Project structure
```
server/   app.js, models/ (User, Item, Claim), routes/, middleware/ (auth, upload, wrap), seed/
public/   HTML pages, css/style.css, js/ (ES modules)
postman/  Lost_and_Found.postman_collection.json
```

## REST API
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | /api/auth/register | Public | Register |
| POST | /api/auth/login | Public | Login (returns JWT) |
| GET | /api/auth/me | User | Current user |
| GET | /api/items?q=&category=&location=&type=&status=&sort=&page=&limit= | Public | Search, filter, sort, paginate |
| GET | /api/items/duplicates?title=&category= | Public | Duplicate alert (custom feature) |
| GET | /api/items/mine | User | My listings |
| GET | /api/items/:id | Public | Item details |
| POST | /api/items | User | Create report (multipart or JSON) |
| PUT | /api/items/:id | Owner/Admin | Update item or status |
| DELETE | /api/items/:id | Owner/Admin | Delete item and its claims |
| POST | /api/claims | User | Submit claim |
| GET | /api/claims/mine | User | My claims |
| GET | /api/claims/received | User | Claims on my listings |
| GET | /api/claims | Admin | All claims |
| PATCH | /api/claims/:id | Owner/Admin | Approve or reject |
| GET | /api/admin/stats | Admin | Statistics |

## Security
bcrypt password hashing, JWT auth, role checks, ownership checks, server-side validation, regex escaping for searches, output escaping in the frontend (XSS), helmet headers, rate limiting, upload type/size limits, secrets in environment variables.

## Postman testing
Import `postman/Lost_and_Found.postman_collection.json`, keep `baseUrl` as `http://localhost:3000` (or your live URL), run the collection after seeding. It contains 15 requests with test scripts (success, invalid input, retrieval, update, claim, unauthorized and forbidden access). Re-run `npm run seed` before running it again. Take screenshots of the Runner results for your report.

## Deployment (Render + MongoDB Atlas)
1. Create a free MongoDB Atlas cluster, a database user, and allow network access (0.0.0.0/0 for a demo). Copy the connection string.
2. Push this repo to GitHub.
3. On Render: New > Web Service > connect the repo. Build command `npm install`, start command `npm start`.
4. Add environment variables `MONGO_URI` and `JWT_SECRET`.
5. After the first deploy, run `npm run seed` once locally with `MONGO_URI` pointing to the Atlas database.
6. Note: free hosting has an ephemeral disk, so uploaded images may disappear on redeploy. Seed data and listings are stored in MongoDB and persist.

## AI-use disclosure
[Describe honestly which tool(s) you used, for what, and what you modified yourself.]
