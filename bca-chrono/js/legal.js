// --- BCA Chrono: Legal center ---
// Static, versioned policy content. Kept separate from app.js so the text can be
// reviewed and updated without touching application logic.

(function () {
  'use strict';

  const VERSION = '2026-10-29';
  const OPERATOR = 'Nivan Gadhia';
  const PRODUCT = 'BCA Chrono';
  const LOCATION = 'Hackensack, New Jersey, USA';
  const REPO = 'https://github.com/nivangadhia/chronov2';

  const contactLink = (topic, label) =>
    `<button class="legal-inline-link" type="button" data-action="open-contact" data-topic="${topic}">${label}</button>`;

  const docs = {
    privacy: {
      id: 'privacy',
      title: 'Privacy Policy',
      eyebrow: 'Privacy / data practices',
      summary: 'What Chrono collects, why it is collected, where it goes, and how to exercise your privacy rights.',
      sections: [
        {
          heading: 'Who we are',
          body: `
            <p>${PRODUCT} is an independent student project operated by ${OPERATOR} in ${LOCATION}. It is not operated by, endorsed by, or affiliated with Bergen County Academies or any school district.</p>
            <p>For privacy requests, use the ${contactLink('Privacy request', 'contact form')} and choose <strong>Privacy request</strong>. A mailing address is available on request through the same form.</p>
          `
        },
        {
          heading: 'Information we collect',
          body: `
            <ul>
              <li><strong>Account data.</strong> Email address, authentication provider, Firebase user ID, email-verification status, and the date you accepted these policies. Passwords are handled by Firebase Authentication and are not visible to Chrono.</li>
              <li><strong>Schedule and planner data.</strong> Classes, rooms, teachers, course colors, bell mode, planner items, notes, completion state, and schedule changes you enter or import.</li>
              <li><strong>AI data.</strong> Prompts, pasted material, screenshots, generated answers, practice questions, flashcards, study guides, writing feedback, and AI import results. The Gemini API key is stored only in this browser and is never included in cloud sync.</li>
              <li><strong>Google Calendar data.</strong> If you connect Google Calendar, Chrono reads the events you authorize and can create events you ask it to export. Calendar access tokens are kept in memory for the current session and are not written to Firestore.</li>
              <li><strong>Imported calendar feeds.</strong> If you import a <strong>webcal://</strong> or <strong>.ics</strong> link, Chrono stores the link and the returned events on this device. Subscription links are included in cloud sync, but their events are not, except for pasted .ics text, which is saved with your account so it can appear on other devices. When a calendar server blocks direct browser access, the link is fetched through a third-party reader (r.jina.ai). Pasted .ics text is parsed on this device and is never sent to a reader.</li>
              <li><strong>Contact data.</strong> Name, email address, topic, and message when you use the developer contact form.</li>
              <li><strong>Local device data.</strong> Preferences, cached weather and faculty data, cookie choice, device-verification marker, and local copies of your schedule and AI history.</li>
              <li><strong>Technical data.</strong> Firebase, Google, and our hosting provider may process IP address, browser type, timestamps, and error logs to deliver and secure the service.</li>
            </ul>
          `
        },
        {
          heading: 'Why we use it',
          body: `
            <ul>
              <li>To create and secure your account and keep you signed in.</li>
              <li>To display your timetable, planner, weather, faculty absences, and calendar.</li>
              <li>To sync your data across devices when you are signed in.</li>
              <li>To run the AI features you explicitly start.</li>
              <li>To answer support, privacy, accessibility, and copyright requests.</li>
              <li>To detect abuse, protect the service, and comply with law.</li>
            </ul>
            <p>We do not use your data for advertising, profiling, or automated decisions that produce legal or similarly significant effects.</p>
          `
        },
        {
          heading: 'Legal bases (GDPR)',
          body: `
            <p>Where the GDPR applies, we rely on: <strong>performance of a contract</strong> for account and app features; <strong>legitimate interests</strong> for security, debugging, and service improvement; <strong>consent</strong> for optional Google Calendar access and any non-essential storage; and <strong>legal obligation</strong> where we must retain or disclose information.</p>
          `
        },
        {
          heading: 'Service providers and sharing',
          body: `
            <ul>
              <li><strong>Google Firebase</strong> provides authentication, Firestore cloud storage, and hosting.</li>
              <li><strong>Google Gemini</strong> (through the Google AI Studio API) processes prompts, text, and images when you start an AI request.</li>
              <li><strong>Google Calendar API</strong> reads or creates events only after you connect Calendar and grant permission.</li>
              <li><strong>r.jina.ai</strong> reads imported calendar links when the calendar server blocks direct browser access.</li>
              <li><strong>FormSubmit</strong> delivers contact-form messages to the developer by email.</li>
              <li><strong>Open-Meteo</strong> provides weather data without receiving your account identity.</li>
              <li><strong>myBCA</strong> (main-service-prod-oc1.mybca.link) serves live bus positions and lunch menus when you open the Bus &amp; Food tab. myBCA receives the request but not your Chrono account identity.</li>
              <li><strong>Nutrislice</strong> supplies the lunch menu data that myBCA relays. Chrono contacts myBCA, not Nutrislice directly.</li>
              <li><strong>Browser notifications</strong> are generated on your device from calendar events, starred buses, and bell times. Chrono never sends notification content to a server. You can revoke permission at any time in your browser settings.</li>
              <li><strong>App installation</strong> uses your browser's install prompt and a local service worker. The service worker caches the app shell so Chrono can open faster and survive a weak connection. It does not upload personal data.</li>
            </ul>
            <p>We do not sell personal information. We do not share personal information for cross-context behavioral advertising. We may disclose information if required by law or to protect the rights and safety of users.</p>
            <p>These providers may process data in the United States and other countries. Where required, transfers rely on standard contractual clauses or another lawful transfer mechanism offered by the provider.</p>
          `
        },
        {
          heading: 'Retention',
          body: `
            <p>Account and cloud data are retained while your account is active. You can delete cloud data from Settings. Contact messages are retained only as long as needed to respond and keep a record of the request. Local data remains on your device until you clear it or uninstall the browser data. Backup copies may persist for a limited period before they are overwritten.</p>
          `
        },
        {
          heading: 'Security',
          body: `
            <p>We use HTTPS, Firebase Authentication, Firestore security rules, and per-user document paths. No system is perfectly secure. Use a strong, unique password and do not share your account. If you believe your account was compromised, sign out, change your password, and contact the developer.</p>
          `
        },
        {
          heading: 'Your rights',
          body: `
            <p>Depending on where you live, you may have the right to access, correct, delete, restrict, object to, or port your personal information; to withdraw consent; and to appeal a decision. California residents may also request to know, delete, correct, and limit the use of sensitive personal information, and may use an authorized agent. We do not sell or share personal information as those terms are defined by the CCPA/CPRA.</p>
            <p>Use the ${contactLink('Privacy request', 'contact form')} and choose <strong>Privacy request</strong>. We may need to verify your identity before acting. You will not be discriminated against for exercising a privacy right.</p>
          `
        },
        {
          heading: 'Children and COPPA',
          body: `
            <p>Chrono is intended for high school students aged 13 and older. We do not knowingly collect personal information from children under 13. If you are under 13, do not create an account or use the service. If a parent or guardian believes a child under 13 has provided information, use the ${contactLink('COPPA request', 'contact form')} and choose <strong>COPPA request</strong> so we can delete it.</p>
          `
        },
        {
          heading: 'Marketing and CAN-SPAM',
          body: `
            <p>Chrono sends account and transactional messages only, such as email verification and password reset. We do not currently send marketing email. If marketing email is added, it will identify the sender, include a physical postal address, and provide a working one-click unsubscribe link. A mailing address is available on request through the contact form.</p>
          `
        },
        {
          heading: 'Changes',
          body: `
            <p>We may update this policy when the service changes. The version date at the top of this page will change. Material changes will be presented in the app before they take effect.</p>
          `
        }
      ]
    },

    terms: {
      id: 'terms',
      title: 'Terms and Conditions',
      eyebrow: 'Terms of use',
      summary: 'The agreement that governs your use of BCA Chrono, including accounts, acceptable use, AI limits, and liability.',
      sections: [
        {
          heading: 'Acceptance',
          body: `
            <p>By creating an account, signing in, or using ${PRODUCT}, you agree to these Terms and to the <a href="#/legal/privacy">Privacy Policy</a> and <a href="#/legal/cookies">Cookie Policy</a>. If you do not agree, do not use the service.</p>
          `
        },
        {
          heading: 'Eligibility',
          body: `
            <p>You must be at least 13 years old and able to form a binding contract. If you are under the age of majority where you live, you represent that a parent or guardian permits your use. The service is designed for high school students and is not directed to children under 13.</p>
          `
        },
        {
          heading: 'Accounts',
          body: `
            <ul>
              <li>Provide accurate account information and keep your password confidential.</li>
              <li>You are responsible for activity under your account.</li>
              <li>Verify your email address when asked. Accounts may be limited until verification is complete.</li>
              <li>Do not share, sell, or transfer your account.</li>
              <li>Notify the developer promptly if you suspect unauthorized access.</li>
            </ul>
          `
        },
        {
          heading: 'Acceptable use',
          body: `
            <p>You may use Chrono for lawful school and personal planning. You may not:</p>
            <ul>
              <li>Harass, threaten, impersonate, or harm another person.</li>
              <li>Upload malware, attempt to break authentication, probe the service, or access another user's data.</li>
              <li>Use the service to cheat on assessments, complete work that your school prohibits you from outsourcing, or violate an academic integrity policy.</li>
              <li>Scrape, overload, reverse engineer, or resell the service except as permitted by law.</li>
              <li>Infringe copyright, trademark, privacy, or other rights.</li>
              <li>Use AI features to generate content that is illegal, abusive, or harmful.</li>
            </ul>
          `
        },
        {
          heading: 'AI features and academic integrity',
          body: `
            <p>AI output can be wrong, incomplete, biased, or outdated. Verify important facts and never rely on AI for medical, legal, financial, or safety decisions. The tutor is designed to guide rather than complete your work, but you remain responsible for following your school's rules. Do not submit AI-generated work as your own where that is prohibited.</p>
            <p>AI requests are sent directly from your browser to Google Gemini using the Gemini API key you save. You are responsible for that key, its quota, and its billing. Do not paste sensitive personal information, passwords, or other people's private data into AI prompts.</p>
          `
        },
        {
          heading: 'Your content',
          body: `
            <p>You retain ownership of the schedule, planner, writing, images, and other content you submit. You grant Chrono a limited license to store, process, transmit, and display that content solely to operate the features you request, including cloud sync and AI processing. You represent that you have the rights needed to submit the content.</p>
          `
        },
        {
          heading: 'Our intellectual property',
          body: `
            <p>The Chrono name, interface, design system, source code, and original content are owned by ${OPERATOR} or used with permission. You may not copy or redistribute them except as allowed by the repository's license or by law. Third-party names and marks belong to their owners.</p>
          `
        },
        {
          heading: 'Third-party services',
          body: `
            <p>Chrono links to PowerSchool, Schoology, Google, Outlook, and other third-party sites. Those sites have their own terms and privacy practices. Chrono is not responsible for their content, availability, or data practices. Google Calendar access is optional and can be revoked at any time in your Google account permissions.</p>
          `
        },
        {
          heading: 'No e-commerce',
          body: `
            <p>Chrono does not currently sell products or services. No payment, shipping, return, or refund policy applies. If paid features are added, separate pricing, payment-security, refund, and cancellation terms will be presented before purchase.</p>
          `
        },
        {
          heading: 'Availability and changes',
          body: `
            <p>The service is provided on an as-is and as-available basis. Features may change, be suspended, or be discontinued. We do not guarantee uninterrupted access, data preservation, or compatibility with every device. Keep your own copy of important deadlines.</p>
          `
        },
        {
          heading: 'Disclaimers and limitation of liability',
          body: `
            <p>To the maximum extent permitted by law, Chrono disclaims all warranties, express or implied, including merchantability, fitness for a particular purpose, and non-infringement. Chrono is not liable for indirect, incidental, special, consequential, or punitive damages, or for lost data, lost grades, missed deadlines, or reliance on AI output.</p>
            <p>Where liability cannot be excluded, our total liability is limited to the greater of the amount you paid to use Chrono in the prior twelve months or USD $25. Some jurisdictions do not allow certain limitations, so parts of this section may not apply to you.</p>
          `
        },
        {
          heading: 'Indemnity',
          body: `
            <p>You agree to indemnify and hold harmless ${OPERATOR} from claims arising out of your misuse of the service, your content, or your violation of these Terms or another person's rights.</p>
          `
        },
        {
          heading: 'Termination',
          body: `
            <p>You may stop using Chrono at any time and delete your cloud data in Settings. We may suspend or terminate access for abuse, security risk, or violation of these Terms. Provisions that by their nature should survive termination will survive.</p>
          `
        },
        {
          heading: 'Governing law',
          body: `
            <p>These Terms are governed by the laws of the State of New Jersey, USA, without regard to conflict-of-law rules. Any dispute will be brought in the state or federal courts located in Bergen County, New Jersey, unless applicable law gives you another forum. Nothing here limits non-waivable consumer rights.</p>
          `
        },
        {
          heading: 'Contact',
          body: `
            <p>Questions about these Terms: use the ${contactLink('Terms question', 'contact form')} and choose <strong>Terms question</strong>. A mailing address is available on request.</p>
          `
        }
      ]
    },

    cookies: {
      id: 'cookies',
      title: 'Cookie Policy',
      eyebrow: 'Cookies / local storage',
      summary: 'Chrono uses browser storage for essential app functions. It does not currently use advertising or analytics cookies.',
      sections: [
        {
          heading: 'What we use',
          body: `
            <p>Chrono stores small pieces of data in your browser using <strong>localStorage</strong>. These are not traditional cookies, but they serve similar functions and are treated as storage under privacy law.</p>
            <ul>
              <li><strong>Essential storage.</strong> Your theme, bell mode, schedule, planner, AI history, cookie choice, device-verification marker, starred buses, the local lunch archive, and cached weather and faculty data. The app cannot work without these.</li>
              <li><strong>Account storage.</strong> Firebase Authentication stores a session token so you stay signed in. This is essential to the account gate.</li>
              <li><strong>No advertising or analytics storage.</strong> Chrono does not currently use Google Analytics, advertising pixels, or cross-site tracking cookies.</li>
            </ul>
          `
        },
        {
          heading: 'Consent',
          body: `
            <p>Essential storage is used because it is necessary to provide the service you requested. The consent banner lets you record your choice. Because no non-essential tracking is currently used, choosing essential-only does not disable any feature. If non-essential storage is added later, it will be blocked until you opt in.</p>
          `
        },
        {
          heading: 'Third-party storage',
          body: `
            <p>Google Firebase may set authentication and security storage when you sign in. Google Calendar, imported calendar links, Google Gemini, myBCA (buses and lunch), and the KaTeX math renderer (served by jsDelivr) are contacted only when you use those features. Their own policies apply to their domains. Notification history, read state, and the install preference are stored locally in your browser.</p>
          `
        },
        {
          heading: 'Managing storage',
          body: `
            <p>You can clear site data in your browser settings. Clearing storage signs you out and removes local preferences and caches, but it does not delete your Firebase cloud copy. Use the ${contactLink('Privacy request', 'contact form')} for a cloud deletion request, or delete cloud data in Settings.</p>
            <p>You can reopen this choice at any time with the <button class="legal-inline-link" type="button" data-action="cookie-settings">Cookie settings</button> button in the footer.</p>
          `
        }
      ]
    },

    disclaimer: {
      id: 'disclaimer',
      title: 'Disclaimer',
      eyebrow: 'Accuracy / affiliation / advice',
      summary: 'Chrono is an independent planning aid. It is not an official school system and does not provide professional advice.',
      sections: [
        {
          heading: 'No school affiliation',
          body: `
            <p>${PRODUCT} is an independent student project. It is not affiliated with, endorsed by, or operated by Bergen County Academies, its district, PowerSchool, Schoology, Google, or any other third party. School names are used only to describe the context in which the tool is useful.</p>
          `
        },
        {
          heading: 'Schedule and data accuracy',
          body: `
            <p>Bell schedules, weather, faculty absences, and calendar events can be delayed, incomplete, or wrong. Always confirm official schedules and announcements with your school. Do not rely on Chrono for transportation, safety, or attendance decisions.</p>
          `
        },
        {
          heading: 'AI accuracy',
          body: `
            <p>AI responses are generated by Google Gemini and may contain errors, hallucinations, or outdated information. They are study aids, not authoritative sources. Verify facts, citations, calculations, and code before using them. AI output is not medical, legal, financial, or mental-health advice.</p>
          `
        },
        {
          heading: 'External links',
          body: `
            <p>Links to third-party sites are provided for convenience. We do not control and are not responsible for their content, availability, security, or privacy practices.</p>
          `
        },
        {
          heading: 'FTC and affiliate disclosure',
          body: `
            <p>Chrono does not currently use affiliate links, sponsored content, or paid influencer promotions. If that changes, compensation will be disclosed clearly and conspicuously near the relevant link or content.</p>
          `
        },
        {
          heading: 'No e-commerce',
          body: `
            <p>No products or services are sold through Chrono. No refund, return, shipping, or payment-security policy applies because no transaction is offered.</p>
          `
        }
      ]
    },

    dmca: {
      id: 'dmca',
      title: 'DMCA Notice',
      eyebrow: 'Copyright / takedown',
      summary: 'How copyright owners can report infringing material and how counter-notices are handled.',
      sections: [
        {
          heading: 'Designated agent',
          body: `
            <p>Copyright notices should be sent through the ${contactLink('DMCA notice', 'contact form')} with the topic <strong>DMCA notice</strong>. The designated agent is ${OPERATOR}, ${LOCATION}. A physical mailing address is available on request. Email is the fastest method.</p>
          `
        },
        {
          heading: 'What a notice must include',
          body: `
            <p>Under 17 U.S.C. § 512(c)(3), a notice should include:</p>
            <ol>
              <li>A physical or electronic signature of the copyright owner or authorized agent.</li>
              <li>Identification of the copyrighted work claimed to be infringed.</li>
              <li>Identification of the material claimed to be infringing, with enough detail for us to locate it.</li>
              <li>Your name, address, telephone number, and email address.</li>
              <li>A statement that you have a good-faith belief the use is not authorized by the copyright owner, its agent, or law.</li>
              <li>A statement, under penalty of perjury, that the information is accurate and that you are the owner or authorized to act for the owner.</li>
            </ol>
          `
        },
        {
          heading: 'Counter-notice',
          body: `
            <p>If you believe material was removed by mistake, you may send a counter-notice that includes your signature, identification of the removed material and its prior location, a statement under penalty of perjury that you have a good-faith belief the removal was a mistake, your contact information, and consent to the jurisdiction of the federal district court for your address (or New Jersey if your address is outside the United States).</p>
          `
        },
        {
          heading: 'Repeat infringers',
          body: `
            <p>Accounts that repeatedly upload infringing material may be suspended or terminated. We may preserve and disclose information when required by the DMCA or other law.</p>
          `
        }
      ]
    },

    accessibility: {
      id: 'accessibility',
      title: 'Accessibility Statement',
      eyebrow: 'WCAG 2.1 AA target',
      summary: 'Chrono aims to be usable with a keyboard, screen reader, zoom, and reduced motion. Known gaps and feedback are listed here.',
      sections: [
        {
          heading: 'Our commitment',
          body: `
            <p>We want ${PRODUCT} to be usable by students with different vision, hearing, motor, and cognitive needs. The interface targets the Web Content Accessibility Guidelines (WCAG) 2.1 Level AA and is designed to work with browser zoom, keyboard navigation, and reduced-motion settings.</p>
          `
        },
        {
          heading: 'Measures in place',
          body: `
            <ul>
              <li>Semantic landmarks, headings, labels, and a skip link.</li>
              <li>Visible focus styles and keyboard-operable dialogs, tabs, and controls.</li>
              <li>Color combinations chosen for contrast in light and dark themes.</li>
              <li>Inline SVG icons marked decorative, with text labels on icon-only buttons.</li>
              <li>Reduced-motion support and responsive layouts for phones, tablets, laptops, and large screens.</li>
              <li>Status messages announced through live regions where practical.</li>
            </ul>
          `
        },
        {
          heading: 'Known limitations',
          body: `
            <p>Some third-party content, embedded calendars, AI-generated Markdown, and imported screenshots may not be fully accessible. Complex month and week grids can be difficult with some screen readers. We are continuing to improve these areas. If a feature blocks you, use the contact form and we will provide the information another way.</p>
          `
        },
        {
          heading: 'Feedback',
          body: `
            <p>Report an accessibility barrier with the ${contactLink('Accessibility issue', 'contact form')} and choose <strong>Accessibility issue</strong>. Include the page, device, browser, and what you were trying to do. We aim to respond within a reasonable period.</p>
          `
        }
      ]
    },

    'privacy-choices': {
      id: 'privacy-choices',
      title: 'Privacy Choices',
      eyebrow: 'Do Not Sell or Share / rights',
      summary: 'Chrono does not sell or share personal information. Use this page to make a privacy request.',
      sections: [
        {
          heading: 'Do Not Sell or Share My Personal Information',
          body: `
            <p><strong>Chrono does not sell personal information and does not share it for cross-context behavioral advertising.</strong> We do not use advertising cookies or tracking pixels. Because no sale or sharing occurs, there is nothing to opt out of today. If that changes, this page will provide a working opt-out before the practice begins.</p>
          `
        },
        {
          heading: 'Your request options',
          body: `
            <ul>
              <li>Access a copy of your personal information.</li>
              <li>Correct inaccurate account or planner data.</li>
              <li>Delete your cloud data or account.</li>
              <li>Limit the use of sensitive personal information.</li>
              <li>Ask questions about our data practices.</li>
            </ul>
            <p>Use the ${contactLink('Privacy request', 'contact form')} and choose <strong>Privacy request</strong>. Describe the request and the email address on your account. We may verify your identity. Authorized agents may submit requests with proof of authorization.</p>
          `
        },
        {
          heading: 'Delete without contacting us',
          body: `
            <p>Signed-in users can open <strong>Settings → Data and print</strong> and choose <strong>Delete cloud data</strong>. You can also clear site data in your browser to remove local storage. Deleting cloud data does not automatically delete your Firebase Authentication account; use the account deletion control or the contact form.</p>
          `
        },
        {
          heading: 'Response timing',
          body: `
            <p>We aim to confirm receipt within 10 business days and respond within 45 days, with an extension where permitted by law. If we cannot fulfill a request, we will explain why and how to appeal.</p>
          `
        }
      ]
    }
  };

  function list() {
    return Object.keys(docs).map(id => ({
      id,
      title: docs[id].title,
      eyebrow: docs[id].eyebrow,
      summary: docs[id].summary
    }));
  }

  function get(id) {
    return docs[id] || docs.privacy;
  }

  function render(id) {
    const doc = get(id);
    return `
      <article class="legal-doc" data-legal-doc="${doc.id}">
        <header class="legal-doc-head">
          <p class="eyebrow">${doc.eyebrow}</p>
          <h2 class="legal-doc-title">${doc.title}</h2>
          <p class="legal-doc-summary">${doc.summary}</p>
          <p class="legal-doc-meta">Version ${VERSION} / Effective ${VERSION} / ${PRODUCT}</p>
        </header>
        <div class="legal-doc-body">
          ${doc.sections.map(section => `
            <section class="legal-section">
              <h3>${section.heading}</h3>
              ${section.body}
            </section>
          `).join('')}
        </div>
        <footer class="legal-doc-foot">
          <p>${PRODUCT} is an independent student project operated by ${OPERATOR}, ${LOCATION}. It is not affiliated with Bergen County Academies.</p>
          <p><a href="${REPO}" target="_blank" rel="noopener noreferrer">View the source repository</a> / <button class="legal-inline-link" type="button" data-action="open-contact">Contact the developer</button></p>
        </footer>
      </article>
    `;
  }

  window.BCA_LEGAL = {
    VERSION,
    OPERATOR,
    PRODUCT,
    LOCATION,
    REPO,
    list,
    get,
    render
  };
})();
