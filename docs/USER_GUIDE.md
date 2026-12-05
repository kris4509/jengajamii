# JengaJamii User Guide

JengaJamii connects community infrastructure reporting with verified community aid. Available
actions depend on the account role. Public registration creates a citizen account; administrators
assign elevated roles and approval of an organisation application promotes its applicant.

## Visitor (not signed in)

1. Browse published Infrastructure Watch reports and their map.
2. Explore verified organisations, approved campaigns and the Impact page.
3. Read reporting and campaign guidance on Help.
4. Register or sign in to submit a report, apply to become a verified organisation, or offer help
   to a campaign.

Unpublished reports, private contact details, moderation notes and contributor identities are not
shown on public pages.

## Citizen

1. Register/sign in and update your own profile from the account dashboard.
2. Submit an infrastructure report with its category and location. A map point can be selected
   manually; browser geolocation is optional and requires permission. Add up to five supported
   images if useful.
3. Follow your reports and status history in your account. Report status updates also appear in
   your private in-app notifications.
4. If representing an organisation, submit an organisation verification application and respond
   to administrator feedback if it is rejected. Approval changes the account to the organisation
   role.
5. Offer money, goods, services or volunteer time to an approved campaign. Manage your pending
   offers and check their status from your account.
6. Use the AI assistant for platform guidance or a report draft. The assistant does not submit
   reports on your behalf.

## Verified organisation

1. After an administrator approves the organisation application, maintain the organisation
   profile and create campaign drafts.
2. Submit campaigns for administrator review. Address a rejection reason and resubmit; editing an
   already approved campaign removes it from public listings until it is approved again.
3. Review offers on your campaigns. Accept or decline pending offers, then mark accepted offers
   fulfilled when appropriate.
4. Coordinate privately with contributors using contact details available through the
   contribution workflow. Use the AI assistant to draft campaign content if helpful.

Campaign monetary targets are informational. JengaJamii does not collect or transfer money.
Published fulfilment totals are reported by the organisation and are not independently audited.

## Field verifier

1. Open the report moderation workflow to review infrastructure reports.
2. Apply an allowed status transition and include a note when useful. Each change is recorded in
   report history.
3. Field verifiers cannot publish reports or review organisation applications and campaigns.
   Report publication is restricted to administrators.

The field-verifier assignment workflow is not yet implemented; an administrator must provision
elevated accounts through the available administrative tools.

## Administrator

1. Review organisation applications and approve or reject them with feedback.
2. Review submitted campaigns and approve or reject them with a reason where required.
3. Moderate infrastructure reports, apply allowed status changes and publish eligible reports
   after verification.
4. Use the administrator dashboard to review recent audit events and manage reference data through
   Django admin. Elevated roles are assigned administratively; public signup cannot create them.
5. Before operational use, verify and complete the starter geographic reference data. The
   `seed_reference_data` command supplies all 47 counties but only representative
   sub-county/ward samples for selected counties.

## Site language and feedback

The language selector supports English and Kiswahili for primary navigation and selected homepage
content, and remembers the selection in the browser. Most forms and dashboard content remain in
English. Dismissible toast messages provide immediate feedback for selected actions; they are
separate from persistent in-app notifications.
