# Spec Delta

## REMOVED Requirements

### Requirement: The same rules decide a write on either route

**Reason**: zero-cache and its push route are removed; the write route is the only route. "Every write is checked against stored data" (`sync/mutations`) keeps the gate, row-level security and validation on it.
**Migration**: Tests that pushed through Zero's push processor send the same writes through the write route's handler.
