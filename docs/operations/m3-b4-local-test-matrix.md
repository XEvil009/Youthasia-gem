# M3-B4 local test matrix

| Case | Expected result |
|---|---|
| Existing profile, active account type, enabled catalog | Profile returned; account type code included |
| Existing profile, pending/suspended/closed account-type assignment | Assignment omitted |
| Existing profile, active assignment, disabled catalog entry | Assignment omitted |
| Missing profile | One row; profile null; all arrays empty |
| Existing verification rows | Only type and status returned |
| No verification rows | Empty verification array |
| Membership schema not integrated | Empty memberships array |
| Null UUID | SQLSTATE 22023 |
| Executor direct SELECT on source tables | Permission denied |
| Executor function EXECUTE | Allowed |
| anon/authenticated/service_role function EXECUTE | Permission denied |
| Account status values | Read only; no lifecycle transition invoked |
| Any account type | No permissions inferred or returned |
