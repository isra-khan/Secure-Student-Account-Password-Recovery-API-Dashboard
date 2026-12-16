# Secure Student Account, Password Recovery & Admin Dashboard

A secure REST API for student registration, authentication, profile management,
profile image uploads, email notifications, and administrator access.

## Technologies

- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- bcrypt
- JSON Web Token (JWT)
- Multer
- Cloudinary
- Nodemailer
- Express Validator
- Express Rate Limit
- Postman

## Features

- Student registration with validation and password hashing
- Email verification with a single-use token that expires after 15 minutes
- Duplicate email prevention
- Student login after email verification with a 15-minute JWT
- Generic forgot-password response and one-time password reset tokens
- Authentication middleware
- Admin role authorization
- Profile retrieval
- Profile image upload and update
- Verification and password-reset emails sent through Gmail
- Login rate limiting
- Password-safe API responses

## Project Structure

```text
Secure-Student-Account-Password-Recovery-API-Dashboard/
├── config/
│   ├── cloudinary.js
│   ├── db.js
│   └── mailer.js
├── controllers/
│   ├── adminController.js
│   ├── authController.js
│   └── studentController.js
├── middleware/
│   ├── authMiddleware.js
│   ├── rateLimitMiddleware.js
│   ├── roleMiddleware.js
│   ├── uploadMiddleware.js
│   └── validationMiddleware.js
├── models/
│   └── Student.js
├── public/
│   ├── app.js
│   ├── index.html
│   └── styles.css
├── routes/
│   ├── adminRoutes.js
│   ├── authRoutes.js
│   └── studentRoutes.js
├── scripts/
│   └── createAdmin.js
├── .env.example
├── .gitignore
├── package-lock.json
├── package.json
├── README.md
└── server.js
```

## Prerequisites

- Node.js 18 or newer
- MongoDB Atlas account
- Cloudinary account
- Gmail account with a Gmail App Password
- Postman or another API testing tool

## Installation

```bash
git clone https://github.com/isra-khan/Secure-Student-Account-Password-Recovery-API-Dashboard.git
cd Secure-Student-Account-Password-Recovery-API-Dashboard
npm install
```

## Environment Variables

Copy `.env.example` to `.env` and replace the placeholders with your credentials:

```bash
cp .env.example .env
```

Generate a JWT secret with:

```bash
openssl rand -hex 32
```

For Gmail, `EMAIL_PASS` must be a Gmail App Password, not the normal Gmail
password.

Never commit `.env` or share its credentials.

## Run the Server

```bash
npm start
```

The API and optional frontend are available at:

```text
http://localhost:3000
```

## Create the Admin Account

Set the `ADMIN_*` variables in `.env`, then run:

```bash
npm run seed:admin
```

This script creates or updates the admin account and sets its role to `admin`.
Public registration always creates a student account.

## API Endpoints

### Authentication

#### Register

```http
POST /api/auth/register
```

`Content-Type: multipart/form-data`

| Field | Type | Required |
| --- | --- | --- |
| name | Text | Yes |
| email | Text | Yes |
| password | Text | Yes |
| course | Text | Yes |
| profileImage | File | Yes |

The profile image must be JPG, JPEG, or PNG and no larger than 2 MB.

Registration creates an unverified account and emails a verification link that
expires after 15 minutes. Open the link to verify the email before logging in.

Successful response: `201`

#### Verify Email

```http
GET /api/auth/verify/<verification-token>
```

Successful response: `200`. Invalid, expired, or previously used tokens return
`400`.

#### Login

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "email": "student@example.com",
  "password": "password123"
}
```

Successful response: `200`

The response contains a JWT valid for 15 minutes.
Login before email verification returns `403`.

#### Forgot Password

```http
POST /api/auth/forgot-password
Content-Type: application/json
```

```json
{
  "email": "student@example.com"
}
```

Always returns the same generic `200` response so account existence is not
revealed. For a registered email, a one-time reset token is emailed and expires
after 15 minutes.

#### Reset Password

```http
POST /api/auth/reset-password/<reset-token>
Content-Type: application/json
```

```json
{
  "newPassword": "new-password-123"
}
```

Successful response: `200`. The token is single-use; invalid, expired, or reused
tokens return `400`.

### Student Routes

The following routes require:

```http
Authorization: Bearer <jwt-token>
```

#### View Own Profile

```http
GET /api/student/profile
```

#### Update Own Profile Image

```http
PATCH /api/student/profile-image
```

`Content-Type: multipart/form-data`

| Field | Type | Required |
| --- | --- | --- |
| profileImage | File | Yes |

### Admin Routes

Admin routes require a valid admin JWT.

#### View All Students

```http
GET /api/admin/students
Authorization: Bearer <admin-jwt-token>
```

#### Delete a Student

```http
DELETE /api/admin/students/<student-id>
Authorization: Bearer <admin-jwt-token>
```

## Status Codes

| Situation | Status |
| --- | --- |
| Successful registration | 201 |
| Successful login | 200 |
| Invalid email format | 400 |
| Incorrect password | 401 |
| Missing JWT | 401 |
| Invalid or expired JWT | 401 |
| Student accesses admin route | 403 |
| Duplicate registration | 409 |
| Image larger than 2 MB | 413 |
| Unsupported image type | 400 |
| Sixth login request in 15 minutes | 429 |

## Postman Testing

1. Register a student using `POST /api/auth/register`.
2. Use `form-data` and set the file field name to `profileImage`.
3. Login using `POST /api/auth/login`.
4. Copy the returned JWT.
5. Set `Authorization` to `Bearer <jwt-token>` for protected routes.
6. Test missing tokens, invalid tokens, incorrect passwords, duplicate emails,
   unsupported files, oversized files, and login rate limiting.
7. Capture screenshots of successful and unsuccessful requests.

## Security Notes

- Passwords are hashed with bcrypt.
- Password fields are excluded from normal queries and responses.
- JWT secrets are loaded from `.env`.
- Login requests are limited to five attempts per 15 minutes.
- Public registration cannot assign the admin role.
- Admin accounts must be created through the seed script.

## License

This project is created for Assignment 15: Student Profile & Secure Account
Management System.
