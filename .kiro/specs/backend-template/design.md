# Design Document: Backend Template

## Overview

This design document describes a professional, reusable Node.js/Express backend template with layered architecture. The template provides JWT authentication, MongoDB integration, advanced logging with Winston, robust error handling, and Docker support. It follows best practices with clear separation of concerns across Controllers, Services, Repositories, Models, Middleware, Config, and Utils layers. The template is designed to be cloned and adapted for multiple projects, providing a solid foundation with authentication, logging, error handling, and database access patterns already implemented.

The architecture enables scalability and maintainability by separating HTTP concerns (Controllers), business logic (Services), and data access (Repositories). Security is built-in with JWT authentication, bcrypt password hashing, Helmet HTTP headers, rate limiting, and CORS configuration. The template includes comprehensive logging for debugging and auditing, with Winston configured for both console output (development) and file rotation (production).

## Architecture

The backend follows a layered architecture pattern with clear separation of concerns:

```mermaid
graph TD
    Client[Client Application] -->|HTTP Requests| Router[Express Router]
    Router --> Middleware[Middleware Layer]
    Middleware --> Auth[Auth Middleware]
    Middleware --> Validator[Validator Middleware]
    Middleware --> RateLimit[Rate Limiter]
    
    Auth --> Controller[Controller Layer]
    Validator --> Controller
    
    Controller --> AuthController[AuthController]
    Controller --> UserController[UserController]
    
    AuthController --> Service[Service Layer]
    UserController --> Service
    
    Service --> AuthService[AuthService]
    Service --> UserService[UserService]
    
    AuthService --> Repository[Repository Layer]
    UserService --> Repository
    
    Repository --> UserRepository[UserRepository]
    
    UserRepository --> Model[Model Layer]
    Model --> UserModel[User Model]
    
    UserModel --> MongoDB[(MongoDB)]
    
    Controller --> ErrorHandler[Error Handler]
    Service --> ErrorHandler
    Repository --> ErrorHandler
    
    ErrorHandler --> Logger[Winston Logger]
    Logger --> Console[Console Output]
    Logger --> Files[Log Files]
```

## Main Request Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant M as Middleware
    participant Ctrl as Controller
    participant S as Service
    participant R as Repository
    participant DB as MongoDB
    participant L as Logger
    
    C->>M: HTTP Request
    M->>M: Rate Limiting Check
    M->>M: CORS Validation
    M->>M: JWT Verification (if protected)
    M->>M: Input Validation (Joi)
    
    M->>Ctrl: Validated Request
    Ctrl->>S: Business Logic Call
    S->>R: Data Access Call
    R->>DB: Query/Mutation
    DB-->>R: Result
    R-->>S: Data
    S->>S: Business Logic Processing
    S-->>Ctrl: Processed Result
    Ctrl->>L: Log Success
    Ctrl-->>C: HTTP Response (200/201)
    
    Note over S,R: Error Path
    R->>R: Database Error
    R->>L: Log Error
    R-->>S: Throw AppError
    S-->>Ctrl: Propagate Error
    Ctrl->>L: Log Error
    Ctrl-->>C: Error Response (4xx/5xx)
```

## Authentication Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant AC as AuthController
    participant AS as AuthService
    participant UR as UserRepository
    participant DB as MongoDB
    
    Note over C,DB: Registration Flow
    C->>AC: POST /api/auth/register
    AC->>AS: register(name, email, password)
    AS->>AS: Hash password (bcrypt)
    AS->>UR: createUser(userData)
    UR->>DB: Insert User
    DB-->>UR: Created User
    UR-->>AS: User Object
    AS->>AS: Generate JWT Token
    AS-->>AC: { user, token }
    AC-->>C: 201 Created + Token
    
    Note over C,DB: Login Flow
    C->>AC: POST /api/auth/login
    AC->>AS: login(email, password)
    AS->>UR: findByEmail(email)
    UR->>DB: Query User
    DB-->>UR: User or null
    UR-->>AS: User Object
    AS->>AS: Compare password (bcrypt)
    AS->>AS: Generate JWT Token
    AS-->>AC: { user, token }
    AC-->>C: 200 OK + Token
    
    Note over C,DB: Protected Route Access
    C->>AC: GET /api/auth/profile (with JWT)
    AC->>AC: Verify JWT (middleware)
    AC->>AS: getProfile(userId)
    AS->>UR: findById(userId)
    UR->>DB: Query User
    DB-->>UR: User Object
    UR-->>AS: User Data
    AS-->>AC: User Profile
    AC-->>C: 200 OK + Profile
```
## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Password Hashing Consistency

*For any* user password, hashing it with bcrypt and then comparing it with the original password should return true, while comparing it with a different password should return false.

**Validates: Requirements 1.3, 2.1, 16.6**

### Property 2: JWT Token Round-Trip

*For any* valid user ID, generating a JWT token and then verifying it should extract the same user ID and have a valid expiration time.

**Validates: Requirements 3.1, 3.2, 3.4**

### Property 3: Unique Email Constraint

*For any* two different users, if the first user is created with an email, attempting to create a second user with the same email should fail with a 409 Conflict error.

**Validates: Requirements 1.2, 6.2, 14.3**

### Property 4: User Data Persistence Round-Trip

*For any* valid user object, creating it in MongoDB and then querying it by ID should return an equivalent user object with all fields intact.

**Validates: Requirements 13.3, 13.4, 14.1, 15.1**

### Property 5: Input Validation Consistency

*For any* request data that violates a Joi schema, the Validator should reject it and return a 400 Bad Request error, while data that conforms to the schema should be allowed to proceed.

**Validates: Requirements 7.1, 7.2, 7.5**

### Property 6: Error Response Format Consistency

*For any* error that occurs in the system, the Error_Handler should format it with a consistent structure including status code, error message, and error code.

**Validates: Requirements 8.1, 8.5, 19.2, 23.1**

### Property 7: Rate Limiting Enforcement

*For any* IP address that exceeds the configured request limit within a time window, the Rate_Limiter should reject subsequent requests and return a 429 Too Many Requests error until the window resets.

**Validates: Requirements 10.1, 10.2, 10.3**

### Property 8: Authentication Middleware Token Verification

*For any* request with a valid JWT token in the Authorization header, the Auth middleware should extract the user ID and attach it to the request object, while requests with invalid or missing tokens should be rejected with 401 Unauthorized.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4**

### Property 9: User Model Field Validation

*For any* user object created in MongoDB, it should contain all required fields (name, email, password, role, isActive, createdAt, updatedAt) with correct types and constraints.

**Validates: Requirements 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7**

### Property 10: Repository Data Access Abstraction

*For any* user data operation (create, read, update, delete), the UserRepository should correctly delegate to Mongoose models and return results or throw AppError on failure.

**Validates: Requirements 15.1, 15.2, 15.3, 15.4, 15.5, 15.6**

### Property 11: Service Business Logic Consistency

*For any* authentication operation (register, login), the AuthService should validate input, perform required transformations (password hashing, token generation), and return consistent results or throw AppError on failure.

**Validates: Requirements 16.1, 16.2, 16.3, 16.4, 16.5**

### Property 12: Controller HTTP Response Consistency

*For any* successful request to a controller, the response should include the correct HTTP status code (201 for creation, 200 for success) and a properly formatted response body.

**Validates: Requirements 18.6, 19.1**

### Property 13: Sensitive Data Exclusion

*For any* user profile returned by the system, the password hash should never be included in the response, regardless of the operation (registration, login, profile retrieval).

**Validates: Requirements 5.2, 17.1, 24.3**

### Property 14: Environment Configuration Loading

*For any* required environment variable, the system should load it from the .env file at startup, and the application should use the correct value throughout its execution.

**Validates: Requirements 20.1, 20.3, 20.4, 20.5**

### Property 15: Layered Architecture Separation

*For any* request, the flow should follow the layered pattern: Controller validates input → Service processes logic → Repository accesses data → Model defines schema, with errors propagating back through each layer to the Error_Handler.

**Validates: Requirements 25.1, 25.2, 25.3, 25.4, 25.5**

