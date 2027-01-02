import { BusinessPage } from "./business-page.model";

/** Footer pages: Promote Your Business. */
export const PROMOTE_PAGES: Record<string, BusinessPage> = {
  "featured-listings": {
    name: "Featured Listings",
    heading: "Get More Visibility for Your Products and Services with Featured Listings",
    summary: "Featured Listings will let you place selected products, services, properties and other offerings in more prominent positions on Claxified, so that more potential customers see them.",
    comingSoon: true,
    notice: "Featured Listings cannot be bought on Claxified yet. Until they launch, offerings with clear photos, a price and a full description give customers the most to go on.",
    features: [
      "Higher visibility in business search results",
      "Featured placement across relevant categories",
      "Increased exposure for products and services",
      "Promotional badges to highlight featured offerings",
      "More opportunities to generate customer enquiries",
    ],
    benefits: [
      "Attract more potential customers",
      "Improve offering visibility",
      "Promote important products and services",
      "Increase customer engagement and enquiries",
    ],
    steps: [
      "Select the product or service you want to promote.",
      "Choose an available featured listing package.",
      "Complete the promotion process.",
      "Get additional visibility across Claxified.",
    ],
    example: "A furniture retailer could promote its latest furniture collection, while a property consultant can feature premium properties.",
    faqs: [
      {
        question: "What are Featured Listings on Claxified?",
        answer: "Featured Listings are a planned promotion that shows selected products, services, properties or other offerings in prominent positions on Claxified.",
      },
      {
        question: "Can I feature multiple products or services?",
        answer: "Package details, including how many offerings you can promote at once, will be published when Featured Listings launch.",
      },
      {
        question: "How do Featured Listings help my business?",
        answer: "Extra visibility can help more potential customers discover an offering. It does not guarantee enquiries or sales.",
      },
      {
        question: "How are Featured Listings different from Featured Business?",
        answer: "Featured Listings promote one offering. Featured Business promotes your whole business profile.",
      },
    ],
    cta: { label: "Manage Your Offerings", account: "/my-claxified/my-businesses" },
  },
  "banner-ads": {
    name: "Banner Ads",
    heading: "Advertise Your Business with Targeted Banner Ads on Claxified",
    summary: "Banner Ads will let businesses show an advertisement in selected places on Claxified, to build awareness of a brand, an offer or a new product range.",
    comingSoon: true,
    notice: "Banner ads cannot be booked online yet. If you want to advertise on Claxified, email our sales team.",
    features: [
      "Homepage banner placements",
      "Category-specific advertisements",
      "City and location-based targeting",
      "Promotional and seasonal campaigns",
      "Campaign visibility and performance tracking",
    ],
    benefits: [
      "Increase brand awareness",
      "Reach relevant customer audiences",
      "Promote special offers and new launches",
      "Improve website and business profile visits",
      "Generate potential customer enquiries",
    ],
    steps: [
      "Select your preferred banner advertising placement.",
      "Submit your banner creative and campaign details.",
      "Choose the advertising duration and targeting options.",
      "Launch your campaign after approval.",
    ],
    example: "An electronics manufacturer could advertise a new product range to customers browsing electronics-related business categories.",
    faqs: [
      {
        question: "What are Banner Ads on Claxified?",
        answer: "Banner Ads are planned advertisements shown in selected places on Claxified, to help businesses present their products, services and brands.",
      },
      {
        question: "Where can my banner advertisements appear?",
        answer: "The home page, business pages and category pages are the placements we have in mind. The final list will be published at launch.",
      },
      {
        question: "Can I target customers in a particular city?",
        answer: "City targeting is part of the plan. The options will be confirmed at launch.",
      },
      {
        question: "Can I advertise before Banner Ads launch?",
        answer: "Email sales@claxified.com with your business name, what you want to promote and your city, and our team will reply.",
      },
    ],
    cta: { label: "Ask About Advertising", email: "sales@claxified.com", subject: "Advertising on Claxified" },
  },
  "ai-marketing-tools": {
    name: "AI Marketing Tools",
    heading: "Grow Your Business Faster with AI-Powered Marketing Tools",
    summary: "AI Marketing Tools will help businesses draft titles, descriptions and other listing content from details they provide, with the business reviewing every draft before it is published.",
    comingSoon: true,
    notice: "AI marketing tools are not available to business accounts yet. For now, you write titles and descriptions yourself when you add an offering.",
    features: [
      "AI-generated product and service descriptions",
      "SEO-friendly titles and keywords",
      "AI-powered listing content suggestions",
      "Marketing content generation",
      "Improved product and service presentation",
      "Content optimization assistance",
    ],
    benefits: [
      "Save time creating business content",
      "Improve listing quality",
      "Create engaging product descriptions",
      "Improve search engine optimization",
      "Maintain professional business communication",
    ],
    steps: [
      "Select the AI marketing tool.",
      "Provide your product, service or business information.",
      "Generate AI-assisted content.",
      "Review, edit and publish the content.",
    ],
    example: "A manufacturer could generate product descriptions for multiple products without manually writing every description.",
    faqs: [
      {
        question: "What are AI Marketing Tools on Claxified?",
        answer: "They are planned tools that will help businesses draft and improve product descriptions, service information and other listing content.",
      },
      {
        question: "Will I be able to edit AI-generated content?",
        answer: "Yes. AI drafts should always be reviewed and corrected by the business before they are published.",
      },
      {
        question: "Will I need technical knowledge?",
        answer: "No. The tools are intended to work from simple inputs, such as a product name and its key features.",
      },
      {
        question: "How can I write a good description today?",
        answer: "Say what the offering is, who it is for, what is included, and any size, material, price or condition a customer would ask about.",
      },
    ],
    cta: { label: "Read the SEO & AI Guide", link: "/business/page/seo-ai-guide" },
  },
  "lead-management": {
    name: "Lead Management",
    heading: "Manage Customer Enquiries and Convert More Business Leads",
    summary: "See every enquiry and quote request your customers send in one place, with the details you need to follow up.",
    intro: "When a customer sends an enquiry or asks for a quote on your business page or one of your offerings, it appears under Enquiries & Leads in My Claxified.",
    features: [
      "All enquiries and quote requests for a business in one place",
      "The product, service or offering the customer asked about",
      "Customer name, mobile number and email, when provided",
      "Quantity, budget and required-by date on quote requests",
      "Search by name, phone number or message",
      "A filter for unread enquiries",
    ],
    benefits: [
      "Manage customer enquiries efficiently",
      "Avoid missing potential business",
      "Follow up with the right details to hand",
      "See which offerings customers ask about",
    ],
    steps: [
      "A customer finds your business or one of your offerings.",
      "They send an enquiry or request a quote.",
      "You open Enquiries & Leads in My Claxified and choose the business.",
      "You read the request and call or email the customer.",
    ],
    example: "A property consultant can manage enquiries from customers interested in different residential and commercial properties.",
    faqs: [
      {
        question: "What is Lead Management on Claxified?",
        answer: "It is the Enquiries & Leads area of My Claxified, where you can read the enquiries and quote requests customers send to your businesses.",
      },
      {
        question: "Can I manage enquiries for different products and services?",
        answer: "Yes. When a customer enquires from an offering, the enquiry shows which one it was.",
      },
      {
        question: "Can I track the status of customer leads?",
        answer: "Not yet. You can filter for unread enquiries, but you cannot move a lead through stages such as Contacted or Converted.",
      },
      {
        question: "Can I view all business enquiries in one place?",
        answer: "Yes. If you have more than one business, choose the business at the top of Enquiries & Leads to see its enquiries.",
      },
    ],
    cta: { label: "Manage Your Leads", account: "/my-claxified/enquiries" },
  },
  "promote-analytics": {
    name: "Analytics",
    heading: "Understand Your Business Performance with Powerful Analytics",
    summary: "Monitor your business profile performance, customer engagement, listing visibility and enquiries to understand how customers interact with your business on Claxified.",
    intro: "Promotion works best when you can see its effect. Analytics in My Claxified shows which offerings attract attention and which ones lead customers to contact you.",
    features: [
      "Business profile views and search appearances",
      "Views of each product, service and other offering",
      "Calls, WhatsApp clicks and enquiries",
      "Saves, wishlists and shares",
      "Daily, weekly, monthly and custom periods",
      "Comparison with the previous period",
    ],
    benefits: [
      "Understand customer behaviour",
      "Identify popular offerings",
      "Monitor business visibility",
      "Evaluate enquiry performance",
      "Make better marketing decisions",
    ],
    steps: [
      "Open Analytics in My Claxified.",
      "Choose the business you want to review.",
      "Pick a daily, weekly, monthly or custom period.",
      "Compare the activity of your business page and your offerings.",
      "Use what you learn to improve your listings.",
    ],
    example: "A retailer can identify which products receive more views and enquiries and prioritize their promotion.",
    faqs: [
      {
        question: "What is Business Analytics on Claxified?",
        answer: "Analytics shows how customers find and interact with your business page and offerings on Claxified.",
      },
      {
        question: "Can I see how many people viewed my business profile?",
        answer: "Yes. Profile views are shown for the period you choose, along with how often your business appeared in search.",
      },
      {
        question: "Can I track product and service performance separately?",
        answer: "Yes. The Offerings tab shows views, calls, WhatsApp clicks and enquiries for each offering.",
      },
      {
        question: "How can analytics help grow my business?",
        answer: "It shows which offerings attract attention and which ones lead to enquiries, so you can decide what to improve or promote.",
      },
    ],
    cta: { label: "View Business Analytics", account: "/my-claxified/analytics" },
  },
  "featured-business": {
    name: "Featured Business",
    heading: "Make Your Business Stand Out with Featured Business Promotion",
    summary: "Featured Business will let you promote your whole business profile in selected sections of Claxified, to build awareness and bring more visitors to your profile.",
    comingSoon: true,
    notice: "Featured Business promotion cannot be bought yet. A complete profile with photos, working hours and offerings is the best way to stand out today.",
    features: [
      "Featured business placement",
      "Increased business profile visibility",
      "Highlighted business cards",
      "Greater exposure in relevant categories",
      "More opportunities for customer engagement",
    ],
    benefits: [
      "Improve brand visibility",
      "Attract potential customers",
      "Highlight your business among competitors",
      "Increase business profile visits",
      "Generate more customer enquiries",
    ],
    steps: [
      "Select the Featured Business promotion.",
      "Choose an available promotional package.",
      "Submit your business for promotion.",
      "Get featured in eligible discovery sections.",
    ],
    example: "A manufacturing company could promote its business profile to increase awareness among distributors, wholesalers and potential buyers.",
    faqs: [
      {
        question: "What is Featured Business promotion?",
        answer: "It is a planned promotion that will highlight an entire business profile in selected sections of Claxified.",
      },
      {
        question: "How is Featured Business different from Featured Listings?",
        answer: "Featured Business promotes the overall business profile, while Featured Listings promote individual products, services or other offerings.",
      },
      {
        question: "Who will be able to apply?",
        answer: "The requirements and packages will be published when the promotion launches.",
      },
      {
        question: "Will Featured Business guarantee more enquiries?",
        answer: "No. Featured placement can improve visibility, but enquiries depend on customer interest, your business information, competition and the quality of your offerings.",
      },
    ],
    cta: { label: "Complete Your Profile", account: "/my-claxified/my-businesses" },
  },
  "premium-membership": {
    name: "Premium Membership",
    heading: "Unlock Premium Business Features and Accelerate Your Business Growth",
    summary: "Move to a paid Claxified plan for more offerings, a larger photo gallery, advanced analytics and lead management, and a business mini website.",
    intro: "Every business starts on the Free Plan. The Growth and Premium plans raise the limits on offerings and gallery photos and include the business mini website and Google Rating.",
    notice: "Online payment is not available yet. To upgrade, choose a plan and contact our team.",
    features: [
      "Business profile on every plan",
      "Higher limits for offerings and gallery photos",
      "Business mini website included",
      "Google Rating included",
      "Advanced analytics and lead management",
      "Priority support on the Premium Plan",
    ],
    benefits: [
      "Improve your business presence",
      "Showcase more products and services",
      "Keep your mini website and Google Rating after the free month",
      "Understand your customers better",
    ],
    steps: [
      "Compare the plans and their limits.",
      "Choose the plan that suits your business.",
      "Contact our team to upgrade.",
      "Start using the features included in your plan.",
    ],
    example: "A growing distributor can upgrade to manage more offerings, showcase its business and access additional customer engagement tools.",
    faqs: [
      {
        question: "What is Claxified Premium Membership?",
        answer: "It is a paid Claxified plan with higher limits and more features than the Free Plan.",
      },
      {
        question: "What is the difference between Free, Growth and Premium plans?",
        answer: "The plans differ in the number of offerings and gallery photos, the level of analytics and lead management, and whether the mini website and Google Rating are included or free for one month.",
      },
      {
        question: "Can I upgrade my membership later?",
        answer: "Yes. You can start on the Free Plan and contact us when you want to upgrade.",
      },
      {
        question: "Does Premium Membership guarantee more customers?",
        answer: "No. Premium Membership provides additional tools and opportunities to improve visibility and customer engagement, but business results depend on several factors.",
      },
      {
        question: "Can I manage my membership from my dashboard?",
        answer: "Packages & Billing in My Claxified shows your current plan and lets you compare the others.",
      },
    ],
    cta: { label: "Compare Plans", link: "/business/page/pricing-plans" },
  },
  "boost-listing": {
    name: "Boost Listing",
    heading: "Boost Your Business Listings and Reach More Potential Customers",
    summary: "Boost Listing will give a single offering extra visibility for a limited time, for example when you launch a new product or service.",
    comingSoon: true,
    notice: "Listings cannot be boosted yet. For now, keep your most important offerings complete and up to date.",
    features: [
      "Priority listing visibility",
      "Category-based promotion",
      "Additional product and service exposure",
      "Increased offering visits",
      "More opportunities for customer enquiries",
    ],
    benefits: [
      "Highlight important offerings",
      "Promote newly launched products",
      "Improve offering discovery",
      "Attract relevant customers",
      "Increase product and service enquiries",
    ],
    steps: [
      "Select the offering you want to boost.",
      "Choose an available boosting package.",
      "Complete the promotion process.",
      "Get additional visibility for your offering.",
    ],
    example: "A mobile phone retailer could boost a newly launched smartphone listing to attract more potential buyers.",
    faqs: [
      {
        question: "What is Boost Listing on Claxified?",
        answer: "It is a planned promotion that will give extra visibility to a product, service, property or other offering you select.",
      },
      {
        question: "How will it differ from Featured Business?",
        answer: "Boost Listing will promote one offering. Featured Business will promote the overall business profile.",
      },
      {
        question: "How long will a boost last, and what will it cost?",
        answer: "Durations and prices will be published when the feature launches.",
      },
    ],
    cta: { label: "Manage Your Offerings", account: "/my-claxified/my-businesses" },
  },
  "seo-services": {
    name: "SEO Services",
    heading: "Improve Your Business Visibility with SEO Services on Claxified",
    summary: "SEO Services will help businesses improve the titles, descriptions and content of their profile and offering pages, so that search engines can understand and discover them more easily.",
    comingSoon: true,
    notice: "There is no separate SEO service to buy yet. You can already improve how your pages appear in search by following our SEO & AI Guide.",
    features: [
      "SEO-friendly business profile pages",
      "Search-engine-optimized product and service pages",
      "SEO titles and meta descriptions",
      "Category and location-based landing pages",
      "Keyword optimization",
      "Search visibility improvement",
    ],
    benefits: [
      "Improve online discoverability",
      "Reach customers searching for relevant businesses",
      "Present products and services professionally",
      "Strengthen business visibility in search engines",
      "Attract potential organic traffic",
    ],
    steps: [
      "Review your business profile and offerings.",
      "Identify relevant keywords and search opportunities.",
      "Optimize business and offering content.",
      "Improve page structure and search engine accessibility.",
      "Monitor organic search performance.",
    ],
    example: "A furniture manufacturer could optimize its business profile and product pages to improve discoverability for searches related to furniture manufacturing and supply.",
    faqs: [
      {
        question: "What are SEO Services on Claxified?",
        answer: "They are planned services that will help businesses improve their content and pages so that they are easier to find through search engines.",
      },
      {
        question: "Can SEO help my business appear on Google?",
        answer: "SEO improvements can help search engines understand and discover your pages, but indexing and ranking are controlled by search engines and cannot be guaranteed.",
      },
      {
        question: "Do product and service pages support SEO?",
        answer: "Each business and offering has its own public page. Clear titles, useful descriptions and accurate details help search engines understand it.",
      },
      {
        question: "How long does SEO take to show results?",
        answer: "SEO results vary depending on competition, website quality, content, backlinks, indexing and search engine evaluation. Improvements can take weeks or months.",
      },
      {
        question: "Does Claxified guarantee first-page Google rankings?",
        answer: "No. Search engine rankings cannot be guaranteed. SEO focuses on improving technical quality, content relevance and organic discoverability.",
      },
    ],
    cta: { label: "Read the SEO & AI Guide", link: "/business/page/seo-ai-guide" },
  },
  "sms-whatsapp-campaigns": {
    name: "SMS & WhatsApp Campaigns",
    heading: "Connect with Customers Through SMS and WhatsApp Marketing Campaigns",
    summary: "SMS & WhatsApp Campaigns will let businesses send offers, product news and updates to customers who have agreed to receive them.",
    comingSoon: true,
    notice: "Campaigns cannot be sent from Claxified yet. Customers can already contact you by phone, WhatsApp or enquiry from your business page.",
    features: [
      "Promotional SMS campaigns",
      "WhatsApp business campaigns",
      "New product announcements",
      "Special offers and promotional messages",
      "Campaign performance tracking",
      "Customer engagement management",
    ],
    benefits: [
      "Communicate directly with customers",
      "Promote new products and services",
      "Share business offers and updates",
      "Improve customer engagement",
      "Encourage repeat business",
      "Support promotional campaigns",
    ],
    steps: [
      "Select your campaign type.",
      "Prepare your promotional message.",
      "Choose eligible customers who have provided the required consent.",
      "Schedule or launch your campaign.",
      "Review campaign performance.",
    ],
    example: "A retail store could share festive offers and new product announcements with customers who have opted in to receive promotional messages.",
    faqs: [
      {
        question: "What are SMS and WhatsApp Campaigns on Claxified?",
        answer: "They are planned tools for sending offers, product updates and announcements to customers who have opted in.",
      },
      {
        question: "Do I need customer permission before sending promotional messages?",
        answer: "Yes. You must follow the rules on consent, privacy, messaging and opt-out whenever you send promotional messages.",
      },
      {
        question: "Can customers message me on WhatsApp today?",
        answer: "Yes. Add a WhatsApp number to your business profile, and customers can contact you from your page.",
      },
      {
        question: "What will campaigns cost?",
        answer: "Prices and message limits will be published when campaigns launch.",
      },
    ],
    cta: { label: "Update Your Contact Details", account: "/my-claxified/my-businesses" },
  },
};
