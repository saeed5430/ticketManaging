## Project Roadmap – AI-Powered Customer Support Ticket System

## 1-Project Setup
□ Initialize monorepo structure with separate /client and /server directories
□ Set up Express.js server with TypeScript configuration
□ Set up React application with TypeScript
□ Set up PostgreSQL database instance
□ Seed the database with an admin user account

## 2-Configure database connection

Define Prisma schema and models

Create admin seed script for initial user setup

Authentication

Implement login and registration flows

Set up session management

Add route protection and middleware

User Management

Build admin CRUD operations for agents (list implemented 2026-08-31 — read-only, admin-only GET /api/users; create/edit/delete pending)

Implement role-based access control (RBAC) (partially done — requireRole middleware protects DELETE /api/tickets and GET /api/users)

Ticket CRUD

Develop core ticket operations (create, read, update, delete)

Build list and detail pages with filtering and search capabilities

AI Features

Integrate Claude API for:

Automatic ticket classification

Summary generation

Suggested replies

Knowledge base suggestions

Email Integration

Set up inbound webhook to auto-create tickets from emails

Enable outbound reply sending

Support email threading for conversation continuity

Dashboard

Build statistics overview with key metrics

Add category breakdown charts

Implement quick filters for data exploration

Polish & Deployment

Add form validation and error handling (done — react-hook-form validation, zod on server, Persian error mapping)

Automated testing (component tests: Vitest + React Testing Library, 12 tests for user list; E2E: Playwright, 53 scenarios for login/auth — both green; remaining screens untested)

Optimize performance and UI/UX (partially done — skeleton loading for tables)

Containerize with Docker

Deploy to production environment