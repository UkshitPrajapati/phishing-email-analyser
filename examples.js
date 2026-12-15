/*
 * Demonstration emails. Every person, company and address is invented.
 * Domains end in ".example" and IP addresses come from ranges reserved for
 * documentation, so none of these links can lead to a real website.
 */
(function (root) {
  "use strict";

  var EXAMPLES = [
    {
      id: "obvious",
      name: "Obvious phishing",
      hint: "Loud, rushed and full of red flags",
      body: `From: "PayPal Security" <alerts@paypa1-secure-login.example>
Reply-To: recovery.desk@mail-collect.example
Subject: URGENT!!! Your account will be suspended
Authentication-Results: mx.inbox.example; spf=fail smtp.mailfrom=paypa1-secure-login.example; dkim=none; dmarc=fail header.from=paypa1-secure-login.example

Dear Valued Customer,

We detected unusual sign-in activity. Your account will be suspended within 24 hours unless you act now.

Click here to verify your account:
http://203.0.113.45/paypal/login

You must confirm your password and reply with the 6-digit verification code we sent to your phone.

Account Security Team`
    },
    {
      id: "sophisticated",
      name: "Sophisticated phishing",
      hint: "Polite, plausible and easy to miss",
      body: `From: "Priya Raman" <priya.raman@northwind-benefits.example>
Subject: Updated holiday schedule for your review
Authentication-Results: mx.inbox.example; spf=pass; dkim=pass; dmarc=pass header.from=northwind-benefits.example
Content-Type: text/html; charset=utf-8

<p>Hi Sam,</p>
<p>Thanks for your patience while we finalised next year's holiday calendar. I've put the updated version on the staff portal. Could you look it over before end of day Thursday and let me know if your team has any clashes?</p>
<p><a href="https://portal.northwind-hr-docs.example/calendar">https://intranet.northwind.example/calendar</a></p>
<p>You may need to sign in to view it with your usual work account.</p>
<p>Warm regards,<br>Priya<br>People &amp; Culture</p>`
    },
    {
      id: "m365",
      name: "Microsoft 365 warning",
      hint: "A fake mailbox alert",
      body: `From: "Microsoft 365 Team" <no-reply@micros0ft-365.example>
Subject: Action required: your password expires today

Dear User,

Your Microsoft 365 password expires today. To avoid being locked out, keep your current password by signing in below.

Sign in now to keep your password:
https://login.microsoft.account-check.example/signin

If you do nothing, your mailbox will be deactivated and incoming messages will be permanently deleted.

IT Help Desk`
    },
    {
      id: "parcel",
      name: "Parcel delivery message",
      hint: "A small fee to release a package",
      body: `From: "SwiftShip Parcel" <tracking@swiftship-redelivery-notice-ca.example>
Subject: We missed you: parcel SS-4471-902 is on hold

Hello,

Our driver could not deliver your parcel because the address was incomplete.

Please pay a small redelivery fee of $1.99 within 48 hours or the item will be returned to the sender.

Schedule redelivery: https://sho.example/r8Kq2

SwiftShip Customer Care`
    },
    {
      id: "bec",
      name: "Invoice and bank change",
      hint: "Business email compromise",
      body: `From: "Dana Okafor, Accounts" <accounts@harbourline-supplies.example>
Reply-To: dana.okafor@harbourline-payments.example
Subject: Overdue invoice HL-2093 and new bank details

Hi Alex,

I hope you're well. Please find attached invoice HL-2093 for $8,450.00, which is now overdue.

Our bank details have recently changed, so please send the payment to our new account before close of business today. The details are on page two of the attachment.

Attachment: Invoice_HL-2093.pdf.html

I'm in meetings all afternoon and can't take calls, so just reply here once it's done. Please keep this between us until the audit is finished.

Thanks,
Dana`
    },
    {
      id: "legit",
      name: "Legitimate email",
      hint: "For comparison",
      body: `From: "Maple Grove Library" <news@maplegrove-library.example>
Subject: Winter reading club starts January 6
Authentication-Results: mx.inbox.example; spf=pass smtp.mailfrom=maplegrove-library.example; dkim=pass header.d=maplegrove-library.example; dmarc=pass header.from=maplegrove-library.example

Hi Jordan,

Our winter reading club starts on Tuesday, January 6, at 6:30 pm in the community room. This season's first book is a collection of short stories, and copies are waiting at the front desk.

No need to register. Just drop in. You can see the full events calendar on our website:
https://www.maplegrove-library.example/events

A reminder that library staff will never ask you to share your password by email.

See you there,
The Maple Grove Library team`
    }
  ];

  if (typeof module !== "undefined" && module.exports) module.exports = EXAMPLES;
  else root.EXAMPLES = EXAMPLES;
})(this);
