# Email deliverability

All outbound email goes through AWS SES (`src/lib/ses.ts`): invites, mass email, and form links. This page covers what keeps that mail out of spam folders, where things stand, and what's left to do. See [`architecture.md`](./architecture.md#mass-email) for how sending works.

Inbox providers (Gmail, Outlook, Yahoo) decide on three things:

1. **Authentication.** Does the mail prove it came from the domain in its From address? That's SPF and DKIM, tied together by DMARC.
2. **Reputation.** How often do recipients bounce, complain, or hit "Report spam"?
3. **Easy opt-out.** Can people unsubscribe instead of reporting the mail as spam?

## Status (2026-12-20)

- [x] SES domain identity `handledproperly.com` created in `us-east-1`, set up the same way as `agendaios.com`. It uses AWS-managed DKIM keys (RSA 2048) and the custom MAIL FROM domain `mail.handledproperly.com`.
- [ ] Add the DNS records at GoDaddy ([step 1](#1-authenticate-the-domain-dns)).
- [ ] Switch the From address from the current Gmail address to one on `handledproperly.com` ([step 2](#2-send-from-the-domain)).
- [ ] Give replies a real inbox ([step 3](#3-make-sure-replies-reach-someone)).
- [ ] Add unsubscribe to mass email ([step 4](#4-let-people-unsubscribe-from-mass-email)).
- [ ] Renew `handledproperly.com`. **It expires 2026-12-30** ([step 7](#7-keep-the-domain-registered)).

## 1. Authenticate the domain (DNS)

DNS for `handledproperly.com` is hosted at GoDaddy, not Route 53, so these records are added by hand under **Domain → DNS → Add New Record**. Adding records is free. GoDaddy appends `.handledproperly.com` to the Name, so type it exactly as shown.

| Type | Name | Value | Priority | Purpose |
|---|---|---|---|---|
| CNAME | `maupgl4hqanyqj4tbapywaosagoeaejq._domainkey` | `maupgl4hqanyqj4tbapywaosagoeaejq.dkim.amazonses.com` | | DKIM |
| CNAME | `oicmldugxhtb5bk65ypx7pq3jgbtx6c3._domainkey` | `oicmldugxhtb5bk65ypx7pq3jgbtx6c3.dkim.amazonses.com` | | DKIM |
| CNAME | `3mf347h6j5kt5fegaxdiiyblk26bcxsj._domainkey` | `3mf347h6j5kt5fegaxdiiyblk26bcxsj.dkim.amazonses.com` | | DKIM |
| MX | `mail` | `feedback-smtp.us-east-1.amazonses.com` | 10 | Bounces for the MAIL FROM domain |
| TXT | `mail` | `v=spf1 include:amazonses.com ~all` | | SPF for the MAIL FROM domain |

- **DMARC is already set.** The existing `_dmarc` record (`p=quarantine; adkim=r; aspf=r`) works as is, so leave it.
  - Never add `aspf=s`. The MAIL FROM is a subdomain, so strict SPF alignment would fail.
  - With these records in place, mail passes DMARC through both DKIM and SPF.
- **`mail.` is only for bounces.** AWS says the MAIL FROM subdomain must not be used for anything else, including sending from it or receiving mail at it.
- **MX failures fall back safely.** If the MX record ever breaks, the identity is set to "use default MAIL FROM domain". SES then uses its own `amazonses.com` bounce domain, and mail still passes DMARC through DKIM.
- **Don't change the website records** (A and `www`). They serve the GoDaddy site and are unrelated.

Check verification (it can take up to a few hours after DNS changes):

```bash
aws sesv2 get-email-identity --email-identity handledproperly.com \
  --profile devenv --region us-east-1 \
  --query '{verified:VerifiedForSendingStatus,dkim:DkimAttributes.Status,mailFrom:MailFromAttributes.MailFromDomainStatus}'
```

Every value should read `true` / `SUCCESS`.

## 2. Send from the domain

The app currently sends as a Gmail address. Mail sent through SES can't pass DMARC as `@gmail.com`, because only Google's servers are authorized for that domain. That alone pushes mail toward spam. Once step 1 shows `SUCCESS`:

1. **Choose an address** on the domain, e.g. `events@handledproperly.com`.
2. **Update `SES_FROM_EMAIL` everywhere:**
   - **Vercel Production:** `vercel env add SES_FROM_EMAIL production --force`, then redeploy.
   - **`.env.local`.**
3. **Update the IAM role `handled-properly-vercel-ses`,** inline policy `ses-send-from-app-address`:
   - **From address:** `ses:FromAddress` must equal the new address exactly. The check is case-sensitive.
   - **Resource:** narrow it to `arn:aws:ses:us-east-1:<account>:identity/handledproperly.com`.

   If the policy and `SES_FROM_EMAIL` disagree, production sends fail with `AccessDenied`.

## 3. Make sure replies reach someone

`handledproperly.com` has no mailbox (no MX on the root domain), so replies to the From address bounce. Do one of these:

- **Reply-To (code change):** add `ReplyToAddresses` to `SendEmailCommand` in `ses.ts` from a new env var (e.g. `SES_REPLY_TO`) pointing at an inbox someone reads.
- **Real mailbox:** set up a mailbox, or forwarding, for the From address with an email provider. Don't use the `mail.` subdomain for this.

## 4. Let people unsubscribe from mass email

Mass email has no unsubscribe link today. That's the biggest risk to reputation: people who can't opt out press "Report spam", and AWS lists an easy unsubscribe as a main way to reduce complaints.

- **Use SES subscription management:**
  - Create a contact list and topic, and pass `ListManagementOptions` on each mass-email `SendEmail`.
  - Put the `{{amazonSESUnsubscribeUrl}}` placeholder in the footer.
  - SES then adds the `List-Unsubscribe` / `List-Unsubscribe-Post` headers that power Gmail's one-click unsubscribe, and stops sending to people who opt out.
  - This works because `sendMassEmail` already sends to one recipient at a time, which SES requires for these headers.
- **Only for mass email.** Invites and form links are transactional and shouldn't get an unsubscribe link.
- **Footer contents:** US CAN-SPAM rules for commercial email also require an opt-out and a physical postal address in the footer.

## 5. Build reputation gradually

A new sending domain starts with no reputation.

- **Start small:** the first mass emails should go in small batches (tens, then low hundreds) to people who expect them. Grow over a few weeks.
- **Only email people who asked for it.** AWS: "Do not buy, rent, or share email addresses."
- **Prune unengaged contacts:** stop mailing contacts who never open or click.

## 6. Watch bounces and complaints

SES enforces these limits on the whole AWS account:

| Metric | Account under review | Sending may be paused |
|---|---|---|
| Bounce rate | 5% | 10% |
| Complaint rate | 0.1% | 0.5% |

**This SES account is shared** with other apps (agendaios, bjp-vending). One bad mass send here can pause email for all of them. Check the rates in the SES console under **Reputation metrics**, or with `aws sesv2 get-account --profile devenv --region us-east-1`. For Gmail specifically, register the domain in Google Postmaster Tools. Google asks bulk senders to keep their spam rate below 0.3%.

## 7. Keep the domain registered

`handledproperly.com` is registered at GoDaddy and **expires 2026-12-30**. If it lapses, its DNS goes away with it: DKIM and SPF stop resolving, and every email fails authentication. Turn on auto-renew, or renew for several years.

## References

- [Complying with DMARC in Amazon SES](https://docs.aws.amazon.com/ses/latest/dg/send-email-authentication-dmarc.html)
- [Using a custom MAIL FROM domain](https://docs.aws.amazon.com/ses/latest/dg/mail-from.html)
- [Easy DKIM in Amazon SES](https://docs.aws.amazon.com/ses/latest/dg/send-email-authentication-dkim-easy.html)
- [SES subscription management](https://docs.aws.amazon.com/ses/latest/dg/sending-email-subscription-management.html)
- [SES enforcement FAQ (bounce and complaint limits)](https://docs.aws.amazon.com/ses/latest/dg/faqs-enforcement.html)
- [Restricting the From address with IAM](https://docs.aws.amazon.com/ses/latest/dg/control-user-access.html)
