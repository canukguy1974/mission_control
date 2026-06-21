# Coding Standards

## General Principles
- Write clear, readable code that is easy to understand
- Prefer simplicity over cleverness
- Follow the principle of least surprise
- Keep functions small and focused on a single responsibility
- Use meaningful, descriptive names for variables, functions, and classes

## Code Organization
- Group related functionality into modules
- Keep files focused — one primary concern per file
- Use consistent file and directory naming conventions
- Separate business logic from infrastructure concerns

## Error Handling
- Handle errors at system boundaries (user input, external APIs)
- Use appropriate error types — don't catch generic exceptions
- Provide meaningful error messages
- Fail fast and explicitly

## Dependencies
- Minimize external dependencies
- Pin dependency versions
- Keep dependencies up to date
- Audit dependencies for security vulnerabilities

## Comments and Documentation
- Write self-documenting code; use comments only where logic is non-obvious
- Keep comments accurate and up to date
- Document public APIs and interfaces
- Include usage examples for complex functions

## Security
- Never commit secrets, keys, or credentials
- Validate and sanitize all external input
- Use parameterized queries for database access
- Follow the principle of least privilege
