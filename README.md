# Phishing Email Analyser

An educational tool that looks for common warning signs in an email. It cannot tell you for certain whether an email is malicious or safe.

## Open it
1. Unzip the download. (On Windows, right-click it and choose "Extract All". On a Mac, double-click it.)
2. Open the folder and double-click `index.html`. It opens in your web browser.

Keep all the files together in the same folder.

## Check the privacy promise yourself
Turn off your Wi-Fi, then open `index.html` and analyse an example. It still works, because nothing needs to leave your computer.

The page also carries a Content Security Policy (near the top of `index.html`) that tells the browser to block background connections and form uploads. It is a safety net, not a guarantee against everything: browser extensions on your computer can still read any page you view, including this one.

The only thing the app remembers is whether you chose the light or dark theme.

## What each file does
| File | Job |
| --- | --- |
| `index.html` | The words and layout of the page |
| `styles.css` | Colours, spacing and phone layout |
| `analyzer.js` | The warning-sign rules and points |
| `examples.js` | The six made-up demo emails |
| `app.js` | Buttons, highlighting and results |
| `fx.js` | Animations and the menu |
| `fonts/` | Two free fonts and their licences, stored here so nothing is fetched from elsewhere |

## Scores for the demo emails
| Example | Score | Result |
| --- | --- | --- |
| Obvious phishing | 100 | High Risk |
| Sophisticated phishing | 50 | Suspicious |
| Microsoft 365 warning | 100 | High Risk |
| Parcel delivery message | 55 | Suspicious |
| Invoice and bank change | 100 | High Risk |
| Legitimate email | 0 | Low Risk |

Bands: 0 to 19 Low Risk, 20 to 59 Suspicious, 60 to 100 High Risk.

## Learning exercise
Open `analyzer.js` in a text editor, find `urgency: { points: 10`, change the 10 to 30, save, and reload the page. Analyse an example again and see how the score changes. Then change it back.

## Known limits
- It matches English wording and known patterns, so rewording can get past it.
- It only knows a short list of brands, so it will miss some imitations and may occasionally flag an innocent name.
- It does not open attachments, visit links, read images or scan QR codes.
- Sender checks (SPF, DKIM, DMARC) are read from the text you paste. The app does not verify them itself.

## Putting it online later
Any static website host can serve this folder as it is, and several have free plans. Upload all the files with `index.html` at the top level. The host will see ordinary visit information such as IP addresses, but not what visitors paste.
