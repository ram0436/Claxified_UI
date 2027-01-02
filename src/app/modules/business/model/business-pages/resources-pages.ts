import { BusinessPage } from "./business-page.model";

/** Footer pages: Business Resources. */
export const RESOURCES_PAGES: Record<string, BusinessPage> = {
  "marketing-tips": {
    name: "Marketing Tips",
    heading: "Practical Marketing Tips to Help Your Business Reach More Customers",
    summary: "Discover practical marketing ideas to improve your business visibility, attract relevant customers and promote your products and services through digital and local marketing channels.",
    intro: "Good marketing starts with clear information and consistent effort. These tips cover the steps that usually make the biggest difference for a small or growing business.",
    featuresTitle: "Tips to try",
    stepsTitle: "What to do",
    features: [
      "Complete your profile: add a logo, cover photo, working hours and contact details",
      "Use real photos of your products, your work and your premises",
      "Write descriptions that answer the questions customers ask most",
      "Mention the areas you serve, so local customers know you can help",
      "Share your Claxified page on social media, invoices and visiting cards",
      "Reply to enquiries quickly and follow up once if you hear nothing",
    ],
    benefits: [
      "Promote your business more consistently",
      "Reach audiences relevant to your products or services",
      "Improve the quality of business listings",
      "Build customer relationships and repeat engagement",
      "Make better use of available marketing channels",
    ],
    steps: [
      "Decide who your customers are and what they need.",
      "Prepare a clear message about what you offer.",
      "Keep your Claxified profile and offerings complete.",
      "Choose one or two channels you can keep up with.",
      "Review the results each month and adjust.",
    ],
    example: "A local furniture retailer can publish clear product photos, update its business profile, promote seasonal collections and follow up promptly with interested customers.",
    faqs: [
      {
        question: "What marketing activities should a small business start with?",
        answer: "Start with a complete business profile, clear product or service information, quality photos, consistent customer communication and a simple plan for reaching relevant local audiences.",
      },
      {
        question: "How can I promote my business on Claxified?",
        answer: "Keep your profile up to date, add your main offerings with photos and prices, and make it easy for customers to call, message or send an enquiry.",
      },
      {
        question: "How often should I update my business listings?",
        answer: "Review listings whenever prices, availability, services, contact details or other important information changes. Periodic reviews also help keep content accurate.",
      },
      {
        question: "How can I know whether my marketing is working?",
        answer: "Look at profile views, offering views and enquiries in Analytics, and compare one period with the previous one. Put more effort into what brings relevant customers.",
      },
      {
        question: "Are paid promotions necessary for every business?",
        answer: "No. Start with accurate information and useful content. Paid promotion can add exposure later if it fits your goals and budget.",
      },
    ],
    cta: { label: "Update Your Business Profile", account: "/my-claxified/my-businesses" },
  },
  "seo-ai-guide": {
    name: "SEO & AI Guide",
    heading: "Learn SEO and AI Strategies to Improve Your Business Online Visibility",
    summary: "Understand search engine optimization and practical AI applications that can help improve business content, product descriptions, service pages and online discoverability.",
    intro: "Search engines help customers discover businesses, products and services when they are looking for solutions. This guide explains foundational SEO practices and responsible ways to use AI to create, organize and improve business content.",
    featuresTitle: "What makes a page easier to find",
    stepsTitle: "What to do",
    features: [
      "A title that names the product or service and its main detail",
      "A description written for customers, not for search engines",
      "The city or area you serve, where it is relevant",
      "One offering per page, so that each page has a clear topic",
      "Original text and photos, not copies from other websites",
      "Facts checked by you, especially if you used an AI tool to draft the text",
    ],
    benefits: [
      "Create clearer and more useful business content",
      "Help search engines understand your pages",
      "Improve the relevance of business and offering descriptions",
      "Save time on content drafting with AI assistance",
      "Build a sustainable organic visibility strategy",
    ],
    steps: [
      "Identify the products, services and locations you want to target.",
      "Research phrases customers may use when searching.",
      "Create useful, original titles and descriptions.",
      "Organize pages with clear headings and relevant information.",
      "Use AI as a drafting assistant and verify all generated claims.",
      "Monitor indexing and organic performance over time.",
    ],
    example: "A plumbing service provider can create separate, useful service descriptions for water leak repair, bathroom installation and emergency plumbing, each written for the customers and locations it serves.",
    faqs: [
      {
        question: "What is SEO for a business?",
        answer: "SEO is the process of improving website and page content, structure and technical accessibility so search engines can discover, understand and potentially show relevant pages in search results.",
      },
      {
        question: "What is local SEO?",
        answer: "Local SEO focuses on helping businesses become discoverable for searches connected to a location, service area or nearby customer need.",
      },
      {
        question: "Can AI write SEO content for my business?",
        answer: "AI can help draft titles, descriptions, FAQs and other content. A business owner should verify accuracy, add real expertise and avoid publishing repetitive or misleading material.",
      },
      {
        question: "How many keywords should I include in a page?",
        answer: "Use the main topic naturally and include related terms where they genuinely help explain the offering. Avoid keyword stuffing or writing only for search engines.",
      },
      {
        question: "How long does SEO take to show results?",
        answer: "Timing varies with competition, site quality, content, indexing and other factors. Meaningful improvements often take weeks or months, and rankings cannot be guaranteed.",
      },
    ],
    cta: { label: "Improve Your Offerings", account: "/my-claxified/my-businesses" },
  },
  "business-guides": {
    name: "Business Guides",
    heading: "Step-by-Step Business Guides for Managing and Growing Your Business",
    summary: "Short, practical guides to registering a business, completing your profile, adding offerings and handling enquiries on Claxified.",
    intro: "Use these guides to set up your business on Claxified and keep it in good shape. They work for new businesses and for established ones that want to improve their page.",
    featuresTitle: "Guides",
    stepsTitle: "How to use these guides",
    features: [
      "Register: enter your business name, add your details and confirm your mobile number with an OTP",
      "Claim: if your business is already listed, open its page and select Claim This Business",
      "Complete your profile: add a description, photos, working hours and contact details",
      "Add offerings: give each one a clear title, photos, a price and a description",
      "Handle enquiries: open Enquiries & Leads and reply while the customer is still deciding",
      "Review results: check Analytics to see which offerings attract attention",
    ],
    benefits: [
      "Understand platform features more quickly",
      "Follow consistent business management practices",
      "Reduce common setup mistakes",
      "Improve the quality of business information",
      "Help teams follow repeatable processes",
    ],
    steps: [
      "Choose the guide that matches your task.",
      "Have your details and photos ready.",
      "Follow the steps in My Claxified.",
      "View your public page to check the result.",
      "Come back when your business changes.",
    ],
    example: "A new manufacturer can follow the guides in order to register its business, complete its profile, add products and start receiving enquiries.",
    faqs: [
      {
        question: "Who are Claxified Business Guides for?",
        answer: "Business owners, manufacturers, suppliers, retailers and service providers who manage a business on Claxified.",
      },
      {
        question: "Do I need an account to read the guides?",
        answer: "No. This page is open to everyone. You need to log in to manage a business.",
      },
      {
        question: "How do I add a product or service?",
        answer: "Open My Businesses in My Claxified, choose your business and add an offering. The types you see depend on your business category.",
      },
      {
        question: "How can I suggest a new guide?",
        answer: "Email hello@claxified.com and tell us which topic or task you would like us to cover.",
      },
    ],
    cta: { label: "Register Your Business", register: true },
  },
  "business-templates": {
    name: "Business Templates",
    heading: "Ready-to-Use Business Templates to Save Time and Work Professionally",
    summary: "Business Templates will give you a starting point for everyday documents and messages, which you can adapt to your own business.",
    comingSoon: true,
    notice: "Templates are not available to download yet.",
    features: [
      "Business profile and company introduction templates",
      "Quotation and invoice layout examples",
      "Customer enquiry and follow-up message templates",
      "Marketing and promotional content templates",
      "Business planning and checklist templates",
      "Product and service description formats",
    ],
    benefits: [
      "Save time preparing routine business materials",
      "Maintain consistent business communication",
      "Present information in a structured format",
      "Reduce repetitive drafting work",
      "Adapt reusable formats to different business needs",
    ],
    steps: [
      "Choose a template that matches your task.",
      "Review the template instructions and required fields.",
      "Replace sample text with accurate business information.",
      "Check calculations, terms and contact details.",
      "Save and share the completed document through an appropriate channel.",
    ],
    example: "A service provider could adapt a quotation template to describe the requested work, itemize charges, state payment terms and provide a clear validity period.",
    faqs: [
      {
        question: "What should a quotation include?",
        answer: "Your business details, the customer’s name, a description of the work or goods, quantities, prices, taxes, payment terms and how long the price is valid.",
      },
      {
        question: "What should I say when I reply to an enquiry?",
        answer: "Thank the customer, answer their question, give a price or range if you can, and suggest the next step, such as a call or a visit.",
      },
      {
        question: "Are the templates legally approved documents?",
        answer: "No. Templates will be general examples. Ask a qualified professional to review anything with legal, tax or accounting implications.",
      },
    ],
    cta: { label: "Read Business Guides", link: "/business/page/business-guides" },
  },
  "business-calculator": {
    name: "Business Calculator",
    heading: "Use Simple Business Calculators to Plan Costs, Pricing and Profit",
    summary: "Business Calculator will help you estimate prices, margins and costs. Results will be planning estimates, not accounting, tax or investment advice.",
    comingSoon: true,
    notice: "The calculators are not available yet. The formulas below cover the most common calculations.",
    features: [
      "Selling price and profit margin calculations",
      "Cost, revenue and expense estimates",
      "Discount and markup calculations",
      "Tax or GST estimation",
      "Break-even and sales target estimates",
      "Clear input and result summaries",
    ],
    benefits: [
      "Understand basic business numbers",
      "Estimate pricing and potential margins",
      "Compare simple business scenarios",
      "Support budgeting and planning discussions",
      "Reduce manual calculation effort",
    ],
    steps: [
      "Select the calculator for the task.",
      "Enter the required values and units.",
      "Review the assumptions and calculation method.",
      "Calculate and check the result.",
      "Use the estimate as an input to your business decision.",
    ],
    example: "A retailer could enter product cost, additional expenses and desired margin to estimate a selling price, then compare the result with market conditions.",
    faqs: [
      {
        question: "How do I work out my profit margin?",
        answer: "Subtract the cost from the selling price, divide by the selling price and multiply by 100. If an item costs ₹80 and sells for ₹100, the margin is 20%.",
      },
      {
        question: "How is markup different from margin?",
        answer: "Markup compares the profit with the cost. If an item costs ₹80 and sells for ₹100, the markup is 25%, while the margin is 20%.",
      },
      {
        question: "How do I set a price from a target margin?",
        answer: "Divide the cost by one minus the margin. For a cost of ₹80 and a margin of 20%, the price is 80 ÷ 0.8 = ₹100.",
      },
      {
        question: "How do I find my break-even point?",
        answer: "Divide your fixed costs by the profit you make on each unit. With fixed costs of ₹10,000 and a profit of ₹20 per unit, you break even at 500 units.",
      },
      {
        question: "Will the calculator replace my accountant?",
        answer: "No. Confirm tax treatment and important financial decisions with a qualified professional.",
      },
    ],
    cta: { label: "Read Marketing Tips", link: "/business/page/marketing-tips" },
  },
  "business-blog": {
    name: "Business Blog",
    heading: "Read the Latest Business Insights, Ideas and Updates on Claxified",
    summary: "The Business Blog will share practical articles on marketing, local discovery, customer service and managing a business, along with updates about Claxified.",
    comingSoon: true,
    notice: "The Business Blog has not started yet. You can read general news on Claxified News.",
    features: [
      "Business growth and management articles",
      "Digital marketing and local SEO insights",
      "AI and technology updates for businesses",
      "Product, service and customer engagement ideas",
      "Platform feature announcements and explainers",
      "Practical examples and expert perspectives",
    ],
    benefits: [
      "Learn about relevant business topics",
      "Discover ideas for improving operations",
      "Stay informed about digital business trends",
      "Find practical marketing and customer engagement suggestions",
      "Understand new Claxified features and resources",
    ],
    steps: [
      "Browse the latest or relevant blog topics.",
      "Choose an article that matches your business interest.",
      "Read the guidance and examples.",
      "Identify ideas that are relevant to your business.",
      "Apply, test and evaluate suitable suggestions.",
    ],
    example: "A small business owner could read an article about local SEO and use its checklist to improve business descriptions, service information and location details.",
    faqs: [
      {
        question: "What topics will the blog cover?",
        answer: "Business growth, marketing, SEO, customer service, selling products and services, and Claxified updates.",
      },
      {
        question: "Can I suggest a topic for the blog?",
        answer: "Yes. Email your idea to hello@claxified.com.",
      },
      {
        question: "Will articles be professional advice?",
        answer: "No. They will be general information and not personal legal, tax or financial advice.",
      },
    ],
    cta: { label: "Read Claxified News", link: "/news" },
  },
  "success-stories": {
    name: "Success Stories",
    heading: "Discover Business Success Stories and Growth Experiences from Claxified",
    summary: "Success Stories will show how businesses use Claxified and what they learned. Each story will be checked with the business and published with its permission.",
    comingSoon: true,
    notice: "We have not published any stories yet. If Claxified has helped your business, we would like to hear from you.",
    features: [
      "Profiles of business owners and companies",
      "The goal or problem the business started with",
      "How the business used Claxified",
      "Results reported by the business",
      "Lessons other businesses can use",
    ],
    benefits: [
      "Learn from practical experience",
      "Find ideas for your own industry",
      "See different ways to win customers",
    ],
    steps: [
      "You email us a short summary of your story.",
      "We contact you to check the details.",
      "You approve the final version.",
      "We publish it on this page.",
    ],
    example: "A local service provider could explain how completing its profile and replying to enquiries quickly helped it communicate better with customers.",
    faqs: [
      {
        question: "Can my business share its story?",
        answer: "Yes. Email hello@claxified.com with your business name and a few lines about your experience.",
      },
      {
        question: "Are the results in success stories guaranteed for my business?",
        answer: "No. Results depend on the business, the market and many other factors. Stories are examples, not promises.",
      },
      {
        question: "Will you publish my story without asking?",
        answer: "No. A business is featured only with its permission.",
      },
    ],
    cta: { label: "Share Your Story", email: "hello@claxified.com", subject: "My Claxified success story" },
  },
  "faq": {
    name: "FAQ",
    heading: "Find Answers to Frequently Asked Questions About Claxified Business",
    summary: "Answers to common questions about registering a business, managing your profile, offerings, enquiries and plans on Claxified.",
    intro: "Find quick answers below. If you still need help, our team is a message away.",
    features: [
    ],
    benefits: [
    ],
    steps: [
    ],
    faqs: [
      {
        question: "How do I register my business on Claxified?",
        answer: "Select Register Your Business, enter your business details and confirm your mobile number with the OTP we send you. You can then complete your profile.",
      },
      {
        question: "Is it free to list a business?",
        answer: "Yes. Creating a business profile is free. Paid plans add higher limits and more features.",
      },
      {
        question: "My business is already on Claxified. How do I take it over?",
        answer: "Open its page and select Claim This Business, then confirm your mobile number with an OTP.",
      },
      {
        question: "How can I add a product or service?",
        answer: "Open My Businesses in My Claxified, choose your business and add an offering. The types you see depend on your business category.",
      },
      {
        question: "How many offerings and photos can I add?",
        answer: "It depends on your plan. See Pricing Plans for the limits.",
      },
      {
        question: "How can customers contact my business?",
        answer: "Customers can call, use WhatsApp, send an enquiry or request a quote, depending on the contact details you have added.",
      },
      {
        question: "Where do I see enquiries?",
        answer: "Open Enquiries & Leads in My Claxified and choose the business.",
      },
      {
        question: "How does the Google Rating work?",
        answer: "When you register, you can pick your business from the Google suggestions to link it. Its Google rating can then appear on your Claxified page. It is separate from reviews written on Claxified.",
      },
      {
        question: "How do I upgrade my plan?",
        answer: "Online payment is not available yet. Choose a plan and contact our team to upgrade.",
      },
      {
        question: "How do I delete my business?",
        answer: "Edit the business from My Businesses and choose Delete Business. This permanently removes its details, photos and reviews.",
      },
      {
        question: "What should I do if I need additional help?",
        answer: "Email hello@claxified.com or call the number in the footer. Include your business name and a short description of the problem.",
      },
    ],
    cta: { label: "Contact Support", email: "hello@claxified.com", subject: "Help with Claxified Business" },
  },
  "seller-policy": {
    name: "Seller Policy",
    heading: "Understand the Claxified Seller Policy and Responsible Selling Guidelines",
    summary: "Review the guidelines for creating listings, communicating with customers, describing products and services accurately and using Claxified responsibly as a seller or business.",
    intro: "These guidelines apply to every business and seller who publishes on Claxified. They work alongside our Terms & Conditions, Listing Policy and list of prohibited items.",
    featuresTitle: "What we expect",
    stepsTitle: "What to do",
    features: [
      "Describe your business, products and services truthfully",
      "Use genuine photos that you have the right to use",
      "Show correct prices and keep availability up to date",
      "List only what is legal and allowed on Claxified",
      "Reply to customers honestly and politely",
      "Do not impersonate another person or business",
    ],
    benefits: [
      "Understand seller responsibilities",
      "Help customers make informed decisions",
      "Reduce misleading or incomplete listings",
      "Support a safer marketplace and business directory",
      "Know how policy concerns may be reported and reviewed",
    ],
    steps: [
      "Read the seller requirements before publishing.",
      "Provide accurate business and offering information.",
      "Check that products and services comply with applicable laws and platform rules.",
      "Respond to customers honestly and professionally.",
      "Update or remove information when it becomes inaccurate or unavailable.",
    ],
    example: "A seller should confirm that a product is accurately described, available for sale and permitted under applicable laws and Claxified rules before publishing its listing.",
    faqs: [
      {
        question: "Who must follow the Claxified Seller Policy?",
        answer: "Everyone who publishes or manages a business or offering on Claxified.",
      },
      {
        question: "What information must a seller provide?",
        answer: "Sellers should provide accurate business details and truthful offering information, including relevant descriptions, prices, availability, images and contact details.",
      },
      {
        question: "Can I list any product or service?",
        answer: "No. Listings must follow the law and our rules on prohibited items.",
      },
      {
        question: "What happens if a listing violates the Seller Policy?",
        answer: "We may ask for changes or remove the listing. Repeated violations may lead to the account being suspended.",
      },
      {
        question: "How can I report a suspicious or misleading listing?",
        answer: "Email hello@claxified.com with a link to the listing and a short explanation of the problem.",
      },
    ],
    cta: { label: "View Prohibited Items", link: "/page/prohibited" },
  },
};
