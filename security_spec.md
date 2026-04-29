# Security Specification for 错题举一反三打印机

## 1. Data Invariants
- A `study_record` must belong to an authenticated user (`userId`).
- A `study_record` must have a valid `subject` from the predefined list.
- A `study_record` must contain exactly 3 `variations`.
- Document IDs must be alphanumeric and under 128 characters.
- Timestamps must be validated against `request.time`.

## 2. The Dirty Dozen Payloads (Rejection Tests)
1. **Unauthenticated Write**: Creating a record without being logged in.
2. **Identity Spoofing**: Attempting to set `userId` to a different user's ID.
3. **Ghost Field Injection**: Adding an `isAdmin: true` field to a record.
4. **Invalid Subject**: Setting subject to "Magic".
5. **Modification of Immutable Field**: Attempting to change `createdAt` on update.
6. **Self-Assignment of Role**: Writing to a hypothetical `roles` collection.
7. **Cross-User Read**: Trying to read a record where `userId` != `request.auth.uid`.
8. **Invalid Document ID**: Using a 2KB string as a document ID.
9. **Missing Required Fields**: Creating a record without `originalQuestion`.
10. **State Corruption**: Deleting someone else's record.
11. **Resource Exhaustion**: Sending a content string larger than 50KB.
12. **Future Timestamp**: Setting `createdAt` to a time in the future.

## 3. Test Cases (Summary)
- `create` with valid data -> ALLOW
- `read` own record -> ALLOW
- `read` others record -> DENY
- `update` immutable field -> DENY
- `list` without filtering by userId -> DENY
