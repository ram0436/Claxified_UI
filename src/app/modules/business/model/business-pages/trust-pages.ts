import { BusinessPage } from "./business-page.model";

/** Footer pages: Trust & Safety. */
export const TRUST_PAGES: Record<string, BusinessPage> = {
  "safety-tips": {
    name: "Safety Tips",
    heading: "Claxified Safety Tips – Buy, Sell and Connect with Greater Confidence",
    summary: "Follow practical safety tips when browsing listings, contacting businesses and arranging transactions on Claxified. Learn how to protect your account, personal information and payments.",
    intro: "Claxified encourages buyers, sellers and business users to take sensible precautions when communicating and conducting transactions. Review listing details carefully, verify the other party independently, use secure payment methods and avoid sharing sensitive information. Online listings and verification indicators can help with discovery, but they cannot eliminate every risk or guarantee a transaction outcome.",
    featuresTitle: "Before you buy or sell",
    stepsTitle: "What to do",
    features: [
      "Check business and seller details before making a decision",
      "Review listing descriptions, photographs, prices and availability carefully",
      "Ask relevant questions and request additional information when needed",
      "Meet in a safe, appropriate public place for in-person exchanges where practical",
      "Use secure payment methods and avoid unusual advance-payment requests",
      "Protect passwords, OTPs, identity documents and financial information",
    ],
    benefits: [
      "Make more informed buying and selling decisions",
      "Recognize common warning signs before committing to a transaction",
      "Reduce unnecessary exposure of personal and financial information",
      "Encourage safer communication between platform users",
      "Know how to report suspicious activity or seek assistance",
    ],
    steps: [
      "Check that the listing or business page is complete and consistent.",
      "Ask questions about anything that is unclear.",
      "Verify identity, ownership and important claims yourself.",
      "Agree on the item or service, price, delivery and payment before you go ahead.",
      "Keep your messages and payment records, and report anything suspicious.",
    ],
    example: "A buyer interested in purchasing a used vehicle can inspect it in person, verify ownership and relevant documents, arrange an independent check and avoid sending an advance payment to an unverified party.",
    faqs: [
      {
        question: "How can I stay safe when contacting a seller?",
        answer: "Keep communication clear, avoid sharing unnecessary personal information, ask for relevant details and be cautious if the seller pressures you to act immediately or move to an unusual payment process.",
      },
      {
        question: "Should I pay an advance before seeing a product?",
        answer: "Be cautious with advance payments, especially when the seller or listing has not been independently verified. Confirm the seller, product and transaction terms before paying.",
      },
      {
        question: "Can I trust every business or seller listed on Claxified?",
        answer: "No listing or page is a guarantee. Read the available information, and check important claims yourself before you pay.",
      },
      {
        question: "What should I do before meeting someone from a listing?",
        answer: "Choose a safe public location where practical, tell someone you trust about the meeting and avoid carrying unnecessary cash or sharing sensitive information.",
      },
      {
        question: "What should I do if something feels suspicious?",
        answer: "Stop, do not send money or personal details, keep the evidence and email hello@claxified.com.",
      },
    ],
    cta: { label: "Learn How to Avoid Fraud", link: "/business/page/avoid-fraud" },
  },
  "avoid-fraud": {
    name: "Avoid Fraud",
    heading: "Avoid Online Fraud – Recognize Common Scams on Claxified",
    summary: "Learn to identify suspicious listings, fake payment messages, impersonation attempts and pressure tactics so you can make safer decisions while using Claxified.",
    intro: "Fraud often starts with a fake listing, a false identity or a message that rushes you. Slow down, check the facts yourself and never share an OTP, password or payment PIN.",
    featuresTitle: "Warning signs",
    stepsTitle: "What to do",
    features: [
      "A price that is far below the usual market price",
      "Unknown links, QR codes or requests to install an app",
      "Payment screenshots offered as proof of payment",
      "Someone claiming to be from Claxified, a bank or a courier and asking for details",
      "Requests for an OTP, password, PIN or remote access to your phone",
      "Names, phone numbers or bank accounts that do not match",
    ],
    benefits: [
      "Understand common online marketplace scam patterns",
      "Identify warning signs before sharing money or information",
      "Protect accounts and payment credentials",
      "Make more careful decisions when an offer creates urgency",
      "Know when to stop communication and report suspicious activity",
    ],
    steps: [
      "Pause if a person creates urgency, offers an unusually low price or asks you to bypass normal checks.",
      "Verify the person's identity and important claims using independent, trusted sources.",
      "Do not open suspicious links, scan unknown QR codes or install applications at another person's request.",
      "Never share OTPs, passwords, UPI PINs, card PINs or remote-access permissions.",
      "Stop the interaction and report suspicious activity with relevant evidence.",
    ],
    example: "A seller receives a message containing a payment screenshot and a request to hand over a product immediately. The seller checks the actual account transaction independently instead of relying on the screenshot.",
    faqs: [
      {
        question: "What are common scams on classified platforms?",
        answer: "Examples include fake listings, advance-payment fraud, impersonation, phishing links, fake payment confirmations and requests for OTPs or account credentials.",
      },
      {
        question: "How can I identify a fake payment screenshot?",
        answer: "Do not rely on screenshots, SMS images or messages as proof of payment. Check the actual transaction in your bank or payment application and confirm that the funds have arrived.",
      },
      {
        question: "Should I share an OTP with a buyer, seller or support representative?",
        answer: "No. Never share an OTP, password, UPI PIN, card PIN or other authentication secret. A legitimate person should not need these details to pay you.",
      },
      {
        question: "What if someone sends me a link to receive money?",
        answer: "Treat unexpected payment links with caution. Do not enter credentials or approve collect requests unless you understand and independently verify the transaction.",
      },
      {
        question: "Can a very low price be a fraud warning sign?",
        answer: "It can be. An unusually low price is not proof of fraud, but it is a reason to verify the seller, product, ownership and payment terms carefully.",
      },
    ],
    cta: { label: "Report Fraud", link: "/business/page/report-fraud" },
  },
  "report-fraud": {
    name: "Report Fraud",
    heading: "Report Fraud on Claxified and Help Protect Other Platform Users",
    summary: "Tell us about scams, fake listings, impersonation or suspicious payment requests on Claxified.",
    intro: "If you suspect fraud, stop contact and report it to us by email. Give clear facts and keep the evidence as it is. Do not post anyone’s personal information publicly.",
    notice: "If you have lost money, call your bank and the national cybercrime helpline on 1930 straight away. You can also report online at cybercrime.gov.in.",
    featuresTitle: "What to include",
    stepsTitle: "What to do",
    features: [
      "A link to the listing or business page",
      "The name and phone number used",
      "What happened, with dates",
      "Screenshots of messages",
      "Transaction references, if you paid",
      "Your contact details",
    ],
    benefits: [
      "Help us find and review suspicious listings",
      "Help protect other people on Claxified",
      "Keep a record of what happened",
    ],
    steps: [
      "Stop all contact and payments.",
      "Save the messages, listing link and transaction references.",
      "Call your bank and 1930 if you have lost money.",
      "Email us the details.",
    ],
    example: "A buyer suspects that a seller is using a fake identity and requesting payment to an unrelated account. The buyer stops the transaction, saves the messages and listing details, and submits a factual report.",
    faqs: [
      {
        question: "What types of activity should I report?",
        answer: "Report suspected fake listings, impersonation, payment scams, phishing, requests for authentication secrets, misleading business information or other suspicious conduct.",
      },
      {
        question: "What information should I include in a fraud report?",
        answer: "A link to the listing or page, dates, what happened, screenshots and transaction references. Never send your password, PIN or an OTP.",
      },
      {
        question: "Can I report fraud if I have not lost money?",
        answer: "Yes. You can report suspicious activity even if you stopped the interaction before making a payment.",
      },
      {
        question: "What should I do if I have already transferred money?",
        answer: "Call your bank or payment provider immediately, then call 1930 or report it at cybercrime.gov.in. Keep the evidence, and tell us about the listing or account involved.",
      },
      {
        question: "Will Claxified guarantee recovery of my money?",
        answer: "No. We cannot recover money or decide the outcome of an investigation. Your bank and the authorities are the right people to contact first.",
      },
    ],
    cta: { label: "Report Suspicious Activity", email: "hello@claxified.com", subject: "Fraud report" },
  },
  "trust-center": {
    name: "Trust Center",
    heading: "Claxified Trust Center – Learn About Verification and Platform Safety",
    summary: "Understand the trust signals you see on Claxified, what they mean and how to report a concern.",
    intro: "This page explains what Claxified shows you about a business, and what it does not tell you. Use these signals together with your own checks.",
    featuresTitle: "What the signals mean",
    stepsTitle: "What to do",
    features: [
      "Verified badge: Claxified has confirmed the business",
      "Mobile, WhatsApp and Email ticks: the business has added these details to its page",
      "Reviews: written by logged-in Claxified users",
      "Google rating: comes from Google and is shown separately",
      "OTP login: each account is linked to a mobile number",
    ],
    benefits: [
      "Understand how platform trust indicators should be interpreted",
      "Find safety information in one place",
      "Learn how to report concerns and suspicious behavior",
      "Make more informed decisions when reviewing profiles",
      "Understand the limits of verification and platform moderation",
    ],
    steps: [
      "Look at the badge, details and reviews together.",
      "Read the recent reviews, not only the rating.",
      "Ask the business about anything that is missing.",
      "Report anything suspicious.",
    ],
    example: "A buyer comparing suppliers can read the reviews on each page, check the contact details and confirm the price and delivery terms by phone before placing an order.",
    faqs: [
      {
        question: "Does a badge guarantee a business?",
        answer: "No. It does not guarantee product quality, service or a safe transaction.",
      },
      {
        question: "What should I check first?",
        answer: "That the name, address, phone number and photos match, and that the business answers your questions clearly.",
      },
      {
        question: "How can I report a trust or safety concern?",
        answer: "Email hello@claxified.com with a link to the page and a short description.",
      },
      {
        question: "Does Claxified monitor every conversation or transaction?",
        answer: "No. Calls, WhatsApp messages and payments happen outside Claxified, so take care with them.",
      },
    ],
    cta: { label: "Read Safety Tips", link: "/business/page/safety-tips" },
  },
  "verified-sellers": {
    name: "Verified Sellers",
    heading: "Discover Verified Sellers on Claxified and Review Their Trust Indicators",
    summary: "Learn what the Verified badge means on Claxified and what to check before you contact or buy from a business.",
    intro: "A business with a Verified badge has been confirmed by Claxified. The badge does not guarantee product authenticity, service quality or a safe payment, so always make your own checks.",
    notice: "Applications for the Verified badge are not open yet, so many genuine businesses do not show it.",
    featuresTitle: "What to check",
    stepsTitle: "What to do",
    features: [
      "The Verified badge next to the business name",
      "A complete address, phone number and working hours",
      "Real photos of the business and its products",
      "Recent reviews from other customers",
      "Clear prices and terms",
      "GST or registration details, if you need an invoice",
    ],
    benefits: [
      "Help buyers understand available seller verification signals",
      "Encourage sellers to provide accurate profile information",
      "Make verification status easier to interpret",
      "Support more informed business and seller discovery",
      "Explain the difference between identity checks and transaction guarantees",
    ],
    steps: [
      "Open the business page.",
      "Look for the badge, and read the details and reviews.",
      "Ask for any documents you need.",
      "Confirm the price, delivery and payment terms before you pay.",
    ],
    example: "A buyer comparing two suppliers reads the details and reviews on each page, then contacts both to confirm pricing and delivery.",
    faqs: [
      {
        question: "What does Verified mean on Claxified?",
        answer: "Claxified has confirmed the business. The badge appears next to the business name.",
      },
      {
        question: "Should I avoid businesses without a badge?",
        answer: "Not necessarily. Applications are not open yet, so use the other checks on this page.",
      },
      {
        question: "Does a Verified Seller badge guarantee product quality?",
        answer: "No. Verification is not a guarantee of product quality, authenticity, availability, seller conduct or successful delivery.",
      },
      {
        question: "How can a business get the badge?",
        answer: "The requirements will be published when applications open.",
      },
      {
        question: "What should I do if a verified seller behaves suspiciously?",
        answer: "Stop contact, keep the evidence and report it to us. A badge does not protect a business from being reviewed.",
      },
    ],
    cta: { label: "Find Businesses", link: "/business" },
  },
  "community-guidelines": {
    name: "Community Guidelines",
    heading: "Claxified Community Guidelines – Build a Respectful and Trusted Community",
    summary: "Understand the standards for respectful communication, accurate listings, responsible business conduct and acceptable content across the Claxified platform.",
    intro: "These guidelines apply to everyone who uses Claxified. They work alongside our Terms & Conditions, Listing Policy and Seller Policy.",
    featuresTitle: "Our guidelines",
    stepsTitle: "What to do",
    features: [
      "Be respectful. Harassment, threats, hate speech and abuse are not allowed",
      "Publish accurate listings, prices, photos and business information",
      "No scams, impersonation, deceptive practices or spam",
      "Protect personal information, both yours and other people’s",
      "Respect copyright, trademarks and other rights",
      "Do not list illegal or prohibited items and services",
    ],
    benefits: [
      "Set consistent expectations for platform behavior",
      "Encourage useful and reliable listings",
      "Help protect users from abuse and misleading content",
      "Promote respectful communication between buyers and sellers",
      "Support a more constructive business and discovery community",
    ],
    steps: [
      "Read the guidelines before posting, messaging or interacting with other users.",
      "Provide accurate information and use content you have the right to share.",
      "Communicate respectfully and avoid harassment, threats or discriminatory abuse.",
      "Protect your own and other people's private information.",
      "Report content or behavior that appears to violate the guidelines.",
    ],
    example: "A business owner publishes a product listing using accurate specifications and original photographs, responds professionally to buyer questions and reports a message that appears to be a payment scam.",
    faqs: [
      {
        question: "Who must follow the Claxified Community Guidelines?",
        answer: "Everyone who uses Claxified, including buyers, sellers and businesses.",
      },
      {
        question: "What content is not allowed?",
        answer: "Fraudulent or misleading listings, illegal items, harassment, threats, spam, impersonation, private information and content that infringes someone’s rights.",
      },
      {
        question: "Can Claxified remove content that violates the guidelines?",
        answer: "Yes. We may remove content and suspend accounts that break the rules.",
      },
      {
        question: "How can I report a user who violates the guidelines?",
        answer: "Email hello@claxified.com with a link to the listing or page, and the evidence we need to review it.",
      },
      {
        question: "What happens if I disagree with a moderation decision?",
        answer: "Email us with the details and any supporting information, and ask for the decision to be looked at again.",
      },
    ],
    cta: { label: "View Prohibited Items", link: "/page/prohibited" },
  },
};
