import { BusinessPage } from "./business-page.model";
import { planSummary } from "./plan-summary";
import { SUBSCRIPTION_PLANS } from "src/app/modules/my-claxified/model/subscription-plans";

/** Footer pages: Business. */
export const BUSINESS_PAGES: Record<string, BusinessPage> = {
  "register-business": {
    name: "Register Business",
    heading: "Register Your Business on Claxified and Reach More Customers",
    summary: "Create your business presence on Claxified to showcase your company, products and services, build customer trust and make it easier for people to discover and contact your business.",
    intro: "Claxified helps local businesses, manufacturers, suppliers, wholesalers, retailers and service providers create an online business profile. Add your business information, location, contact details, images and offerings so customers can understand what you provide and connect with you.",
    features: [
      "Registration with your mobile number and an OTP",
      "Business name suggestions from Google",
      "Category, sub category and location",
      "Logo, cover image and photo gallery",
      "Products, services and other offerings",
      "Free to start",
    ],
    benefits: [
      "Improve your business discoverability",
      "Showcase products and services in one place",
      "Build credibility with complete business information",
      "Make it easier for customers to call or contact you",
      "Create a foundation for business promotion and lead generation",
    ],
    steps: [
      "Enter your business name, and pick it from the Google suggestions if it appears.",
      "Add the owner name and your mobile number.",
      "Choose your category, sub category and location.",
      "Confirm your mobile number with the OTP we send you.",
      "Complete your profile and add your offerings.",
    ],
    example: "A manufacturer can register its company, add factory and contact information, showcase product ranges and help potential distributors discover the business.",
    faqs: [
      {
        question: "Who can register a business on Claxified?",
        answer: "Local businesses, manufacturers, suppliers, wholesalers, distributors, retailers and service providers can register, as long as they follow the Seller Policy.",
      },
      {
        question: "What information is required to register?",
        answer: "Your business name, the owner name, a mobile number, a category and sub category, and your pincode and location.",
      },
      {
        question: "Can I add products and services after registration?",
        answer: "Yes. You can add products, services and other offerings such as properties, events or courses. The types you see depend on your business category.",
      },
      {
        question: "Do I need to submit documents?",
        answer: "No. You confirm your mobile number with an OTP.",
      },
      {
        question: "Can I edit my business details later?",
        answer: "Yes. Open My Businesses in My Claxified and choose the business to edit its details.",
      },
      {
        question: "My business is already listed. What should I do?",
        answer: "Open its page and select Claim This Business, then confirm your mobile number with an OTP.",
      },
    ],
    cta: { label: "Register Your Business", register: true },
  },
  "your-businesses": {
    name: "Your Businesses",
    heading: "Manage All Your Registered Businesses in One Place",
    summary: "View and manage the businesses associated with your Claxified account, switch between business profiles and keep your business information and offerings organized.",
    intro: "My Businesses in My Claxified lists every business linked to your account, so you can open and manage each one without searching for its public page.",
    features: [
      "All businesses linked to your account",
      "Status of each business",
      "Products, profile views and enquiries at a glance",
      "Search, sort and filter your businesses",
      "Edit details, photos and offerings",
      "Add another business",
    ],
    benefits: [
      "Manage multiple business profiles conveniently",
      "Keep business activities organized",
      "Access the correct business before editing or publishing",
      "Reduce confusion between business accounts",
      "Save time when managing different locations or brands",
    ],
    steps: [
      "Log in to your Claxified account.",
      "Open My Businesses from the My Claxified menu.",
      "Choose the business you want to manage.",
      "Update its profile, photos or offerings.",
    ],
    example: "A business owner managing a retail shop and a wholesale company can access both profiles from the same account.",
    faqs: [
      {
        question: "What can I do in Your Businesses?",
        answer: "You can see the businesses linked to your account, check their status and open each one to manage it.",
      },
      {
        question: "Can I manage more than one business?",
        answer: "Yes. You can add more than one business to the same account.",
      },
      {
        question: "Can I switch between businesses?",
        answer: "Yes. Select the required business from the available business list to access its profile and management options.",
      },
      {
        question: "Why can't I see a business in my list?",
        answer: "Check that you are logged in with the mobile number you used to register or claim the business. If it is still missing, contact support.",
      },
      {
        question: "Can I remove a business from my account?",
        answer: "Yes. Edit the business and choose Delete Business. This permanently removes the business with its details, photos and reviews.",
      },
    ],
    cta: { label: "View Your Businesses", account: "/my-claxified/my-businesses" },
  },
  "business-dashboard": {
    name: "Business Dashboard",
    heading: "Manage Your Business from One Dashboard",
    summary: "Open My Claxified to see your listings and businesses at a glance, and reach your enquiries, analytics and plan from one menu.",
    intro: "My Claxified is your private area. Its dashboard summarises your listings and businesses, and the menu takes you to everything you need to manage them.",
    features: [
      "Totals for your listings and businesses",
      "Active listings and listings awaiting approval",
      "Your most recent listings",
      "Shortcuts to My Businesses and Enquiries & Leads",
      "Analytics for each business",
      "Your plan and account settings",
    ],
    benefits: [
      "See key information at a glance",
      "Reach frequently used tools quickly",
      "Keep track of customer enquiries",
      "Make decisions based on real activity",
    ],
    steps: [
      "Log in to your Claxified account.",
      "Open Dashboard from the My Claxified menu.",
      "Review your listings and businesses.",
      "Choose a section from the menu to see more.",
    ],
    example: "A service provider can check the dashboard, open Enquiries & Leads to read new requests and then update an offering from My Businesses.",
    faqs: [
      {
        question: "What is the Claxified Business Dashboard?",
        answer: "It is the first page of My Claxified, the private area where you manage your listings, businesses, enquiries and plan.",
      },
      {
        question: "What information can I see on the dashboard?",
        answer: "It shows how many listings and businesses you have, which listings are active or awaiting approval, and your most recent listings.",
      },
      {
        question: "Can I manage my products and services from the dashboard?",
        answer: "Yes. Go to My Businesses, open the business and manage its offerings there.",
      },
      {
        question: "Where can I see views and enquiries?",
        answer: "Open Analytics for views and customer activity, and Enquiries & Leads for the messages customers have sent.",
      },
    ],
    cta: { label: "Open Dashboard", account: "/my-claxified/dashboard" },
  },
  "business-profile": {
    name: "Business Profile",
    heading: "Build a Professional Business Profile Customers Can Trust",
    summary: "Present your business with a full description, photos, contact details, working hours and a showcase of your products and services.",
    intro: "Your Claxified Business Profile is the main place where customers learn about your business. A complete and accurate profile helps visitors understand what you offer, where you operate and how they can contact you.",
    features: [
      "Business name, description and category",
      "Logo, cover image and photo gallery",
      "Address, location and working hours",
      "Phone, email and WhatsApp contact options",
      "Products, services and other offerings",
      "Website and social media links",
    ],
    benefits: [
      "Create a professional online presence",
      "Help customers understand your business",
      "Build confidence through accurate information",
      "Showcase products and services",
      "Make customer contact easier",
    ],
    steps: [
      "Open My Businesses and choose your business.",
      "Add or update your business information.",
      "Upload your logo, cover image and gallery photos.",
      "Check your location, working hours and contact details.",
      "Save your changes and view your public page.",
    ],
    example: "A restaurant can display its cuisine, menu-related offerings, location, operating hours, photos and contact options on its business profile.",
    faqs: [
      {
        question: "What should I include in my Business Profile?",
        answer: "Include an accurate name, category, description, address, contact details, working hours, photos and your main offerings.",
      },
      {
        question: "Can I update my business profile after publishing?",
        answer: "Yes. You can edit your profile at any time from My Businesses.",
      },
      {
        question: "Can I add multiple business photos?",
        answer: "Yes. The number of gallery photos depends on your plan.",
      },
      {
        question: "Can customers contact me from my profile?",
        answer: "Yes. Customers can call, use WhatsApp, send an enquiry or request a quote, depending on the contact details you have added.",
      },
      {
        question: "How can I make my profile more trustworthy?",
        answer: "Keep your information accurate and current, add genuine photos and reply to customer enquiries promptly.",
      },
    ],
    cta: { label: "Manage Business Profile", account: "/my-claxified/my-businesses" },
  },
  "business-reviews": {
    name: "Business Reviews",
    heading: "Build Customer Confidence with Business Reviews and Ratings",
    summary: "See what customers say about your business, understand your rating and encourage honest feedback on Claxified.",
    intro: "Reviews help people learn from the experience of others before choosing a business. They appear with your rating on your public business page.",
    features: [
      "Star ratings and comments from Claxified users",
      "Your average rating on your business page",
      "Your Google rating, if your business is linked to Google",
      "Review views in your analytics",
    ],
    benefits: [
      "Understand customer expectations",
      "Build trust with prospective customers",
      "Identify service improvement opportunities",
      "Monitor business reputation",
      "Showcase genuine customer feedback",
    ],
    steps: [
      "Open My Businesses and choose your business.",
      "Go to the Reviews section of its page.",
      "Read the ratings and comments.",
      "Use recurring feedback to improve your service.",
    ],
    example: "A home-improvement service provider can review customer comments to identify opportunities to improve response times and service quality.",
    faqs: [
      {
        question: "Where do Business Reviews come from?",
        answer: "Reviews on your Claxified page are written by logged-in Claxified users. A Google rating comes from Google and is shown separately.",
      },
      {
        question: "Can I edit or remove a customer review?",
        answer: "No. Genuine customer feedback stays as it is. If a review breaks our Community Guidelines, contact support and explain why.",
      },
      {
        question: "Can I respond to customer reviews?",
        answer: "Public replies to reviews are not available yet. If you recognise the customer, contact them directly to resolve the problem.",
      },
      {
        question: "Does a higher rating guarantee more customers?",
        answer: "No. Ratings can influence customer confidence, but customer decisions also depend on relevance, price, service quality, location and other factors.",
      },
      {
        question: "How can I encourage more reviews?",
        answer: "Ask customers to share honest feedback. Do not offer rewards for reviews or press anyone to leave a positive rating.",
      },
    ],
    cta: { label: "View Your Businesses", account: "/my-claxified/my-businesses" },
  },
  "business-leads": {
    name: "Business Leads",
    heading: "Track and Manage Customer Leads for Your Business",
    summary: "Follow up with customers who are interested in your products and services, using the enquiries and quote requests they send on Claxified.",
    intro: "A lead is a customer who has shown interest in your business. Replying quickly, with a clear answer to what they asked, gives you the best chance of winning the work.",
    features: [
      "Enquiries about your business",
      "Enquiries about a specific offering",
      "Quote requests with quantity, budget and timing",
      "Customer contact details to reply directly",
      "Search across your enquiries",
      "Lead counts in your analytics",
    ],
    benefits: [
      "Keep customer enquiries organized",
      "Respond to potential customers faster",
      "Reduce the chance of overlooking enquiries",
      "Prioritize active sales opportunities",
      "Understand which offerings attract interest",
    ],
    steps: [
      "Open Enquiries & Leads and choose the business.",
      "Read new enquiries and quote requests first.",
      "Check which offering the customer asked about.",
      "Call or email the customer with a clear answer.",
      "Update your listing if customers keep asking the same question.",
    ],
    example: "A real estate consultant can organize enquiries for different properties and follow up with customers based on their requirements.",
    faqs: [
      {
        question: "What is a business lead on Claxified?",
        answer: "It is an enquiry or quote request a customer sends from your business page or one of your offerings.",
      },
      {
        question: "Can I see which product or service generated an enquiry?",
        answer: "Yes, when the customer enquires from an offering page.",
      },
      {
        question: "Can multiple team members manage business leads?",
        answer: "Not yet. Enquiries can be seen only by the account that manages the business.",
      },
      {
        question: "Can I update lead status?",
        answer: "Not yet. You can filter for unread enquiries, but stages such as Contacted or Converted are not available.",
      },
      {
        question: "Are all phone calls automatically recorded as leads?",
        answer: "No. A call made from your page is counted in your analytics, but it does not create an enquiry with the customer’s details.",
      },
    ],
    cta: { label: "Manage Business Leads", account: "/my-claxified/enquiries" },
  },
  "business-settings": {
    name: "Business Settings",
    heading: "Manage Your Claxified Account Settings",
    summary: "Keep your account details up to date, including your name, contact details, photo and WhatsApp number.",
    intro: "Settings in My Claxified holds the details of your own account. Your public business details, such as the address and working hours, are edited from My Businesses.",
    features: [
      "Your name and profile photo",
      "Email address and mobile number",
      "WhatsApp number",
      "A short introduction about you",
    ],
    benefits: [
      "Keep your contact details current",
      "Help customers reach the right person",
      "Manage your account in one place",
    ],
    steps: [
      "Open Settings from the My Claxified menu.",
      "Select Edit Profile.",
      "Update your details.",
      "Save your changes.",
    ],
    example: "A business owner who starts using a new WhatsApp number for work can add it to their account in Settings, and then update the number on the business profile.",
    faqs: [
      {
        question: "Who can change these settings?",
        answer: "Only the person logged in to the account.",
      },
      {
        question: "Can I change my business contact information here?",
        answer: "Settings changes your account details. To change the contact details customers see, edit your business from My Businesses.",
      },
      {
        question: "Can I control business notifications?",
        answer: "Notification preferences are not available yet.",
      },
      {
        question: "Will changing my settings affect my public business page?",
        answer: "Your business page shows the details saved on the business itself. Edit the business to change them.",
      },
    ],
    cta: { label: "Open Settings", account: "/my-claxified/settings" },
  },
  "team-members": {
    name: "Team Members",
    heading: "Manage Your Business Team and Assign Account Access",
    summary: "Team Members will let a business owner give trusted people access to selected parts of the business, without sharing the owner’s own login.",
    comingSoon: true,
    notice: "Team access is not available yet. For now, each business is managed from the account that registered or claimed it.",
    features: [
      "Add or invite team members",
      "Assign available roles and permissions",
      "Manage team member access",
      "Review team member status",
      "Support shared business administration",
      "Control access to permitted business areas",
    ],
    benefits: [
      "Share business management responsibilities",
      "Improve team coordination",
      "Allow staff to handle assigned tasks",
      "Keep access aligned with job responsibilities",
      "Reduce reliance on a single account user",
    ],
    steps: [
      "Open the Team Members section.",
      "Invite a person using the process.",
      "Select an available role or permission set.",
      "Send the invitation and wait for acceptance if required.",
      "Review and update access when responsibilities change.",
    ],
    example: "A retail business owner could allow a store manager to manage offerings and customer enquiries without sharing the owner's main account credentials.",
    faqs: [
      {
        question: "Who will be able to add team members?",
        answer: "The business owner, and anyone the owner allows to manage the team.",
      },
      {
        question: "Will team members have different permissions?",
        answer: "That is the plan, so that each person can reach only the areas they need.",
      },
      {
        question: "Should team members share the business owner's password?",
        answer: "No. Never share your login or an OTP. Anyone with them can control your account.",
      },
      {
        question: "How can my staff help with enquiries today?",
        answer: "Share the details of an enquiry with the person who will handle it. Only the owner’s account can open Enquiries & Leads.",
      },
    ],
    cta: { label: "View Your Businesses", account: "/my-claxified/my-businesses" },
  },
  "subscription": {
    name: "Subscription",
    heading: "Manage Your Claxified Business Plan",
    summary: "Check your current plan, see what it includes and compare it with the Growth and Premium plans.",
    intro: "Packages & Billing in My Claxified shows the plan your account is on, its limits and the plans you can move to.",
    notice: "Online payment is not available yet. Contact our team to change your plan.",
    features: [
      "Your current plan",
      "What each plan includes",
      "Limits for offerings and gallery photos",
      "Side-by-side plan comparison",
    ],
    benefits: [
      "Understand the features available to you",
      "Choose a plan that matches your needs",
      "Plan ahead for growth",
      "Avoid confusion about limits",
    ],
    steps: [
      "Open Packages & Billing from the My Claxified menu.",
      "Review your current plan.",
      "Compare it with the other plans.",
      "Contact our team to change your plan.",
    ],
    example: "A growing manufacturer can review its current plan and move to a membership that supports higher offering limits or additional business tools.",
    faqs: [
      {
        question: "Where can I see my current business plan?",
        answer: "Open Packages & Billing in My Claxified.",
      },
      {
        question: "Can I upgrade my subscription?",
        answer: "Yes. Choose a plan and contact our team, as online payment is not available yet.",
      },
      {
        question: "What does the Free Plan include?",
        answer: "A business profile, basic analytics and lead management, and a limited number of offerings and gallery photos. The mini website and Google Rating are free for one month.",
      },
      {
        question: "Can I cancel my subscription?",
        answer: "Contact our team, and we will explain the effect on your account.",
      },
      {
        question: "Will changing my plan affect existing business listings?",
        answer: "Each plan has its own limits for offerings and photos. Compare them before you change your plan.",
      },
    ],
    cta: { label: "View Your Plan", account: "/my-claxified/billing" },
  },
  "billing-invoices": {
    name: "Billing & Invoices",
    heading: "View Your Claxified Business Payments, Billing History and Invoices",
    summary: "Once online payments are available, Packages & Billing will keep a record of your payments and the invoices for your plan.",
    comingSoon: true,
    notice: "Online payments are not available yet, so there are no charges, payment records or invoices to show.",
    features: [
      "View available billing history",
      "Review payment and transaction status",
      "Access invoice details",
      "Download available invoices or receipts",
      "Review subscription-related charges",
      "Find billing information for support requests",
    ],
    benefits: [
      "Keep payment records organized",
      "Access invoices when needed",
      "Review past transactions",
      "Understand subscription charges",
      "Simplify business expense documentation",
    ],
    steps: [
      "Open Billing & Invoices.",
      "Select the relevant transaction or billing period.",
      "Review the payment details and status.",
      "Open or download the available invoice.",
      "Contact support if a billing detail needs clarification.",
    ],
    example: "A business administrator could download a membership invoice for internal accounting and expense records.",
    faqs: [
      {
        question: "Where will I find my invoices?",
        answer: "Under Invoices in Packages & Billing, once online payments are available.",
      },
      {
        question: "Is there a charge for the Free Plan?",
        answer: "No.",
      },
      {
        question: "Someone asked me to pay for a Claxified plan. What should I do?",
        answer: "Do not pay until you have checked with us. Email hello@claxified.com or call the number in the footer of this page.",
      },
      {
        question: "Who can answer a billing question?",
        answer: "Email hello@claxified.com with your business name and your question. Never send card details, PINs or OTPs.",
      },
    ],
    cta: { label: "Open Packages & Billing", account: "/my-claxified/billing" },
  },
  "pricing-plans": {
    name: "Pricing Plans",
    heading: "Choose the Right Claxified Business Plan for Your Growth",
    summary: "Compare the Free, Growth and Premium plans and choose the limits and features that suit your business.",
    intro: "You can create a business profile for free. Paid plans are for businesses that need more offerings, more photos and more advanced tools.",
    notice: "Online payment is not available yet. To upgrade, choose a plan and contact our team.",
    featuresTitle: "Plans",
    features: SUBSCRIPTION_PLANS.map(planSummary),
    benefits: [
      "Start free and upgrade when you need to",
      "Understand the limits before you choose",
      "Pay only for what your business needs",
      "Keep your profile on every plan",
    ],
    steps: [
      "Compare the plans and their limits.",
      "Choose the plan that matches your business.",
      "Contact our team to upgrade.",
    ],
    example: "A small retailer may begin with a basic plan, while a growing distributor may choose a higher plan to manage more offerings and use additional business tools.",
    faqs: [
      {
        question: "What business plans does Claxified offer?",
        answer: "Free, Growth and Premium. The prices and main limits are shown on this page.",
      },
      {
        question: "How do I choose the right plan?",
        answer: "Start with the number of offerings and photos you need, then compare analytics, lead management, the mini website and Google Rating.",
      },
      {
        question: "Can I change my plan later?",
        answer: "Yes. Contact our team when you want to change it.",
      },
      {
        question: "Are all features included in every plan?",
        answer: "No. Limits and some features differ. The full comparison is in Packages & Billing.",
      },
      {
        question: "Do the prices include tax?",
        answer: "Please ask our team to confirm the total, including any tax, before you upgrade.",
      },
    ],
    cta: { label: "See Full Comparison", account: "/my-claxified/billing" },
  },
  "notifications": {
    name: "Notifications",
    heading: "Stay Updated with Important Claxified Business Notifications",
    summary: "Notifications will bring important updates about your enquiries, offerings, business profile and plan together in one place.",
    comingSoon: true,
    notice: "There is no notification area yet. Check Enquiries & Leads regularly so that you do not miss a customer.",
    features: [
      "Business profile and verification updates",
      "New enquiry and lead alerts",
      "Offering status and moderation updates",
      "Membership and billing notifications",
      "Team and account activity alerts",
      "Read and unread notification organization",
    ],
    benefits: [
      "Stay informed about business activity",
      "Respond to customer enquiries promptly",
      "Notice important profile or offering updates",
      "Keep track of membership-related messages",
      "Reduce the chance of missing important alerts",
    ],
    steps: [
      "Open the Notifications section.",
      "Review new and unread notifications.",
      "Select a notification to view its details.",
      "Complete any required action.",
      "Mark notifications as read.",
    ],
    example: "A service provider could receive an alert about a new customer enquiry and follow up without regularly checking every business section.",
    faqs: [
      {
        question: "What will I be notified about?",
        answer: "Customer enquiries, changes to your offerings and updates to your profile or plan are the main topics we are planning.",
      },
      {
        question: "How do I know about a new enquiry today?",
        answer: "Open Enquiries & Leads in My Claxified. Each enquiry shows when it was received.",
      },
      {
        question: "Will notifications be sent by email or SMS?",
        answer: "The channels will be confirmed when notifications launch.",
      },
    ],
    cta: { label: "Check Your Enquiries", account: "/my-claxified/enquiries" },
  },
};
