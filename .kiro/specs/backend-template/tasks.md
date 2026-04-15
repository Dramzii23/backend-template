# Implementation Plan: Backend Template

## Overview

This implementation plan breaks down the backend template into actionable coding tasks organized by architectural layer. The template follows a layered architecture with Controllers, Services, Repositories, Models, Middleware, Config, and Utils layers. Tasks are sequenced to build incrementally, with core functionality validated early through tests. Each task references specific requirements for traceability.

## Tasks

- [x] 1. Initialize project structure and dependencies
  - Create package.json with all required dependencies (express, mongoose, bcryptjs, jsonwebtoken, dotenv, cors, helmet, express-rate-limit, winston, joi)
  - Create .env.example with all required environment variables (PORT, NODE_ENV, MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN, LOG_LEVEL, CORS_ORIGIN)
  - Create .gitignore to exclude node_modules, .env, logs, and OS files
  - Create .dockerignore for Docker builds
  - Create nodemon.json configuration for development auto-reload
  - _Requirements: 20.1, 20.3, 20.4, 20.5_

- [x] 2. Create configuration layer
  - [x] 2.1 Create config/database.js
    - Implement MongoDB connection using mongoose
    - Add connection error handling with retry logic
    - Export connection function for app initialization
    - _Requirements: 13.1, 13.2, 13.6_
  
  - [x] 2.2 Create config/logger.js
    - Configure Winston logger with console and file transports
    - Implement development mode (console output with readable formatting)
    - Implement production mode (file rotation at 5MB with separate combined.log and error.log)
    - Export logger instance for use throughout application
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

- [x] 3. Create utility layer
  - [x] 3.1 Create utils/AppError.js
    - Implement custom AppError class extending Error
    - Include status code, message, and optional details properties
    - Implement toString() method for logging
    - _Requirements: 8.1, 8.5_
  
  - [x] 3.2 Create utils/responses.js
    - Implement success response formatter with status, data, and message
    - Implement error response formatter with status, error code, message, and details
    - Implement pagination response formatter with total, page, limit
    - Export response utility functions
    - _Requirements: 19.1, 19.2, 19.3, 19.4_

- [x] 4. Create models layer
  - [x] 4.1 Create models/User.js
    - Define Mongoose User schema with fields: name, email, password, role, isActive, createdAt, updatedAt
    - Enforce required fields: name, email, password
    - Enforce unique constraint on email with proper error handling
    - Enforce email format validation
    - Set default values: role='user', isActive=true
    - Implement automatic timestamp management (createdAt, updatedAt)
    - Export User model
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7_
  
  - [ ]* 4.2 Write property test for User model
    - **Property 9: User Model Field Validation**
    - **Validates: Requirements 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7**

- [x] 5. Create repositories layer
  - [x] 5.1 Create repositories/UserRepository.js
    - Implement createUser(userData) method that creates and returns user
    - Implement findByEmail(email) method that returns user or null
    - Implement findById(userId) method that returns user or null
    - Implement updateUser(userId, updateData) method that updates and returns user
    - Implement deleteUser(userId) method that deletes user
    - Add error handling to throw AppError on database failures
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5, 15.6_
  
  - [ ]* 5.2 Write property test for UserRepository
    - **Property 4: User Data Persistence Round-Trip**
    - **Validates: Requirements 13.3, 13.4, 14.1, 15.1**
  
  - [ ]* 5.3 Write property test for repository error handling
    - **Property 10: Repository Data Access Abstraction**
    - **Validates: Requirements 15.1, 15.2, 15.3, 15.4, 15.5, 15.6**

- [x] 6. Create services layer
  - [x] 6.1 Create services/AuthService.js
    - Implement register(name, email, password) method
      - Validate input data
      - Check for duplicate email and throw AppError with 409 status
      - Hash password using bcrypt with appropriate salt rounds
      - Create user via UserRepository
      - Generate JWT token
      - Return user object with token
    - Implement login(email, password) method
      - Find user by email via UserRepository
      - Throw AppError with 401 status if user not found
      - Compare password with stored hash using bcrypt
      - Throw AppError with 401 status if password incorrect
      - Generate JWT token
      - Return user object with token
    - Implement generateToken(userId) method
      - Create JWT token with user ID and expiration time
      - Sign token using JWT_SECRET from environment
      - Return token string
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6_
  
  - [ ]* 6.2 Write property test for password hashing
    - **Property 1: Password Hashing Consistency**
    - **Validates: Requirements 1.3, 2.1, 16.6**
  
  - [ ]* 6.3 Write property test for JWT token generation
    - **Property 2: JWT Token Round-Trip**
    - **Validates: Requirements 3.1, 3.2, 3.4**
  
  - [ ]* 6.4 Write property test for unique email constraint
    - **Property 3: Unique Email Constraint**
    - **Validates: Requirements 1.2, 6.2, 14.3**
  
  - [ ]* 6.5 Write property test for AuthService business logic
    - **Property 11: Service Business Logic Consistency**
    - **Validates: Requirements 16.1, 16.2, 16.3, 16.4, 16.5**
  
  - [x] 6.6 Create services/UserService.js
    - Implement getProfile(userId) method
      - Retrieve user by ID via UserRepository
      - Exclude password hash from returned object
      - Return user profile
    - Implement updateProfile(userId, updateData) method
      - Validate update data
      - Check for duplicate email if email is being updated
      - Throw AppError with 409 status if email already exists
      - Update user via UserRepository
      - Return updated user object without password
    - _Requirements: 17.1, 17.2, 17.3, 17.4_

- [x] 7. Create middleware layer
  - [x] 7.1 Create middleware/auth.js
    - Implement JWT verification middleware
    - Extract token from Authorization header
    - Verify token signature using JWT_SECRET
    - Throw AppError with 401 status if token missing, invalid, or expired
    - Extract user ID from token and attach to request object
    - Allow request to proceed to controller
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_
  
  - [ ]* 7.2 Write property test for auth middleware
    - **Property 8: Authentication Middleware Token Verification**
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4**
  
  - [x] 7.2 Create middleware/validator.js
    - Implement Joi validation middleware factory
    - Accept schema as parameter
    - Validate request body against schema
    - Throw AppError with 400 status if validation fails
    - Include field-level error details in error message
    - Allow request to proceed if validation passes
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_
  
  - [ ]* 7.3 Write property test for input validation
    - **Property 5: Input Validation Consistency**
    - **Validates: Requirements 7.1, 7.2, 7.5**
  
  - [x] 7.4 Create middleware/errorHandler.js
    - Implement global error handling middleware
    - Catch AppError instances and format response
    - Log errors with appropriate level (error for AppError, error for unexpected)
    - Return formatted error response with status code, error code, message, and details
    - In development mode, include stack trace in response
    - In production mode, exclude stack trace from response
    - Handle unexpected errors with 500 status code
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_
  
  - [ ]* 7.5 Write property test for error response format
    - **Property 6: Error Response Format Consistency**
    - **Validates: Requirements 8.1, 8.5, 19.2, 23.1**

- [x] 8. Create controllers layer
  - [x] 8.1 Create controllers/AuthController.js
    - Implement register(req, res, next) method
      - Extract name, email, password from request body
      - Call AuthService.register()
      - Return 201 Created response with user and token
      - Pass errors to next() for error handler
    - Implement login(req, res, next) method
      - Extract email, password from request body
      - Call AuthService.login()
      - Return 200 OK response with user and token
      - Pass errors to next() for error handler
    - Implement getProfile(req, res, next) method
      - Extract user ID from request object (set by auth middleware)
      - Call UserService.getProfile()
      - Return 200 OK response with user profile
      - Pass errors to next() for error handler
    - Implement updateProfile(req, res, next) method
      - Extract user ID from request object
      - Extract update data from request body
      - Call UserService.updateProfile()
      - Return 200 OK response with updated user
      - Pass errors to next() for error handler
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5, 18.6, 18.7_
  
  - [ ]* 8.2 Write unit tests for AuthController
    - Test register endpoint with valid data
    - Test register endpoint with duplicate email
    - Test login endpoint with valid credentials
    - Test login endpoint with invalid credentials
    - Test getProfile endpoint with valid token
    - Test getProfile endpoint without token
    - _Requirements: 18.1, 18.2, 18.3, 18.4_
  
  - [x] 8.3 Create controllers/UserController.js
    - Implement getAll(req, res, next) method
      - Retrieve all users from UserRepository
      - Return 200 OK response with user list and pagination info
      - Pass errors to next() for error handler
    - Implement getById(req, res, next) method
      - Extract user ID from request params
      - Retrieve user from UserRepository
      - Return 200 OK response with user object
      - Pass errors to next() for error handler
    - Implement update(req, res, next) method
      - Extract user ID from request params
      - Extract update data from request body
      - Call UserService.updateProfile()
      - Return 200 OK response with updated user
      - Pass errors to next() for error handler
    - Implement delete(req, res, next) method
      - Extract user ID from request params
      - Delete user via UserRepository
      - Return 200 OK response with success message
      - Pass errors to next() for error handler
    - _Requirements: 18.1, 18.5, 18.6, 18.7_
  
  - [ ]* 8.4 Write unit tests for UserController
    - Test getAll endpoint
    - Test getById endpoint with valid ID
    - Test getById endpoint with invalid ID
    - Test update endpoint with valid data
    - Test delete endpoint
    - _Requirements: 18.1, 18.5, 18.6_

- [x] 9. Create validation schemas
  - [x] 9.1 Create validators/authSchemas.js
    - Define Joi schema for registration (name, email, password with constraints)
    - Define Joi schema for login (email, password)
    - Define Joi schema for profile update (name, email)
    - Export schemas for use in middleware
    - _Requirements: 7.5, 18.5_
  
  - [x] 9.2 Create validators/userSchemas.js
    - Define Joi schema for user update (name, email, role, isActive)
    - Export schemas for use in middleware
    - _Requirements: 7.5, 18.5_

- [x] 10. Create routes layer
  - [x] 10.1 Create routes/authRoutes.js
    - Define POST /api/auth/register route
      - Apply validator middleware with registration schema
      - Call AuthController.register()
    - Define POST /api/auth/login route
      - Apply validator middleware with login schema
      - Call AuthController.login()
    - Define GET /api/auth/profile route
      - Apply auth middleware for JWT verification
      - Call AuthController.getProfile()
    - Define PUT /api/auth/profile route
      - Apply auth middleware for JWT verification
      - Apply validator middleware with profile update schema
      - Call AuthController.updateProfile()
    - Export router
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 4.1_
  
  - [x] 10.2 Create routes/userRoutes.js
    - Define GET /api/users route
      - Apply auth middleware for JWT verification
      - Call UserController.getAll()
    - Define GET /api/users/:id route
      - Apply auth middleware for JWT verification
      - Call UserController.getById()
    - Define PUT /api/users/:id route
      - Apply auth middleware for JWT verification
      - Apply validator middleware with user update schema
      - Call UserController.update()
    - Define DELETE /api/users/:id route
      - Apply auth middleware for JWT verification
      - Call UserController.delete()
    - Export router
    - _Requirements: 18.1, 18.5, 18.6, 18.7, 4.1_
  
  - [x] 10.3 Create routes/healthRoutes.js
    - Define GET /health route
      - Verify MongoDB connectivity
      - Return 200 OK with status and timestamp
    - Export router
    - _Requirements: 22.1, 22.2, 22.3, 22.4_

- [x] 11. Create main application file
  - [x] 11.1 Create app.js
    - Initialize Express application
    - Load environment variables from .env using dotenv
    - Apply Helmet middleware for security headers
    - Apply CORS middleware with configured origins
    - Apply rate limiting middleware
    - Apply request logging middleware (log method, URL, IP, response time)
    - Apply body parser middleware for JSON
    - Mount auth routes at /api/auth
    - Mount user routes at /api/users
    - Mount health routes at /
    - Apply global error handler middleware
    - Export Express app
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 11.1, 11.2, 11.3, 11.4, 11.5, 24.1, 24.2, 24.3, 24.4_
  
  - [ ]* 11.2 Write integration tests for app middleware
    - Test CORS headers are present in responses
    - Test rate limiting rejects requests after limit
    - Test error handler formats errors correctly
    - _Requirements: 11.1, 11.2, 10.1, 10.2, 8.1, 8.2_

- [x] 12. Create entry point
  - [x] 12.1 Create server.js (or index.js)
    - Import app from app.js
    - Import database connection from config/database.js
    - Import logger from config/logger.js
    - Connect to MongoDB on startup
    - Start Express server on configured PORT
    - Log server startup message with port
    - Implement graceful shutdown on SIGTERM/SIGINT
    - Close MongoDB connection on shutdown
    - Export server instance
    - _Requirements: 13.1, 13.2, 13.6, 20.1_

- [x] 13. Create Docker support
  - [x] 13.1 Create Dockerfile
    - Use Node.js 18 Alpine as base image
    - Set working directory to /app
    - Copy package.json and package-lock.json
    - Install dependencies with npm ci
    - Copy source code
    - Expose port 3000
    - Add health check command
    - Set default command to start server
    - _Requirements: 21.1, 21.2, 21.3_
  
  - [x] 13.2 Create docker-compose.yml
    - Define backend service
      - Build from Dockerfile
      - Set environment variables from .env
      - Map port 3000
      - Mount logs volume
      - Depend on MongoDB service
    - Define MongoDB service
      - Use mongo:latest image
      - Set environment variables for root user
      - Map port 27017
      - Mount data volume for persistence
    - Define network for service communication
    - _Requirements: 21.4, 21.5, 21.6_
  
  - [x] 13.3 Create .dockerignore
    - Exclude node_modules
    - Exclude .env
    - Exclude logs
    - Exclude .git
    - Exclude .gitignore
    - _Requirements: 21.1_

- [x] 14. Create documentation
  - [x] 14.1 Create README.md
    - Add project overview and features
    - Add architecture diagram and explanation
    - Add setup instructions (local and Docker)
    - Add environment variables documentation
    - Add API endpoints documentation with examples
    - Add authentication flow explanation
    - Add error response format documentation
    - Add logging configuration explanation
    - Add rate limiting configuration
    - Add CORS configuration
    - Add troubleshooting section
    - Add contributing guidelines
    - _Requirements: 20.1, 20.3, 20.4, 20.5_

- [ ] 15. Checkpoint - Verify core functionality
  - Ensure all files are created and properly structured
  - Verify all imports and dependencies are correct
  - Ensure no syntax errors in any files
  - Ask the user if questions arise

- [ ] 16. Create integration tests
  - [ ] 16.1 Write integration test for registration flow
    - Test successful registration with valid data
    - Test registration with duplicate email returns 409
    - Test registration with missing fields returns 400
    - Test registration response includes user and token
    - _Requirements: 1.1, 1.2, 1.4, 1.5, 1.6_
  
  - [ ] 16.2 Write integration test for login flow
    - Test successful login with valid credentials
    - Test login with incorrect password returns 401
    - Test login with non-existent email returns 401
    - Test login response includes user and token
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_
  
  - [ ] 16.3 Write integration test for protected routes
    - Test protected route with valid token allows access
    - Test protected route without token returns 401
    - Test protected route with expired token returns 401
    - Test protected route with tampered token returns 401
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_
  
  - [ ] 16.4 Write integration test for profile operations
    - Test getProfile returns user without password
    - Test updateProfile with valid data succeeds
    - Test updateProfile with duplicate email returns 409
    - Test updateProfile with invalid data returns 400
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 6.4, 6.5_
  
  - [ ]* 16.5 Write property test for layered architecture
    - **Property 15: Layered Architecture Separation**
    - **Validates: Requirements 25.1, 25.2, 25.3, 25.4, 25.5**

- [ ] 17. Create local testing setup
  - [ ] 17.1 Create test configuration
    - Set up test runner (Jest or Mocha)
    - Configure test environment variables
    - Create test database connection
    - Create test utilities for API calls
    - _Requirements: 1.1, 2.1, 4.1, 5.1, 6.1_
  
  - [ ] 17.2 Create test fixtures and helpers
    - Create user factory for test data generation
    - Create authentication helper for token generation
    - Create database cleanup utilities
    - _Requirements: 1.1, 2.1, 4.1_

- [ ] 18. Final checkpoint - Ensure all tests pass
  - Run all unit tests and verify they pass
  - Run all integration tests and verify they pass
  - Run all property-based tests and verify they pass
  - Verify Docker build succeeds
  - Verify docker-compose up starts both services
  - Ask the user if questions arise

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property-based tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- Integration tests validate end-to-end flows
- Checkpoints ensure incremental validation and catch issues early
- All code should follow Node.js/Express best practices
- All error handling should use the AppError class
- All responses should use the response utility functions
- All database operations should go through repositories
- All business logic should be in services
- Controllers should only handle HTTP concerns
