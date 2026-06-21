# Testing Standards

## Test Coverage
- All new code must have accompanying tests
- Bug fixes must include a regression test
- Aim for meaningful coverage, not arbitrary percentage targets

## Test Structure
- Follow Arrange-Act-Assert (AAA) pattern
- One logical assertion per test
- Use descriptive test names that explain the scenario and expected outcome
- Keep tests independent — no shared mutable state between tests

## Test Types
- **Unit tests**: Test individual functions and methods in isolation
- **Integration tests**: Test component interactions and external dependencies
- **End-to-end tests**: Test critical user flows through the full system

## Test Quality
- Tests should be deterministic — no flaky tests
- Tests should be fast — optimize slow tests or move them to a separate suite
- Tests should be maintainable — avoid excessive mocking
- Tests should fail with clear, helpful error messages

## What to Test
- Happy path behavior
- Edge cases and boundary conditions
- Error conditions and error messages
- Input validation

## What NOT to Test
- Third-party library internals
- Trivial getters/setters
- Implementation details that may change
