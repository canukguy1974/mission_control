# Repair Loop Template

Use this template when an implementation fails validation and needs to be fixed.

## Failure Summary
<!-- What failed and how -->

## Root Cause
<!-- Why it failed — be specific -->

## Fix Approach
<!-- What will be changed to resolve the failure -->

## Verification Steps
1. Apply the fix
2. Run the specific failing test(s)
3. Run the full test suite to check for regressions
4. Verify acceptance criteria still met

## Loop Exit Criteria
- All previously failing tests now pass
- No new test failures introduced
- Fix reviewed for correctness
- Maximum 3 repair iterations before escalating

## Escalation
If the fix cannot be resolved within 3 iterations:
- Document what was tried and why it failed
- Identify what additional information or help is needed
- Escalate to architect for design-level guidance
