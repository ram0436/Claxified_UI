import { BusinessPage } from "./business-page.model";

/** Footer pages: For Buyers. */
export const BUYERS_PAGES: Record<string, BusinessPage> = {
  "find-businesses": {
    name: "Find Businesses",
    heading: "Find Local Businesses, Products and Services on Claxified",
    summary: "Discover nearby businesses, compare products and services, explore business profiles and connect directly with manufacturers, suppliers, retailers and service providers.",
    intro: "Claxified helps buyers discover businesses and offerings using search terms, categories and location. Explore business profiles to understand what each provider offers, review available contact details and use the information presented to decide which businesses to contact.",
    features: [
      "Search by business, product or service",
      "Filter by location, category and rating",
      "Browse manufacturers, wholesalers, retailers and service providers",
      "View offerings, photos, working hours and contact details",
      "Read reviews and compare ratings",
      "Call, use WhatsApp, send an enquiry or request a quote",
    ],
    benefits: [
      "Discover relevant businesses in one place",
      "Find providers based on products, services and location",
      "Compare business information before making contact",
      "Explore business offerings and contact options",
      "Save time when researching potential suppliers or service providers",
    ],
    steps: [
      "Enter a business, product or service in the search box.",
      "Choose a location if you want local results.",
      "Use the filters to narrow the list.",
      "Open a business page to check its offerings and reviews.",
      "Contact the businesses that suit you best.",
    ],
    example: "A buyer looking for office furniture suppliers in Bengaluru can search by product and location, review relevant business profiles and contact suitable suppliers for quotations.",
    faqs: [
      {
        question: "How can I find a business on Claxified?",
        answer: "Search by business name, product or service, and add a location to see local results.",
      },
      {
        question: "Can I find manufacturers and wholesalers?",
        answer: "Yes. Open View All Businesses and use the filters, or search for the product you need.",
      },
      {
        question: "Can I search for businesses in a particular city?",
        answer: "Yes. Choose the city or area in the location box, or pick a city on the Claxified Business home page.",
      },
      {
        question: "How can I check whether a business is trustworthy?",
        answer: "Read its details and reviews, look for a Verified badge and ask questions before you pay. These are useful signals, but they do not guarantee a good result.",
      },
      {
        question: "How do I contact a business?",
        answer: "Open its page to call, use WhatsApp, send an enquiry or request a quote.",
      },
    ],
    cta: { label: "Find Businesses", link: "/business" },
  },
  "saved-businesses": {
    name: "Saved Businesses",
    heading: "Save Businesses on Claxified and Revisit Them Whenever You Need",
    summary: "Keep a convenient list of business profiles you want to review later, compare or contact when you are ready to make a buying decision.",
    intro: "Saved Businesses helps buyers keep track of business profiles they are interested in. Save a business while browsing and return to its profile later without repeating the original search. Your saved list is intended to make business research and follow-up easier.",
    features: [
      "Save a business from its page",
      "See all your saved businesses in one list",
      "Search within your list",
      "Open a business again in one tap",
      "Remove businesses you no longer need",
    ],
    benefits: [
      "Keep interesting businesses organized",
      "Avoid repeating the same searches",
      "Compare shortlisted providers over time",
      "Return easily to business contact details",
      "Manage your buying research more efficiently",
    ],
    steps: [
      "Log in to your Claxified account.",
      "Open a business page and select Save.",
      "Open Saved Businesses to see your list.",
      "Select a business to view it again, or remove it.",
    ],
    example: "A buyer researching several interior designers can save each relevant profile, review the shortlist later and contact the businesses that best fit the project.",
    faqs: [
      {
        question: "How do I save a business?",
        answer: "Open the business page and select Save. You need to be logged in.",
      },
      {
        question: "Where can I find the businesses I saved?",
        answer: "Use the button on this page to open your Saved Businesses list.",
      },
      {
        question: "Can I remove a business from my saved list?",
        answer: "Yes. Select the bookmark next to the business in your list, or open its page and select Saved.",
      },
      {
        question: "Will a business know that I saved its profile?",
        answer: "Businesses can see how many times their page was saved. Your list itself is shown only in your account.",
      },
      {
        question: "Will saved businesses remain in my list if their details change?",
        answer: "Yes. The list opens the current business page, so check the latest details before you contact the business.",
      },
    ],
    cta: { label: "View Saved Businesses", account: "/my-claxified/saved-businesses" },
  },
  "recent-searches": {
    name: "Recent Searches",
    heading: "Revisit Your Recent Business Searches and Continue Discovering on Claxified",
    summary: "Recent Searches will let you return to earlier searches for businesses, products, services and places without typing them again.",
    comingSoon: true,
    notice: "Your recent searches are not listed on Claxified yet. To return to a business, save it while you browse.",
    features: [
      "View recent search terms",
      "Re-run a previous business or offering search",
      "Return to searches using categories and locations",
      "Clear individual search entries",
      "Clear search history",
      "Continue browsing from a previous search",
    ],
    benefits: [
      "Save time repeating searches",
      "Continue business research across visits",
      "Return to useful product, service or location queries",
      "Keep a convenient record of recent discovery activity",
      "Compare results as listings and business information change",
    ],
    steps: [
      "Open Recent Searches from your buyer area.",
      "Review the displayed search terms and locations.",
      "Select a previous search to run it again.",
      "Refine the query or location if your requirements have changed.",
      "Use the updated results to continue your research.",
    ],
    example: "A buyer comparing laptop retailers could revisit a recent search for laptop shops in a selected city and continue reviewing available businesses.",
    faqs: [
      {
        question: "What will appear in Recent Searches?",
        answer: "The words and locations you searched for on Claxified.",
      },
      {
        question: "Will I be able to clear my history?",
        answer: "Yes, that is part of the plan.",
      },
      {
        question: "How can I keep track of businesses today?",
        answer: "Save a business from its page, or add a business or offering to your wishlist.",
      },
    ],
    cta: { label: "Search Businesses", link: "/business" },
  },
  "reviews": {
    name: "Reviews",
    heading: "Share Your Business Experience Through Reviews on Claxified",
    summary: "Review businesses you have interacted with, share useful feedback and help other buyers understand customer experiences before contacting a business.",
    intro: "Reviews allow buyers to share feedback about their experience with a business. Helpful reviews should be honest, relevant and based on a genuine interaction. Review content should describe the experience clearly and avoid personal attacks, private information or unsupported allegations.",
    features: [
      "Star ratings and written reviews on business pages",
      "Filters to find businesses by rating",
      "A Google rating shown separately, where available",
      "One simple form to share your experience",
    ],
    benefits: [
      "Help other buyers make more informed decisions",
      "Share genuine experiences with businesses",
      "Recognize businesses that provide good service",
      "Give businesses constructive feedback",
      "Contribute to a more transparent business discovery experience",
    ],
    steps: [
      "Log in and open the business page.",
      "Go to the Reviews section and choose a star rating.",
      "Describe what happened, clearly and fairly.",
      "Check that you have not included private details.",
      "Submit your review.",
    ],
    example: "After purchasing office furniture from a supplier, a buyer can leave a factual review describing product quality, communication, delivery experience and any issue resolution.",
    faqs: [
      {
        question: "Who can write a review on Claxified?",
        answer: "Anyone logged in to Claxified. Reviews should be based on a genuine experience with the business.",
      },
      {
        question: "What should I include in a helpful review?",
        answer: "Describe the product or service, communication, delivery or service experience and how any concerns were handled. Keep the feedback factual and relevant.",
      },
      {
        question: "Can I edit or delete my review?",
        answer: "You cannot edit or delete a review yourself yet. Email hello@claxified.com with the business name and the change you need.",
      },
      {
        question: "Can a business respond to my review?",
        answer: "Public replies from businesses are not available yet.",
      },
      {
        question: "Can I post a review without using the business?",
        answer: "No. Do not post reviews that are made up, misleading or written in return for a reward.",
      },
    ],
    cta: { label: "Find a Business to Review", link: "/business" },
  },
  "favorites": {
    name: "Favorites",
    heading: "Keep Your Favorite Businesses and Offerings Together on Claxified",
    summary: "Tap the heart on a business or offering to add it to your wishlist, and come back to compare your options when you are ready.",
    intro: "Your favorites are kept in your Wishlist in My Claxified. It holds both businesses and individual offerings, so you can plan a purchase in one place.",
    features: [
      "Add businesses and offerings with the heart button",
      "Separate tabs for businesses and offerings",
      "Prices shown for offerings, where available",
      "Search within your wishlist",
      "Remove items you no longer need",
    ],
    benefits: [
      "Organize products and businesses of interest",
      "Return quickly to shortlisted offerings",
      "Compare options while planning a purchase",
      "Avoid losing track of relevant listings",
      "Make ongoing buying research easier",
    ],
    steps: [
      "Log in to your Claxified account.",
      "Select the heart on a business or offering.",
      "Open Wishlist from the My Claxified menu.",
      "Compare your options and contact the business.",
      "Remove items when you have decided.",
    ],
    example: "A buyer planning a home renovation can favorite several service providers and relevant offerings, then revisit them to compare scope, location and contact information.",
    faqs: [
      {
        question: "What can I add to Favorites?",
        answer: "Businesses and individual offerings, such as products and services.",
      },
      {
        question: "How is Favorites different from Saved Businesses?",
        answer: "Saved Businesses holds business pages only. Your wishlist holds businesses and offerings.",
      },
      {
        question: "Where can I see my favorite items?",
        answer: "Open Wishlist from the My Claxified menu.",
      },
      {
        question: "How do I remove an item from Favorites?",
        answer: "Select the heart again, in your wishlist or on the item itself.",
      },
      {
        question: "Will a favorite item stay available forever?",
        answer: "Not always. A business can change or remove an offering, so check the details before you buy.",
      },
    ],
    cta: { label: "View Wishlist", account: "/my-claxified/wishlist" },
  },
  "buyer-dashboard": {
    name: "Buyer Dashboard",
    heading: "Manage Your Claxified Activity in One Place",
    summary: "Use My Claxified to reach your wishlist, saved businesses, classified ads and account details.",
    intro: "My Claxified is the private area of your account. The same area serves buyers and sellers, so you do not need a separate buyer account.",
    features: [
      "Wishlist for businesses and offerings",
      "Saved businesses",
      "Your classified ads and their status",
      "Account details and contact information",
    ],
    benefits: [
      "Continue your research where you left off",
      "Keep shortlisted businesses together",
      "Manage buying and selling from one account",
    ],
    steps: [
      "Log in to your Claxified account.",
      "Open the My Claxified menu.",
      "Choose Wishlist, My Claxified Ads or Settings.",
      "Update your details when they change.",
    ],
    example: "A buyer furnishing a new office can add desks and chairs to their wishlist, return to compare them and then request quotes from the suppliers they prefer.",
    faqs: [
      {
        question: "What can I do from the Buyer Dashboard?",
        answer: "You can open your wishlist and saved businesses, manage your classified ads and update your account details.",
      },
      {
        question: "Do I need to sign in to use the Buyer Dashboard?",
        answer: "Yes. It contains your personal activity, so you need to log in.",
      },
      {
        question: "Can I see the enquiries I have sent?",
        answer: "Not yet. Enquiries & Leads shows the enquiries customers send to your own businesses, not the ones you send.",
      },
      {
        question: "What should I do if my dashboard activity looks incorrect?",
        answer: "Refresh the page and check that you are logged in with the right mobile number. If the problem continues, contact support.",
      },
    ],
    cta: { label: "Open My Claxified", account: "/my-claxified/dashboard" },
  },
};
