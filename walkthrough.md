# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 1

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Link Regex Prefix Matching | `src/lib/codec.ts` | 167, 179 | `extractPlanIdFromLink` and `extractPayloadFromLink` matched prefixes of oversized IDs without an end-of-token boundary check. | Low | Fixed | Added `(?=$|[?#&\s])` end anchors so oversized or trailing-junk IDs are strictly rejected. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Plan Enumeration | `firestore.rules` | `allow list: if false` on `/plans` prevents scraping or listing active group plans; only holders of the random `planId` can read a plan. |
| Concurrent Multi-User Integrity | `firestore.rules`, `src/lib/planStore.ts` | Each participant writes to their own `/plans/{planId}/participants/{participantId}` subcollection document paired atomically with a private write-only `participantKeys/{participantId}` doc (`allow read: if false`). |
| Tamper & Shadow Field Prevention | `firestore.rules`, `src/lib/codec.ts` | Strict `hasAll`/`hasOnly` field checks, immutable schedule fields (`start`, `days`, `a`, `b`), server timestamp enforcement (`request.time`), and string/integer bounds reject shadow fields and Denial-of-Wallet payloads. |
| XSS & Injection Defense | `src/lib/codec.ts`, `src/pages/PlanPage.tsx` | All titles, names, and links strip control/bidi characters, reject `javascript:` / `data:` URLs, and render strictly through React auto-escaped JSX with `<meta name="referrer" content="no-referrer">`. |

## PoC Verification

### Oversized Plan ID Prefix Bypass in Link Extractor

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unanchored ID Extraction |
| Impact | Low |
| Affected File | `src/lib/codec.ts:179` |
| Test Scenario | `extractPlanIdFromLink("https://fursat.app/#/p/" + "a".repeat(100))` |

#### How It Was Fixed
Added an explicit boundary lookahead `(?=$|[?#&\s])` to both `extractPlanIdFromLink` and `extractPayloadFromLink` so identifiers exceeding 16 characters or containing trailing unexpected characters return `null`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | 100-character ID link enters `extractPlanIdFromLink` | Enters regex check |
| 2 | Pattern `/#\/p\/([a-z0-9]{4,16})(?=$|[?#&\s])/` requires end-of-string or delimiter after 16 chars | Match fails |
| 3 | Function returns `null` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Oversized or malformed plan links are rejected cleanly at extraction time and verified by automated tests (`src/lib/security.pentest.test.ts`).
