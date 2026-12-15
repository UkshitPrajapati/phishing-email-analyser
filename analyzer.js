/*
 * Phishing Email Analyser: the rules.
 *
 * Everything here is plain text processing. This file makes no network requests,
 * stores nothing, and never hands pasted content to the browser to be rendered.
 *
 * To change how much a warning sign is worth, edit the "points" values in RULES.
 * The "How scoring works" table on the page is built from the same list.
 */
(function (root) {
  "use strict";

  var MAX_INPUT = 200000;

  var TIERS = [
    { id: "low", label: "Low Risk", min: 0, max: 19 },
    { id: "suspicious", label: "Suspicious", min: 20, max: 59 },
    { id: "high", label: "High Risk", min: 60, max: 100 }
  ];

  var RULES = {
    macros: { points: 30, title: "Macros or a macro-enabled file",
      why: "Macros are small programs inside Office documents. Criminals ask you to switch them on so their program can run on your computer.",
      action: "Do not open the file or click “Enable Content” or “Enable Macros”." },
    executable: { points: 30, title: "Attachment or download that can run a program",
      why: "This file type can install software or run commands as soon as it is opened. Ordinary documents are not sent this way.",
      action: "Do not download or open it, even to check what it is." },
    password: { points: 25, title: "Asks for a password or sign-in details",
      why: "Legitimate organisations do not ask you to send or confirm a password by email.",
      action: "Do not reply with or type in your password. Sign in only through the official app or website." },
    mfa: { points: 25, title: "Asks for a verification code or sign-in approval",
      why: "A one-time code or approval prompt is the last lock on your account. Anyone who asks for it is trying to get in as you.",
      action: "Never share a code, and deny any sign-in prompt you did not start." },
    bankChange: { points: 25, title: "Asks to change bank or payment details",
      why: "Redirecting a real payment to a criminal’s account is the core of business email compromise fraud.",
      action: "Confirm the change by phone, using a number you already had before this email arrived." },
    linkMismatch: { points: 25, title: "Link text does not match where the link goes",
      why: "The link shows one address but opens another. Some newsletters do this for click tracking, but it is also a classic disguise.",
      action: "Do not click it. Type the organisation’s address into your browser yourself." },
    loginForm: { points: 25, title: "Contains a sign-in form",
      why: "A password box inside an email can send whatever you type straight to the sender.",
      action: "Do not type anything into it." },
    payment: { points: 20, title: "Asks for money or gift cards",
      why: "Gift cards, crypto and surprise fees are popular with criminals because the money is very hard to recover.",
      action: "Do not pay. Check with the person or company through a contact you already trust." },
    linkIp: { points: 20, title: "Link uses a raw number address",
      why: "Real companies link to a named website, not to a string of numbers (an IP address).",
      action: "Do not click the link." },
    linkLookalike: { points: 20, title: "Address imitates a well-known brand",
      why: "The web or email address contains a familiar name, or a near-copy of it, but does not match the brand domains this tool knows.",
      action: "Read the address letter by letter and use the official website instead." },
    linkDeceptive: { points: 20, title: "Link is built to mislead",
      why: "The address uses a trick, such as an “@” that hides the true destination or letters from another alphabet.",
      action: "Do not click the link." },
    dmarc: { points: 20, title: "DMARC check failed",
      why: "DMARC asks whether the visible From address is backed by the sender’s own email system. It was not.",
      action: "Treat the sender’s identity as unproven." },
    doubleExtension: { points: 20, title: "Disguised file name",
      why: "A name such as “invoice.pdf.exe” is made to look like a document while being something else.",
      action: "Do not open the file." },
    threat: { points: 15, title: "Threatens a loss or penalty",
      why: "Threats of closure, suspension or legal trouble are used to make you act before you think.",
      action: "Check your account by signing in the way you normally do, not through this email." },
    harvest: { points: 15, title: "Pushes you to sign in or verify your identity",
      why: "“Verify your account” messages often lead to a copy of a real sign-in page that records what you type.",
      action: "Open the official website or app yourself and look for the same notice there." },
    linkSuspicious: { points: 15, title: "Unusual link address",
      why: "The address has features that are more common in scam links than in normal ones.",
      action: "Do not click it unless you can confirm it through the organisation." },
    replyTo: { points: 15, title: "Replies go to a different address",
      why: "Your reply would go to a different domain from the one the email says it came from. Mailing services sometimes do this, and so do fraudsters.",
      action: "Do not reply. Start a new message to an address you already know." },
    senderName: { points: 15, title: "Sender name does not match the address",
      why: "Anyone can type any display name. The address behind it does not belong to the organisation named.",
      action: "Judge the sender by the full address, not the name." },
    spf: { points: 15, title: "SPF check failed",
      why: "SPF lists the servers allowed to send mail for a domain. This message came from a server that is not on the list.",
      action: "Treat the sender’s identity as unproven. Forwarded mail can also cause this." },
    unusualFile: { points: 15, title: "Attachment type often used in scams",
      why: "Web page files and compressed folders can hide fake sign-in pages or programs.",
      action: "Do not open it unless you were expecting it and have confirmed it with the sender." },
    hiddenChars: { points: 15, title: "Hidden or direction-changing characters",
      why: "Invisible characters can split up words to slip past filters, or make a file name read backwards.",
      action: "Treat the message with extra caution." },
    urgency: { points: 10, title: "Urgency and pressure",
      why: "Rushing you is the most common social-engineering tactic. Real deadlines can be checked.",
      action: "Slow down. Take the time to verify before doing anything." },
    dkim: { points: 10, title: "DKIM check failed",
      why: "DKIM is a digital signature added by the sending system. It did not verify, so the message may have been altered or forged.",
      action: "Treat the sender’s identity as unproven." },
    linkShort: { points: 10, title: "Shortened link",
      why: "A link shortener hides the real destination until after you click.",
      action: "Do not click it. Ask for the full address or find the page yourself." },
    invoice: { points: 10, title: "Unexpected invoice or overdue payment wording",
      why: "Fake invoices rely on someone paying first and checking later.",
      action: "Match it against your own records and a known supplier contact before paying." },
    impersonation: { points: 10, title: "Generic or impersonation wording",
      why: "Vague greetings and unnamed “support teams” suggest a mass mailing or someone posing as an authority.",
      action: "Ask yourself whether this sender would normally write to you like this." },
    secrecy: { points: 10, title: "Secrecy or “are you free?” approach",
      why: "Fraudsters posing as a colleague often ask for discretion and say they cannot take a call, so you cannot check.",
      action: "Check with that person face to face or by phone." },
    lure: { points: 10, title: "Unexpected prize, refund or reward",
      why: "An offer you did not expect is a common way to get a click.",
      action: "Ignore the offer unless you can confirm it independently." }
  };

  /* Wording patterns. A space matches any run of spaces or a wrapped line. */
  var PATTERNS = {
    urgency: [
      "\\b(?:urgent|urgently|immediately|immediate action|act now|right away|as soon as possible|asap|time[- ]sensitive|final (?:notice|warning|reminder)|last chance|today only)\\b",
      "\\b(?:within|in the next) (?:\\d{1,3}|one|two|twelve|twenty[- ]four|forty[- ]eight) (?:minutes?|hours?|days?)\\b",
      "\\b(?:expires?|expiring|must be (?:done|completed|paid)) (?:today|tonight|soon|in \\d+ (?:hours?|days?))\\b",
      "\\bbefore (?:it'?s too late|end of (?:the )?day|close of business|midnight)\\b"
    ],
    threat: [
      "\\b(?:account|mailbox|email|service|access|card|licen[cs]e)\\b[^.!?\\n]{0,40}?\\b(?:will be|has been|have been|is|was|may be|shall be) (?:permanently )?(?:suspended|closed|locked|disabled|terminated|restricted|deactivated|limited|deleted|blocked)\\b",
      "\\b(?:avoid|prevent) (?:account )?(?:suspension|closure|termination|deactivation|being locked|legal action|penalties)\\b",
      "\\b(?:you will|you'll|you may) (?:lose access|be locked out|be charged|be fined|be prosecuted)\\b",
      "\\b(?:suspend|close|terminate|deactivate|lock) your account\\b",
      "\\b(?:permanently (?:deleted|removed|lost)|legal action will|returned to (?:the )?sender|arrest warrant)\\b"
    ],
    password: [
      "\\b(?:send|reply with|share|provide|enter|confirm|verify|update|type|submit|keep|validate|re-?enter)\\b[^.!?\\n]{0,50}?\\b(?:password|passwords|passcode|login details|log-?in credentials|sign-?in (?:details|credentials)|username and password|credentials|PIN number)\\b"
    ],
    mfa: [
      "\\b(?:send|reply with|share|read|forward|enter|provide|confirm|text|tell)\\b[^.!?\\n]{0,50}?\\b(?:(?:verification|security|one[- ]time|authentication|authenticator|confirmation|log-?in|sign-?in|(?:6|six)[- ]digit|MFA|2FA) (?:code|passcode|number)|OTP)\\b",
      "\\b(?:approve|accept) the (?:sign-?in|log-?in|MFA|authenticator|push) (?:request|prompt|notification)\\b"
    ],
    harvest: [
      "\\b(?:verify|confirm|validate|secure|restore|reactivate|unlock|recover) (?:your|my|the) (?:account|identity|mailbox|email(?: address)?|profile|membership|access)\\b",
      "\\b(?:sign|log) ?in (?:here|now|below|immediately|to (?:verify|secure|restore|keep|review|view|confirm))\\b",
      "\\bclick (?:here|below|the (?:link|button)(?: below)?) to (?:sign|log|verify|confirm|secure|restore|unlock|view|keep|review|update)\\b",
      "\\b(?:unusual|suspicious|unrecogni[sz]ed) (?:sign-?in|log-?in) (?:activity|attempt)\\b"
    ],
    payment: [
      "\\b(?:gift ?cards?|itunes cards?|google play cards?|steam cards?|bitcoin|cryptocurrency|western union|moneygram)\\b",
      "\\b(?:wire transfer|send (?:the )?(?:money|funds|payment)|transfer (?:the )?funds|make (?:a|the) payment|process (?:a|the|this) (?:payment|wire|transfer))\\b",
      "\\b(?:redelivery|re-delivery|customs|handling|delivery|release|processing) (?:fee|charge)\\b",
      "\\bpay (?:a|the) (?:small )?(?:fee|charge|fine)\\b"
    ],
    bankChange: [
      "\\b(?:new|updated|changed|revised|different) (?:bank|banking) (?:details|account|information|info|instructions)\\b",
      "\\b(?:bank|banking|payment|remittance) (?:details|account|information|instructions) (?:have|has) (?:recently )?(?:changed|been (?:changed|updated))\\b",
      "\\b(?:update|change|amend) (?:our|your|my|the) (?:bank|banking|payment|payroll|direct deposit) (?:details|information|info|account|records)\\b",
      "\\b(?:to|into) (?:our|the|my) new (?:bank )?account\\b"
    ],
    invoice: [
      "\\binvoice\\b[^.!?\\n]{0,40}?\\b(?:attached|overdue|outstanding|past due|unpaid|due (?:today|now|immediately))\\b",
      "\\b(?:attached|overdue|outstanding|unpaid) (?:is )?(?:the |our |an |your )?invoice\\b",
      "\\b(?:payment is (?:now )?(?:overdue|past due)|overdue (?:payment|balance)|remittance advice)\\b"
    ],
    impersonation: [
      "\\bdear (?:valued )?(?:customer|user|client|member|account ?holder|sir|madam|sir or madam|employee|colleague|beneficiary)\\b",
      "\\b(?:it (?:help ?desk|support team|service desk|department)|mail administrator|system administrator|account security team|security department|fraud department)\\b",
      "\\b(?:this is your (?:ceo|manager|director|boss)|on behalf of the (?:ceo|director|president))\\b"
    ],
    secrecy: [
      "\\b(?:keep this (?:confidential|private|between (?:us|you and me))|strictly confidential|don'?t (?:tell|mention this to|discuss this with) (?:anyone|the team))\\b",
      "\\b(?:are you (?:available|at your desk|free right now)|i(?:'m| am) (?:in|stuck in|heading into) (?:a )?meetings?|(?:can'?t|cannot|unable to) (?:talk|take (?:any )?calls))\\b"
    ],
    macros: [
      "\\b(?:enable|allow|turn on) (?:the )?(?:macros?|editing|content)\\b"
    ],
    lure: [
      "\\b(?:you(?:'ve| have) (?:won|been selected)|claim your (?:prize|refund|reward|gift)|you are (?:eligible|entitled) (?:for|to) (?:a )?(?:refund|reward))\\b"
    ]
  };

  var NEGATABLE = { password: 1, mfa: 1, payment: 1, bankChange: 1, harvest: 1 };
  var NEGATION = /\b(?:never|will not|won't|would not|wouldn't|do not|don't|should not|shouldn't)\s+(?!(?:hesitate|delay|forget|fail|wait)\b)(?:\w+\s+){0,3}?(?:ask|asks|request|share|send|give|reply|disclose|tell|require|email)\b/i;

  var SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "rebrand.ly",
    "cutt.ly", "rb.gy", "t.ly", "shorturl.at", "tiny.cc", "s.id", "qrco.de", "lnkd.in",
    "sho.example" /* fictional shortener used by the demo emails */];

  var BRANDS = {
    microsoft: ["microsoft.com", "microsoftonline.com", "office.com", "live.com", "outlook.com", "office365.com", "sharepoint.com", "microsoft365.com"],
    office365: ["office365.com", "office.com", "microsoft.com"],
    outlook: ["outlook.com", "office.com", "live.com"],
    paypal: ["paypal.com", "paypal.me"],
    apple: ["apple.com", "icloud.com"],
    amazon: ["amazon.com", "amazonaws.com", "amazon.ca"],
    google: ["google.com", "googleapis.com", "googleusercontent.com", "googlegroups.com", "gmail.com"],
    netflix: ["netflix.com"],
    facebook: ["facebook.com", "facebookmail.com", "fb.com"],
    instagram: ["instagram.com"],
    linkedin: ["linkedin.com"],
    dropbox: ["dropbox.com", "dropboxusercontent.com"],
    docusign: ["docusign.com", "docusign.net"],
    dhl: ["dhl.com"],
    fedex: ["fedex.com"],
    ups: ["ups.com"],
    usps: ["usps.com"],
    canadapost: ["canadapost.ca", "canadapost-postescanada.ca", "canadapost.com"],
    interac: ["interac.ca"]
  };
  var COUNTRY_SUFFIXES = ["com", "ca", "co.uk", "de", "fr", "es", "it", "com.au", "co.nz", "ie", "in", "co.in", "co.jp", "nl"];
  var TWO_PART = /\.(?:co|com|org|net|gov|ac|edu)\.(?:uk|au|nz|in|za|jp|br|sg|mx|ar|tr|hk)$/;
  var ODD_TLD = /\.(?:zip|mov|xyz|top|click|link|tk|ml|ga|cf|gq|work|rest|cam|country|kim|loan|men|buzz|icu|cyou|sbs)$/;
  var FREE_MAIL = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "aol.com", "proton.me", "protonmail.com", "icloud.com", "mail.com", "gmx.com"];

  var EXEC_EXT = "exe|scr|bat|cmd|ps1|vbs|vbe|js|jse|jar|msi|msp|hta|wsf|lnk|iso|img|vhd|apk|dmg|pif|cpl|xll";
  var MACRO_EXT = "docm|xlsm|pptm|dotm|xlam";
  var ODD_EXT = "html|htm|shtml|svg|zip|rar|7z|gz|one";

  /* ---------- small helpers ---------- */

  function decodeEntities(s) {
    var named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—" };
    return s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, function (m, e) {
      if (e[0] === "#") {
        var n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
      }
      return Object.prototype.hasOwnProperty.call(named, e.toLowerCase()) ? named[e.toLowerCase()] : m;
    });
  }

  function decodeBytes(binary, charset) {
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i) & 255;
    try { return new TextDecoder(charset || "utf-8").decode(bytes); }
    catch (e) { return new TextDecoder("utf-8").decode(bytes); }
  }

  function decodeTransfer(body, encoding, charset) {
    var enc = (encoding || "").trim().toLowerCase();
    if (enc === "base64") {
      try { return decodeBytes(atob(body.replace(/[^A-Za-z0-9+/=]/g, "")), charset); }
      catch (e) { return body; }
    }
    if (enc === "quoted-printable") {
      var joined = body.replace(/=\r?\n/g, "");
      return joined.replace(/(?:=[0-9A-Fa-f]{2})+/g, function (run) {
        var bin = run.split("=").slice(1).map(function (h) { return String.fromCharCode(parseInt(h, 16)); }).join("");
        return decodeBytes(bin, charset);
      });
    }
    return body;
  }

  function decodeWords(value) {
    return value.replace(/(\?=)\s+(=\?)/g, "$1$2").replace(/=\?([\w-]+)\?([bq])\?([^?]*)\?=/gi, function (m, cs, type, data) {
      if (type.toLowerCase() === "b") return decodeTransfer(data, "base64", cs);
      return decodeTransfer(data.replace(/_/g, " "), "quoted-printable", cs);
    });
  }

  function splitHeaders(text) {
    var lines = text.split("\n");
    var headers = [];
    var i = 0;
    for (; i < lines.length; i++) {
      var m = /^([A-Za-z][A-Za-z0-9-]{0,60}):[ \t]*(.*)$/.exec(lines[i]);
      if (m) headers.push({ name: m[1].toLowerCase(), value: m[2] });
      else if (/^[ \t]+\S/.test(lines[i]) && headers.length) headers[headers.length - 1].value += " " + lines[i].trim();
      else break;
    }
    return { headers: headers, body: lines.slice(i).join("\n").replace(/^\n+/, "") };
  }

  function header(headers, name) {
    for (var i = 0; i < headers.length; i++) if (headers[i].name === name) return headers[i].value;
    return "";
  }

  function param(value, name) {
    var m = new RegExp("\\b" + name + "\\*?\\s*=\\s*(?:\"([^\"]*)\"|([^;\\s]+))", "i").exec(value || "");
    return m ? (m[1] !== undefined ? m[1] : m[2]) : "";
  }

  /* Turns email HTML into text by reading it as characters. Nothing is rendered or loaded. */
  function htmlToText(html, found) {
    var out = "", i = 0, anchor = null;
    var lower = html.toLowerCase();
    while (i < html.length) {
      var lt = html.indexOf("<", i);
      if (lt === -1) lt = html.length;
      out += decodeEntities(html.slice(i, lt).replace(/\s+/g, " "));
      if (lt >= html.length) break;
      if (html.substr(lt, 4) === "<!--") {
        var ce = html.indexOf("-->", lt + 4);
        i = ce === -1 ? html.length : ce + 3;
        continue;
      }
      if (!/[a-z\/!?]/i.test(html[lt + 1] || "")) { out += "<"; i = lt + 1; continue; }
      var gt = html.indexOf(">", lt);
      if (gt === -1) { out += html.slice(lt); break; }
      var tag = html.slice(lt + 1, gt);
      var nm = /^\/?\s*([a-z0-9]+)/i.exec(tag);
      var name = nm ? nm[1].toLowerCase() : "";
      var closing = tag[0] === "/";
      i = gt + 1;
      if (!closing && (name === "script" || name === "style" || name === "title")) {
        var end = lower.indexOf("</" + name, i);
        i = end === -1 ? html.length : end;
        continue;
      }
      var attr = function (a) {
        var m = new RegExp("\\s" + a + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s\"'>]+))", "i").exec(tag);
        return m ? decodeEntities(m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2] : m[3]) : "";
      };
      if (name === "a" && !closing) {
        anchor = { url: attr("href").trim(), start: out.length };
      } else if (name === "a" && closing && anchor) {
        var label = out.slice(anchor.start).trim();
        if (anchor.url && !/^(?:mailto:|tel:|#)/i.test(anchor.url)) {
          found.links.push({ url: anchor.url, text: label });
          if (label !== anchor.url) out += " [link goes to: " + anchor.url + "]";
        }
        anchor = null;
      } else if (name === "img") {
        var alt = attr("alt");
        if (alt) out += " " + alt + " ";
      } else if (name === "input" && attr("type").toLowerCase() === "password") {
        found.passwordField = true;
      }
      if (/^(?:br|p|div|tr|li|h[1-6]|table)$/.test(name)) out += "\n";
      else if (name === "td") out += " ";
    }
    return out.replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n");
  }

  function walkMime(headers, body, found, depth) {
    var type = header(headers, "content-type");
    var disposition = header(headers, "content-disposition");
    var filename = decodeWords(param(disposition, "filename") || param(type, "name"));
    if (filename) found.attachments.push(filename);
    var boundary = param(type, "boundary");
    if (/multipart\//i.test(type) && boundary && depth < 6) {
      var parts = body.split("--" + boundary);
      for (var i = 1; i < parts.length && i < 40; i++) {
        if (parts[i].indexOf("--") === 0) break;
        var part = splitHeaders(parts[i].replace(/^[ \t]*\n/, ""));
        walkMime(part.headers, part.body, found, depth + 1);
      }
      return;
    }
    if (/attachment/i.test(disposition) || (type && !/^\s*(?:text\/|message\/)/i.test(type))) return;
    var decoded = decodeTransfer(body, header(headers, "content-transfer-encoding"), param(type, "charset")).replace(/\r/g, "");
    if (/text\/html/i.test(type) || (!type && /<(?:a|html|body|div|p|table|form)\b[^<>]*>/i.test(decoded))) found.html.push(decoded);
    else found.plain.push(decoded);
  }

  function parseAddress(value) {
    var v = decodeWords(value || "").trim();
    var angle = /<\s*([^<>\s]+@[^<>\s]+)\s*>\s*$/.exec(v);
    var email = angle ? angle[1] : "";
    var name = angle ? v.slice(0, angle.index) : "";
    if (!email) {
      var tokens = v.split(/[\s,;<>()"]+/);
      for (var i = 0; i < tokens.length; i++) if (/^[^@]+@[^@]+\.[^@]+$/.test(tokens[i])) { email = tokens[i]; break; }
      name = v.replace(email, "");
    }
    name = name.replace(/["<>]/g, "").trim();
    var domain = email ? email.split("@").pop().toLowerCase().replace(/\.$/, "") : "";
    return { raw: v, name: name, email: email.toLowerCase(), domain: domain };
  }

  function registrable(host) {
    if (/^[\d.]+$/.test(host) || host[0] === "[") return host;
    var parts = host.split(".");
    return parts.slice(TWO_PART.test(host) ? -3 : -2).join(".");
  }

  function lookalikeBrand(host) {
    var reg = registrable(host);
    var label = reg.split(".")[0];
    var suffix = reg.slice(label.length + 1);
    var name = host.slice(0, host.lastIndexOf("."));
    var variants = [name, name.replace(/0/g, "o").replace(/1/g, "l").replace(/5/g, "s").replace(/rn/g, "m").replace(/vv/g, "w"), name.replace(/1/g, "i")];
    var brands = Object.keys(BRANDS);
    for (var b = 0; b < brands.length; b++) {
      var brand = brands[b];
      if (BRANDS[brand].indexOf(reg) !== -1) return "";
      if (label === brand && COUNTRY_SUFFIXES.indexOf(suffix) !== -1) return "";
    }
    for (var c = 0; c < brands.length; c++) {
      var key = brands[c];
      for (var v = 0; v < variants.length; v++) {
        var hit = key.length >= 6 ? variants[v].replace(/-/g, "").indexOf(key) !== -1 : variants[v].split(/[.-]/).indexOf(key) !== -1;
        if (hit) return key;
      }
    }
    return "";
  }

  function toUrl(value) {
    var v = value.trim();
    if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = "http://" + v;
    try { return new URL(v); } catch (e) { return null; }
  }

  function trimUrl(u) {
    var end = u.length;
    while (end && /[.,;:!?'")}>*]/.test(u[end - 1])) end--;
    return u.slice(0, end);
  }

  function findUrls(text) {
    var list = [];
    var shortAlt = SHORTENERS.map(function (s) { return s.replace(/\./g, "\\."); }).join("|");
    var re = new RegExp("\\b(?:https?:\\/\\/(?:\\[[0-9a-f:.]+\\])?|www\\.|(?<![\\w.@/-])(?:" + shortAlt + ")\\/)[^\\s<>\"\\[\\]]*", "gi");
    var m;
    while ((m = re.exec(text))) {
      var u = trimUrl(m[0]);
      if (u.length > 4) list.push({ url: u, start: m.index, end: m.index + u.length });
    }
    return list;
  }

  /* Returns the problems with one link as { ruleId: "plain-English reason" }. */
  function inspectLink(link) {
    var issues = {};
    if (/^(?:javascript|data|vbscript|file):/i.test(link.url)) {
      issues.linkDeceptive = "The link runs code or opens embedded content instead of visiting a website.";
      return issues;
    }
    var url = toUrl(link.url);
    if (!url || !/^https?:$/.test(url.protocol)) return issues;
    var host = url.hostname.toLowerCase().replace(/\.$/, "");
    var reg = registrable(host);
    var isIp = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host[0] === "[";

    if (isIp) issues.linkIp = "Goes to the number address " + host + ".";
    if (SHORTENERS.indexOf(reg) !== -1) issues.linkShort = "Uses the shortening service " + reg + ".";
    if (url.username) issues.linkDeceptive = "Everything before the “@” is decoration. The link really goes to " + host + ".";
    if (host.indexOf("xn--") !== -1) issues.linkDeceptive = "The domain uses non-English characters that can imitate ordinary letters (" + host + ").";
    if (!isIp) {
      var brand = lookalikeBrand(host);
      if (brand) issues.linkLookalike = host + " mentions “" + brand + "” but is not one of the " + brand + " domains this tool knows.";
      var odd = [];
      if (ODD_TLD.test(host)) odd.push("an ending often used by throwaway sites");
      if ((host.match(/-/g) || []).length >= 3) odd.push("several hyphens");
      if (host.split(".").length >= 5) odd.push("many layers of subdomains");
      if (url.protocol === "http:" && /^http:/i.test(link.url) && /log-?in|sign-?in|verify|account|secure|password|pay/i.test(url.pathname + host)) odd.push("a sign-in or payment page without encryption (http)");
      if (/[?&](?:url|redirect|redirect_uri|next|target|goto)=https?(?::|%3a)/i.test(url.search)) odd.push("a hidden second address to forward you to");
      if (odd.length) issues.linkSuspicious = host + " has " + odd.join(", ") + ".";
    }
    if (new RegExp("\\.(?:" + EXEC_EXT.replace("|js|", "|") + "|" + MACRO_EXT + ")$", "i").test(url.pathname)) {
      issues.executable = "The link downloads " + url.pathname.split("/").pop() + ".";
    }

    /* Does the visible text name a different website? */
    var shown = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,24}(?=$|[\/\s?#:),.!])/i.exec(link.text || "");
    if (shown && link.text.indexOf("@") === -1) {
      var shownUrl = toUrl(shown[0]);
      var looksWeb = /^(?:https?:|www\.)/i.test(shown[0]) || /\.(?:com|org|net|ca|uk|au|gov|edu|io|co|example|test)$/i.test(shown[0]);
      if (shownUrl && looksWeb && registrable(shownUrl.hostname) !== reg) {
        issues.linkMismatch = "Shows “" + shownUrl.hostname + "” but goes to " + host + ".";
      }
    }
    return issues;
  }

  function parseAuth(headers) {
    var results = { spf: "", dkim: "", dmarc: "" };
    var ar = header(headers, "authentication-results").toLowerCase();
    ["spf", "dkim", "dmarc"].forEach(function (k) {
      var re = new RegExp("\\b" + k + "\\s*=\\s*([a-z]+)", "g"), m, seen = [];
      while ((m = re.exec(ar))) seen.push(m[1]);
      if (seen.length) results[k] = seen.indexOf("pass") !== -1 ? "pass" : seen.indexOf("fail") !== -1 ? "fail" : seen[0];
    });
    if (!results.spf) {
      var rs = /^\s*([a-z]+)/i.exec(header(headers, "received-spf"));
      if (rs) results.spf = rs[1].toLowerCase();
    }
    return results;
  }

  function tierFor(score) {
    for (var i = TIERS.length - 1; i >= 0; i--) if (score >= TIERS[i].min) return TIERS[i];
    return TIERS[0];
  }

  /* ---------- main ---------- */

  function analyse(input, options) {
    options = options || {};
    var raw = String(input || "");
    var truncated = raw.length > MAX_INPUT;
    raw = raw.slice(0, MAX_INPUT).replace(/\r\n?/g, "\n").replace(/^\s*\n/, "");

    var hits = {};
    function hit(id, evidence) {
      var list = hits[id] || (hits[id] = []);
      var key = evidence.note + "|" + evidence.start;
      if (!list.some(function (e) { return e.note + "|" + e.start === key; })) list.push(evidence);
    }

    var top = splitHeaders(raw);
    var known = /^(?:from|to|subject|reply-to|date|sent|received|return-path|delivered-to|authentication-results|received-spf|content-type|mime-version|message-id)$/;
    var hasHeaders = top.headers.some(function (h) { return known.test(h.name); });
    var headers = hasHeaders ? top.headers : [];
    var found = { links: [], attachments: [], html: [], plain: [], passwordField: false };
    walkMime(headers, hasHeaders ? top.body : raw, found, 0);

    var body = found.html.length
      ? found.html.map(function (h) { return htmlToText(h, found); }).join("\n\n")
      : found.plain.join("\n\n");

    var hidden = /\u202e|\p{L}[\u200b-\u200f\u2060\ufeff]+\p{L}/u.test(body + header(headers, "subject"));
    var clean = function (s) {
      return s.replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff\u00ad]/g, "")
        .replace(/\u00a0/g, " ").replace(/hxxp/gi, "http").replace(/\[\.\]|\(\.\)/g, ".");
    };
    body = clean(body).replace(/\n{3,}/g, "\n\n").trim();

    var from = parseAddress(header(headers, "from"));
    var replyTo = parseAddress(header(headers, "reply-to"));
    var subject = clean(decodeWords(header(headers, "subject")));

    /* Build the text shown to the user, remembering where each header line sits. */
    var text = "", ranges = {};
    [["from", "From: ", from.raw], ["replyTo", "Reply-To: ", replyTo.raw], ["subject", "Subject: ", subject]].forEach(function (row) {
      if (!row[2]) return;
      ranges[row[0]] = { start: text.length, end: text.length + row[1].length + row[2].length };
      text += row[1] + row[2] + "\n";
    });
    if (text) text += "\n";
    var bodyStart = text.length;
    text += body;

    function headerHit(id, key, note) {
      hit(id, { note: note, start: ranges[key].start, end: ranges[key].end });
    }

    /* Links */
    var links = [];
    function addLink(url, label, start, end) {
      var existing = null;
      for (var i = 0; i < links.length; i++) if (links[i].url === url) { existing = links[i]; break; }
      if (existing) {
        if (label && !existing.text) existing.text = label;
        if (start !== undefined) existing.spans.push([start, end]);
        return;
      }
      if (links.length < 100) links.push({ url: url, text: label || "", spans: start === undefined ? [] : [[start, end]] });
    }
    found.links.forEach(function (l) { addLink(l.url, l.text); });
    (options.extraLinks || []).forEach(function (l) {
      if (!l.text || text.indexOf(l.text) !== -1) addLink(l.url, l.text);
    });
    var md = /\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)]{1,2000})\)/gi, m;
    while ((m = md.exec(text))) addLink(m[2], m[1]);
    var angled = /((?:https?:\/\/|www\.)[^\s<>()]{1,300}|\b[a-z0-9-]{1,60}\.(?:com|ca|org|net|example)(?:\/[^\s<>()]{0,200})?)[ \t]{0,3}[<(](https?:\/\/[^\s<>()]{1,2000})[>)]/gi;
    while ((m = angled.exec(text))) addLink(m[2], m[1]);
    var urls = findUrls(text);
    urls.forEach(function (u) { if (u.start >= bodyStart || (ranges.subject && u.start >= ranges.subject.start)) addLink(u.url, "", u.start, u.end); });

    links.forEach(function (link) {
      var issues = inspectLink(link);
      link.issues = Object.keys(issues);
      link.issues.forEach(function (id) {
        var spans = link.spans.slice();
        if (!spans.length) {
          var at = link.text ? text.indexOf(link.text, bodyStart) : -1;
          if (at !== -1) spans.push([at, at + link.text.length]);
        }
        if (!spans.length) hit(id, { note: issues[id], start: -1, end: -1 });
        spans.slice(0, 5).forEach(function (s) { hit(id, { note: issues[id], start: s[0], end: s[1] }); });
      });
    });

    /* Wording. Web and email addresses are blanked so their letters are not read as sentences. */
    var scan = text.split("");
    function blank(s, e) { for (var i = s; i < e; i++) scan[i] = " "; }
    urls.forEach(function (u) { blank(u.start, u.end); });
    ["from", "replyTo"].forEach(function (k) { if (ranges[k]) blank(ranges[k].start, ranges[k].end); });
    scan = scan.join("").replace(/[‘’]/g, "'");
    var flat = scan.replace(/([^\n])\n(?!\n)/g, "$1 ");

    Object.keys(PATTERNS).forEach(function (id) {
      PATTERNS[id].forEach(function (source) {
        var re = new RegExp(source.replace(/ (?![^\[]*\])/g, "\\s+"), "gi"), match, count = 0;
        while ((match = re.exec(flat)) && count < 12) {
          if (NEGATABLE[id]) {
            var before = flat.slice(Math.max(0, match.index - 160), match.index).split(/[.!?]\s|\n\n/).pop();
            var after = flat.slice(match.index, match.index + match[0].length);
            if (NEGATION.test(before + after)) continue;
          }
          count++;
          hit(id, { note: "", start: match.index, end: match.index + match[0].length });
        }
      });
    });

    if (found.passwordField) hit("loginForm", { note: "The email’s code includes a password box.", start: -1, end: -1 });
    if (hidden) hit("hiddenChars", { note: "Invisible characters were removed before checking the wording.", start: -1, end: -1 });

    /* Attachments: names from the email source, plus file names mentioned in the text. */
    var names = found.attachments.slice();
    var extAll = new RegExp("^[^\\\\/:*?|]{1,120}\\.(?:" + EXEC_EXT + "|" + MACRO_EXT + "|" + ODD_EXT + "|pdf|docx?|xlsx?)$", "i");
    scan.slice(bodyStart ? (ranges.subject ? ranges.subject.start : bodyStart) : 0).split(/[\s"<>()\[\]“”]+/).forEach(function (token) {
      var t = token.replace(/^['.,;:!?]+|['.,;:!?]+$/g, "");
      if (t.indexOf("@") === -1 && extAll.test(t) && !/^(?:node|vue|react|next|d3)\.js$/i.test(t) && names.indexOf(t) === -1) names.push(t);
    });
    names = names.slice(0, 30);
    names.forEach(function (name) {
      var n = clean(name).trim();
      var at = text.indexOf(n, bodyStart);
      var ev = function (note) { return { note: note, start: at, end: at === -1 ? -1 : at + n.length }; };
      if (new RegExp("\\.(?:pdf|docx?|xlsx?|pptx?|jpe?g|png|txt)\\s*\\.(?:" + EXEC_EXT + "|" + MACRO_EXT + "|" + ODD_EXT + ")$", "i").test(n)) hit("doubleExtension", ev(n + " has two file endings."));
      if (new RegExp("\\.(?:" + EXEC_EXT + ")$", "i").test(n)) hit("executable", ev(n + " can run a program."));
      else if (new RegExp("\\.(?:" + MACRO_EXT + ")$", "i").test(n)) hit("macros", ev(n + " can contain macros."));
      else if (new RegExp("\\.(?:" + ODD_EXT + ")$", "i").test(n)) hit("unusualFile", ev(n));
    });

    /* Sender */
    if (from.domain) {
      var brand = lookalikeBrand(from.domain);
      if (brand) headerHit("linkLookalike", "from", "The sender’s domain, " + from.domain + ", mentions “" + brand + "” but is not a domain this tool knows for it.");
      var named = Object.keys(BRANDS).filter(function (b) {
        return new RegExp("\\b" + (b === "canadapost" ? "canada ?post" : b) + "\\b", "i").test(from.name);
      });
      var official = named.some(function (b) {
        var reg = registrable(from.domain);
        return BRANDS[b].indexOf(reg) !== -1 || reg.split(".")[0] === b;
      });
      var other = /[a-z0-9._%+-]{1,64}@([a-z0-9.-]{1,100}\.[a-z]{2,24})/i.exec(from.name);
      if (named.length && !official) headerHit("senderName", "from", "The name mentions " + named[0] + " but the address is at " + from.domain + ".");
      else if (other && registrable(other[1].toLowerCase()) !== registrable(from.domain)) headerHit("senderName", "from", "The name shows " + other[0] + " but the real address is " + from.email + ".");
      else if (FREE_MAIL.indexOf(from.domain) !== -1 && /\b(?:ceo|director|president|accounts?|payroll|billing|support|security|help ?desk|bank|admin)\b/i.test(from.name)) {
        headerHit("senderName", "from", "A business-style name, “" + from.name + "”, is using a free " + from.domain + " address.");
      }
    }
    if (from.domain && replyTo.domain && registrable(from.domain) !== registrable(replyTo.domain)) {
      headerHit("replyTo", "replyTo", "From " + from.domain + ", but replies go to " + replyTo.domain + ".");
    }

    var auth = parseAuth(headers);
    var note = function (k) { return { note: "The pasted headers report " + k + "=" + auth[k] + ".", start: -1, end: -1 }; };
    if (auth.spf === "fail" || auth.spf === "softfail") hit("spf", note("spf"));
    if (auth.dkim === "fail") hit("dkim", note("dkim"));
    if (auth.dmarc === "fail") hit("dmarc", note("dmarc"));

    /* Score: each sign counts once, highest first. */
    var findings = Object.keys(hits).map(function (id) {
      var r = RULES[id];
      return { id: id, title: r.title, points: r.points, why: r.why, action: r.action, evidence: hits[id].slice(0, 8) };
    });
    var position = function (f) {
      var p = f.evidence.map(function (e) { return e.start; }).filter(function (s) { return s >= 0; });
      return p.length ? Math.min.apply(null, p) : Infinity;
    };
    findings.sort(function (a, b) { return b.points - a.points || position(a) - position(b); });
    var total = findings.reduce(function (s, f) { return s + f.points; }, 0);
    var score = Math.min(100, total);

    var notChecked = [];
    if (truncated) notChecked.push("Only the first 200,000 characters were read.");
    if (!from.email) notChecked.push("The sender’s address. No “From:” line with an address was pasted.");
    if (!auth.spf && !auth.dkim && !auth.dmarc) notChecked.push("SPF, DKIM and DMARC. No authentication results were pasted.");
    if (!found.links.length && !(options.extraLinks || []).length) notChecked.push("Hidden link addresses. Visible text alone does not show where a button or linked word goes.");
    notChecked.push("The contents of attachments and web pages. This tool never opens them.");
    notChecked.push("Images, QR codes and wording in languages other than English.");

    return {
      score: score, total: total, tier: tierFor(score), findings: findings,
      text: text, bodyStart: bodyStart, from: from, replyTo: replyTo, subject: subject,
      hasHeaders: hasHeaders, auth: auth, links: links, attachments: names, notChecked: notChecked
    };
  }

  var api = { analyse: analyse, RULES: RULES, TIERS: TIERS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Analyser = api;
})(this);
