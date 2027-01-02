import { BusinessPage } from "./business-page.model";

/** Footer pages: Company. */
export const COMPANY_PAGES: Record<string, BusinessPage> = {
  "about": {
    name: "About Us",
    heading: "About Claxified – Discover, Connect and Grow with Local Businesses",
    summary: "Learn about Claxified, a platform designed to help people discover businesses, explore products and services, and connect with sellers, manufacturers and service providers.",
    intro: "Claxified brings business discovery and classified listings together to make it easier for people to find what they need and for businesses to reach potential customers. The platform supports business profiles and offerings alongside classified categories, helping users explore relevant information and connect directly. Claxified aims to make local discovery more accessible through useful listings, clear business information and practical digital tools.",
    featuresTitle: "What you will find",
    features: [
      "Business pages for manufacturers, suppliers, retailers and service providers",
      "Products, services and other offerings",
      "Classified ads in categories such as property, jobs, vehicles and electronics",
      "Local events and news",
      "Reviews, ratings and contact details on business pages",
      "Tools to manage a business, its enquiries and its analytics",
    ],
    benefits: [
      "Help buyers discover relevant businesses and offerings",
      "Give businesses a digital presence to present their products and services",
      "Make it easier for users to connect with potential sellers and providers",
      "Bring business discovery and classified browsing into one platform",
      "Support local visibility and customer engagement",
    ],
    steps: [
      "Open the Marketplace, Classified Ads or Business section.",
      "Search by product, service, business or location.",
      "Compare listings and business pages.",
      "Contact the seller or business directly.",
    ],
    example: "A customer searching for a local furniture supplier can discover relevant businesses, review their offerings and contact a suitable provider. A business can create a profile to showcase its products and services to potential customers.",
    faqs: [
      {
        question: "What is Claxified?",
        answer: "Claxified is a platform for discovering local businesses and browsing classified ads, events and news.",
      },
      {
        question: "Who can use Claxified?",
        answer: "Buyers, individual sellers, manufacturers, suppliers, retailers, wholesalers and service providers.",
      },
      {
        question: "What can I find on Claxified?",
        answer: "Business pages, products, services and classified ads in categories such as property, jobs, vehicles and electronics, along with events and news.",
      },
      {
        question: "Can businesses promote their products and services?",
        answer: "Yes. A business can create a page for free and add its products and services.",
      },
      {
        question: "How does Claxified help local businesses?",
        answer: "Claxified gives businesses a place to present their information and offerings so potential customers can discover them and make contact.",
      },
    ],
    cta: { label: "Explore Claxified", link: "/" },
  },
  "careers": {
    name: "Careers",
    heading: "Build Your Career and Grow with Opportunities at Claxified",
    summary: "Learn about working at Claxified and how to share your details with our team.",
    intro: "Claxified is building a platform that helps people find local businesses and helps businesses reach customers. We work across technology, product, design, marketing and business development.",
    featuresTitle: "What to tell us",
    stepsTitle: "What to do",
    features: [
      "The kind of work you are looking for",
      "Your relevant skills and experience",
      "Links to projects or a portfolio",
      "When you could start",
    ],
    benefits: [
      "Work on a product used by local businesses",
      "See the results of your work",
      "Learn across different areas of the business",
    ],
    steps: [
      "Open the careers page to read about working with us.",
      "Fill in the application form.",
      "Attach an up-to-date resume.",
      "We will contact you if there is a suitable role.",
    ],
    example: "A software developer interested in marketplace technology can apply with a resume and links to recent projects.",
    faqs: [
      {
        question: "How can I find job openings at Claxified?",
        answer: "Open the careers page from the button below. Open roles vary over time.",
      },
      {
        question: "Does Claxified offer internships?",
        answer: "Internships depend on current needs. Mention in your application that you are looking for one.",
      },
      {
        question: "How do I apply for a position?",
        answer: "Use the application form on the careers page and attach your resume.",
      },
      {
        question: "Will I have to pay to apply?",
        answer: "No. Claxified never asks for money to apply, interview or join. Report any such request to hello@claxified.com.",
      },
    ],
    cta: { label: "Explore Careers", link: "/vacancy-opening" },
  },
  "press": {
    name: "Press",
    heading: "Claxified Press – Company Announcements, Updates and Media Information",
    summary: "Find official Claxified announcements, company updates and information intended for journalists, publications and media professionals.",
    intro: "This page is the place for official company announcements. Journalists and publications can contact us for information, comments or interviews.",
    notice: "No press announcements have been published here yet.",
    stepsTitle: "What to do",
    features: [
      "Official company announcements",
      "Product and platform updates",
      "A contact for media enquiries",
    ],
    benefits: [
      "Help readers find reliable company information",
      "Give journalists a reference for official announcements",
      "Keep company communications organized",
      "Provide context about Claxified's product and business developments",
      "Reduce confusion between official statements and third-party commentary",
    ],
    steps: [
      "Email us with your publication and topic.",
      "Tell us your questions and your deadline.",
      "We will reply if we can help with your story.",
    ],
    example: "A journalist writing about local business discovery can email us with their questions and deadline to request a comment or an interview.",
    faqs: [
      {
        question: "How can I request an interview or information?",
        answer: "Email hello@claxified.com with your publication, your questions and your deadline.",
      },
      {
        question: "Can I use the Claxified logo in an article?",
        answer: "Please ask us first, and we will share the correct version.",
      },
      {
        question: "How can I check a statement about Claxified?",
        answer: "Email us before you publish it. Only statements that come from Claxified are official.",
      },
    ],
    cta: { label: "Contact Us for Media", email: "hello@claxified.com", subject: "Media enquiry" },
  },
  "media-kit": {
    name: "Media Kit",
    heading: "Claxified Media Kit – Brand Assets, Logos and Company Resources",
    summary: "The Media Kit will help publications and partners present Claxified correctly, with approved logos, colours, descriptions and screenshots.",
    comingSoon: true,
    notice: "A downloadable media kit is not available yet. Email us for our logo or company information.",
    features: [
      "Approved Claxified logo variations",
      "Brand colours, typography and usage guidelines",
      "Short and long company descriptions",
      "Approved product screenshots and platform imagery",
      "Media-ready company information and facts where verified",
      "Asset usage and attribution guidance",
    ],
    benefits: [
      "Maintain consistent brand presentation",
      "Help publishers and partners access approved assets",
      "Reduce incorrect or outdated logo usage",
      "Make it easier to prepare accurate company coverage",
      "Clarify permitted and restricted uses of brand materials",
    ],
    steps: [
      "Open the Media Kit section.",
      "Review the available brand assets and usage guidelines.",
      "Select the asset suitable for your intended use.",
      "Check any attribution, sizing or background requirements.",
      "Contact Claxified if you need an asset or permission not covered by the kit.",
    ],
    example: "A publication preparing an article about Claxified could download the approved logo and company description and follow the usage guidelines.",
    faqs: [
      {
        question: "Can I use the Claxified logo?",
        answer: "Please ask us first. Tell us where and how you want to use it.",
      },
      {
        question: "Can I change the logo?",
        answer: "No. Please do not change its colours, proportions or wording.",
      },
      {
        question: "What should I include in my request?",
        answer: "The format you need, where it will be used and your deadline.",
      },
    ],
    cta: { label: "Request Brand Assets", email: "hello@claxified.com", subject: "Brand assets request" },
  },
  "contact-us": {
    name: "Contact Us",
    heading: "Contact Claxified for Business Enquiries, Feedback and Assistance",
    summary: "Reach the Claxified team about general questions, business discussions, media requests and partnerships.",
    intro: "Choose the address that matches your question and give us enough detail to understand it. For a problem with your account or listing, please use Contact Support.",
    featuresTitle: "Contact details",
    stepsTitle: "What to do",
    features: [
      "General enquiries: hello@claxified.com",
      "Business and advertising: sales@claxified.com",
      "Phone: 9996668824",
      "Location: Bengaluru, Karnataka, India",
    ],
    benefits: [
      "Reach the appropriate company contact channel",
      "Send business or collaboration enquiries clearly",
      "Separate general enquiries from technical support cases",
      "Provide context for more efficient follow-up",
      "Make company communication easier to navigate",
    ],
    steps: [
      "Choose the right address for your question.",
      "Write a clear subject.",
      "Describe your request and add your contact details.",
      "Send your email and keep it for follow-up.",
    ],
    example: "A manufacturer interested in joining Claxified as a business partner can submit a commercial enquiry describing its product categories, locations and proposed collaboration.",
    faqs: [
      {
        question: "What can I contact Claxified about?",
        answer: "General questions, business discussions, partnerships, media requests and feedback.",
      },
      {
        question: "Where should I report a technical problem?",
        answer: "Use Report Bug or Contact Support in the Support section.",
      },
      {
        question: "What should I include in my enquiry?",
        answer: "Provide a clear subject, a short explanation of your request, relevant company or project context and accurate contact details.",
      },
      {
        question: "Can I contact Claxified for a business partnership?",
        answer: "Yes. Describe your organization and the collaboration you have in mind.",
      },
    ],
    cta: { label: "Send an Enquiry", email: "hello@claxified.com", subject: "General enquiry" },
  },
  "partners": {
    name: "Partners",
    heading: "Partner with Claxified to Create More Business and Customer Opportunities",
    summary: "Explore partnership opportunities with Claxified and learn how businesses, service providers and organizations may collaborate to support business discovery and customer engagement.",
    intro: "We are open to working with organizations that help businesses and customers find each other, such as business associations, service providers and technology companies.",
    featuresTitle: "Ways to work together",
    stepsTitle: "What to do",
    features: [
      "Business communities and industry associations",
      "Technology and integrations",
      "Marketing and promotions",
      "Services for small businesses",
    ],
    benefits: [
      "Explore opportunities to reach relevant business audiences",
      "Discuss ways to support business discovery and engagement",
      "Build collaborations around complementary services",
      "Create potential value for participating organizations and users",
      "Establish clear communication for partnership proposals",
    ],
    steps: [
      "Decide what you would like to achieve together.",
      "Prepare a short introduction to your organization.",
      "Email us your proposal.",
      "If it is a good fit, we will discuss the details and terms.",
    ],
    example: "A business association can approach Claxified to discuss a collaboration that helps its members create business profiles and present their offerings to a wider audience.",
    faqs: [
      {
        question: "Who can become a Claxified partner?",
        answer: "Potential partners may include business associations, service providers, technology companies and organizations with relevant collaboration proposals. Each opportunity is subject to review.",
      },
      {
        question: "What types of partnerships can I propose?",
        answer: "You can propose business community collaborations, technology integrations, marketing initiatives, service partnerships or other ideas that align with Claxified's platform and users.",
      },
      {
        question: "Does submitting a partnership enquiry make my organization an official partner?",
        answer: "No. An official partnership exists only after the proposal has been reviewed and the relationship has been approved and agreed by the relevant parties.",
      },
      {
        question: "What information should I include in a partnership proposal?",
        answer: "Include your organization profile, audience or customer base, proposed activities, expected benefits, responsibilities and relevant experience.",
      },
      {
        question: "Can partners receive special promotion or commercial terms?",
        answer: "Any promotional benefits, fees or commercial terms must be discussed and confirmed individually. They should not be assumed unless documented in an approved agreement.",
      },
    ],
    cta: { label: "Propose a Partnership", email: "hello@claxified.com", subject: "Partnership proposal" },
  },
  "investors": {
    name: "Investors",
    heading: "Claxified Investor Information and Enquiries for Potential Investors",
    summary: "Learn what Claxified does and how to contact us with an investor enquiry.",
    intro: "Claxified helps people discover local businesses and classified ads, and gives businesses a page to reach customers. Investors can contact us directly for a conversation.",
    featuresTitle: "What to include",
    stepsTitle: "What to do",
    features: [
      "Who you are and the organization you represent",
      "Your area of interest",
      "The information you would like",
      "Your contact details",
    ],
    benefits: [
      "Speak directly with the company",
      "Receive information from an official source",
      "Keep your enquiry confidential from other users",
    ],
    steps: [
      "Read about Claxified and the platform.",
      "Email us with a short introduction.",
      "We will reply if we can share the information you need.",
      "Take independent professional advice before any decision.",
    ],
    example: "An investor interested in the local business discovery market can email us with a short introduction and ask for information about the business model.",
    faqs: [
      {
        question: "Can I request financial information?",
        answer: "You can ask. What we share depends on what the company is able to disclose.",
      },
      {
        question: "Is Claxified offering shares to the public?",
        answer: "Nothing on this page is an offer to invest. Do not rely on messages that claim to sell Claxified shares, and check with us first.",
      },
      {
        question: "How can I make an enquiry?",
        answer: "Email hello@claxified.com with your background and your questions.",
      },
    ],
    cta: { label: "Make an Investor Enquiry", email: "hello@claxified.com", subject: "Investor enquiry" },
  },
};
