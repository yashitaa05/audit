# Scoring Methodology

All audit categories start at `100`. Each failed check subtracts a fixed penalty. The final score is rounded and clamped between `0` and `100`.

## Status Labels

The shared status helper maps scores to labels:

| Score | Status |
| --- | --- |
| 85-100 | Excellent |
| 70-84 | Good |
| 50-69 | Needs Improvement |
| 0-49 | Poor |

Security audits also include risk:

| Score | Risk |
| --- | --- |
| 80-100 | Low |
| 50-79 | Medium |
| 0-49 | High |

## Overall Score

The overall score is the average of the five category scores:

```text
overallScore = round((seo + aeo + geo + llmo + security) / 5)
```

The value is also clamped to the `0-100` range.

## SEO Score

SEO checks focus on traditional search metadata, page structure, crawlable content, links, images, and schema.

| Check | Pass condition | Penalty |
| --- | --- | --- |
| Title tag exists | Page has a non-empty `<title>` | 15 |
| Title length is between 30 and 60 characters | Missing title or title length is 30-60 chars | 5 warning |
| Meta description exists | `meta[name="description"]` is present | 15 |
| Meta description length is between 70 and 160 characters | Missing meta description or length is 70-160 chars | 5 warning |
| H1 heading exists | At least one H1 exists | 10 |
| Page has no more than one H1 | H1 count is 0 or 1 | 5 warning |
| H2 headings exist | At least one H2 exists | 5 |
| Images include alt text | Every image has non-empty alt text | 10 |
| Canonical URL exists | `link[rel="canonical"]` exists | 5 |
| Viewport meta tag exists | `meta[name="viewport"]` exists | 5 |
| Page has at least 300 visible words | Extracted body text has at least 300 words | 10 |
| Internal links exist | At least one same-origin link exists | 5 |
| External links exist | At least one external link exists | 5 |
| Structured data exists | At least one JSON-LD block exists | 10 |

## AEO Score

AEO means Answer Engine Optimization. These checks look for content that can answer natural-language questions, support FAQ and how-to formats, and work for featured snippets or voice search.

| Check | Pass condition | Penalty |
| --- | --- | --- |
| FAQ section detected | H2/H3 or body text contains FAQ/Frequently Asked Questions | 15 |
| Question-based H2/H3 headings detected | H2/H3 starts with a question word or contains `?` | 10 |
| Short direct answer paragraphs detected | At least one paragraph has 40-80 words | 15 |
| FAQPage schema detected | JSON-LD schema types include `FAQPage` | 15 |
| HowTo or QAPage schema detected | JSON-LD schema types include `HowTo` or `QAPage` | 10 |
| Conversational keywords appear frequently | At least 4 tracked question words appear in page text | 10 |
| Featured-snippet-style content detected | Question heading plus a short answer, list, or definition | 15 |
| Voice-search-friendly content detected | Question heading, short answer, and simple average sentence length | 10 |

Tracked question words are: `what`, `why`, `how`, `who`, `when`, `where`, `which`, `best`, `guide`, `can`, `does`, and `is`.

The AEO result also returns suggested FAQs, featured snippet suggestions, and voice search suggestions.

## GEO Score

GEO means Generative Engine Optimization. These checks estimate whether AI answer engines can understand the entity, trust signals, references, and business context.

| Check | Pass condition | Penalty |
| --- | --- | --- |
| Clear brand name detected | Brand signal found in `og:site_name`, H1, title, or logo alt text | 15 |
| About page link detected | Internal link text or URL contains about/company terms | 10 |
| Contact page link detected | Internal link text or URL contains contact/support terms | 10 |
| Author/company info detected | Page text mentions author, founder, team, company, organization, or about us | 10 |
| Trust signals detected | Page text includes testimonials, reviews, partners, awards, certifications, customers, or similar proof | 15 |
| Citations or references detected | More than 2 external links or citation terms in page text | 10 |
| Testimonials/case studies/reviews detected | Page text includes testimonial, case study, review, client, or customers | 10 |
| Clear product/service explanation detected | Page text explains services, solutions, products, platform, features, or how the company helps | 10 |
| Structured data detected | At least one JSON-LD block exists | 10 |

The GEO result also returns an entity clarity note, trust summary, and citation suggestions.

## LLMO Score

LLMO means Large Language Model Optimization. These checks look for content blocks and entity details that are easy for LLMs to parse and summarize.

| Check | Pass condition | Penalty |
| --- | --- | --- |
| Clear brand name detected | Title or first H1 has at least 3 characters | 15 |
| Meta description is present and descriptive | Meta description has at least 70 characters | 10 |
| Good heading structure detected | Exactly one H1 and at least two H2 headings | 10 |
| Service/product description detected | Page text includes services, products, features, solutions, or platform | 15 |
| Schema markup detected | At least one JSON-LD block exists | 15 |
| AI-readable content blocks detected | Has 40-120 word paragraphs, headings, and at least one list | 10 |
| Internal links detected | At least one same-origin link exists | 10 |
| Important business facts detected | Page text includes business facts such as location, pricing, customers, industry, founded, team, use case, services, or contact | 10 |
| About page link detected | Internal link text or URL contains about/about us/about-us | 5 |

The LLMO result also returns brand understanding text, missing entity details, up to four readable content blocks, and schema suggestions.

## Security Score

Security checks focus on response transport, browser security headers, exposed server details, and obvious mixed content.

| Check | Pass condition | Penalty |
| --- | --- | --- |
| HTTPS is used | Final URL starts with `https://` | 20 |
| Strict-Transport-Security header exists | `strict-transport-security` header exists | 15 |
| Content-Security-Policy header exists | `content-security-policy` header exists | 15 |
| X-Frame-Options header exists | `x-frame-options` header exists | 10 |
| X-Content-Type-Options header exists | `x-content-type-options` header exists | 10 |
| Referrer-Policy header exists | `referrer-policy` header exists | 10 |
| Permissions-Policy header exists | `permissions-policy` header exists | 10 |
| Server header is not exposed | `server` response header is absent | 5 warning |
| No obvious mixed content detected | HTTPS page HTML does not reference `http://` assets in common tags | 5 warning |

The security result includes recommended header values:

```text
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none';
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

## Passed, Failed, Warnings, And Suggestions

Every category returns:

- `score`: final score from 0 to 100.
- `status`: Excellent, Good, Needs Improvement, or Poor.
- `passed`: labels for checks that passed.
- `failed`: labels for failed non-warning checks.
- `warnings`: labels for failed warning checks.
- `suggestions`: unique improvement suggestions.

Security additionally returns `riskLevel`.
