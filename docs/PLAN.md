# E-Commerce REST API: Project Plan

## What it is

The back end for an online store. It's a REST API that lets people sign up, log in, browse products by category, manage a cart, check out, and look up their past orders. There's no front end yet; a later Codecademy project builds the client on top of this API.

## Built with

- Node.js and Express 5
- PostgreSQL, using node-postgres (`pg`)
- bcrypt for password hashing
- Passport (local strategy) with express-session for login
- dotenv for secrets
- Swagger UI (`swagger-ui-express`) serving `openapi.yaml` at `/api-docs`
- Postman and curl for testing

## Features (required)

1. Register a new user, with checks for missing fields and taken usernames or emails
2. Log in and log out with a username and password
3. Browse all products, filter by category, and view a single product
4. View and update your own user account
5. Create a cart, add products to it, and view it
6. Check out a cart, which turns it into an order inside one database transaction
7. View your orders and a single order with its items
8. Documentation at `/api-docs` built from the OpenAPI contract

## Design first

The database and the API are both planned before any code is written:

- `docs/diagrams/01-erd`: the 7 tables and how they relate
- `openapi.yaml`: the API contract, written in Task 6 before the routes are built

## Build order

1. Express server
2. Git, .gitignore, and dotenv
3. Database design (ERD)
4. Create the database and tables (`db/schema.sql`)
5. Connect the app to PostgreSQL (`db/index.js`)
6. Write the OpenAPI contract for every endpoint
7. Registration
8. Login with Passport
9. Product endpoints
10. User endpoints
11. Cart and checkout endpoints
12. Serve the docs with Swagger UI

Each feature gets its own Git branch and is merged into `main` once it works.

## Out of scope (future work)

Admin tools for adding products, payments, product images, search, persistent session storage, and the front end.
