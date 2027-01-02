import { BusinessPage } from "./business-page.model";

/** Footer pages: Support. */
export const SUPPORT_PAGES: Record<string, BusinessPage> = {
  "contact-support": {
    name: "Contact Support",
    heading: "Contact Claxified Support for Help with Your Account and Business",
    summary: "Get help from the Claxified team with your account, business page, listings or any other question about the platform.",
    intro: "Email or call us and describe the problem. The more detail you give, the sooner we can understand it. Never send passwords, OTPs or card details.",
    featuresTitle: "Ways to reach us",
    stepsTitle: "What to do",
    features: [
      "Email: hello@claxified.com",
      "Phone: 9996668824",
      "Help Center: answers to common questions",
    ],
    benefits: [
      "Explain the problem in your own words",
      "Attach screenshots to your email",
      "Keep a written record of your request",
    ],
    steps: [
      "Check the Help Center for a quick answer.",
      "Email us with a clear subject, such as “Cannot add a service”.",
      "Describe what you were doing and what happened.",
      "Attach a screenshot, with private details hidden.",
    ],
    example: "A business owner who cannot update a service can email us the business name, the error message and a screenshot with private details hidden.",
    faqs: [
      {
        question: "What issues can I contact Claxified Support about?",
        answer: "Your account, business page, listings, enquiries, plans and technical problems.",
      },
      {
        question: "What information should I include in my support request?",
        answer: "Your registered mobile number, the business name, the page you were on, what you were trying to do and any error message. Do not include passwords or OTPs.",
      },
      {
        question: "How will Claxified respond to my request?",
        answer: "We reply to the email address or phone number you contact us from.",
      },
      {
        question: "Can I attach screenshots to my request?",
        answer: "Yes, attach them to your email. Hide passwords, OTPs, payment details and personal information first.",
      },
      {
        question: "What should I do if I cannot access my account?",
        answer: "You log in with an OTP sent to your mobile number. Check the number and your network signal, and request the OTP again. If it still does not arrive, contact us.",
      },
    ],
    cta: { label: "Email Support", email: "hello@claxified.com", subject: "Claxified support request" },
  },
  "raise-a-ticket": {
    name: "Raise a Ticket",
    heading: "Raise a Support Ticket and Track Your Claxified Issue",
    summary: "Support tickets will let you record a problem, add details and follow its progress from your account.",
    comingSoon: true,
    notice: "There is no ticket system yet. Email us instead, and keep the conversation in one email thread.",
    features: [
      "Create a support ticket with a selected issue category",
      "Add a subject and detailed issue description",
      "Upload supporting files",
      "Receive a ticket reference or confirmation",
      "View ticket status and responses",
      "Add follow-up information to an existing ticket",
    ],
    benefits: [
      "Keep support requests organized",
      "Provide a clear record of the issue",
      "Make it easier to share additional details",
      "Follow progress through available status updates",
      "Avoid losing important support communication",
    ],
    steps: [
      "Open Raise a Ticket and sign in if required.",
      "Select the relevant issue category and enter a concise subject.",
      "Describe the problem, including what happened and what you expected.",
      "Attach relevant evidence when safe to share.",
      "Submit the ticket and use the reference or ticket dashboard to follow up.",
    ],
    example: "A seller who cannot upload a photo could open a ticket, add the error message and follow the replies in one place.",
    faqs: [
      {
        question: "How do I report a problem today?",
        answer: "Email hello@claxified.com with a clear subject and a description of the problem.",
      },
      {
        question: "How do I follow up?",
        answer: "Reply to the same email thread, so that the whole history stays together.",
      },
      {
        question: "Should I send one email for several problems?",
        answer: "Use a separate email for each problem. It makes them easier to follow and resolve.",
      },
    ],
    cta: { label: "Email Support", email: "hello@claxified.com", subject: "Claxified support request" },
  },
  "help-center": {
    name: "Help Center",
    heading: "Find Step-by-Step Answers in the Claxified Help Center",
    summary: "Find answers about using Claxified, managing your account, publishing listings and running a business page.",
    intro: "Start with the Help Center when you have a question. It covers common tasks, and you can contact our team if you need more help.",
    featuresTitle: "Topics",
    features: [
      "Creating and managing your account",
      "Posting and editing classified ads",
      "Setting up a business page",
      "Staying safe when you buy and sell",
      "Getting in touch with our team",
    ],
    benefits: [
      "Find answers without waiting for a support response",
      "Learn platform workflows at your own pace",
      "Resolve common issues independently",
      "Understand features before using them",
      "Know when an issue needs direct support",
    ],
    steps: [
      "Open the Help Center.",
      "Find the topic that matches your question.",
      "Follow the steps.",
      "Contact support if you still need help.",
    ],
    example: "A new business owner can search the Help Center for instructions on adding products and services, completing a profile and managing customer enquiries.",
    faqs: [
      {
        question: "What can I find in the Claxified Help Center?",
        answer: "Guidance on accounts, classified ads, business pages, safety and common problems.",
      },
      {
        question: "Are Help Center articles available to all users?",
        answer: "Yes. You can read it without logging in.",
      },
      {
        question: "Where are the answers for business owners?",
        answer: "Read the Business Guides and the FAQ in the Business Resources section.",
      },
      {
        question: "What if I cannot find an answer?",
        answer: "Email hello@claxified.com and describe what you need.",
      },
    ],
    cta: { label: "Visit Help Center", link: "/page/help-center" },
  },
  "community-forum": {
    name: "Community Forum",
    heading: "Connect with the Claxified Community and Share Business Knowledge",
    summary: "The Community Forum will be a place for Claxified users to ask questions, share ideas and learn from other buyers, sellers and business owners.",
    comingSoon: true,
    notice: "The forum is not open yet.",
    features: [
      "Discussion topics and community categories",
      "Questions and answers from other users",
      "Business, marketing and platform-use discussions",
      "Member replies and useful contributions",
      "Community guidelines and moderation",
      "Reporting options for inappropriate content",
    ],
    benefits: [
      "Learn from other users' experiences",
      "Share practical business knowledge",
      "Discover ideas and approaches from the community",
      "Ask general questions and discuss common challenges",
      "Build constructive connections with other users",
    ],
    steps: [
      "Open the Community Forum and sign in if required.",
      "Browse categories or search for an existing discussion.",
      "Read relevant replies before creating a new topic.",
      "Post a clear question or useful contribution.",
      "Follow the discussion and keep communication respectful.",
    ],
    example: "A small manufacturer could ask other business owners how they organize product catalogues and share practical lessons about managing enquiries.",
    faqs: [
      {
        question: "Who will be able to take part?",
        answer: "The rules for joining and posting will be published when the forum opens.",
      },
      {
        question: "Will answers in the forum be official advice?",
        answer: "Not necessarily. Posts will come from other users unless they are marked as coming from Claxified.",
      },
      {
        question: "Where can I ask a question today?",
        answer: "Email hello@claxified.com, or message us on our social media pages, which are linked in the footer.",
      },
      {
        question: "What should I avoid posting in the forum?",
        answer: "Do not publish passwords, OTPs, identity documents, private contact details, confidential business information, abusive content or unsupported allegations.",
      },
    ],
    cta: { label: "Read Community Guidelines", link: "/business/page/community-guidelines" },
  },
  "live-chat": {
    name: "Live Chat",
    heading: "Get Real-Time Assistance Through Claxified Live Chat",
    summary: "Live Chat will let you ask a question and get help from our team while you use Claxified.",
    comingSoon: true,
    notice: "Live chat is not available yet. Please email or call us.",
    features: [
      "Chat interface for support conversations",
      "Guidance on common platform questions",
      "Conversation history",
      "Option to share relevant issue details",
      "Transfer or escalation guidance",
      "Availability or queue information",
    ],
    benefits: [
      "Ask questions in a convenient conversation format",
      "Get guidance while using the platform",
      "Clarify common issues quickly when agents are available",
      "Reduce the need to write a long support request",
      "Understand the next step for unresolved problems",
    ],
    steps: [
      "Open Live Chat from the Support menu.",
      "Check whether an agent or chat service is available.",
      "Select a topic and describe your question clearly.",
      "Follow the guidance and provide only necessary non-sensitive information.",
      "If the issue needs further investigation, use the ticket or support process provided.",
    ],
    example: "A buyer who is unsure how to save a business could ask in chat and get directions while still on the page.",
    faqs: [
      {
        question: "When will support be available on chat?",
        answer: "The hours will be published when live chat opens.",
      },
      {
        question: "How can I reach you today?",
        answer: "Email hello@claxified.com or call 9996668824.",
      },
      {
        question: "Someone is offering Claxified support on chat. Is it genuine?",
        answer: "We do not offer live chat yet, so be careful. Never share an OTP, a password or payment details.",
      },
    ],
    cta: { label: "Contact Support", link: "/business/page/contact-support" },
  },
  "report-bug": {
    name: "Report Bug",
    heading: "Report a Bug and Help Improve the Claxified Platform",
    summary: "Tell the Claxified team about unexpected errors, broken features or technical problems so they can investigate and improve the platform experience.",
    intro: "If something on Claxified is broken or shows an error, tell us. A good report explains what happened, where it happened and how we can see it ourselves.",
    featuresTitle: "What to include",
    stepsTitle: "What to do",
    features: [
      "The page or feature with the problem",
      "The steps that led to it",
      "What you expected and what happened instead",
      "The exact error message, if there was one",
      "Your device and browser",
      "A screenshot, with private details hidden",
    ],
    benefits: [
      "Help the team identify technical problems",
      "Provide clearer information for investigation",
      "Support more reliable platform functionality",
      "Help prioritize recurring or high-impact issues",
      "Contribute to improving the user experience",
    ],
    steps: [
      "Try again after refreshing the page.",
      "Note the steps that cause the problem.",
      "Take a screenshot.",
      "Email us the details.",
    ],
    example: "A business owner whose offering images fail to upload can report the affected page, file type, browser, error message and steps that consistently reproduce the problem.",
    faqs: [
      {
        question: "What should I report as a bug?",
        answer: "Report unexpected behavior such as broken buttons, failed uploads, incorrect page rendering, errors, missing data or a feature that does not work as described.",
      },
      {
        question: "What details make a bug report useful?",
        answer: "Include the affected page, steps to reproduce, expected result, actual result, error message, approximate time and relevant device or browser information.",
      },
      {
        question: "Should I attach a screenshot or recording?",
        answer: "Yes, if you can. Attach it to your email and hide personal, financial and confidential information first.",
      },
      {
        question: "Will I receive updates about my bug report?",
        answer: "We will reply to your email if we need more details.",
      },
      {
        question: "Can I report a feature suggestion as a bug?",
        answer: "Use Report Bug when something is broken. Use Feature Request to suggest something new.",
      },
    ],
    cta: { label: "Report a Bug", email: "hello@claxified.com", subject: "Bug report" },
  },
  "feature-request": {
    name: "Feature Request",
    heading: "Suggest New Features and Improvements for Claxified",
    summary: "Share ideas for new tools, platform improvements and user experience enhancements that could make Claxified more useful for buyers, sellers and businesses.",
    intro: "Tell us what would make Claxified more useful. Explain the problem, who has it and how your idea would help. We read suggestions, but we cannot promise to build every one.",
    featuresTitle: "What to include",
    features: [
      "The problem you want to solve",
      "Who it affects",
      "How you would like it to work",
      "An example from your own business",
    ],
    benefits: [
      "Share ideas directly with Claxified",
      "Help communicate customer and business needs",
      "Suggest improvements to existing workflows",
      "Contribute to product planning feedback",
      "Highlight opportunities to improve the platform",
    ],
    steps: [
      "Log in and open the feedback form.",
      "Give your idea a short title.",
      "Describe the problem and your suggestion.",
      "Submit the form.",
    ],
    example: "A supplier may suggest a catalogue export feature that would help manage a large number of product offerings more efficiently.",
    faqs: [
      {
        question: "What can I submit as a feature request?",
        answer: "New features, improvements to existing ones and changes that would make everyday tasks easier.",
      },
      {
        question: "What should I include in my suggestion?",
        answer: "Explain the current problem, who experiences it, the proposed solution and how it would improve the user experience or business workflow.",
      },
      {
        question: "Does submitting a request mean the feature will be developed?",
        answer: "No. Requests are feedback for consideration. Priorities depend on user needs, feasibility, security, resources and product direction.",
      },
      {
        question: "Can I check the status of my feature request?",
        answer: "There is no status page for suggestions yet.",
      },
    ],
    cta: { label: "Submit Feature Request", account: "/user/account/feedback" },
  },
};
