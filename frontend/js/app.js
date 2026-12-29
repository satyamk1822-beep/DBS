let products = [];
let productsLoaded = false;
let productsLoadError = false;

function getApiBaseUrl() {
  if (window.DBS_API_URL) return window.DBS_API_URL.replace(/\/$/, "");
  if (window.location.protocol === "file:" ||
      (["localhost", "127.0.0.1"].includes(window.location.hostname) &&
       window.location.port !== "5000")) {
    return "http://localhost:5000/api";
  }
  return `${window.location.origin}/api`;
}

async function requestApi(path, options) {
  let response;
  try {
    response = await fetch(`${getApiBaseUrl()}/${path}`, options);
  } catch {
    throw new Error("Unable to reach the server. Please try again.");
  }
  let result = {};
  try {
    result = await response.json();
  } catch {
    result = {};
  }
  if (!response.ok) throw new Error(result.message || "The server could not complete the request");
  return result;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

function websiteLinkHtml(value) {
  const label = String(value || "").trim();
  if (!label) return "Not specified";

  let candidate = label;
  if (candidate.startsWith("//")) candidate = `https:${candidate}`;
  else if (!/^[a-z][a-z\d+.-]*:/i.test(candidate)) candidate = `https://${candidate}`;

  try {
    const url = new URL(candidate);
    if (!["http:", "https:"].includes(url.protocol)) return escapeHtml(label);
    return `<a class="manufacturer-link" href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
  } catch {
    return escapeHtml(label);
  }
}

function emailLinkHtml(value) {
  const email = String(value || "").trim();
  if (!email) return "Not specified";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return escapeHtml(email);
  return `<a class="manufacturer-link" href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`;
}

const translations = {
  en: {
    topStrip: "Reliable power solutions for your home, shop & business • Welcome to DBS",
    home: "Home",
    about: "About",
    products: "Products",
    contact: "Contact",
    yourAccount: "YOUR ACCOUNT",
    accountDashboard: "Account Dashboard",
    managePreferences: "Manage your profile and shopping preferences.",
    myProfile: "My Profile",
    orders: "Orders",
    coupons: "Coupons",
    savedAddresses: "Saved Addresses",
    wishlist: "Wishlist",
    giftCards: "Gift Cards",
    notifications: "Notifications",
    settings: "Settings",
    ordersDescription: "Your order history will appear here.",
    couponsDescription: "Available coupons and discounts will appear here.",
    addressesDescription: "Your saved delivery addresses will appear here.",
    wishlistDescription: "Your saved products will appear here.",
    giftCardsDescription: "Your gift cards and balances will appear here.",
    notificationsDescription: "Your account notifications will appear here.",
    settingsDescription: "Manage your account preferences and settings here.",
    darkMode: "Dark Mode",
    darkModeDescription: "Switch between light and dark appearance.",
    language: "Language",
    languageDescription: "Choose your preferred language.",
    english: "English",
    hindi: "Hindi",
    logout: "Logout",
    login: "Log in",
    cart: "Cart",
    powerNeverStops: "POWER THAT NEVER STOPS",
    heroTitleStart: "Find the right power.",
    heroTitleEnd: "Power your future.",
    heroDescription: "Explore trusted batteries, inverters and solar solutions from Livfast and Exide — all in one place.",
    exploreProducts: "Explore products",
    genuineBrands: "Genuine brands",
    expertGuidance: "Expert guidance",
    reliableSupport: "Reliable support",
    lookingFor: "WHAT ARE YOU LOOKING FOR?",
    searchAllProducts: "Search across all products",
    searchPlaceholder: "Search batteries, inverter, solar panel...",
    search: "Search",
    popular: "Popular:",
    inverter: "Inverter",
    lithiumBattery: "Lithium battery",
    solarPanel: "Solar panel",
    shopByCategory: "SHOP BY CATEGORY",
    everyNeed: "Power solutions for every need",
    viewAllProducts: "View all products",
    allProducts: "All products",
    exploreRange: "Explore our range",
    batteries: "Batteries",
    homeAutomotive: "Home & automotive",
    inverters: "Inverters",
    backupMadeEasy: "Backup made easy",
    solar: "Solar",
    cleanEnergy: "Clean energy",
    productCollection: "OUR PRODUCT COLLECTION",
    choosePowerPartner: "Choose your power partner",
    browseBrandCategory: "Browse products by brand and category.",
    viewAll: "View all",
    loadingProducts: "Loading products...",
    unableToLoadProducts: "Unable to load products. Please try again later.",
    noProductsAvailable: "No products are currently available.",
    add: "Add",
    brandsYouTrust: "BRANDS YOU TRUST",
    powerNames: "Power from names you know.",
    featuredBrands: "Explore products from our featured brands.",
    aboutDbs: "ABOUT DBS",
    localDestination: "Your local destination for dependable power.",
    aboutDescription: "DBS brings batteries, inverters and solar products together in one easy-to-explore online store. Compare product types, discover trusted brands and find a solution for your home, vehicle or business.",
    brandFocused: "Brand-focused product range",
    easyDiscovery: "Easy product discovery",
    helpfulSupport: "Helpful customer support",
    learnMore: "Learn more",
    needHelpChoosing: "NEED HELP CHOOSING?",
    findRightSolution: "Let's find the right",
    powerSolution: "power solution.",
    contactDescription: "Have a question about a battery, inverter or solar setup? Send us a message.",
    email: "EMAIL",
    phone: "PHONE",
    sendEnquiry: "Send an enquiry",
    yourName: "Your name",
    phoneNumber: "Phone number",
    interestedIn: "I'm interested in",
    chooseProduct: "Choose a product",
    battery: "Battery",
    message: "Message",
    submitEnquiry: "Submit enquiry",
    footerDescription: "Powering homes, journeys and businesses.",
    footerCopyright: "DBS Power Solutions.",
    powerSolutions: "Durga Battery Service",
    poweringPossibilities: "POWERING POSSIBILITIES",
    energyInMotion: "ENERGY IN MOTION",
    heroMainTitle: "Reliable Power Solutions for Every Home & Business.",
    getSolarQuote: "Get Solar Quote",
    reliableDelivery: "Reliable delivery",
    customerSupport: "Customer support",
    batteryCategoryDescription: "Inverter, automotive and solar batteries",
    inverterCategoryDescription: "Reliable backup for homes and businesses",
    solarCategoryDescription: "Panels and clean-energy solutions",
    genuineProducts: "Genuine products",
    warrantyAssistance: "Warranty assistance",
    powerCalculatorEyebrow: "POWER BACKUP CALCULATOR",
    powerCalculatorTitle: "Estimate your battery and inverter requirement",
    powerCalculatorDescription: "Enter your appliances to get a practical starting estimate.",
    fans: "Fans",
    lights: "Lights",
    tv: "TV",
    refrigerator: "Refrigerator",
    otherLoad: "Other load (watts)",
    backupHours: "Required backup hours",
    calculateRequirement: "Calculate requirement",
    estimatedLoad: "Estimated load",
    estimateDisclaimer: "This is an estimate. Confirm appliance wattage and installation requirements with an expert.",
    solarCalculatorEyebrow: "SOLAR CALCULATOR",
    solarCalculatorTitle: "Get a preliminary solar system estimate",
    solarCalculatorDescription: "Use your monthly electricity data for a practical starting range.",
    monthlyConsumption: "Monthly consumption (kWh)",
    monthlyBill: "Monthly electricity bill (₹)",
    location: "Location",
    roofArea: "Available roof area (sq. m)",
    solarSystemType: "Solar system type",
    onGrid: "On-grid",
    hybrid: "Hybrid",
    offGrid: "Off-grid",
    calculateSolar: "Calculate solar estimate",
    estimatedCapacity: "Estimated capacity",
    solarDisclaimer: "Generation and savings vary by location, roof, shading and equipment. Confirm the final design with a professional.",
    faqEyebrow: "FREQUENTLY ASKED QUESTIONS",
    faqTitle: "Answers before you choose",
    faqBatteryQuestion: "How do I choose the right battery?",
    faqBatteryAnswer: "Use the backup calculator, then confirm the battery capacity, voltage and warranty with DBS support before purchase.",
    faqInverterQuestion: "Which inverter is suitable for my home?",
    faqInverterAnswer: "The correct inverter depends on your connected load, backup duration and battery compatibility. Use our calculator for a starting estimate.",
    faqSolarQuestion: "How much solar capacity do I need?",
    faqSolarAnswer: "Your monthly consumption, roof area, sunlight and system type determine the final design. The solar calculator provides a preliminary estimate only.",
    faqDeliveryQuestion: "Do you provide delivery and support?",
    faqDeliveryQuestionAnswer: "Delivery and installation availability depend on your location and product. Contact DBS support to confirm service availability.",
    loadingBrands: "Loading brands...",
    viewProducts: "VIEW PRODUCTS",
    findSolutionEyebrow: "FIND MY POWER SOLUTION",
    findSolutionTitle: "Tell us what you need",
    findSolutionDescription: "We will suggest suitable catalog products based on your requirements and budget.",
    requirement: "Requirement",
    appliances: "Appliances / usage",
    backupDuration: "Backup duration (hours)",
    budget: "Budget (₹)",
    installationRequirement: "Installation requirement",
    installationNotRequired: "Not required",
    installationRequired: "Installation required",
    installationHelp: "Need help deciding",
    findMySolution: "Find my solution",
    suggestedProducts: "Suggested products",
    completeForm: "Complete the form",
    recommendationDisclaimer: "Recommendations are based on catalog data and are a starting point. Confirm technical compatibility with DBS support.",
    noMatchingProducts: "No matching catalog products found. Please increase your budget or contact DBS support.",
    bookInstallation: "Book installation",
    recommendedInverter: "Recommended inverter",
    recommendedBattery: "Recommended battery",
    estimatedPanels: "Estimated panels",
    roofRequired: "Approximate roof requirement",
    estimatedGeneration: "Estimated monthly generation",
    estimatedCost: "Approximate cost range",
    requestSolarQuote: "Request a Solar Quote",
    insufficientRoofArea: "The available roof area may be insufficient for this estimate.",
    adequateRoofArea: "The available roof area appears adequate for this estimate."
  },
  hi: {
    topStrip: "आपके घर, दुकान और व्यवसाय के लिए विश्वसनीय पावर समाधान • DBS में आपका स्वागत है",
    home: "होम",
    about: "हमारे बारे में",
    products: "उत्पाद",
    contact: "संपर्क",
    yourAccount: "आपका अकाउंट",
    accountDashboard: "अकाउंट डैशबोर्ड",
    managePreferences: "अपनी प्रोफ़ाइल और खरीदारी प्राथमिकताएं प्रबंधित करें।",
    myProfile: "मेरी प्रोफ़ाइल",
    orders: "ऑर्डर",
    coupons: "कूपन",
    savedAddresses: "सेव किए गए पते",
    wishlist: "विशलिस्ट",
    giftCards: "गिफ्ट कार्ड",
    notifications: "नोटिफ़िकेशन",
    settings: "सेटिंग्स",
    ordersDescription: "आपका ऑर्डर इतिहास यहां दिखाई देगा।",
    couponsDescription: "उपलब्ध कूपन और छूट यहां दिखाई देंगे।",
    addressesDescription: "आपके सेव किए गए डिलीवरी पते यहां दिखाई देंगे।",
    wishlistDescription: "आपके सेव किए गए उत्पाद यहां दिखाई देंगे।",
    giftCardsDescription: "आपके गिफ्ट कार्ड और बैलेंस यहां दिखाई देंगे।",
    notificationsDescription: "आपके अकाउंट नोटिफ़िकेशन यहां दिखाई देंगे।",
    settingsDescription: "यहां अपनी अकाउंट प्राथमिकताएं और सेटिंग्स प्रबंधित करें।",
    darkMode: "डार्क मोड",
    darkModeDescription: "लाइट और डार्क रूप के बीच बदलें।",
    language: "भाषा",
    languageDescription: "अपनी पसंदीदा भाषा चुनें।",
    english: "अंग्रेज़ी",
    hindi: "हिंदी",
    logout: "लॉगआउट",
    login: "लॉग इन",
    cart: "कार्ट",
    powerNeverStops: "पावर जो कभी रुकती नहीं",
    heroTitleStart: "सही पावर खोजें।",
    heroTitleEnd: "अपना भविष्य मजबूत करें।",
    heroDescription: "Livfast और Exide के विश्वसनीय बैटरी, इन्वर्टर और सोलर समाधान एक ही जगह देखें।",
    exploreProducts: "उत्पाद देखें",
    genuineBrands: "असली ब्रांड",
    expertGuidance: "विशेषज्ञ सलाह",
    reliableSupport: "विश्वसनीय सहायता",
    lookingFor: "आप क्या ढूंढ रहे हैं?",
    searchAllProducts: "सभी उत्पादों में खोजें",
    searchPlaceholder: "बैटरी, इन्वर्टर, सोलर पैनल खोजें...",
    search: "खोजें",
    popular: "लोकप्रिय:",
    inverter: "इन्वर्टर",
    lithiumBattery: "लिथियम बैटरी",
    solarPanel: "सोलर पैनल",
    shopByCategory: "श्रेणी के अनुसार खरीदें",
    everyNeed: "हर जरूरत के लिए पावर समाधान",
    viewAllProducts: "सभी उत्पाद देखें",
    allProducts: "सभी उत्पाद",
    exploreRange: "हमारी रेंज देखें",
    batteries: "बैटरी",
    homeAutomotive: "घर और ऑटोमोबाइल",
    inverters: "इन्वर्टर",
    backupMadeEasy: "आसान बैकअप",
    solar: "सोलर",
    cleanEnergy: "स्वच्छ ऊर्जा",
    productCollection: "हमारा उत्पाद संग्रह",
    choosePowerPartner: "अपना पावर पार्टनर चुनें",
    browseBrandCategory: "ब्रांड और श्रेणी के अनुसार उत्पाद देखें।",
    viewAll: "सभी देखें",
    loadingProducts: "उत्पाद लोड हो रहे हैं...",
    unableToLoadProducts: "उत्पाद लोड नहीं हो सके। कृपया बाद में फिर कोशिश करें।",
    noProductsAvailable: "फिलहाल कोई उत्पाद उपलब्ध नहीं है।",
    add: "जोड़ें",
    brandsYouTrust: "आपके भरोसेमंद ब्रांड",
    powerNames: "जाने-पहचाने नामों से पावर।",
    featuredBrands: "हमारे चुनिंदा ब्रांड के उत्पाद देखें।",
    aboutDbs: "DBS के बारे में",
    localDestination: "विश्वसनीय पावर के लिए आपका स्थानीय गंतव्य।",
    aboutDescription: "DBS बैटरी, इन्वर्टर और सोलर उत्पादों को एक आसान ऑनलाइन स्टोर में लाता है। उत्पाद प्रकार तुलना करें, विश्वसनीय ब्रांड खोजें और घर, वाहन या व्यवसाय के लिए समाधान पाएं।",
    brandFocused: "ब्रांड-केंद्रित उत्पाद रेंज",
    easyDiscovery: "आसान उत्पाद खोज",
    helpfulSupport: "सहायक ग्राहक सेवा",
    learnMore: "और जानें",
    needHelpChoosing: "चुनने में मदद चाहिए?",
    findRightSolution: "चलो सही",
    powerSolution: "पावर समाधान खोजें।",
    contactDescription: "बैटरी, इन्वर्टर या सोलर सेटअप के बारे में सवाल है? हमें संदेश भेजें।",
    email: "ईमेल",
    phone: "फ़ोन",
    sendEnquiry: "पूछताछ भेजें",
    yourName: "आपका नाम",
    phoneNumber: "फ़ोन नंबर",
    interestedIn: "मैं इसमें रुचि रखता हूं",
    chooseProduct: "उत्पाद चुनें",
    battery: "बैटरी",
    message: "संदेश",
    submitEnquiry: "पूछताछ भेजें",
    footerDescription: "घरों, यात्राओं और व्यवसायों को पावर देना।",
    footerCopyright: "DBS पावर समाधान।",
    powerSolutions: "Durga Battery Service",
    poweringPossibilities: "संभावनाओं को पावर देना",
    energyInMotion: "गति में ऊर्जा",
    heroMainTitle: "हर घर और व्यवसाय के लिए विश्वसनीय पावर समाधान।",
    getSolarQuote: "सोलर कोटेशन लें",
    reliableDelivery: "विश्वसनीय डिलीवरी",
    customerSupport: "ग्राहक सहायता",
    batteryCategoryDescription: "इन्वर्टर, ऑटोमोबाइल और सोलर बैटरी",
    inverterCategoryDescription: "घर और व्यवसाय के लिए विश्वसनीय बैकअप",
    solarCategoryDescription: "पैनल और स्वच्छ ऊर्जा समाधान",
    genuineProducts: "असली उत्पाद",
    warrantyAssistance: "वारंटी सहायता",
    powerCalculatorEyebrow: "पावर बैकअप कैलकुलेटर",
    powerCalculatorTitle: "अपनी बैटरी और इन्वर्टर जरूरत का अनुमान लगाएं",
    powerCalculatorDescription: "अपने उपकरण भरें और प्रारंभिक अनुमान पाएं।",
    fans: "पंखे",
    lights: "लाइट",
    tv: "टीवी",
    refrigerator: "फ्रिज",
    otherLoad: "अन्य लोड (वॉट)",
    backupHours: "आवश्यक बैकअप घंटे",
    calculateRequirement: "आवश्यकता का अनुमान लगाएं",
    estimatedLoad: "अनुमानित लोड",
    estimateDisclaimer: "यह केवल अनुमान है। उपकरण की वॉट क्षमता और इंस्टॉलेशन जरूरत विशेषज्ञ से पुष्टि करें।",
    solarCalculatorEyebrow: "सोलर कैलकुलेटर",
    solarCalculatorTitle: "प्रारंभिक सोलर सिस्टम अनुमान पाएं",
    solarCalculatorDescription: "मासिक बिजली डेटा से प्रारंभिक सीमा जानें।",
    monthlyConsumption: "मासिक खपत (kWh)",
    monthlyBill: "मासिक बिजली बिल (₹)",
    location: "स्थान",
    roofArea: "उपलब्ध छत क्षेत्र (वर्ग मीटर)",
    solarSystemType: "सोलर सिस्टम प्रकार",
    onGrid: "ऑन-ग्रिड",
    hybrid: "हाइब्रिड",
    offGrid: "ऑफ-ग्रिड",
    calculateSolar: "सोलर अनुमान लगाएं",
    estimatedCapacity: "अनुमानित क्षमता",
    solarDisclaimer: "उत्पादन और बचत स्थान, छत, छाया और उपकरण पर निर्भर करती है। अंतिम डिज़ाइन विशेषज्ञ से पुष्टि करें।",
    faqEyebrow: "अक्सर पूछे जाने वाले सवाल",
    faqTitle: "चुनने से पहले जवाब",
    faqBatteryQuestion: "सही बैटरी कैसे चुनें?",
    faqBatteryAnswer: "बैकअप कैलकुलेटर उपयोग करें, फिर खरीद से पहले DBS सहायता से क्षमता, वोल्टेज और वारंटी पुष्टि करें।",
    faqInverterQuestion: "घर के लिए कौन सा इन्वर्टर सही है?",
    faqInverterAnswer: "सही इन्वर्टर लोड, बैकअप समय और बैटरी संगतता पर निर्भर करता है। प्रारंभिक अनुमान के लिए कैलकुलेटर उपयोग करें।",
    faqSolarQuestion: "मुझे कितनी सोलर क्षमता चाहिए?",
    faqSolarAnswer: "मासिक खपत, छत क्षेत्र, सूरज की रोशनी और सिस्टम प्रकार अंतिम डिज़ाइन तय करते हैं। कैलकुलेटर केवल प्रारंभिक अनुमान देता है।",
    faqDeliveryQuestion: "क्या डिलीवरी और सहायता उपलब्ध है?",
    faqDeliveryQuestionAnswer: "डिलीवरी और इंस्टॉलेशन उपलब्धता स्थान और उत्पाद पर निर्भर करती है। सेवा पुष्टि के लिए DBS सहायता से संपर्क करें।",
    loadingBrands: "ब्रांड लोड हो रहे हैं...",
    viewProducts: "उत्पाद देखें",
    findSolutionEyebrow: "अपना पावर समाधान खोजें",
    findSolutionTitle: "बताएं आपको क्या चाहिए",
    findSolutionDescription: "हम आपकी जरूरत और बजट के अनुसार कैटलॉग से उपयुक्त उत्पाद सुझाएंगे।",
    requirement: "जरूरत",
    appliances: "उपकरण / उपयोग",
    backupDuration: "बैकअप समय (घंटे)",
    budget: "बजट (₹)",
    installationRequirement: "इंस्टॉलेशन जरूरत",
    installationNotRequired: "जरूरत नहीं",
    installationRequired: "इंस्टॉलेशन चाहिए",
    installationHelp: "निर्णय में मदद चाहिए",
    findMySolution: "मेरा समाधान खोजें",
    suggestedProducts: "सुझाए गए उत्पाद",
    completeForm: "फॉर्म पूरा करें",
    recommendationDisclaimer: "सुझाव कैटलॉग डेटा पर आधारित हैं। तकनीकी संगतता DBS सहायता से पुष्टि करें।",
    noMatchingProducts: "मिलता-जुलता कैटलॉग उत्पाद नहीं मिला। बजट बढ़ाएं या DBS सहायता से संपर्क करें।",
    bookInstallation: "इंस्टॉलेशन बुक करें",
    recommendedInverter: "अनुमानित इन्वर्टर",
    recommendedBattery: "अनुमानित बैटरी",
    estimatedPanels: "अनुमानित पैनल",
    roofRequired: "अनुमानित छत जरूरत",
    estimatedGeneration: "अनुमानित मासिक उत्पादन",
    estimatedCost: "अनुमानित लागत सीमा",
    requestSolarQuote: "सोलर कोटेशन मांगें",
    insufficientRoofArea: "उपलब्ध छत क्षेत्र इस अनुमान के लिए पर्याप्त नहीं हो सकता।",
    adequateRoofArea: "उपलब्ध छत क्षेत्र इस अनुमान के लिए पर्याप्त लगता है।"
  }
};

function getPreferences() {
  try {
    return JSON.parse(localStorage.getItem("dbs_preferences")) || {};
  } catch {
    return {};
  }
}

function savePreferences(preferences) {
  localStorage.setItem("dbs_preferences", JSON.stringify(preferences));
}

const hindiTextTranslations = {
  "Reliable power solutions for your home, shop & business": "आपके घर, दुकान और व्यवसाय के लिए विश्वसनीय पावर समाधान",
  "Welcome to DBS": "DBS में आपका स्वागत है",
  "Powering homes, journeys and businesses.": "घरों, यात्राओं और व्यवसायों को पावर देना।",
  "DBS Power Solutions.": "DBS पावर समाधान।",
  "Your local destination for dependable power.": "विश्वसनीय पावर के लिए आपका स्थानीय गंतव्य।",
  "DBS brings batteries, inverters and solar products together in one easy-to-explore online store. Compare product types, discover trusted brands and find a solution for your home, vehicle or business.":
    "DBS बैटरी, इन्वर्टर और सोलर उत्पादों को एक आसान ऑनलाइन स्टोर में लाता है। उत्पाद प्रकार तुलना करें, विश्वसनीय ब्रांड खोजें और घर, वाहन या व्यवसाय के लिए समाधान पाएं।",
  "Brand-focused product range": "ब्रांड-केंद्रित उत्पाद रेंज",
  "Easy product discovery": "आसान उत्पाद खोज",
  "Helpful customer support": "सहायक ग्राहक सेवा",
  "Let's find the right power solution.": "चलो सही पावर समाधान खोजें।",
  "Have a question about a battery, inverter or solar setup? Send us a message.":
    "बैटरी, इन्वर्टर या सोलर सेटअप के बारे में सवाल है? हमें संदेश भेजें।",
  "Send an enquiry": "पूछताछ भेजें",
  "Submit enquiry": "पूछताछ भेजें",
  "Choose a product": "उत्पाद चुनें",
  "Review your selected products before checkout.": "चेकआउट से पहले चुने हुए उत्पाद देखें।",
  "Your cart is empty": "आपकी कार्ट खाली है",
  "You haven't added any products yet.": "आपने अभी तक कोई उत्पाद नहीं जोड़ा है।",
  "Shopping cart": "शॉपिंग कार्ट",
  "Delivery information": "डिलीवरी जानकारी",
  "Our Products": "हमारे उत्पाद",
  "Explore our Livfast and Exide products.": "हमारे Livfast और Exide उत्पाद देखें।",
  "No products found": "कोई उत्पाद नहीं मिला",
  "Try another search or filter.": "दूसरी खोज या फिल्टर आज़माएं।",
  "Clear filters": "फिल्टर साफ़ करें",
  "Product settings": "उत्पाद सेटिंग्स",
  "Sort products": "उत्पाद क्रमबद्ध करें",
  "Price: Low to High": "कीमत: कम से ज़्यादा",
  "Price: High to Low": "कीमत: ज़्यादा से कम",
  "Name: A to Z": "नाम: A से Z",
  "Compact product cards": "छोटे उत्पाद कार्ड",
  "Save settings": "सेटिंग्स सेव करें",
  "Find your product": "अपना उत्पाद खोजें",
  "Filter products": "उत्पाद फिल्टर करें",
  "All Brands": "सभी ब्रांड",
  "Product category": "उत्पाद श्रेणी",
  "All Categories": "सभी श्रेणी",
  "Battery / product type": "बैटरी / उत्पाद प्रकार",
  "All Product Types": "सभी उत्पाद प्रकार",
  "Price range": "कीमत सीमा",
  "Minimum ₹": "न्यूनतम ₹",
  "Maximum ₹": "अधिकतम ₹",
  "No limit": "कोई सीमा नहीं",
  "Apply filters": "फिल्टर लगाएं",
  "Loading product...": "उत्पाद लोड हो रहा है...",
  "Unable to load this product. Please try again later.": "यह उत्पाद लोड नहीं हो सका। कृपया बाद में फिर कोशिश करें।",
  "Product not found": "उत्पाद नहीं मिला",
  "Back to products": "उत्पादों पर वापस जाएं",
  "Reliable power solution for dependable everyday use.": "विश्वसनीय रोज़मर्रा उपयोग के लिए भरोसेमंद पावर समाधान।",
  "Product assurance": "उत्पाद आश्वासन",
  "Brand support": "ब्रांड सहायता",
  "Delivery": "डिलीवरी",
  "Assured": "आश्वस्त",
  "Product highlights": "उत्पाद की खास बातें",
  "Key product attributes and feature details": "मुख्य उत्पाद विशेषताएं और फीचर विवरण",
  "All details": "सभी विवरण",
  "Features, description and specifications": "फीचर, विवरण और स्पेसिफिकेशन",
  "Use case": "उपयोग",
  "Specifications": "स्पेसिफिकेशन",
  "Description": "विवरण",
  "Warranty": "वारंटी",
  "Manufacturer": "निर्माता",
  "Brand": "ब्रांड",
  "Product Type": "उत्पाद प्रकार",
  "Capacity": "क्षमता",
  "Voltage": "वोल्टेज",
  "Battery Technology": "बैटरी तकनीक",
  "Battery Type": "बैटरी प्रकार",
  "Manufacturer Name": "निर्माता का नाम",
  "Brand Name": "ब्रांड का नाम",
  "Country of Origin": "उत्पत्ति देश",
  "Manufacturer Address": "निर्माता का पता",
  "Manufacturer Email": "निर्माता ईमेल",
  "Manufacturer Phone": "निर्माता फ़ोन",
  "Website": "वेबसाइट",
  "Manufacturer GSTIN": "निर्माता GSTIN",
  "Customer Care Details": "ग्राहक सेवा विवरण",
  "Warranty Provider": "वारंटी प्रदाता",
  "Not specified": "निर्दिष्ट नहीं",
  "Add to cart": "कार्ट में जोड़ें",
  "Your products": "आपके उत्पाद",
  "Order summary": "ऑर्डर सारांश",
  "Subtotal": "उप-योग",
  "Total": "कुल",
  "Proceed to checkout": "चेकआउट पर जाएं",
  "Continue shopping": "खरीदारी जारी रखें",
  "Remove": "हटाएं",
  "Decrease quantity": "मात्रा कम करें",
  "Increase quantity": "मात्रा बढ़ाएं",
  "Register": "रजिस्टर करें",
  "Create account": "अकाउंट बनाएं",
  "Already registered?": "पहले से रजिस्टर हैं?",
  "Login": "लॉग इन",
  "Name": "नाम",
  "Email": "ईमेल",
  "Phone": "फ़ोन",
  "Password": "पासवर्ड",
  "Close settings": "सेटिंग्स बंद करें",
  "Close filters": "फिल्टर बंद करें",
  "Settings": "सेटिंग्स",
  "Filter": "फिल्टर",
  "Featured": "चुनिंदा",
  "Cancel": "रद्द करें",
  "Reset": "रीसेट",
  "All": "सभी",
  "Battery": "बैटरी",
  "Batteries": "बैटरी",
  "Inverter": "इन्वर्टर",
  "Inverters": "इन्वर्टर",
  "Solar": "सोलर",
  "Home": "होम",
  "About": "हमारे बारे में",
  "Products": "उत्पाद",
  "Contact": "संपर्क",
  "Log in": "लॉग इन",
  "Cart": "कार्ट",
  "YOUR CART": "आपकी कार्ट",
  "CHECKOUT": "चेकआउट",
  "YOUR ACCOUNT": "आपका अकाउंट",
  "YOUR CART": "आपकी कार्ट",
  "YOUR ACCOUNT": "आपका अकाउंट",
  "Account Dashboard": "अकाउंट डैशबोर्ड",
  "Manage your profile and shopping preferences.": "अपनी प्रोफ़ाइल और खरीदारी प्राथमिकताएं प्रबंधित करें।"
  ,
  "Powering Your Experience.": "आपका अनुभव बेहतर बनाना।",
  "Sign in to track your orders, manage warranties, and get exclusive deals on top-tier products.":
    "अपने ऑर्डर ट्रैक करने, वारंटी प्रबंधित करने और बेहतरीन उत्पादों पर विशेष ऑफर पाने के लिए साइन इन करें।",
  "Secure Checkout": "सुरक्षित चेकआउट",
  "Fast Delivery": "तेज़ डिलीवरी",
  "Log In": "लॉग इन",
  "Sign Up": "साइन अप",
  "Welcome Back": "वापसी पर स्वागत है",
  "Please enter your details to sign in.": "साइन इन करने के लिए अपनी जानकारी भरें।",
  "Email or Phone Number": "ईमेल या फ़ोन नंबर",
  "Remember me": "मुझे याद रखें",
  "Forgot password?": "पासवर्ड भूल गए?",
  "Sign In": "साइन इन",
  "Create an Account": "अकाउंट बनाएं",
  "Join DBS today for seamless shopping.": "आसान खरीदारी के लिए आज ही DBS से जुड़ें।",
  "Full Name": "पूरा नाम",
  "Email Address": "ईमेल पता",
  "Phone Number": "फ़ोन नंबर",
  "Create Password": "पासवर्ड बनाएं",
  "Create Account": "अकाउंट बनाएं",
  "Back to DBS Store": "DBS स्टोर पर वापस जाएं",
  "you@example.com": "you@example.com",
  "Min. 6 characters": "न्यूनतम 6 अक्षर",
  "John Doe": "आपका नाम",
  "Search batteries, inverters, solar...": "बैटरी, इन्वर्टर, सोलर खोजें...",
  "Search batteries, inverter, solar panel...": "बैटरी, इन्वर्टर, सोलर पैनल खोजें...",
  "for dependable everyday use": "विश्वसनीय रोज़मर्रा उपयोग के लिए",
  "Suitable for": "के लिए उपयुक्त",
  "applications and everyday power backup": "अनुप्रयोग और रोज़मर्रा पावर बैकअप",
  "use in homes, shops and businesses": "घरों, दुकानों और व्यवसायों में उपयोग",
  "Home backup": "होम बैकअप",
  "Solar ready": "सोलर के लिए तैयार",
  "Vehicle": "वाहन",
  "Lithium": "लिथियम",
  "E-mobility": "ई-मोबिलिटी",
  "Two wheeler": "दो पहिया",
  "UPS backup": "UPS बैकअप",
  "Low noise": "कम शोर",
  "Everyday use": "रोज़मर्रा उपयोग",
  "Clean energy": "स्वच्छ ऊर्जा",
  "Inverter Battery": "इन्वर्टर बैटरी",
  "Solar Battery": "सोलर बैटरी",
  "Automotive Battery": "ऑटोमोबाइल बैटरी",
  "Lithium Battery": "लिथियम बैटरी",
  "E-Rickshaw Battery": "ई-रिक्शा बैटरी",
  "Bike Battery": "बाइक बैटरी",
  "UPS Battery": "UPS बैटरी",
  "Sine Wave Inverter": "साइन वेव इन्वर्टर",
  "Square Wave Inverter": "स्क्वायर वेव इन्वर्टर",
  "Hybrid Inverter": "हाइब्रिड इन्वर्टर",
  "Solar Panel": "सोलर पैनल",
  "Tall Tubular": "टॉल ट्यूबुलर",
  "Monocrystalline": "मोनोक्रिस्टलाइन",
  "Automotive": "ऑटोमोबाइल",
  "Motorcycle": "मोटरसाइकिल",
  "Compact": "कॉम्पैक्ट",
  "Floor": "फ्लोर",
  "Pure Sine Wave": "शुद्ध साइन वेव",
  "Square Wave": "स्क्वायर वेव",
  "Hybrid": "हाइब्रिड",
  "Explore products": "उत्पाद देखें",
  "View all products": "सभी उत्पाद देखें",
  "View all": "सभी देखें",
  "Learn more": "और जानें",
  "Durga Battery Service": "Durga Battery Service",
  "POWERING POSSIBILITIES": "संभावनाओं को पावर देना",
  "ENERGY IN MOTION": "गति में ऊर्जा",
  "Full name": "पूरा नाम",
  "Mobile number": "मोबाइल नंबर",
  "Complete address": "पूरा पता",
  "City": "शहर",
  "State": "राज्य",
  "PIN code": "पिन कोड",
  "Payment method": "भुगतान तरीका",
  "Cash on Delivery": "कैश ऑन डिलीवरी",
  "Pay securely with UPI (PhonePe, Google Pay, Paytm, BHIM)": "UPI से सुरक्षित भुगतान करें (PhonePe, Google Pay, Paytm, BHIM)",
  "Place order": "ऑर्डर करें",
  "Your order": "आपका ऑर्डर",
  "Quantity": "मात्रा",
  "Placing your order...": "आपका ऑर्डर किया जा रहा है...",
  "Payment successful!": "भुगतान सफल!",
  "Order placed successfully!": "ऑर्डर सफलतापूर्वक दिया गया!",
  "Thank you": "धन्यवाद",
  "Order ID": "ऑर्डर ID",
  "Continue shopping": "खरीदारी जारी रखें",
  "Payment verification failed.": "भुगतान सत्यापन विफल हुआ।",
  "Payment was not completed. Your cart is unchanged.": "भुगतान पूरा नहीं हुआ। आपकी कार्ट वैसी ही है।",
  "Payment failed. Please try again.": "भुगतान विफल हुआ। कृपया फिर कोशिश करें।",
  "Complete payment in the secure checkout window...": "सुरक्षित चेकआउट विंडो में भुगतान पूरा करें...",
  "Unable to connect to the server. Please try again.": "सर्वर से संपर्क नहीं हो सका। कृपया फिर कोशिश करें।",
  "Sending your enquiry...": "आपकी पूच्छताछ भेजी जा रही है...",
  "Unable to send your enquiry. Please try again.": "पूच्छताछ नहीं भेजी जा सकी। कृपया फिर कोशिश करें।",
  "Enquiry sent successfully.": "पूच्छताछ सफलतापूर्वक भेजी गई।",
  "Creating your account...": "आपका अकाउंट बनाया जा रहा है...",
  "Account created. You are now signed in.": "अकाउंट बन गया। अब आप साइन इन हैं।",
  "Unable to create your account. Please try again.": "अकाउंट नहीं बन सका। कृपया फिर कोशिश करें।",
  "Unable to sign in.": "साइन इन नहीं हो सका।",
  "Unable to create your account.": "अकाउंट नहीं बन सका।",
  "Switching to login...": "लॉग इन पर बदला जा रहा है...",
  "Welcome back": "वापसी पर स्वागत है",
  "Redirecting to store...": "स्टोर पर भेजा जा रहा है...",
  "E-Rickshaw": "ई-रिक्शा",
  "for dependable everyday performance": "विश्वसनीय रोज़मर्रा प्रदर्शन के लिए",
  "designed": "डिज़ाइन किया गया",
  "performance": "प्रदर्शन",
  "Installation Booking": "इंस्टॉलेशन बुकिंग",
  "Book an installation": "इंस्टॉलेशन बुक करें",
  "Submit your details and DBS will contact you to confirm availability and scheduling.":
    "अपनी जानकारी भेजें और उपलब्धता तथा समय पुष्टि के लिए DBS आपसे संपर्क करेगा।",
  "Full name": "पूरा नाम",
  "Mobile number": "मोबाइल नंबर",
  "Product / service": "उत्पाद / सेवा",
  "Select a product or service": "उत्पाद या सेवा चुनें",
  "Inverter Battery": "इन्वर्टर बैटरी",
  "Solar Panel": "सोलर पैनल",
  "Other / not sure": "अन्य / निश्चित नहीं",
  "Service type": "सेवा प्रकार",
  "Select service type": "सेवा प्रकार चुनें",
  "Installation": "इंस्टॉलेशन",
  "Replacement": "रिप्लेसमेंट",
  "Inspection": "निरीक्षण",
  "Solar Site Visit": "सोलर साइट विज़िट",
  "Installation address": "इंस्टॉलेशन पता",
  "Preferred date": "पसंदीदा तारीख",
  "PIN code": "पिन कोड",
  "Additional details": "अतिरिक्त विवरण",
  "Request installation": "इंस्टॉलेशन अनुरोध करें",
  "Submitting installation request...": "इंस्टॉलेशन अनुरोध भेजा जा रहा है...",
  "Installation request submitted. DBS will contact you to confirm.":
    "इंस्टॉलेशन अनुरोध भेज दिया गया। पुष्टि के लिए DBS संपर्क करेगा।",
  "Unable to submit the installation request.": "इंस्टॉलेशन अनुरोध नहीं भेजा जा सका।"
};

const hindiWordTranslations = {
  "battery": "बैटरी",
  "batteries": "बैटरी",
  "inverter": "इन्वर्टर",
  "inverters": "इन्वर्टर",
  "solar": "सोलर",
  "solution": "समाधान",
  "capacity": "क्षमता",
  "warranty": "वारंटी",
  "design": "डिज़ाइन",
  "reliable": "विश्वसनीय",
  "power": "पावर",
  "type": "प्रकार",
  "product": "उत्पाद",
  "products": "उत्पाद",
  "brand": "ब्रांड",
  "features": "फीचर",
  "description": "विवरण",
  "specifications": "स्पेसिफिकेशन",
  "manufacturer": "निर्माता",
  "details": "विवरण",
  "available": "उपलब्ध",
  "loading": "लोड हो रहा है",
  "unable": "सक्षम नहीं",
  "not found": "नहीं मिला",
  "of": "में से",
  "Showing": "दिखाया जा रहा है"
  ,
  "home": "होम",
  "account": "अकाउंट",
  "secure": "सुरक्षित",
  "checkout": "चेकआउट",
  "fast": "तेज़",
  "delivery": "डिलीवरी",
  "sign": "साइन",
  "up": "अप",
  "welcome": "स्वागत",
  "back": "वापस",
  "please": "कृपया",
  "enter": "भरें",
  "details": "जानकारी",
  "email": "ईमेल",
  "phone": "फ़ोन",
  "number": "नंबर",
  "password": "पासवर्ड",
  "remember": "याद रखें",
  "forgot": "भूल गए",
  "create": "बनाएं",
  "join": "जुड़ें",
  "today": "आज",
  "for": "के लिए",
  "seamless": "आसान",
  "shopping": "खरीदारी",
  "full": "पूरा",
  "name": "नाम",
  "address": "पता",
  "characters": "अक्षर",
  "store": "स्टोर",
  "applications": "अनुप्रयोग",
  "everyday": "रोज़मर्रा",
  "backup": "बैकअप",
  "suitable": "उपयुक्त",
  "use": "उपयोग",
  "homes": "घर",
  "shops": "दुकान",
  "businesses": "व्यवसाय",
  "popular": "लोकप्रिय",
  "ready": "तैयार",
  "vehicle": "वाहन",
  "lithium": "लिथियम",
  "mobility": "मोबिलिटी",
  "two": "दो",
  "wheeler": "पहिया",
  "low": "कम",
  "noise": "शोर",
  "clean": "स्वच्छ",
  "energy": "ऊर्जा",
  "pure": "शुद्ध",
  "wave": "वेव",
  "tubular": "ट्यूबुलर",
  "monocrystalline": "मोनोक्रिस्टलाइन",
  "compact": "कॉम्पैक्ट",
  "floor": "फ्लोर",
  "motorcycle": "मोटरसाइकिल",
  "automotive": "ऑटोमोबाइल",
  "bike": "बाइक",
  "hybrid": "हाइब्रिड",
  "panel": "पैनल",
  "solutions": "समाधान",
  "possibilities": "संभावनाएं",
  "motion": "गति",
  "months": "महीने",
  "years": "वर्ष",
  "tall": "टॉल",
  "sine": "साइन",
  "square": "स्क्वायर",
  "mileage": "माइलेज",
  "rickshaw": "रिक्शा",
  "quantity": "मात्रा",
  "mobile": "मोबाइल",
  "complete": "पूरा",
  "address": "पता",
  "city": "शहर",
  "state": "राज्य",
  "pin": "पिन",
  "code": "कोड",
  "payment": "भुगतान",
  "method": "तरीका",
  "cash": "कैश",
  "on": "पर",
  "pay": "भुगतान करें",
  "online": "ऑनलाइन",
  "with": "के साथ",
  "place": "दें",
  "order": "ऑर्डर",
  "placing": "किया जा रहा है",
  "successful": "सफल",
  "thank": "धन्यवाद",
  "continue": "जारी रखें",
  "creating": "बनाया जा रहा है",
  "created": "बन गया",
  "signed": "साइन इन",
  "redirecting": "भेजा जा रहा है",
  "switching": "बदला जा रहा है"
};

function translateHindiText(text) {
  if (hindiTextTranslations[text]) return hindiTextTranslations[text];
  let translated = text;
  Object.keys(hindiTextTranslations)
    .sort((a, b) => b.length - a.length)
    .forEach((phrase) => {
      translated = translated.split(phrase).join(hindiTextTranslations[phrase]);
    });
  Object.keys(hindiWordTranslations)
    .sort((a, b) => b.length - a.length)
    .forEach((word) => {
      const pattern = new RegExp(`\\b${word}\\b`, "gi");
      translated = translated.replace(pattern, hindiWordTranslations[word]);
    });
  return translated;
}

function applyHindiTextNodes(root, language) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => {
    const parent = node.parentElement;
    if (!parent || parent.closest("[data-i18n], [data-i18n-placeholder]")) return;
    if (language === "en") {
      if (node.__dbsOriginalText !== undefined) node.textContent = node.__dbsOriginalText;
      return;
    }
    if (node.__dbsOriginalText === undefined) node.__dbsOriginalText = node.textContent;
    node.textContent = translateHindiText(node.__dbsOriginalText);
  });
  root.querySelectorAll("[placeholder]").forEach((element) => {
    if (element.hasAttribute("data-i18n-placeholder")) return;
    if (language === "en") {
      if (element.__dbsOriginalPlaceholder !== undefined) {
        element.setAttribute("placeholder", element.__dbsOriginalPlaceholder);
      }
      return;
    }
    if (element.__dbsOriginalPlaceholder === undefined) {
      element.__dbsOriginalPlaceholder = element.getAttribute("placeholder");
    }
    element.setAttribute("placeholder", translateHindiText(element.__dbsOriginalPlaceholder));
  });
}

function applyThemePreference() {
  const preferences = getPreferences();
  document.documentElement.classList.toggle("dark-mode", preferences.darkMode === true);
  const toggle = document.getElementById("darkModeToggle");
  if (toggle) toggle.checked = preferences.darkMode === true;
}

function applyLanguagePreference() {
  const preferences = getPreferences();
  const language = preferences.language === "hi" ? "hi" : "en";
  const dictionary = translations[language];
  document.documentElement.lang = language;
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const text = dictionary[element.dataset.i18n];
    if (text) element.textContent = text;
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    const text = dictionary[element.dataset.i18nPlaceholder];
    if (text) element.setAttribute("placeholder", text);
  });
  applyHindiTextNodes(document.body, language);
  const languageSelect = document.getElementById("languageSelect");
  if (languageSelect) languageSelect.value = language;
}

function setupPreferenceControls() {
  const darkModeToggle = document.getElementById("darkModeToggle");
  const languageSelect = document.getElementById("languageSelect");
  if (!darkModeToggle || !languageSelect) return;

  darkModeToggle.checked = getPreferences().darkMode === true;
  darkModeToggle.addEventListener("change", () => {
    const preferences = getPreferences();
    preferences.darkMode = darkModeToggle.checked;
    savePreferences(preferences);
    applyThemePreference();
  });
  languageSelect.addEventListener("change", () => {
    const preferences = getPreferences();
    preferences.language = languageSelect.value;
    savePreferences(preferences);
    applyLanguagePreference();
  });
}

applyThemePreference();
applyLanguagePreference();

function productImageUrl(imageUrl) {
  if (!imageUrl) return "";
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  return `${getApiBaseUrl().replace(/\/api$/, "")}${imageUrl}`;
}

function formatAh(value) {
  const ah = String(value || "").trim();
  return /ah$/i.test(ah) ? ah : ah ? `${ah}Ah` : "";
}

function formatProductSpecs(product) {
  return [
    product.containerType,
    formatAh(product.ah),
    product.warranty
  ].filter(Boolean).join(" ");
}

function productStockStatus(product) {
  if (!Number.isInteger(product.stock)) return "";
  return product.stock > 0 ? `In stock: ${product.stock}` : "Out of stock";
}

function deliveryChargeFor(cartItems) {
  return cartItems.length > 0 ? 200 : 0;
}

const formatPrice = (price) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
}).format(price);

function productPriceDisplay(product) {
  const originalPrice = Number(product.originalPrice);
  const price = Number(product.price);
  const discountPercentage = Number(product.discountPercentage);
  if (originalPrice > price && discountPercentage > 0) {
    return `<span class="discount-percent">↓ ${discountPercentage}%</span><del>${formatPrice(originalPrice)}</del><strong>${formatPrice(price)}</strong>`;
  }
  return `<strong>${formatPrice(price)}</strong>`;
}

function getCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("dbsCart"));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

let cart = getCart();

function saveCart() {
  localStorage.setItem("dbsCart", JSON.stringify(cart));
  document.querySelectorAll("[data-cart-count]").forEach((counter) => {
    counter.textContent = cart.reduce((total, item) => total + item.quantity, 0);
  });
}

function getWishlist() {
  try {
    const saved = JSON.parse(localStorage.getItem("dbsWishlist"));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveWishlist(wishlist) {
  localStorage.setItem("dbsWishlist", JSON.stringify(wishlist));
}

function showToast(message) {
  const toast = document.querySelector("[data-toast]");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2300);
}

function productCard(product) {
  const visual = product.visual === "panel" ? "visual-panel" : `visual-${product.visual}`;
  const imageUrl = productImageUrl(product.imageUrl);
  const isWishlisted = getWishlist().includes(product.id);
  return `<article class="product-card">
    <a class="product-picture" href="product-details.html?id=${encodeURIComponent(product.id)}">
      <span class="product-badge">${escapeHtml(product.tag)}</span>${imageUrl ? `<img class="product-photo" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(product.model)}">` : `<div class="product-visual ${escapeHtml(visual)}"></div>`}
    </a>
    <div class="product-info"><span class="product-brand">${escapeHtml(product.brand)}</span>
      <h3><a href="product-details.html?id=${encodeURIComponent(product.id)}">${escapeHtml(product.name || product.model)}</a></h3>
      <span class="product-type">${escapeHtml(product.type)}</span>
      ${productStockStatus(product) ? `<span class="product-stock ${product.stock === 0 ? "out-of-stock" : ""}">${escapeHtml(productStockStatus(product))}</span>` : ""}
      <div class="product-bottom"><span class="product-price">${productPriceDisplay(product)}</span>
        <button class="card-wishlist-button" type="button" data-card-wishlist="${escapeHtml(product.id)}" aria-label="Toggle wishlist" aria-pressed="${isWishlisted}">${isWishlisted ? "♥" : "♡"}</button>
      </div>
      <div class="product-card-actions">
        <a class="details-link" href="product-details.html?id=${encodeURIComponent(product.id)}">View details</a>
        <button class="add-button" type="button" data-add="${escapeHtml(product.id)}" ${product.stock === 0 ? "disabled" : ""}>+ <span data-i18n="add">Add</span></button>
      </div>
    </div>
  </article>`;
}

function renderBrandCards() {
  const brandList = document.querySelector("[data-brand-list]");
  if (!brandList) return;
  const brands = [...new Set(products.map((product) => product.brand).filter(Boolean))].sort();
  brandList.innerHTML = brands.length
    ? brands.map((brand) => `
      <a class="brand-card" href="products.html?brand=${encodeURIComponent(brand)}">
        <b>${escapeHtml(brand)}</b>
        <small data-i18n="viewProducts">VIEW PRODUCTS</small>
      </a>`).join("")
    : '<p data-i18n="noProductsAvailable">No products are currently available.</p>';
  applyLanguagePreference();
}

document.querySelectorAll("[data-featured-products]").forEach((grid) => {
  grid.innerHTML = '<p data-i18n="loadingProducts">Loading products...</p>';
});

const productGrid = document.getElementById("productGrid");
let refreshProductList = () => {};
if (productGrid) {
  const search = document.getElementById("productSearch");
  const brandFilter = document.getElementById("brandFilter");
  const categoryFilter = document.getElementById("categoryFilter");
  const productTypeFilter = document.getElementById("productTypeFilter");
  const capacityFilter = document.getElementById("capacityFilter");
  const warrantyFilter = document.getElementById("warrantyFilter");
  const minPriceFilter = document.getElementById("minPriceFilter");
  const maxPriceFilter = document.getElementById("maxPriceFilter");
  const sortProducts = document.getElementById("sortProducts");
  const compactProductGrid = document.getElementById("compactProductGrid");
  const settingsDialog = document.getElementById("settingsDialog");
  const filterDialog = document.getElementById("filterDialog");
  const activeFilterCount = document.querySelector("[data-active-filter-count]");
  const productTypeLabel = document.getElementById("productTypeLabel");
  const productPagination = document.getElementById("productPagination");
  const pageSize = 6;
  let currentPage = 1;
  const params = new URLSearchParams(window.location.search);
  const requestedProductType = params.get("type") || "all";
  const categoryProductTypes = {
    Battery: [
      "Inverter Battery",
      "Lithium Battery",
      "Solar Battery",
      "Automotive Battery",
      "E-Rickshaw Battery",
      "Bike Battery",
      "UPS Battery"
    ],
    Inverter: [
      "Square Wave Inverter",
      "Sine Wave Inverter",
      "Solar Inverter",
      "High Capacity Inverter"
    ],
    Solar: [
      "Polycrystalline Panels",
      "Mono PERC Panels",
      "Bifacial Solar Panel",
      "Thin-film Solar Panel"
    ],
  };
  search.value = params.get("q") || "";
  brandFilter.value = params.get("brand") || "all";
  categoryFilter.value = params.get("category") || "all";
  productTypeFilter.value = requestedProductType;
  minPriceFilter.value = params.get("minPrice") || "";
  maxPriceFilter.value = params.get("maxPrice") || "";

  function loadProductSettings() {
    try {
      const settings = JSON.parse(localStorage.getItem("dbs_product_settings")) || {};
      sortProducts.value = settings.sort || "featured";
      compactProductGrid.checked = settings.compact === true;
    } catch {
      sortProducts.value = "featured";
      compactProductGrid.checked = false;
    }
  }

  function applyProductSettings() {
    productGrid.classList.toggle("compact-grid", compactProductGrid.checked);
    localStorage.setItem("dbs_product_settings", JSON.stringify({
      sort: sortProducts.value,
      compact: compactProductGrid.checked
    }));
  }

  function updateFilterCount() {
    const count = [
      brandFilter.value !== "all",
      categoryFilter.value !== "all",
      productTypeFilter.value !== "all",
      capacityFilter.value !== "all",
      warrantyFilter.value !== "all",
      minPriceFilter.value !== "",
      maxPriceFilter.value !== ""
    ].filter(Boolean).length;
    activeFilterCount.hidden = count === 0;
    activeFilterCount.textContent = String(count);
  }

  function populateProductTypeOptions() {
    const currentType = productTypeFilter.value || requestedProductType;
    const availableProducts = categoryFilter.value === "all"
      ? products
      : products.filter((product) => product.category === categoryFilter.value);
    const knownTypes = categoryFilter.value === "all"
      ? Object.values(categoryProductTypes).flat()
      : categoryProductTypes[categoryFilter.value] || [];
    const productTypes = [...new Set([
      ...knownTypes,
      ...availableProducts.map((product) => product.type)
    ])].sort();
    productTypeFilter.innerHTML = '<option value="all">All Product Types</option>';
    productTypeFilter.insertAdjacentHTML("beforeend", productTypes.map((type) =>
      `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`).join(""));
    productTypeFilter.value = productTypes.includes(currentType) ? currentType : "all";
    productTypeLabel.childNodes[0].textContent = categoryFilter.value === "Battery"
      ? "Battery type"
      : categoryFilter.value === "all"
        ? "Battery / product type"
        : `${categoryFilter.value} type`;
  }

  function populateBatteryFilters() {
    const currentCapacity = capacityFilter.value || "all";
    const currentWarranty = warrantyFilter.value || "all";
    const batteryProducts = products.filter((product) => product.category === "Battery");
    const capacities = [...new Set(batteryProducts.map((product) => formatAh(product.ah)).filter(Boolean))].sort(
      (a, b) => Number.parseFloat(a) - Number.parseFloat(b)
    );
    const warranties = [...new Set(batteryProducts.map((product) => product.warranty).filter(Boolean))].sort();
    capacityFilter.innerHTML = '<option value="all">All Capacities</option>';
    capacityFilter.insertAdjacentHTML("beforeend", capacities.map((capacity) =>
      `<option value="${escapeHtml(capacity)}">${escapeHtml(capacity)}</option>`).join(""));
    warrantyFilter.innerHTML = '<option value="all">All Warranties</option>';
    warrantyFilter.insertAdjacentHTML("beforeend", warranties.map((warranty) =>
      `<option value="${escapeHtml(warranty)}">${escapeHtml(warranty)}</option>`).join(""));
    capacityFilter.value = capacities.includes(currentCapacity) ? currentCapacity : "all";
    warrantyFilter.value = warranties.includes(currentWarranty) ? currentWarranty : "all";
    document.querySelectorAll("[data-battery-filter]").forEach((field) => {
      field.hidden = categoryFilter.value !== "Battery";
    });
  }

  function selectCategory(category) {
    currentPage = 1;
    categoryFilter.value = category;
    document.querySelectorAll("[data-category-filter]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.categoryFilter === category));
    });
    populateProductTypeOptions();
  }

  function resetFilters() {
    brandFilter.value = "all";
    selectCategory("all");
    productTypeFilter.value = "all";
    capacityFilter.value = "all";
    warrantyFilter.value = "all";
    minPriceFilter.value = "";
    maxPriceFilter.value = "";
    updateFilterCount();
    renderProducts();
  }

  const renderProducts = () => {
    if (productsLoadError) {
      productGrid.hidden = true;
      document.getElementById("emptyProducts").hidden = true;
      document.getElementById("productResultCount").textContent = "Unable to load products. Please try again later.";
      return;
    }
    if (!productsLoaded) {
      productGrid.hidden = true;
      document.getElementById("emptyProducts").hidden = true;
      document.getElementById("productResultCount").textContent = productsLoadError
        ? "Unable to load products. Please try again later."
        : "Loading products...";
      return;
    }
    populateProductTypeOptions();
    populateBatteryFilters();

    const query = search.value.trim().toLowerCase();
    const normalizedQuery = query.match(/^(\d+(?:\.\d+)?)\s*ah$/)
      ? query.replace(/\s*ah$/, "")
      : query;
    const minPrice = Number(minPriceFilter.value);
    const maxPrice = Number(maxPriceFilter.value);
    const filtered = products.filter((product) => {
      const text = [
        product.brand,
        product.model,
        product.category,
        product.type,
        product.tag,
        formatAh(product.ah),
        product.warranty,
        product.containerType
      ].join(" ").toLowerCase();
      return (brandFilter.value === "all" || product.brand === brandFilter.value)
        && (categoryFilter.value === "all" || product.category === categoryFilter.value)
        && (productTypeFilter.value === "all" || product.type === productTypeFilter.value)
        && (capacityFilter.value === "all" || formatAh(product.ah) === capacityFilter.value)
        && (warrantyFilter.value === "all" || product.warranty === warrantyFilter.value)
        && (!minPriceFilter.value || product.price >= minPrice)
        && (!maxPriceFilter.value || product.price <= maxPrice)
        && text.includes(normalizedQuery);
    });
    if (sortProducts.value === "price-low") filtered.sort((a, b) => a.price - b.price);
    if (sortProducts.value === "price-high") filtered.sort((a, b) => b.price - a.price);
    if (sortProducts.value === "name") filtered.sort((a, b) => a.model.localeCompare(b.model));
    const pageCount = Math.ceil(filtered.length / pageSize);
    currentPage = Math.min(currentPage, Math.max(pageCount, 1));
    const pageStart = (currentPage - 1) * pageSize;
    productGrid.innerHTML = filtered.slice(pageStart, pageStart + pageSize).map(productCard).join("");
    productPagination.innerHTML = pageCount > 1
      ? Array.from({ length: pageCount }, (_, index) => {
          const page = index + 1;
          return `<button type="button" data-page="${page}" ${page === currentPage ? 'aria-current="page"' : ""}>${page}</button>`;
        }).join("")
      : "";
    productPagination.querySelectorAll("[data-page]").forEach((button) => {
      button.addEventListener("click", () => {
        currentPage = Number(button.dataset.page);
        renderProducts();
        productGrid.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
    applyLanguagePreference();
    document.getElementById("productResultCount").textContent = `Showing ${filtered.length} of ${products.length} products`;
    document.getElementById("emptyProducts").hidden = filtered.length !== 0;
    productGrid.hidden = filtered.length === 0;
  };

  search.addEventListener("input", () => {
    currentPage = 1;
    renderProducts();
  });
  document.querySelector("[data-open-settings]").addEventListener("click", () => settingsDialog.showModal());
  document.querySelector("[data-open-filter]").addEventListener("click", () => filterDialog.showModal());
  document.querySelectorAll("[data-category-filter]").forEach((button) => {
    button.addEventListener("click", () => selectCategory(button.dataset.categoryFilter));
  });
  document.querySelectorAll("[data-close-dialog]").forEach((button) => {
    button.addEventListener("click", () => document.getElementById(button.dataset.closeDialog).close());
  });
  document.getElementById("settingsForm").addEventListener("submit", (event) => {
    event.preventDefault();
    currentPage = 1;
    applyProductSettings();
    settingsDialog.close();
    renderProducts();
  });
  document.getElementById("filterForm").addEventListener("submit", (event) => {
    event.preventDefault();
    currentPage = 1;
    updateFilterCount();
    filterDialog.close();
    renderProducts();
  });
  document.getElementById("resetProductFilters").addEventListener("click", resetFilters);
  refreshProductList = renderProducts;
  document.getElementById("clearProductFilters").addEventListener("click", () => {
    search.value = "";
    resetFilters();
    renderProducts();
  });
  capacityFilter.addEventListener("change", () => {
    currentPage = 1;
  });
  warrantyFilter.addEventListener("change", () => {
    currentPage = 1;
  });
  loadProductSettings();
  applyProductSettings();
  updateFilterCount();
  selectCategory(categoryFilter.value);
  renderProducts();
}

const detailsContainer = document.getElementById("productDetails");
function renderProductDetails() {
  if (!detailsContainer) return;
  if (productsLoadError) {
    detailsContainer.textContent = "Unable to load this product. Please try again later.";
    return;
  }
  if (!productsLoaded) {
    detailsContainer.textContent = "Loading product...";
    return;
  }

  const product = products.find((item) => item.id === Number(new URLSearchParams(window.location.search).get("id")));
  if (!product) {
    detailsContainer.innerHTML = '<div class="empty-state"><h1>Product not found</h1><a class="text-link" href="products.html">Back to products</a></div>';
  } else {
    const visual = product.visual === "panel" ? "visual-panel" : `visual-${product.visual}`;
    const imageUrl = productImageUrl(product.imageUrl);
    detailsContainer.innerHTML = `<div class="product-details">
      <div class="details-visual">${imageUrl ? `<img class="details-photo" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(product.model)}">` : `<div class="product-visual ${escapeHtml(visual)}"></div>`}</div>
      <div><span class="eyebrow">${escapeHtml(product.brand)}</span><h1>${escapeHtml(product.name || product.model)}</h1>
      <p class="product-type">${escapeHtml(product.category)} / ${escapeHtml(product.type)}</p><span class="details-price">${productPriceDisplay(product)}</span>
      ${product.sku ? `<p class="product-sku">SKU: ${escapeHtml(product.sku)}</p>` : ""}
      <p>${escapeHtml(formatProductSpecs(product))}</p>
      ${productStockStatus(product) ? `<p class="product-stock ${product.stock === 0 ? "out-of-stock" : ""}">${escapeHtml(productStockStatus(product))}</p>` : ""}
      <p>Reliable ${escapeHtml(product.brand)} power solution for dependable everyday use.</p>
      <div class="detail-quantity"><button type="button" data-detail-quantity-change="-1" aria-label="Decrease quantity">−</button><input type="number" min="1" max="${Number.isInteger(product.stock) ? Math.max(1, product.stock) : 99}" value="1" data-detail-quantity aria-label="Quantity"><button type="button" data-detail-quantity-change="1" aria-label="Increase quantity">+</button></div>
      <div class="detail-actions"><button class="primary-button" type="button" data-add="${escapeHtml(product.id)}" ${product.stock === 0 ? "disabled" : ""}>Add to cart <span>→</span></button><button class="secondary-button" type="button" data-buy-now="${escapeHtml(product.id)}" ${product.stock === 0 ? "disabled" : ""}>Buy now</button><button class="wishlist-button" type="button" data-wishlist="${escapeHtml(product.id)}" aria-pressed="false">♡ Wishlist</button></div>
      ${product.datasheetUrl ? `<p><a class="text-link" href="${escapeHtml(productImageUrl(product.datasheetUrl))}" target="_blank" rel="noopener">Download datasheet</a></p>` : ""}
      <p><a class="text-link" href="products.html">← Back to products</a></p></div></div>`;
    detailsContainer.insertAdjacentHTML("beforeend", `
      <div class="product-assurance" aria-label="Product assurance">
        <div><span>✓</span><strong>Brand support</strong></div>
        <div><span>🚚</span><strong>Delivery</strong></div>
        <div><span>✓</span><strong>Assured</strong></div>
      </div>
      <div class="product-information">
        <details class="product-info-section" open>
          <summary>
            <span><strong>Product highlights</strong><small>Key product attributes and feature details</small></span>
            <span class="accordion-chevron" aria-hidden="true"></span>
          </summary>
          <div class="product-info-content">
            <ul>
              <li>${escapeHtml(product.brand)} ${escapeHtml(product.category.toLowerCase())} solution</li>
              <li>${escapeHtml(product.type)}</li>
              ${product.ah ? `<li>${escapeHtml(formatAh(product.ah))} capacity</li>` : ""}
              <li>${escapeHtml(product.warranty)} warranty</li>
              <li>${escapeHtml(product.containerType)} design</li>
            </ul>
          </div>
        </details>
        <details class="product-info-section">
          <summary>
            <span><strong>All details</strong><small>Features, description and specifications</small></span>
            <span class="accordion-chevron" aria-hidden="true"></span>
          </summary>
          <div class="product-info-content">
            <div class="detail-tabs" role="tablist" aria-label="Product details">
              <button type="button" role="tab" data-detail-tab="use-case" aria-selected="false">Use case</button>
              <button type="button" role="tab" data-detail-tab="specifications" aria-selected="false">Specifications</button>
              <button type="button" role="tab" data-detail-tab="description" aria-selected="true">Description</button>
              <button type="button" role="tab" data-detail-tab="warranty" aria-selected="false">Warranty</button>
              <button type="button" role="tab" data-detail-tab="manufacturer" aria-selected="false">Manufacturer</button>
            </div>
            <div class="detail-tab-panel" data-detail-panel="use-case" hidden>
              <p>${escapeHtml(product.category === "Battery"
                ? `Suitable for reliable ${product.type.toLowerCase()} applications and everyday power backup.`
                : `Suitable for ${product.type.toLowerCase()} use in homes, shops and businesses.`)}</p>
            </div>
            <div class="detail-tab-panel" data-detail-panel="specifications" hidden>
              <dl class="specification-details">
                ${window.DBS_SPECIFICATIONS ? window.DBS_SPECIFICATIONS.displayRows(product) : ""}
                <div><dt>Brand</dt><dd>${escapeHtml(product.brand)}</dd></div>
                <div><dt>Product Type</dt><dd>${escapeHtml(product.type)}</dd></div>
                <div><dt>Capacity</dt><dd>${escapeHtml(product.ah ? formatAh(product.ah) : "Not specified")}</dd></div>
                <div><dt>Voltage</dt><dd>${escapeHtml(product.voltage || "Not specified")}</dd></div>
                <div><dt>Battery Technology</dt><dd>${escapeHtml(product.batteryTechnology || product.containerType || "Not specified")}</dd></div>
                <div><dt>Battery Type</dt><dd>${escapeHtml(product.batteryType || product.type || "Not specified")}</dd></div>
                <div><dt>Warranty</dt><dd>${escapeHtml(product.warranty)}</dd></div>
              </dl>
            </div>
            <div class="detail-tab-panel" data-detail-panel="description">
              <p>${escapeHtml(product.description || `Reliable ${product.brand} ${product.category.toLowerCase()} solution designed for dependable everyday performance.`)}</p>
            </div>
            <div class="detail-tab-panel" data-detail-panel="warranty" hidden>
              <p>${escapeHtml(product.warranty)} warranty.</p>
            </div>
            <div class="detail-tab-panel" data-detail-panel="manufacturer" hidden>
              <dl class="manufacturer-details">
                <div><dt>Manufacturer Name</dt><dd>${escapeHtml(product.manufacturerName || product.brand)}</dd></div>
                <div><dt>Brand Name</dt><dd>${escapeHtml(product.brandName || product.brand)}</dd></div>
                <div><dt>Country of Origin</dt><dd>${escapeHtml(product.countryOfOrigin || "Not specified")}</dd></div>
                <div><dt>Manufacturer Address</dt><dd>${escapeHtml(product.manufacturerAddress || "Not specified")}</dd></div>
                <div><dt>Manufacturer Email</dt><dd>${emailLinkHtml(product.manufacturerEmail)}</dd></div>
                <div><dt>Manufacturer Phone</dt><dd>${escapeHtml(product.manufacturerPhone || "Not specified")}</dd></div>
                <div><dt>Website</dt><dd>${websiteLinkHtml(product.website)}</dd></div>
                <div><dt>Manufacturer GSTIN</dt><dd>${escapeHtml(product.manufacturerGSTIN || "Not specified")}</dd></div>
                <div><dt>Customer Care Details</dt><dd>${escapeHtml(product.customerCareDetails || "Not specified")}</dd></div>
                <div><dt>Warranty Provider</dt><dd>${escapeHtml(product.warrantyProvider || product.brand)}</dd></div>
              </dl>
            </div>
          </div>
        </details>
      </div>`);

    detailsContainer.querySelectorAll("[data-detail-tab]").forEach((tab) => {
      tab.addEventListener("click", () => {
        detailsContainer.querySelectorAll("[data-detail-tab]").forEach((item) => {
          item.setAttribute("aria-selected", String(item === tab));
        });
        detailsContainer.querySelectorAll("[data-detail-panel]").forEach((panel) => {
          panel.hidden = panel.dataset.detailPanel !== tab.dataset.detailTab;
        });
      });
    });

    const quantityInput = detailsContainer.querySelector("[data-detail-quantity]");
    detailsContainer.querySelectorAll("[data-detail-quantity-change]").forEach((button) => {
      button.addEventListener("click", () => {
        const maxQuantity = Number(quantityInput.max) || 99;
        const next = Math.min(maxQuantity, Math.max(1, Number(quantityInput.value) + Number(button.dataset.detailQuantityChange)));
        quantityInput.value = String(next);
      });
    });
    quantityInput.addEventListener("change", () => {
      quantityInput.value = String(Math.min(Number(quantityInput.max) || 99, Math.max(1, Number(quantityInput.value) || 1)));
    });
    detailsContainer.querySelector("[data-buy-now]").addEventListener("click", () => {
      const quantity = Math.min(Number(quantityInput.max) || 99, Math.max(1, Number(quantityInput.value) || 1));
      cart = [{ ...product, quantity }];
      saveCart();
      window.location.href = "checkout.html";
    });
    const wishlistButton = detailsContainer.querySelector("[data-wishlist]");
    const wishlist = getWishlist();
    const isWishlisted = wishlist.includes(product.id);
    wishlistButton.setAttribute("aria-pressed", String(isWishlisted));
    wishlistButton.textContent = isWishlisted ? "♥ Wishlist" : "♡ Wishlist";
    wishlistButton.addEventListener("click", () => {
      const current = getWishlist();
      const index = current.indexOf(product.id);
      if (index >= 0) current.splice(index, 1);
      else current.push(product.id);
      saveWishlist(current);
      const saved = current.includes(product.id);
      wishlistButton.setAttribute("aria-pressed", String(saved));
      wishlistButton.textContent = saved ? "♥ Wishlist" : "♡ Wishlist";
      showToast(saved ? "Added to wishlist" : "Removed from wishlist");
    });

    const related = products.filter((item) => item.id !== product.id
      && (item.category === product.category || item.brand === product.brand)).slice(0, 3);
    if (related.length) {
      detailsContainer.insertAdjacentHTML("beforeend", `
        <section class="related-products"><div class="section-heading"><div><span class="eyebrow">RELATED PRODUCTS</span><h2>More products you may like</h2></div></div>
        <div class="product-grid">${related.map(productCard).join("")}</div></section>`);
      applyLanguagePreference();
    }
  }
}

async function loadProducts() {
  if (!document.querySelector("[data-featured-products], #productGrid, #productDetails")) return;
  try {
    if (detailsContainer && !productGrid && !document.querySelector("[data-featured-products]")) {
      const productId = new URLSearchParams(window.location.search).get("id");
      const result = await requestApi(`products/${encodeURIComponent(productId || "")}`);
      if (!result.product) throw new Error("The product API returned invalid data");
      products = [result.product];
    } else {
      const result = await requestApi("products");
      if (!Array.isArray(result.products)) throw new Error("The product API returned invalid data");
      products = result.products;
    }
  } catch (error) {
    productsLoadError = true;
    console.error("Unable to load products:", error);
  }
  productsLoaded = true;

  document.querySelectorAll("[data-featured-products]").forEach((grid) => {
    grid.innerHTML = productsLoadError
      ? '<p data-i18n="unableToLoadProducts">Unable to load products. Please try again later.</p>'
      : products.length
        ? products.slice(0, 6).map(productCard).join("")
        : '<p data-i18n="noProductsAvailable">No products are currently available.</p>';
  });
  renderBrandCards();
  refreshProductList();
  renderProductDetails();
  applyLanguagePreference();
}

function renderCart() {
  const content = document.getElementById("cartContent");
  if (!content) return;
  const empty = document.getElementById("emptyCart");
  if (cart.length === 0) {
    content.hidden = true;
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  content.hidden = false;
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryCharge = deliveryChargeFor(cart);
  content.innerHTML = `<div class="cart-layout"><section class="cart-products"><h2>Your products</h2>
    ${cart.map((item) => `<div class="cart-item"><div><h3>${escapeHtml(item.model)}</h3><p>${escapeHtml(item.brand)} · ${escapeHtml(item.type)}</p><strong>${formatPrice(item.price)}</strong></div>
    <div class="quantity"><button type="button" data-quantity="${item.id}" data-change="-1" aria-label="Decrease quantity">−</button><strong>${item.quantity}</strong><button type="button" data-quantity="${item.id}" data-change="1" aria-label="Increase quantity">+</button></div>
    <button class="remove-btn" type="button" data-remove="${item.id}">Remove</button></div>`).join("")}</section>
    <aside class="order-summary"><h2>Order summary</h2><div class="summary-row"><span>Subtotal</span><strong>${formatPrice(subtotal)}</strong></div><div class="summary-row"><span>Delivery</span><strong>${formatPrice(deliveryCharge)}</strong></div><div class="summary-row summary-total"><span>Total</span><strong>${formatPrice(subtotal + deliveryCharge)}</strong></div><a class="primary-button summary-button" href="checkout.html">Proceed to checkout →</a><a class="continue-shopping" href="products.html">← Continue shopping</a></aside></div>`;
  applyLanguagePreference();
}

const NOT_DELIVERABLE_MESSAGE = "Sorry! Delivery is currently available only in Bariya Village, Ballia, Uttar Pradesh. Your location is outside our delivery service area.";

function normalizeDeliveryPlace(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeDeliveryVillage(value) {
  return normalizeDeliveryPlace(value)
    .replace(/^village\s+/, "")
    .replace(/\s+village$/, "")
    .trim();
}

function checkDeliveryAvailability({ country, state, district, village }) {
  const normCountry = normalizeDeliveryPlace(country || "India");
  const normState = normalizeDeliveryPlace(state);
  const normDistrict = normalizeDeliveryPlace(district);
  const normVillage = normalizeDeliveryVillage(village);

  if (!normVillage || !normDistrict || !normState) {
    return { status: "pending", deliverable: false, label: "Check Delivery", message: "Enter your village, district, and state to verify delivery availability (currently serving Bariya Village, Ballia, Uttar Pradesh only)." };
  }

  const isIndia = normCountry === "india" || normCountry === "in";
  const isUP = normState === "uttar pradesh" || normState === "up";
  const isBallia = normDistrict === "ballia";
  const isBariya = normVillage === "bariya";

  if (isIndia && isUP && isBallia && isBariya) {
    return { status: "deliverable", deliverable: true, label: "Deliverable", message: "Delivery is available for Bariya Village, Ballia, Uttar Pradesh." };
  }

  return { status: "not-deliverable", deliverable: false, label: "Not Deliverable", message: NOT_DELIVERABLE_MESSAGE };
}

function renderCheckout() {
  const container = document.getElementById("checkoutContent");
  if (!container) return;
  if (cart.length === 0) {
    container.innerHTML = '<div class="empty-cart"><h2>Your cart is empty</h2><a class="primary-button" href="products.html">Explore products</a></div>';
    return;
  }
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryCharge = deliveryChargeFor(cart);
  container.innerHTML = `<div class="checkout-layout"><form class="checkout-form" id="checkoutForm">
    <label>Full name<input name="name" maxlength="100" placeholder="Enter your full name" required></label>
    <div class="form-row"><label>Mobile number<input name="phone" type="tel" pattern="[6-9][0-9]{9}" maxlength="10" placeholder="10-digit mobile number" required></label><label>Email (optional)<input name="email" type="email" placeholder="you@example.com"></label></div>
    <label>Complete address (House No. / Landmark)<textarea name="address" maxlength="500" placeholder="House number, street, nearby landmark" required></textarea></label>
    <div class="form-row"><label>Village<input name="village" maxlength="100" placeholder="Bariya" required></label><label>District<input name="district" maxlength="100" placeholder="Ballia" required></label></div>
    <div class="form-row"><label>State<input name="state" maxlength="100" placeholder="Uttar Pradesh" required></label><label>Country<input name="country" maxlength="60" value="India" required></label></div>
    <label>PIN code<input name="pincode" pattern="[0-9]{6}" maxlength="6" placeholder="6-digit PIN code" required></label>
    <div class="delivery-status" id="deliveryStatus" aria-live="polite">
      <span class="delivery-badge">Delivery Area</span>
      <p>Enter your village, district, and state to verify delivery availability (currently serving Bariya Village, Ballia, Uttar Pradesh only).</p>
    </div>
    <fieldset class="payment-box"><legend>Payment method</legend>
      <label class="payment-option"><input type="radio" name="paymentMethod" value="Cash on Delivery" checked> Cash on Delivery</label>
      <label class="payment-option"><input type="radio" name="paymentMethod" value="UPI"> Pay securely with UPI (PhonePe, Google Pay, Paytm, BHIM)</label>
      <label class="payment-option"><input type="radio" name="paymentMethod" value="Bank Account"> Pay from Bank Account (Net Banking)</label>
    </fieldset>
    <button class="primary-button summary-button" id="placeOrderButton" type="submit">Place order →</button><p class="form-message" id="checkoutMessage" aria-live="polite"></p>
  </form><aside class="order-summary"><h2>Your order</h2>${cart.map((item) => `<div class="order-product"><h4>${escapeHtml(item.model)}</h4><p>Quantity: ${item.quantity} · ${formatPrice(item.price * item.quantity)}</p></div>`).join("")}<div class="summary-row"><span>Delivery</span><strong>${formatPrice(deliveryCharge)}</strong></div><div class="summary-row summary-total"><span>Total</span><strong>${formatPrice(subtotal + deliveryCharge)}</strong></div></aside></div>`;
  applyLanguagePreference();

  const form = document.getElementById("checkoutForm");
  const deliveryStatus = document.getElementById("deliveryStatus");
  const submitButton = document.getElementById("placeOrderButton");
  const message = document.getElementById("checkoutMessage");

  const setCheckoutMessage = (text, kind = "") => {
    message.textContent = text;
    message.className = kind ? `form-message is-${kind}` : "form-message";
  };

  const updateDeliveryStatus = () => {
    const check = checkDeliveryAvailability({
      country: form.elements.country.value,
      state: form.elements.state.value,
      district: form.elements.district.value,
      village: form.elements.village.value
    });

    deliveryStatus.className = `delivery-status${check.status === "deliverable" ? " is-deliverable" : check.status === "not-deliverable" ? " is-not-deliverable" : ""}`;
    deliveryStatus.innerHTML = `<span class="delivery-badge">${escapeHtml(check.label)}</span><p>${escapeHtml(check.message)}</p>`;
    submitButton.disabled = check.status === "not-deliverable";
    if (check.status === "not-deliverable") {
      setCheckoutMessage(NOT_DELIVERABLE_MESSAGE, "error");
    } else if (message.textContent === NOT_DELIVERABLE_MESSAGE) {
      setCheckoutMessage("");
    }
    return check;
  };

  ["village", "district", "state", "country"].forEach((field) => {
    form.elements[field].addEventListener("input", updateDeliveryStatus);
    form.elements[field].addEventListener("change", updateDeliveryStatus);
  });
  updateDeliveryStatus();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const customer = {
      name: String(formData.get("name") || "").trim(),
      phone: String(formData.get("phone") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      address: String(formData.get("address") || "").trim(),
      village: String(formData.get("village") || "").trim(),
      district: String(formData.get("district") || "").trim(),
      city: String(formData.get("district") || "").trim(),
      state: String(formData.get("state") || "").trim(),
      country: String(formData.get("country") || "India").trim(),
      pincode: String(formData.get("pincode") || "").trim()
    };

    if (!customer.name || !/^[6-9]\d{9}$/.test(customer.phone) || !customer.address
      || !customer.village || !customer.district || !customer.state || !/^\d{6}$/.test(customer.pincode)) {
      setCheckoutMessage("Please enter valid name, 10-digit mobile number, address, village, district, state, and 6-digit PIN code.", "error");
      return;
    }

    const deliveryCheck = updateDeliveryStatus();
    if (!deliveryCheck.deliverable) {
      setCheckoutMessage(NOT_DELIVERABLE_MESSAGE, "error");
      return;
    }

    submitButton.disabled = true;
    setCheckoutMessage("Placing your order...");
    try {
      const paymentMethod = formData.get("paymentMethod");
      const result = await requestApi("orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer,
          products: cart.map(({ id, quantity }) => ({ id, quantity })),
          paymentMethod
        })
      });
      if (["UPI", "Bank Account"].includes(paymentMethod)) {
        if (typeof window.Razorpay !== "function" || !result.order.razorpay) {
          throw new Error("Online payment is unavailable. Please try Cash on Delivery or try again later.");
        }
        const checkout = new window.Razorpay({
          key: result.order.razorpay.keyId,
          amount: result.order.razorpay.amount,
          currency: result.order.razorpay.currency,
          name: "DBS Power Solutions",
          description: `Order ${result.order.orderId}`,
          order_id: result.order.razorpay.orderId,
          prefill: { name: customer.name, email: customer.email, contact: customer.phone },
          config: {
            display: {
              blocks: {
                ...(paymentMethod === "UPI"
                  ? { upi: { name: "UPI", instruments: [{ method: "upi" }] } }
                  : { bank: { name: "Bank Account", instruments: [{ method: "netbanking" }] } })
              },
              sequence: [paymentMethod === "UPI" ? "block.upi" : "block.bank"],
              preferences: { show_default_blocks: false }
            }
          },
          handler: async (payment) => {
            try {
              const verified = await requestApi(`orders/${encodeURIComponent(result.order.orderId)}/verify-payment`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payment)
              });
              cart = [];
              saveCart();
              showCheckoutSuccess(customer, verified.order);
            } catch (error) {
              setCheckoutMessage(`${error.message || "Payment verification failed."} Contact support with order ${result.order.orderId} if you were charged.`, "error");
              submitButton.disabled = false;
            }
          },
          modal: {
            ondismiss: () => {
              setCheckoutMessage("Payment was not completed. Your cart is unchanged.", "error");
              submitButton.disabled = false;
            }
          }
        });
        checkout.on("payment.failed", (payment) => {
          setCheckoutMessage(payment.error.description || "Payment failed. Please try again.", "error");
          submitButton.disabled = false;
        });
        setCheckoutMessage("Complete payment in the secure checkout window...");
        checkout.open();
        return;
      }
      cart = [];
      saveCart();
      showCheckoutSuccess(customer, result.order);
    } catch (error) {
      setCheckoutMessage(error.message || "Unable to connect to the server. Please try again.", "error");
      updateDeliveryStatus();
    }
  });
}

function showCheckoutSuccess(customer, order) {
  document.getElementById("checkoutContent").innerHTML = `<div class="success-box"><div class="success-icon">✅</div><h1>${order.paymentStatus === "Paid" ? "Payment successful!" : "Order placed successfully!"}</h1><p>Thank you ${escapeHtml(customer.name)}.</p><p>Order ID: ${escapeHtml(order.orderId)}</p><a class="primary-button" href="index.html">Continue shopping</a></div>`;
  applyLanguagePreference();
}

document.addEventListener("click", (event) => {
  const cardWishlistButton = event.target.closest("[data-card-wishlist]");
  if (cardWishlistButton) {
    const productId = Number(cardWishlistButton.dataset.cardWishlist);
    const wishlist = getWishlist();
    const index = wishlist.indexOf(productId);
    if (index >= 0) wishlist.splice(index, 1);
    else wishlist.push(productId);
    saveWishlist(wishlist);
    const saved = wishlist.includes(productId);
    cardWishlistButton.setAttribute("aria-pressed", String(saved));
    cardWishlistButton.textContent = saved ? "♥" : "♡";
    showToast(saved ? "Added to wishlist" : "Removed from wishlist");
    document.querySelectorAll("[data-wishlist-count]").forEach((counter) => {
      counter.textContent = String(wishlist.length);
    });
  }

  const addButton = event.target.closest("[data-add]");
  if (addButton) {
    const product = products.find((item) => item.id === Number(addButton.dataset.add));
    if (!product) return;
    const quantityInput = addButton.closest(".product-details")
      ? addButton.closest(".product-details").querySelector("[data-detail-quantity]")
      : null;
    const quantity = quantityInput
      ? Math.min(Number(quantityInput.max) || 99, Math.max(1, Number(quantityInput.value) || 1))
      : 1;
    const existing = cart.find((item) => item.id === product.id);
    if (existing) existing.quantity += quantity;
    else cart.push({ ...product, quantity });
    saveCart();
    showToast(`${product.model} added to cart`);
  }

  const quantityButton = event.target.closest("[data-quantity]");
  if (quantityButton) {
    const id = Number(quantityButton.dataset.quantity);
    const item = cart.find((product) => product.id === id);
    if (item) item.quantity += Number(quantityButton.dataset.change);
    cart = cart.filter((product) => product.quantity > 0);
    saveCart();
    renderCart();
  }

  const removeButton = event.target.closest("[data-remove]");
  if (removeButton) {
    cart = cart.filter((product) => product.id !== Number(removeButton.dataset.remove));
    saveCart();
    renderCart();
  }
});

document.querySelectorAll("[data-search]").forEach((button) => {
  button.addEventListener("click", () => {
    window.location.href = `products.html?q=${encodeURIComponent(button.dataset.search)}`;
  });
});

const homeSearch = document.getElementById("homeSearch");
if (homeSearch) {
  homeSearch.addEventListener("submit", (event) => {
    event.preventDefault();
    window.location.href = `products.html?q=${encodeURIComponent(document.getElementById("homeSearchInput").value.trim())}`;
  });
}

function setupPowerCalculators() {
  const backupForm = document.getElementById("backupCalculator");
  const backupResult = document.getElementById("backupResult");
  if (backupForm && backupResult) {
    backupForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!backupForm.reportValidity()) return;
      const values = Object.fromEntries(new FormData(backupForm).entries());
      const fans = Number(values.fans) || 0;
      const lights = Number(values.lights) || 0;
      const tv = Number(values.tv) || 0;
      const refrigerator = Number(values.refrigerator) || 0;
      const otherLoad = Number(values.otherLoad) || 0;
      const backupHours = Number(values.backupHours) || 0;
      const loadWatts = fans * 75 + lights * 10 + tv * 120 + refrigerator * 150 + otherLoad;
      const inverterVa = loadWatts > 0 ? Math.ceil((loadWatts * 1.25 / 0.8) / 100) * 100 : 0;
      const batteryAh = loadWatts > 0
        ? Math.ceil((loadWatts * backupHours) / (12 * 0.85 * 0.7))
        : 0;
      backupResult.innerHTML = `
        <span data-i18n="estimatedLoad">Estimated load</span>
        <strong>${Math.round(loadWatts)} W</strong>
        <div><span data-i18n="recommendedInverter">Recommended inverter</span>: ${inverterVa} VA</div>
        <div><span data-i18n="recommendedBattery">Recommended battery</span>: ${batteryAh} Ah (12V)</div>
        <small data-i18n="estimateDisclaimer">This is an estimate. Confirm appliance wattage and installation requirements with an expert.</small>`;
      applyLanguagePreference();
    });
  }

  const solarForm = document.getElementById("solarEstimateForm");
  const solarResult = document.getElementById("solarResult");
  if (solarForm && solarResult) {
    solarForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!solarForm.reportValidity()) return;
      const values = Object.fromEntries(new FormData(solarForm).entries());
      const consumption = Number(values.consumption) || 0;
      const bill = Number(values.bill) || 0;
      const roofArea = Number(values.roofArea) || 0;
      const systemType = values.systemType || "on-grid";
      const billConsumption = bill > 0 ? bill / 8 : 0;
      const monthlyConsumption = Math.max(consumption, billConsumption);
      const capacityKw = monthlyConsumption / (30 * 4.5);
      const panelWatts = systemType === "off-grid" ? 450 : 540;
      const panels = Math.ceil(capacityKw * 1000 / panelWatts);
      const roofRequired = Math.ceil(capacityKw * 8);
      const generation = Math.round(capacityKw * 4.5 * 30);
      const costLow = Math.round(capacityKw * 60000);
      const costHigh = Math.round(capacityKw * 85000);
      const location = values.location.trim();
      const roofStatusKey = roofArea >= roofRequired ? "adequateRoofArea" : "insufficientRoofArea";
      const quoteMessage = `Hello DBS Power Solutions, I need a solar quote. Location: ${location || "Not specified"}. Estimated capacity: ${capacityKw.toFixed(2)} kWp. Monthly consumption: ${monthlyConsumption.toFixed(0)} kWh.`;
      solarResult.innerHTML = `
        <span data-i18n="estimatedCapacity">Estimated capacity</span>
        <strong>${capacityKw.toFixed(2)} kWp</strong>
        <div><span data-i18n="estimatedPanels">Estimated panels</span>: ${panels} (${panelWatts}W)</div>
        <div><span data-i18n="roofRequired">Approximate roof requirement</span>: ${roofRequired} sq. m</div>
        <div><span data-i18n="estimatedGeneration">Estimated monthly generation</span>: ${generation} kWh</div>
        <div><span data-i18n="estimatedCost">Approximate cost range</span>: ₹${costLow.toLocaleString("en-IN")}–₹${costHigh.toLocaleString("en-IN")}</div>
        <small data-i18n="${roofStatusKey}">${roofStatusKey === "adequateRoofArea" ? "The available roof area appears adequate for this estimate." : "The available roof area may be insufficient for this estimate."}</small>
        <small data-i18n="solarDisclaimer">Generation and savings vary by location, roof, shading and equipment. Confirm the final design with a professional.</small>
        <a class="primary-button" href="https://wa.me/918090956226?text=${encodeURIComponent(quoteMessage)}" target="_blank" rel="noopener" data-i18n="requestSolarQuote">Request a Solar Quote</a>`;
      applyLanguagePreference();
    });
  }
}

function setupPowerSolutionRecommendation() {
  const form = document.getElementById("powerSolutionForm");
  const result = document.getElementById("powerSolutionResult");
  if (!form || !result) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form).entries());
    const budget = Number(values.budget);
    result.innerHTML = '<span data-i18n="suggestedProducts">Suggested products</span><strong data-i18n="loadingProducts">Loading products...</strong>';
    applyLanguagePreference();
    try {
      let catalog = products;
      if (!productsLoaded) {
        const response = await requestApi("products");
        catalog = response.products;
      }
      const matches = catalog
        .filter((product) => product.category === values.requirement)
        .filter((product) => product.price <= budget)
        .sort((a, b) => {
          if (values.requirement === "Battery") {
            const ahDifference = Number.parseFloat(b.ah || 0) - Number.parseFloat(a.ah || 0);
            if (ahDifference) return ahDifference;
          }
          return a.price - b.price;
        })
        .slice(0, 3);
      result.innerHTML = matches.length
        ? `<span data-i18n="suggestedProducts">Suggested products</span>${matches.map((product) =>
            `<a class="recommendation-product" href="product-details.html?id=${encodeURIComponent(product.id)}">
              <strong>${escapeHtml(product.model)}</strong>
              <small>${escapeHtml(product.type)} · ${formatPrice(product.price)}</small>
            </a>`).join("")}<small data-i18n="recommendationDisclaimer">Recommendations are based on catalog data and are a starting point. Confirm technical compatibility with DBS support.</small>`
        : '<span data-i18n="suggestedProducts">Suggested products</span><strong data-i18n="noMatchingProducts">No matching catalog products found. Please increase your budget or contact DBS support.</strong>';
      applyLanguagePreference();
    } catch (error) {
      result.innerHTML = `<span data-i18n="suggestedProducts">Suggested products</span><strong>${escapeHtml(error.message || "Unable to load recommendations.")}</strong>`;
      applyLanguagePreference();
    }
  });
}

setupPowerCalculators();
setupPowerSolutionRecommendation();

document.querySelectorAll("[data-installation-form]").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = form.querySelector(".form-message");
    const button = form.querySelector('button[type="submit"]');
    const formData = new FormData(form);
    button.disabled = true;
    message.textContent = "Submitting installation request...";
    applyLanguagePreference();
    try {
      const result = await requestApi("installations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData.entries()))
      });
      message.textContent = result.message || "Installation request submitted.";
      form.reset();
      applyLanguagePreference();
    } catch (error) {
      message.textContent = error.message || "Unable to submit the installation request.";
      applyLanguagePreference();
    } finally {
      button.disabled = false;
    }
  });
});

document.querySelectorAll("[data-contact-form]").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = form.querySelector(".form-message");
    const button = form.querySelector('button[type="submit"]');
    const formData = new FormData(form);
    button.disabled = true;
    message.textContent = "Sending your enquiry...";
    applyLanguagePreference();
    try {
      const result = await requestApi("inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData.entries()))
      });
      message.textContent = result.message;
      applyLanguagePreference();
      form.reset();
    } catch (error) {
      message.textContent = error.message || "Unable to send your enquiry. Please try again.";
      applyLanguagePreference();
    } finally {
      button.disabled = false;
    }
  });
});

document.querySelectorAll("[data-demo-auth]").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = form.querySelector(".form-message");
    const button = form.querySelector('button[type="submit"]');
    const formData = new FormData(form);
    button.disabled = true;
    message.textContent = "Creating your account...";
    applyLanguagePreference();
    try {
      const result = await requestApi("auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData.entries()))
      });
      localStorage.setItem("dbs_auth_token", result.token);
      localStorage.setItem("dbs_current_user", JSON.stringify(result.user));
      message.textContent = "Account created. You are now signed in.";
      applyLanguagePreference();
      form.reset();
    } catch (error) {
      message.textContent = error.message || "Unable to create your account. Please try again.";
      applyLanguagePreference();
    } finally {
      button.disabled = false;
    }
  });
});

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("dbs_current_user")) || {};
  } catch {
    return {};
  }
}

function logout() {
  localStorage.removeItem("dbs_auth_token");
  localStorage.removeItem("dbs_current_user");
  window.location.reload();
}

function setupPremiumHeader() {
  const header = document.querySelector(".site-header");
  if (!header || header.dataset.premiumHeader === "true") return;
  header.dataset.premiumHeader = "true";

  const brand = header.querySelector(".brand");
  const navigation = header.querySelector(".main-nav");
  const actions = header.querySelector(".header-actions");
  if (!brand || !navigation || !actions) return;

  const menuButton = document.createElement("button");
  menuButton.className = "mobile-menu-button";
  menuButton.type = "button";
  menuButton.setAttribute("aria-label", "Open navigation");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.innerHTML = '<span></span><span></span><span></span>';
  brand.insertAdjacentElement("afterend", menuButton);

  const searchForm = document.createElement("form");
  searchForm.className = "header-search";
  searchForm.innerHTML = `
    <span aria-hidden="true">⌕</span>
    <input type="search" name="q" placeholder="Search products..." aria-label="Search products">
    <button type="submit">Search</button>`;
  navigation.insertAdjacentElement("beforebegin", searchForm);
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = searchForm.elements.q.value.trim();
    window.location.href = `products.html?q=${encodeURIComponent(query)}`;
  });

  const wishlistLink = document.createElement("a");
  wishlistLink.className = "header-wishlist";
  wishlistLink.href = "account.html#wishlist";
  wishlistLink.setAttribute("aria-label", "Wishlist");
  wishlistLink.innerHTML = '<span aria-hidden="true">♡</span><b data-wishlist-count>0</b>';
  const accountAnchor = actions.querySelector(".profile-control")
    || actions.querySelector(".account-button")
    || actions.firstElementChild;
  if (accountAnchor && accountAnchor.parentNode === actions) {
    actions.insertBefore(wishlistLink, accountAnchor);
  } else {
    actions.prepend(wishlistLink);
  }

  const updateWishlistCount = () => {
    document.querySelectorAll("[data-wishlist-count]").forEach((counter) => {
      counter.textContent = String(getWishlist().length);
    });
  };
  updateWishlistCount();

  menuButton.addEventListener("click", () => {
    const open = header.classList.toggle("mobile-nav-open");
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  });
  navigation.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      header.classList.remove("mobile-nav-open");
      menuButton.setAttribute("aria-expanded", "false");
    });
  });
  document.addEventListener("click", (event) => {
    if (!header.contains(event.target)) {
      header.classList.remove("mobile-nav-open");
      menuButton.setAttribute("aria-expanded", "false");
    }
  });
}

function setupPremiumFooter() {
  const footer = document.querySelector("footer");
  if (!footer || footer.dataset.premiumFooter === "true") return;
  footer.dataset.premiumFooter = "true";
  footer.innerHTML = `
    <div class="footer-grid">
      <div class="footer-company">
        <a class="footer-brand" href="index.html">DBS <span>Durga Battery Service</span></a>
        <p>Reliable power solutions for homes, businesses and solar requirements.</p>
        <strong>+91 8090956226</strong>
        <a href="mailto:satyamkanshyakar@gmail.com">satyamkanshyakar@gmail.com</a>
      </div>
      <div><strong>Explore</strong><a href="index.html">Home</a><a href="about.html">About DBS</a><a href="products.html">Our Products</a><a href="contact.html">Contact Us</a></div>
      <div><strong>Categories</strong><a href="products.html?category=Battery">Batteries</a><a href="products.html?category=Inverter">Inverters</a><a href="products.html?category=Solar">Solar Products</a><a href="installation.html">Installation</a></div>
      <div><strong>Customer support</strong><a href="account.html#orders">My Orders</a><a href="account.html#wishlist">My Wishlist</a><a href="policies.html#shipping">Shipping Policy</a><a href="policies.html#warranty">Warranty Information</a></div>
      <div><strong>Legal</strong><a href="policies.html#privacy">Privacy Policy</a><a href="policies.html#terms">Terms &amp; Conditions</a><a href="policies.html#refund">Refund Policy</a></div>
    </div>
    <div class="footer-bottom"><small>© <span data-year></span> DBS Power Solutions.</small><a href="policies.html">Policies &amp; information</a></div>`;
  const year = footer.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
}

async function loadAccountDashboard() {
  const ordersContainer = document.getElementById("accountOrders");
  const wishlistContainer = document.getElementById("accountWishlist");
  if (!ordersContainer && !wishlistContainer) return;
  const token = localStorage.getItem("dbs_auth_token");
  if (ordersContainer) {
    if (!token) {
      ordersContainer.textContent = "Sign in to view your order history.";
    } else {
      try {
        const result = await requestApi("orders", {
          headers: { Authorization: `Bearer ${token}` }
        });
        const orders = Array.isArray(result.orders) ? result.orders : [];
        ordersContainer.innerHTML = orders.length
          ? orders.map((order) => `
            <article class="account-order">
              <strong>${escapeHtml(order.orderId)}</strong>
              <span>${escapeHtml(order.status)} · ${escapeHtml(order.paymentStatus)}</span>
              <span>${formatPrice(order.total)}</span>
              <small>${escapeHtml(new Date(order.createdAt).toLocaleDateString("en-IN"))}</small>
            </article>`).join("")
          : '<p>No orders placed yet.</p>';
      } catch (error) {
        ordersContainer.textContent = error.message || "Unable to load your orders.";
      }
    }
  }

  if (wishlistContainer) {
    const ids = getWishlist();
    if (!ids.length) {
      wishlistContainer.innerHTML = "<p>No saved products yet.</p>";
    } else {
      try {
        const result = await requestApi("products");
        if (!Array.isArray(result.products)) {
          throw new Error("The product API returned invalid data");
        }
        products = result.products;
        const savedProducts = products.filter((product) => ids.includes(product.id));
        wishlistContainer.innerHTML = savedProducts.length
          ? savedProducts.map(productCard).join("")
          : "<p>No saved products are currently available.</p>";
      } catch (error) {
        wishlistContainer.textContent = error.message || "Unable to load your wishlist.";
      }
    }
  }
  applyLanguagePreference();
}

function setupAccountControls() {
  document.querySelectorAll(".account-button").forEach((accountButton) => {
    if (!localStorage.getItem("dbs_auth_token")) return;

    const user = getCurrentUser();
    const fullName = typeof user.name === "string" ? user.name.trim() : "";
    const firstName = fullName ? fullName.split(/\s+/)[0] : "Profile";
    const email = typeof user.email === "string" ? user.email : "";
    document.querySelectorAll("[data-current-user-name]").forEach((element) => {
      element.textContent = fullName || "Your account";
    });
    document.querySelectorAll("[data-current-user-email]").forEach((element) => {
      element.textContent = email || "No email available";
    });
    const profileControl = document.createElement("div");
    profileControl.className = "profile-control";
    profileControl.innerHTML = `
      <button class="account-button profile-button" type="button" aria-haspopup="menu" aria-expanded="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 21a8 8 0 0 0-16 0"></path><circle cx="12" cy="8" r="4"></circle></svg>
        <span>${escapeHtml(firstName)}</span>
        <svg class="profile-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"></path></svg>
      </button>
      <div class="profile-menu" role="menu" hidden>
        <div class="profile-menu-user">
          <strong>${escapeHtml(fullName || "Your account")}</strong>
          ${email ? `<span>${escapeHtml(email)}</span>` : ""}
        </div>
        <a class="profile-menu-item" role="menuitem" href="account.html#profile">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"></circle><path d="M20 21a8 8 0 0 0-16 0"></path></svg>
          <span data-i18n="myProfile">My Profile</span>
        </a>
        <a class="profile-menu-item" role="menuitem" href="account.html#orders">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"></path><path d="m4.5 7.8 7.5 4.4 7.5-4.4M12 12.2V21"></path></svg>
          <span data-i18n="orders">Orders</span>
        </a>
        <a class="profile-menu-item" role="menuitem" href="account.html#coupons">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v5a3 3 0 0 0 0 6v3H4v-3a3 3 0 0 0 0-6V5Z"></path><path d="M12 8v8"></path></svg>
          <span data-i18n="coupons">Coupons</span>
        </a>
        <a class="profile-menu-item" role="menuitem" href="account.html#addresses">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"></path><circle cx="12" cy="10" r="2.5"></circle></svg>
          <span data-i18n="savedAddresses">Saved Addresses</span>
        </a>
        <a class="profile-menu-item" role="menuitem" href="account.html#wishlist">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"></path></svg>
          <span data-i18n="wishlist">Wishlist</span>
        </a>
        <a class="profile-menu-item" role="menuitem" href="account.html#gift-cards">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="18" height="13" rx="2"></rect><path d="M12 8v13M3 12h18M12 8H8.5A2.5 2.5 0 1 1 12 4.5V8Zm0 0h3.5A2.5 2.5 0 1 0 12 4.5V8Z"></path></svg>
          <span data-i18n="giftCards">Gift Cards</span>
        </a>
        <a class="profile-menu-item" role="menuitem" href="account.html#notifications">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"></path></svg>
          <span data-i18n="notifications">Notifications</span>
        </a>
        <a class="profile-menu-item" role="menuitem" href="account.html#settings">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"></path></svg>
          <span data-i18n="settings">Settings</span>
        </a>
        <a class="profile-menu-item" role="menuitem" href="admin.html" data-admin-menu-link hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 7v5c0 5 3.4 8.7 8 9 4.6-.3 8-4 8-9V7l-8-4Z"></path><path d="m9 12 2 2 4-4"></path></svg>
          <span>Admin</span>
        </a>
        <button class="profile-menu-item profile-menu-logout" type="button" role="menuitem" data-profile-logout>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5H5v14h5M14 8l4 4-4 4M18 12H9"></path></svg>
          <span data-i18n="logout">Logout</span>
        </button>
      </div>`;

    accountButton.replaceWith(profileControl);
    const profileButton = profileControl.querySelector(".profile-button");
    const profileMenu = profileControl.querySelector(".profile-menu");
    const closeMenu = () => {
      profileMenu.hidden = true;
      profileButton.setAttribute("aria-expanded", "false");
    };

    profileButton.addEventListener("click", () => {
      const willOpen = profileMenu.hidden;
      profileMenu.hidden = !willOpen;
      profileButton.setAttribute("aria-expanded", String(willOpen));
    });
    profileControl.querySelector("[data-profile-logout]").addEventListener("click", logout);

    document.addEventListener("click", (event) => {
      if (!profileControl.contains(event.target)) closeMenu();
    });
    profileControl.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeMenu();
        profileButton.focus();
      }
    });
  });
}

setupAccountControls();
setupPremiumHeader();
setupPremiumFooter();
loadAccountDashboard();
applyLanguagePreference();
setupPreferenceControls();

async function revealAdminLinkForAdministrator() {
  const token = localStorage.getItem("dbs_auth_token");
  if (!token) return;

  const showAdminNavigation = () => {
    const nav = document.querySelector(".main-nav");
    let adminLink = document.querySelector("[data-admin-link]")
      || document.querySelector('.main-nav a[href="admin.html"]');
    if (!adminLink && nav) {
      adminLink = document.createElement("a");
      adminLink.href = "admin.html";
      adminLink.dataset.adminLink = "";
      adminLink.textContent = "Admin";
      adminLink.setAttribute("aria-label", "Admin dashboard");
      nav.appendChild(adminLink);
    }
    if (adminLink) {
      adminLink.removeAttribute("hidden");
      adminLink.style.display = "";
    }
    document.querySelectorAll("[data-admin-menu-link]").forEach((link) => {
      link.removeAttribute("hidden");
      link.style.display = "";
    });
  };

  const currentUser = getCurrentUser();
  try {
    const meResponse = await fetch(`${getApiBaseUrl()}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (meResponse.ok) {
      const meResult = await meResponse.json();
      if (meResult.user) {
        localStorage.setItem("dbs_current_user", JSON.stringify({
          ...currentUser,
          ...meResult.user
        }));
      }
    } else if (meResponse.status === 401) {
      localStorage.removeItem("dbs_auth_token");
      localStorage.removeItem("dbs_current_user");
      return;
    } else if (meResponse.status !== 403) {
      console.warn("Current account check failed:", meResponse.status);
    }

    const adminResponse = await fetch(`${getApiBaseUrl()}/auth/admin-status`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (adminResponse.ok) {
      showAdminNavigation();
    } else if (![401, 403].includes(adminResponse.status)) {
      console.warn("Admin access check failed:", adminResponse.status);
    }
  } catch (error) {
    console.warn("Admin access check failed:", error);
  }
}

document.querySelectorAll("[data-year]").forEach((element) => { element.textContent = new Date().getFullYear(); });
saveCart();
renderCart();
renderCheckout();
loadProducts();
revealAdminLinkForAdministrator();
