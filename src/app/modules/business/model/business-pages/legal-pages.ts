import { BusinessPage } from "./business-page.model";

/** Footer pages: Legal. */
export const LEGAL_PAGES: Record<string, BusinessPage> = {
  "privacy-policy": {
    name: "Privacy Policy",
    heading: "Claxified Privacy Policy – How We Collect, Use and Protect Your Information",
    summary: "A short guide to the information Claxified collects, why it is used and the choices you have.",
    intro: "Claxified is operated by Alphazed Software OPC Pvt Ltd. This summary explains the main points of our Privacy Policy in plain language. Read the full policy for the details.",
    notice: "This page is a short summary. The full policy applies if there is any difference.",
    featuresTitle: "Main topics",
    stepsTitle: "What to do",
    benefitsTitle: "Your part",
    features: [
      "Details you give us, such as your name, mobile number, listings and business information",
      "Information collected when you use the site, such as pages viewed",
      "Why we use it: to run your account, show your listings, pass on enquiries and keep the platform safe",
      "What other people can see when you publish a listing or business page",
      "How long information is kept and how it is protected",
      "How to ask a question about your information",
    ],
    benefits: [
      "Check which details you make public",
      "Keep your account details accurate",
      "Share only what a listing or enquiry needs",
      "Contact us if something looks wrong",
    ],
    steps: [
      "Read the full Privacy Policy before you share personal information.",
      "Check what your listing or business page shows publicly.",
      "Update your details in Settings.",
      "Email us if you have a question or request.",
    ],
    example: "Before publishing a business page, an owner can read the policy to understand how contact details, photos and customer enquiries are handled.",
    faqs: [
      {
        question: "What information may Claxified collect?",
        answer: "Account and contact details, business information, listings, enquiries, photos you upload and technical information about how the site is used.",
      },
      {
        question: "Why does Claxified use personal information?",
        answer: "To run the service, manage accounts and listings, pass on enquiries, keep the platform safe, give support and meet legal obligations.",
      },
      {
        question: "Does Claxified share my information with other businesses?",
        answer: "When you send an enquiry or quote request, the business receives your name and contact details so that it can reply. Details you publish on a listing or business page are visible to everyone.",
      },
      {
        question: "How can I request access, correction or deletion of my information?",
        answer: "Email hello@claxified.com from your registered email address, or include your registered mobile number, and describe your request.",
      },
      {
        question: "How can I protect my own information?",
        answer: "Never share an OTP, and leave private documents and bank details out of listings and messages.",
      },
    ],
    cta: { label: "Read the Full Privacy Policy", link: "/page/privacy" },
  },
  "terms-of-service": {
    name: "Terms of Service",
    heading: "Claxified Terms of Service – Rules for Using Our Platform",
    summary: "A short guide to the rules for using Claxified as a buyer, seller or business.",
    intro: "The Terms & Conditions are the agreement between you and Claxified. This summary highlights the points that matter most in everyday use. Read the full terms for the details.",
    notice: "This page is a short summary. The full Terms & Conditions apply if there is any difference.",
    featuresTitle: "Main topics",
    stepsTitle: "What to do",
    benefitsTitle: "Your part",
    features: [
      "Who can use Claxified and how to keep your account secure",
      "Rules for publishing ads, business pages and offerings",
      "Your responsibility for accurate prices, photos and claims",
      "Content and behaviour that is not allowed",
      "When a listing may be removed or an account suspended",
      "The limits of Claxified’s responsibility",
    ],
    benefits: [
      "Give accurate information",
      "Publish only what you have the right to publish",
      "Keep your login and OTPs private",
      "Treat other users with respect",
    ],
    steps: [
      "Read the full Terms & Conditions.",
      "Register with accurate details.",
      "Follow the rules for listings and conduct.",
      "Ask us if anything is unclear.",
    ],
    example: "A seller preparing to publish a classified advertisement can review the Terms of Service to understand listing accuracy requirements, prohibited items and their responsibility for communications with interested buyers.",
    faqs: [
      {
        question: "Who do the Claxified Terms of Service apply to?",
        answer: "Everyone who uses Claxified, including buyers, individual sellers and businesses.",
      },
      {
        question: "Am I responsible for the information in my listings?",
        answer: "Yes. You are responsible for making sure your listings, prices, photos and claims are accurate, lawful and not misleading.",
      },
      {
        question: "Can Claxified remove a listing or suspend an account?",
        answer: "Yes. Content that breaks the rules may be removed, and accounts may be suspended.",
      },
      {
        question: "Does Claxified guarantee transactions between buyers and sellers?",
        answer: "No. Buyers and sellers deal with each other directly, so check the other party and the item before you pay.",
      },
    ],
    cta: { label: "Read the Full Terms", link: "/page/terms" },
  },
  "cookie-policy": {
    name: "Cookie Policy",
    heading: "Claxified Cookie Policy – Understand Cookies and Your Website Preferences",
    summary: "A short guide to how Claxified uses cookies and browser storage, and how you can control them.",
    intro: "Cookies and browser storage help a website remember you and understand how it is used. This summary covers the main points. Read the full Cookie Policy for the details.",
    notice: "This page is a short summary. The full policy applies if there is any difference.",
    featuresTitle: "Main topics",
    stepsTitle: "What to do",
    benefitsTitle: "Your choices",
    features: [
      "Storage that keeps you logged in",
      "Preferences, such as the city you selected",
      "Analytics that show how the site is used",
      "Third-party services, such as Google Tag Manager",
      "How to remove or block cookies in your browser",
    ],
    benefits: [
      "Clear cookies and site data at any time",
      "Block third-party cookies in your browser",
      "Use a private window if you share a device",
      "Log out on devices that are not yours",
    ],
    steps: [
      "Read the full Cookie Policy.",
      "Open the privacy settings in your browser.",
      "Choose which cookies to allow.",
      "Clear existing site data if you want a fresh start.",
    ],
    example: "A visitor using a shared computer can log out and clear the site data in the browser when they finish.",
    faqs: [
      {
        question: "What are cookies?",
        answer: "They are small files a website stores in your browser to remember information, such as a preference or a visit.",
      },
      {
        question: "Why does Claxified use cookies?",
        answer: "To keep the site working, remember your choices and understand how the site is used.",
      },
      {
        question: "Can I disable cookies?",
        answer: "Yes, in your browser settings. Clearing or blocking all site data will log you out and may stop some features from working.",
      },
      {
        question: "Does Claxified use third-party cookies?",
        answer: "The site loads third-party services, such as Google Tag Manager, which may set their own cookies.",
      },
      {
        question: "Can I change my cookie preferences later?",
        answer: "Yes. Change them in your browser settings at any time.",
      },
    ],
    cta: { label: "Read the Full Cookie Policy", link: "/page/cookie" },
  },
  "refund-policy": {
    name: "Refund Policy",
    heading: "Claxified Refund Policy – Understand Refund Eligibility and Payment Reversals",
    summary: "How refund requests for Claxified plans and services are handled, and who to contact about a payment.",
    intro: "This page covers payments made to Claxified. Payments between a buyer and a seller or business are arranged directly between them, so please contact the other party first about those.",
    notice: "Claxified does not take online payments for business plans yet. Detailed refund terms will be published before online payments start.",
    featuresTitle: "Main points",
    stepsTitle: "What to do",
    benefitsTitle: "Good to know",
    features: [
      "The Free Plan has no charge, so there is nothing to refund",
      "Refund requests are considered for payments made to Claxified",
      "Payments made to a seller or business are not handled by Claxified",
      "Your rights under consumer law are not affected",
    ],
    benefits: [
      "Keep your payment receipt or reference",
      "Tell us about a wrong or duplicate payment as soon as you notice it",
      "Check who you are paying before you pay",
    ],
    steps: [
      "Find your payment reference and date.",
      "Email us with your business name and the reason for your request.",
      "Reply if we need more information.",
      "We will tell you the decision and the next step.",
    ],
    example: "A business owner who believes they paid twice can email both payment references and ask us to check.",
    faqs: [
      {
        question: "Can I get a refund for a Claxified plan?",
        answer: "If you have paid Claxified, email us with the payment reference. We will review your request in line with the terms you agreed to and the law.",
      },
      {
        question: "What if I was charged twice?",
        answer: "Email hello@claxified.com with both payment references, and we will look into it.",
      },
      {
        question: "I paid a seller and have a problem. Can Claxified refund me?",
        answer: "No. The payment was made to the seller, not to Claxified. Contact the seller, and your bank if you suspect fraud. Please also report the listing to us.",
      },
      {
        question: "What should I never send with a request?",
        answer: "Your full card number, CVV, PIN, password or an OTP. We do not need them.",
      },
    ],
    cta: { label: "Ask About a Refund", email: "hello@claxified.com", subject: "Refund request" },
  },
  "cancellation-policy": {
    name: "Cancellation Policy",
    heading: "Claxified Cancellation Policy – Manage Subscriptions and Paid Services",
    summary: "How to stop using a Claxified plan or remove your business, and who to contact for help.",
    intro: "This page covers Claxified plans. An order or booking you made with a seller or business must be cancelled with them directly.",
    notice: "Claxified does not take online payments for business plans yet. Detailed cancellation terms will be published before online payments start.",
    featuresTitle: "Main points",
    stepsTitle: "What to do",
    benefitsTitle: "Good to know",
    features: [
      "The Free Plan has no renewal and nothing to cancel",
      "No plan renews automatically through the website today",
      "You can delete your business from My Businesses",
      "Cancelling a plan and asking for a refund are separate requests",
    ],
    benefits: [
      "Tell us before you stop using a paid plan",
      "Save any details you need before you delete a business",
      "Check the effect on your offerings and photos",
    ],
    steps: [
      "Open Packages & Billing to check your plan.",
      "Email us if you want to cancel a paid plan.",
      "Keep our reply for your records.",
    ],
    example: "A business owner who no longer needs a paid plan can email us with the business name and ask to move back to the Free Plan.",
    faqs: [
      {
        question: "How can I cancel a paid plan?",
        answer: "Email hello@claxified.com with your business name and registered mobile number.",
      },
      {
        question: "Will I be charged automatically?",
        answer: "No. Claxified does not take automatic online payments.",
      },
      {
        question: "Will I receive a refund after cancelling?",
        answer: "Cancelling and refunds are separate. See the Refund Policy for how requests are handled.",
      },
      {
        question: "How do I remove my business from Claxified?",
        answer: "Edit the business from My Businesses and choose Delete Business. This cannot be undone.",
      },
    ],
    cta: { label: "Ask About Cancelling", email: "hello@claxified.com", subject: "Cancel my plan" },
  },
  "copyright-policy": {
    name: "Copyright Policy",
    heading: "Claxified Copyright Policy – Protect Original Content and Respect Ownership",
    summary: "What you can publish on Claxified and how to report the use of your work without permission.",
    intro: "Publish only text, photos, logos and videos that you created or have permission to use. If someone has used your work on Claxified without permission, tell us.",
    notice: "This page is a short summary. The full policy applies if there is any difference.",
    featuresTitle: "Main topics",
    stepsTitle: "What to do",
    benefitsTitle: "Your part",
    features: [
      "You are responsible for the content you upload",
      "Use only original or properly licensed material",
      "Owners can report content used without permission",
      "We review reports and may remove the content",
      "Repeated infringement may lead to suspension",
    ],
    benefits: [
      "Take your own photos where you can",
      "Keep proof of permission for the content you use",
      "Do not copy text or images from other websites",
    ],
    steps: [
      "Find the listing or page that uses your work and copy its link.",
      "Gather proof that the work is yours.",
      "Email us the link, the proof and your contact details.",
      "Reply if we need more information.",
    ],
    example: "A photographer who finds their photo on a business page without permission can email us the link and proof that the photo is theirs.",
    faqs: [
      {
        question: "Can I upload images or text found on another website?",
        answer: "Only if you own the material, have permission or a valid legal basis to use it. Public availability online does not automatically mean content is free to copy.",
      },
      {
        question: "Who is responsible for content uploaded to Claxified?",
        answer: "The person or business that uploads it.",
      },
      {
        question: "How can I report copyright infringement?",
        answer: "Email hello@claxified.com with a link to the content, a description of your work, proof that you own it and your contact details.",
      },
      {
        question: "What happens after a copyright complaint is submitted?",
        answer: "We review it, ask for more information if needed and may remove the content.",
      },
      {
        question: "My content was removed by mistake. What can I do?",
        answer: "Email hello@claxified.com with the listing details and proof that you have the right to use the content.",
      },
    ],
    cta: { label: "Read the Full Copyright Policy", link: "/page/copyright" },
  },
};
