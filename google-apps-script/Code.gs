/**
 * ============================================================================
 * MERIDIAN MENSWEAR — GOOGLE APPS SCRIPT BACKEND & REST API
 * ============================================================================
 * Database: Google Sheets (11 structured sheets created automatically)
 * Auth: Salted SHA-256 password hashing + HMAC-SHA256 signed Bearer tokens
 * Concurrency: LockService script locks for atomic order & inventory updates
 *
 * SETUP:
 * 1. Open Google Sheets -> Extensions -> Apps Script
 * 2. Paste this entire file into Code.gs and save
 * 3. Select `setupDatabase` from the function dropdown and click Run (once)
 * 4. Click Deploy -> New deployment -> Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web App URL and connect it to the React frontend / .env
 * ============================================================================
 */

var SHEET_NAMES = {
  PRODUCTS: 'Products',
  CATEGORIES: 'Categories',
  USERS: 'Users',
  ORDERS: 'Orders',
  ORDER_ITEMS: 'OrderItems',
  CUSTOMERS: 'Customers',
  REVIEWS: 'Reviews',
  COUPONS: 'Coupons',
  INVENTORY: 'Inventory',
  SETTINGS: 'WebsiteSettings',
  CONTACT: 'ContactMessages'
};

var ALLOWED_ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled'
];

var HEADERS = {
  Products: [
    'productId', 'name', 'category', 'description', 'images',
    'originalPrice', 'sellingPrice', 'discountPercentage',
    'availableSizes', 'availableColors', 'stockQuantity',
    'rating', 'reviewCount', 'status', 'tags', 'createdAt', 'updatedAt'
  ],
  Categories: [
    'categoryId', 'name', 'slug', 'description', 'imageUrl', 'displayOrder', 'status'
  ],
  Users: [
    'userId', 'name', 'email', 'phone', 'passwordHash', 'salt',
    'role', 'addresses', 'cartJson', 'wishlistJson',
    'resetCodeHash', 'resetExpiresAt', 'createdAt', 'updatedAt'
  ],
  Orders: [
    'orderId', 'userId', 'customerName', 'mobile', 'email',
    'address', 'state', 'city', 'pinCode', 'subtotal',
    'discount', 'couponCode', 'deliveryCharge', 'totalAmount',
    'paymentMethod', 'paymentStatus', 'orderStatus',
    'idempotencyKey', 'createdAt', 'updatedAt'
  ],
  OrderItems: [
    'orderItemId', 'orderId', 'productId', 'productName',
    'selectedSize', 'selectedColor', 'quantity', 'unitPrice', 'lineTotal'
  ],
  Customers: [
    'customerId', 'userId', 'name', 'email', 'phone',
    'city', 'state', 'totalOrders', 'totalSpent', 'lastOrderAt', 'createdAt'
  ],
  Reviews: [
    'reviewId', 'productId', 'productName', 'userId', 'customerName',
    'rating', 'title', 'comment', 'verifiedPurchase', 'status', 'createdAt'
  ],
  Coupons: [
    'couponId', 'code', 'discountType', 'discountValue',
    'minOrderAmount', 'maxDiscount', 'expiresAt', 'active', 'usageCount'
  ],
  Inventory: [
    'inventoryId', 'productId', 'productName', 'sku',
    'stockQuantity', 'lowStockThreshold', 'warehouseLocation', 'lastUpdated'
  ],
  WebsiteSettings: [
    'settingKey', 'settingValue', 'updatedAt'
  ],
  ContactMessages: [
    'messageId', 'name', 'email', 'phone', 'subject',
    'orderId', 'message', 'type', 'status', 'createdAt'
  ]
};

/**
 * Returns the bound Spreadsheet or falls back to stored SPREADSHEET_ID.
 */
function getSpreadsheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) return ss;
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty('SPREADSHEET_ID');
  if (ssId) return SpreadsheetApp.openById(ssId);
  throw new Error('No active Spreadsheet bound. Attach this script to a Google Sheet or set SPREADSHEET_ID.');
}

/**
 * Retrieves or generates an HMAC signing secret stored safely in ScriptProperties.
 */
function getSigningSecret_() {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty('AUTH_SIGNING_SECRET');
  if (!secret) {
    secret = Utilities.getUuid() + '-' + Utilities.getUuid() + '-' + new Date().getTime();
    props.setProperty('AUTH_SIGNING_SECRET', secret);
  }
  return secret;
}

/**
 * Automatically creates all 11 Google Sheets with headers and seeds initial store data if empty.
 */
function setupDatabase() {
  var ss = getSpreadsheet_();
  var props = PropertiesService.getScriptProperties();
  props.setProperty('SPREADSHEET_ID', ss.getId());
  getSigningSecret_();

  var sheetNames = Object.keys(HEADERS);
  for (var i = 0; i < sheetNames.length; i++) {
    var name = sheetNames[i];
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    var lastRow = sheet.getLastRow();
    if (lastRow === 0) {
      var cols = HEADERS[name];
      sheet.getRange(1, 1, 1, cols.length).setValues([cols]);
      sheet.getRange(1, 1, 1, cols.length).setFontWeight('bold').setBackground('#0f172a').setFontColor('#ffffff');
      sheet.setFrozenRows(1);
    }
  }

  // Remove default empty "Sheet1" if other sheets exist
  var defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
    ss.deleteSheet(defaultSheet);
  }

  seedInitialData_(ss);
  return { initialized: true, spreadsheetId: ss.getId(), sheets: sheetNames };
}

function seedInitialData_(ss) {
  var now = new Date().toISOString();

  // Seed Categories (14 Men's Categories)
  var catSheet = ss.getSheetByName(SHEET_NAMES.CATEGORIES);
  if (catSheet.getLastRow() <= 1) {
    var categories = [
      ['CAT-01', "Men's Clothing", 'mens-clothing', 'Tailored suits, blazers, and everyday wardrobe foundations.', '', 1, 'Active'],
      ['CAT-02', 'T-Shirts', 't-shirts', 'Heavyweight Supima cotton tees and mercerized polos.', '', 2, 'Active'],
      ['CAT-03', 'Shirts', 'shirts', 'Oxford button-downs, poplin dress shirts, and linen cuts.', '', 3, 'Active'],
      ['CAT-04', 'Jeans', 'jeans', 'Japanese selvedge denim in slim, tapered, and straight silhouettes.', '', 4, 'Active'],
      ['CAT-05', 'Trousers', 'trousers', 'Pleated wool dress trousers and brushed stretch chinos.', '', 5, 'Active'],
      ['CAT-06', 'Jackets', 'jackets', 'Structured wool overshirts, bombers, and tailored coats.', '', 6, 'Active'],
      ['CAT-07', 'Shoes', 'shoes', 'Goodyear-welted Chelsea boots, derbies, and loafers.', '', 7, 'Active'],
      ['CAT-08', 'Sneakers', 'sneakers', 'Full-grain Italian leather court and minimal low-top sneakers.', '', 8, 'Active'],
      ['CAT-09', 'Watches', 'watches', 'Brushed stainless steel chronographs and automatic field watches.', '', 9, 'Active'],
      ['CAT-10', 'Sunglasses', 'sunglasses', 'Polarized acetate and titanium architectural frames.', '', 10, 'Active'],
      ['CAT-11', 'Wallets', 'wallets', 'RFID-shielded full-grain calfskin bifold and card holders.', '', 11, 'Active'],
      ['CAT-12', 'Belts', 'belts', 'Reversible Italian saddle leather dress and casual belts.', '', 12, 'Active'],
      ['CAT-13', "Men's Accessories", 'mens-accessories', 'Silk ties, steel cufflinks, pocket squares, and travel folios.', '', 13, 'Active'],
      ['CAT-14', 'Grooming Products', 'grooming-products', 'Botanical beard oils, eau de parfum, clay cleansers, and shave brushes.', '', 14, 'Active']
    ];
    catSheet.getRange(2, 1, categories.length, HEADERS.Categories.length).setValues(categories);
  }

  // Seed Coupons
  var couponSheet = ss.getSheetByName(SHEET_NAMES.COUPONS);
  if (couponSheet.getLastRow() <= 1) {
    var coupons = [
      ['CPN-01', 'MERIDIAN15', 'percentage', 15, 100, 75, '2028-12-31', true, 0],
      ['CPN-02', 'WELCOME10', 'percentage', 10, 50, 50, '2028-12-31', true, 0],
      ['CPN-03', 'FLAT25', 'fixed', 25, 150, 25, '2028-12-31', true, 0]
    ];
    couponSheet.getRange(2, 1, coupons.length, HEADERS.Coupons.length).setValues(coupons);
  }

  // Seed WebsiteSettings
  var settingsSheet = ss.getSheetByName(SHEET_NAMES.SETTINGS);
  if (settingsSheet.getLastRow() <= 1) {
    var settings = [
      ['storeName', 'MERIDIAN Menswear', now],
      ['tagline', 'Precision Tailoring & Modern Men’s Essentials', now],
      ['supportEmail', 'concierge@meridianmenswear.com', now],
      ['whatsappNumber', '+15550192834', now],
      ['freeShippingThreshold', '120', now],
      ['standardShippingFee', '12', now],
      ['codEnabled', 'true', now],
      ['onlinePaymentEnabled', 'false', now],
      ['promoBannerText', 'Complimentary Express Shipping on Orders Over $120 · Code: MERIDIAN15', now]
    ];
    settingsSheet.getRange(2, 1, settings.length, HEADERS.WebsiteSettings.length).setValues(settings);
  }

  // Seed Initial Products + Inventory if empty
  var prodSheet = ss.getSheetByName(SHEET_NAMES.PRODUCTS);
  var invSheet = ss.getSheetByName(SHEET_NAMES.INVENTORY);
  if (prodSheet.getLastRow() <= 1) {
    var initialProducts = [
      ['PRD-1001', 'Savile Structured Navy Wool Blazer', "Men's Clothing", 'Unstructured Italian merino wool blazer tailored for sharp shoulder line and all-day breathability.', '[]', 420, 329, 22, 'S,M,L,XL', 'Midnight Navy,Charcoal', 24, 4.9, 42, 'Active', 'trending,bestseller,featured', now, now],
      ['PRD-1002', 'Supima Heavyweight Crewneck Tee', 'T-Shirts', '260gsm extra-long-staple Supima cotton crew neck engineered to hold collar tension wash after wash.', '[]', 65, 48, 26, 'S,M,L,XL,XXL', 'Optic White,Obsidian Black,Slate Navy', 65, 4.8, 118, 'Active', 'trending,bestseller', now, now],
      ['PRD-1003', 'Royal Oxford Tailored Dress Shirt', 'Shirts', 'Crisp 2-ply Royal Oxford cotton button-down with mother-of-pearl buttons and split yoke.', '[]', 135, 98, 27, 'S,M,L,XL', 'Midnight Navy,Crisp White,Ice Blue', 40, 4.9, 67, 'Active', 'bestseller,featured', now, now],
      ['PRD-1004', 'Kuroki 13oz Selvedge Denim Jeans', 'Jeans', 'Raw rope-dyed Japanese selvedge denim cut in a modern tapered fit with antique brass hardware.', '[]', 210, 165, 21, '30,32,34,36', 'Raw Indigo,Washed Slate', 32, 4.8, 54, 'Active', 'trending,new', now, now],
      ['PRD-1005', 'Pleated Slate Performance Trousers', 'Trousers', 'Four-way stretch wool-blend trousers with concealed flex waistband and tailored taper.', '[]', 160, 124, 23, '30,32,34,36', 'Slate Gray,Charcoal,Midnight Navy', 38, 4.7, 39, 'Active', 'new,featured', now, now],
      ['PRD-1006', 'Highland Brushed Wool Overshirt', 'Jackets', 'Heavyweight boiled wool overshirt with twin bellows chest pockets and horn buttons.', '[]', 260, 198, 24, 'S,M,L,XL', 'Olive Charcoal,Black', 19, 4.9, 51, 'Active', 'trending,featured,new', now, now],
      ['PRD-1007', 'Goodyear Suede Chelsea Boots', 'Shoes', 'Water-repellent Italian calf suede Chelsea boots built on a storm-welted Vibram outsole.', '[]', 340, 268, 21, '8,9,10,11,12', 'Espresso Suede,Obsidian Black', 16, 4.9, 47, 'Active', 'bestseller,featured', now, now],
      ['PRD-1008', 'Cortina Full-Grain Court Sneakers', 'Sneakers', 'Hand-lasted Portuguese leather low-top sneakers with Margom stitched cupsole.', '[]', 240, 185, 23, '8,9,10,11,12', 'Optic White,Triple Black', 28, 4.8, 83, 'Active', 'trending,bestseller,new', now, now],
      ['PRD-1009', 'Chrono-41 Sapphire Steel Watch', 'Watches', '41mm brushed 316L stainless steel chronograph with sapphire crystal and 100m water resistance.', '[]', 495, 389, 21, 'One Size', 'Navy Dial,Black Dial', 14, 5.0, 61, 'Active', 'trending,bestseller,featured', now, now],
      ['PRD-1010', 'Vanguard Matte Acetate Sunglasses', 'Sunglasses', 'Hand-finished Italian Mazzucchelli acetate frames with polarized CR-39 anti-reflective lenses.', '[]', 185, 139, 25, 'One Size', 'Matte Black,Dark Tortoise', 34, 4.8, 29, 'Active', 'new', now, now],
      ['PRD-1011', 'Calfskin RFID Bifold Wallet', 'Wallets', 'Full-grain vegetable-tanned leather bifold wallet with 8 card slots and RFID lining.', '[]', 110, 84, 24, 'One Size', 'Obsidian Black,Espresso', 45, 4.9, 72, 'Active', 'bestseller', now, now],
      ['PRD-1012', 'Reversible Dress Calfskin Belt', 'Belts', '35mm Italian calfskin belt reversing from black to espresso with brushed steel buckle.', '[]', 95, 72, 24, '32,34,36,38', 'Black / Espresso', 50, 4.7, 36, 'Active', 'bestseller', now, now],
      ['PRD-1013', 'Brushed Steel Valet & Tie Bar Set', "Men's Accessories", 'Precision-milled stainless steel collar stay, tie clip, and cufflink travel valet kit.', '[]', 120, 89, 26, 'One Size', 'Brushed Steel,Gunmetal', 27, 4.8, 22, 'Active', 'new', now, now],
      ['PRD-1014', 'Vale Noir Grooming Reserve Kit', 'Grooming Products', 'Eau de parfum (100ml), cedarwood beard oil, volcanic clay cleanser, and walnut shave brush.', '[]', 175, 135, 23, 'One Size', 'Signature Noir', 30, 4.9, 64, 'Active', 'trending,new,featured', now, now]
    ];
    prodSheet.getRange(2, 1, initialProducts.length, HEADERS.Products.length).setValues(initialProducts);

    var invRows = [];
    for (var j = 0; j < initialProducts.length; j++) {
      invRows.push([
        'INV-' + (1001 + j),
        initialProducts[j][0],
        initialProducts[j][1],
        'SKU-' + initialProducts[j][0],
        initialProducts[j][10],
        8,
        'Main Warehouse A1',
        now
      ]);
    }
    invSheet.getRange(2, 1, invRows.length, HEADERS.Inventory.length).setValues(invRows);
  }
}

/**
 * ============================================================================
 * HTTP ENTRYPOINTS (doGet & doPost)
 * ============================================================================
 */
function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var action = params.action || 'health';
    var token = extractToken_(e, null);
    var result = routeRequest_('GET', action, params, {}, token);
    return jsonResponse_({ success: true, data: result });
  } catch (err) {
    return jsonResponse_({
      success: false,
      error: err.message || 'Internal Server Error',
      code: err.code || 400
    });
  }
}

function doPost(e) {
  try {
    var body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }
    var params = (e && e.parameter) ? e.parameter : {};
    var action = body.action || params.action || '';
    if (!action) {
      throw createError_('Missing API action.', 400);
    }
    var token = extractToken_(e, body);
    var result = routeRequest_('POST', action, params, body, token);
    return jsonResponse_({ success: true, data: result });
  } catch (err) {
    return jsonResponse_({
      success: false,
      error: err.message || 'Internal Server Error',
      code: err.code || 400
    });
  }
}

function routeRequest_(method, action, params, body, token) {
  switch (action) {
    case 'health':
      return getHealthStatus_();
    case 'setupDatabase':
      return setupDatabase();
    case 'getProducts':
      return getProducts_(params, body);
    case 'getProductById':
      return getProductById_(params.productId || body.productId);
    case 'addProduct':
      requireAdmin_(token);
      return addProduct_(body);
    case 'updateProduct':
      requireAdmin_(token);
      return updateProduct_(body);
    case 'deleteProduct':
      requireAdmin_(token);
      return deleteProduct_(body.productId || params.productId);
    case 'getCategories':
      return getCategories_();
    case 'saveCategory':
      requireAdmin_(token);
      return saveCategory_(body);
    case 'deleteCategory':
      requireAdmin_(token);
      return deleteCategory_(body.categoryId || params.categoryId);
    case 'registerUser':
      return registerUser_(body);
    case 'loginUser':
      return loginUser_(body);
    case 'forgotPassword':
      return forgotPassword_(body);
    case 'resetPassword':
      return resetPassword_(body);
    case 'claimAdmin':
      return claimAdmin_(body);
    case 'getUserProfile':
      return getUserProfile_(requireAuth_(token));
    case 'updateUserProfile':
      return updateUserProfile_(requireAuth_(token), body);
    case 'addToCart':
      return syncUserCart_(requireAuth_(token), body);
    case 'createOrder':
      return createOrder_(body, token);
    case 'getOrders':
      return getOrders_(requireAuth_(token), params, body);
    case 'trackOrder':
      return trackOrder_(params, body);
    case 'updateOrderStatus':
      requireAdmin_(token);
      return updateOrderStatus_(body);
    case 'getReviews':
      return getReviews_(params.productId || body.productId);
    case 'addReview':
      return addReview_(body, token);
    case 'updateReviewStatus':
      requireAdmin_(token);
      return updateReviewStatus_(body);
    case 'deleteReview':
      requireAdmin_(token);
      return deleteReview_(body.reviewId || params.reviewId);
    case 'applyCoupon':
      return applyCoupon_(body);
    case 'getCoupons':
      requireAdmin_(token);
      return readObjects_(SHEET_NAMES.COUPONS);
    case 'saveCoupon':
      requireAdmin_(token);
      return saveCoupon_(body);
    case 'deleteCoupon':
      requireAdmin_(token);
      return deleteByKey_(SHEET_NAMES.COUPONS, 'couponId', body.couponId || params.couponId);
    case 'getCustomers':
      requireAdmin_(token);
      return readObjects_(SHEET_NAMES.CUSTOMERS);
    case 'getInventory':
      requireAdmin_(token);
      return readObjects_(SHEET_NAMES.INVENTORY);
    case 'updateInventory':
      requireAdmin_(token);
      return updateInventory_(body);
    case 'getWebsiteSettings':
      return getWebsiteSettings_();
    case 'updateWebsiteSettings':
      requireAdmin_(token);
      return updateWebsiteSettings_(body);
    case 'submitContactMessage':
      return submitContactMessage_(body);
    case 'getContactMessages':
      requireAdmin_(token);
      return readObjects_(SHEET_NAMES.CONTACT);
    case 'updateContactStatus':
      requireAdmin_(token);
      return updateContactStatus_(body);
    case 'subscribeNewsletter':
      return subscribeNewsletter_(body);
    case 'getDashboardStats':
      requireAdmin_(token);
      return getDashboardStats_();
    default:
      throw createError_('Unknown API action: ' + action, 404);
  }
}

/**
 * ============================================================================
 * HEALTH & ADMIN BOOTSTRAP STATUS
 * ============================================================================
 */
function getHealthStatus_() {
  var ss = getSpreadsheet_();
  var existingSheets = ss.getSheets().map(function(s) { return s.getName(); });
  var required = Object.keys(HEADERS);
  var missing = required.filter(function(name) { return existingSheets.indexOf(name) === -1; });
  var users = existingSheets.indexOf(SHEET_NAMES.USERS) !== -1 ? readObjects_(SHEET_NAMES.USERS) : [];
  var hasAdmin = users.some(function(u) { return String(u.role).toLowerCase() === 'admin'; });
  return {
    status: 'connected',
    spreadsheetName: ss.getName(),
    totalSheets: existingSheets.length,
    missingSheets: missing,
    hasAdmin: hasAdmin,
    timestamp: new Date().toISOString()
  };
}

/**
 * ============================================================================
 * AUTHENTICATION & SECURITY HELPERS
 * ============================================================================
 */
function hashPassword_(password, salt) {
  var raw = salt + ':' + password;
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8);
  return digest.map(function(b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function createSignedToken_(user) {
  var payload = {
    userId: user.userId,
    email: user.email,
    name: user.name,
    role: user.role,
    exp: new Date().getTime() + (7 * 24 * 60 * 60 * 1000)
  };
  var payloadB64 = Utilities.base64EncodeWebSafe(JSON.stringify(payload));
  var sigBytes = Utilities.computeHmacSha256Signature(payloadB64, getSigningSecret_());
  var sigB64 = Utilities.base64EncodeWebSafe(sigBytes);
  return payloadB64 + '.' + sigB64;
}

function verifyToken_(token) {
  if (!token || String(token).indexOf('.') === -1) return null;
  var parts = String(token).split('.');
  if (parts.length !== 2) return null;
  var payloadB64 = parts[0];
  var sigB64 = parts[1];
  var expectedSig = Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(payloadB64, getSigningSecret_())
  );
  if (sigB64 !== expectedSig) return null;
  var decoded = Utilities.newBlob(Utilities.base64DecodeWebSafe(payloadB64)).getDataAsString();
  var payload = JSON.parse(decoded);
  if (!payload.exp || new Date().getTime() > payload.exp) return null;
  return payload;
}

function extractToken_(e, body) {
  if (body && body.token) return String(body.token);
  if (e && e.parameter && e.parameter.token) return String(e.parameter.token);
  return null;
}

function requireAuth_(token) {
  var session = verifyToken_(token);
  if (!session) {
    throw createError_('Authentication required. Please sign in again.', 401);
  }
  return session;
}

function requireAdmin_(token) {
  var session = requireAuth_(token);
  if (String(session.role).toLowerCase() !== 'admin') {
    throw createError_('Administrator privileges required for this action.', 403);
  }
  return session;
}

function sanitizeUser_(u) {
  return {
    userId: u.userId,
    name: u.name,
    email: u.email,
    phone: u.phone || '',
    role: u.role || 'customer',
    addresses: parseJsonSafe_(u.addresses, []),
    cart: parseJsonSafe_(u.cartJson, []),
    wishlist: parseJsonSafe_(u.wishlistJson, []),
    createdAt: u.createdAt
  };
}

function registerUser_(body) {
  var name = String(body.name || '').trim();
  var email = String(body.email || '').trim().toLowerCase();
  var phone = String(body.phone || '').trim();
  var password = String(body.password || '');

  if (name.length < 2) throw createError_('Please enter your full name.', 400);
  if (!isValidEmail_(email)) throw createError_('Please enter a valid email address.', 400);
  if (password.length < 6) throw createError_('Password must be at least 6 characters.', 400);

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var users = readObjects_(SHEET_NAMES.USERS);
    var existing = users.some(function(u) { return String(u.email).toLowerCase() === email; });
    if (existing) {
      throw createError_('An account with this email already exists.', 409);
    }
    var salt = Utilities.getUuid();
    var passwordHash = hashPassword_(password, salt);
    var now = new Date().toISOString();
    var userObj = {
      userId: 'USR-' + new Date().getTime(),
      name: name,
      email: email,
      phone: phone,
      passwordHash: passwordHash,
      salt: salt,
      role: 'customer',
      addresses: '[]',
      cartJson: '[]',
      wishlistJson: '[]',
      resetCodeHash: '',
      resetExpiresAt: '',
      createdAt: now,
      updatedAt: now
    };
    appendObject_(SHEET_NAMES.USERS, userObj);
    var token = createSignedToken_(userObj);
    return { token: token, user: sanitizeUser_(userObj) };
  } finally {
    lock.releaseLock();
  }
}

function claimAdmin_(body) {
  var name = String(body.name || '').trim();
  var email = String(body.email || '').trim().toLowerCase();
  var password = String(body.password || '');

  if (name.length < 2) throw createError_('Admin name is required.', 400);
  if (!isValidEmail_(email)) throw createError_('Valid admin email is required.', 400);
  if (password.length < 8) throw createError_('Admin password must be at least 8 characters.', 400);

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var users = readObjects_(SHEET_NAMES.USERS);
    var hasAdmin = users.some(function(u) { return String(u.role).toLowerCase() === 'admin'; });
    if (hasAdmin) {
      throw createError_('An administrator account already exists. Please sign in.', 403);
    }
    var salt = Utilities.getUuid();
    var passwordHash = hashPassword_(password, salt);
    var now = new Date().toISOString();
    var adminUser = {
      userId: 'ADM-' + new Date().getTime(),
      name: name,
      email: email,
      phone: String(body.phone || ''),
      passwordHash: passwordHash,
      salt: salt,
      role: 'admin',
      addresses: '[]',
      cartJson: '[]',
      wishlistJson: '[]',
      resetCodeHash: '',
      resetExpiresAt: '',
      createdAt: now,
      updatedAt: now
    };
    appendObject_(SHEET_NAMES.USERS, adminUser);
    var token = createSignedToken_(adminUser);
    return { token: token, user: sanitizeUser_(adminUser) };
  } finally {
    lock.releaseLock();
  }
}

function loginUser_(body) {
  var email = String(body.email || '').trim().toLowerCase();
  var password = String(body.password || '');
  if (!email || !password) throw createError_('Email and password are required.', 400);

  var users = readObjects_(SHEET_NAMES.USERS);
  var found = null;
  for (var i = 0; i < users.length; i++) {
    if (String(users[i].email).toLowerCase() === email) {
      found = users[i];
      break;
    }
  }
  if (!found) throw createError_('Invalid email or password.', 401);
  var expected = hashPassword_(password, found.salt);
  if (expected !== found.passwordHash) {
    throw createError_('Invalid email or password.', 401);
  }
  var token = createSignedToken_(found);
  return { token: token, user: sanitizeUser_(found) };
}

function forgotPassword_(body) {
  var email = String(body.email || '').trim().toLowerCase();
  if (!isValidEmail_(email)) throw createError_('Please provide a valid email address.', 400);

  var users = readObjects_(SHEET_NAMES.USERS);
  var found = null;
  for (var i = 0; i < users.length; i++) {
    if (String(users[i].email).toLowerCase() === email) {
      found = users[i];
      break;
    }
  }
  if (!found) {
    return { message: 'If an account matches this email, a reset verification code has been issued.' };
  }

  var code = String(Math.floor(100000 + Math.random() * 900000));
  var codeHash = hashPassword_(code, found.salt);
  var expiresAt = new Date(new Date().getTime() + 15 * 60 * 1000).toISOString();
  updateByKey_(SHEET_NAMES.USERS, 'userId', found.userId, {
    resetCodeHash: codeHash,
    resetExpiresAt: expiresAt,
    updatedAt: new Date().toISOString()
  });

  try {
    MailApp.sendEmail({
      to: email,
      subject: 'MERIDIAN Menswear — Password Reset Code',
      body: 'Your 6-digit password reset code is: ' + code + '\n\nThis code expires in 15 minutes.'
    });
    return { message: 'A 6-digit reset code has been emailed to ' + email + '.', emailSent: true };
  } catch (mailErr) {
    return {
      message: 'Reset code generated. MailApp authorization was not granted in Apps Script, check Apps Script permissions or contact support.',
      emailSent: false
    };
  }
}

function resetPassword_(body) {
  var email = String(body.email || '').trim().toLowerCase();
  var code = String(body.code || '').trim();
  var newPassword = String(body.newPassword || '');
  if (!isValidEmail_(email) || !code || newPassword.length < 6) {
    throw createError_('Valid email, 6-digit code, and new password (min 6 chars) are required.', 400);
  }

  var users = readObjects_(SHEET_NAMES.USERS);
  var found = null;
  for (var i = 0; i < users.length; i++) {
    if (String(users[i].email).toLowerCase() === email) {
      found = users[i];
      break;
    }
  }
  if (!found || !found.resetCodeHash || !found.resetExpiresAt) {
    throw createError_('No active password reset request found.', 400);
  }
  if (new Date().getTime() > new Date(found.resetExpiresAt).getTime()) {
    throw createError_('Reset code has expired. Please request a new one.', 400);
  }
  if (hashPassword_(code, found.salt) !== found.resetCodeHash) {
    throw createError_('Invalid verification code.', 401);
  }

  var newSalt = Utilities.getUuid();
  var newHash = hashPassword_(newPassword, newSalt);
  updateByKey_(SHEET_NAMES.USERS, 'userId', found.userId, {
    passwordHash: newHash,
    salt: newSalt,
    resetCodeHash: '',
    resetExpiresAt: '',
    updatedAt: new Date().toISOString()
  });
  return { reset: true, message: 'Password updated successfully. You can now sign in.' };
}

function getUserProfile_(session) {
  var user = findByKey_(SHEET_NAMES.USERS, 'userId', session.userId);
  if (!user) throw createError_('User profile not found.', 404);
  return sanitizeUser_(user);
}

function updateUserProfile_(session, body) {
  var user = findByKey_(SHEET_NAMES.USERS, 'userId', session.userId);
  if (!user) throw createError_('User not found.', 404);

  var updates = { updatedAt: new Date().toISOString() };
  if (body.name !== undefined) updates.name = String(body.name).trim();
  if (body.phone !== undefined) updates.phone = String(body.phone).trim();
  if (body.addresses !== undefined) updates.addresses = JSON.stringify(body.addresses);
  if (body.wishlist !== undefined) updates.wishlistJson = JSON.stringify(body.wishlist);

  updateByKey_(SHEET_NAMES.USERS, 'userId', session.userId, updates);
  var refreshed = findByKey_(SHEET_NAMES.USERS, 'userId', session.userId);
  return sanitizeUser_(refreshed);
}

function syncUserCart_(session, body) {
  var cart = Array.isArray(body.cart) ? body.cart : [];
  updateByKey_(SHEET_NAMES.USERS, 'userId', session.userId, {
    cartJson: JSON.stringify(cart),
    updatedAt: new Date().toISOString()
  });
  return { synced: true, count: cart.length };
}

/**
 * ============================================================================
 * PRODUCTS & CATEGORIES ENDPOINTS
 * ============================================================================
 */
function formatProduct_(row) {
  return {
    productId: row.productId,
    name: row.name,
    category: row.category,
    description: row.description,
    images: parseJsonSafe_(row.images, []),
    originalPrice: Number(row.originalPrice || 0),
    sellingPrice: Number(row.sellingPrice || 0),
    discountPercentage: Number(row.discountPercentage || 0),
    availableSizes: String(row.availableSizes || '').split(',').map(function(s) { return s.trim(); }).filter(Boolean),
    availableColors: String(row.availableColors || '').split(',').map(function(s) { return s.trim(); }).filter(Boolean),
    stockQuantity: Number(row.stockQuantity || 0),
    rating: Number(row.rating || 4.8),
    reviewCount: Number(row.reviewCount || 0),
    status: row.status || 'Active',
    tags: String(row.tags || '').split(',').map(function(s) { return s.trim(); }).filter(Boolean),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}

function getProducts_(params, body) {
  var rows = readObjects_(SHEET_NAMES.PRODUCTS);
  var category = (params && params.category) || (body && body.category) || '';
  var search = ((params && params.search) || (body && body.search) || '').toLowerCase();
  var includeInactive = (params && params.includeInactive === 'true') || (body && body.includeInactive === true);

  return rows.map(formatProduct_).filter(function(p) {
    if (!includeInactive && p.status !== 'Active') return false;
    if (category && category !== 'All' && p.category !== category) return false;
    if (search) {
      var hay = (p.name + ' ' + p.category + ' ' + p.description).toLowerCase();
      if (hay.indexOf(search) === -1) return false;
    }
    return true;
  });
}

function getProductById_(productId) {
  if (!productId) throw createError_('productId is required.', 400);
  var row = findByKey_(SHEET_NAMES.PRODUCTS, 'productId', productId);
  if (!row) throw createError_('Product not found.', 404);
  return formatProduct_(row);
}

function addProduct_(body) {
  if (!body.name || !body.category) throw createError_('Product name and category are required.', 400);
  var originalPrice = Number(body.originalPrice || body.sellingPrice || 0);
  var sellingPrice = Number(body.sellingPrice || 0);
  if (sellingPrice <= 0) throw createError_('Selling price must be greater than 0.', 400);
  var discount = originalPrice > sellingPrice ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100) : 0;
  var now = new Date().toISOString();
  var productId = body.productId || ('PRD-' + new Date().getTime());
  var stockQty = Number(body.stockQuantity || 0);

  var record = {
    productId: productId,
    name: String(body.name).trim(),
    category: String(body.category).trim(),
    description: String(body.description || '').trim(),
    images: JSON.stringify(Array.isArray(body.images) ? body.images : []),
    originalPrice: originalPrice,
    sellingPrice: sellingPrice,
    discountPercentage: discount,
    availableSizes: Array.isArray(body.availableSizes) ? body.availableSizes.join(',') : String(body.availableSizes || 'M,L,XL'),
    availableColors: Array.isArray(body.availableColors) ? body.availableColors.join(',') : String(body.availableColors || 'Obsidian Black,Midnight Navy'),
    stockQuantity: stockQty,
    rating: Number(body.rating || 4.8),
    reviewCount: Number(body.reviewCount || 0),
    status: body.status || 'Active',
    tags: Array.isArray(body.tags) ? body.tags.join(',') : String(body.tags || 'new'),
    createdAt: now,
    updatedAt: now
  };
  appendObject_(SHEET_NAMES.PRODUCTS, record);

  appendObject_(SHEET_NAMES.INVENTORY, {
    inventoryId: 'INV-' + new Date().getTime(),
    productId: productId,
    productName: record.name,
    sku: 'SKU-' + productId,
    stockQuantity: stockQty,
    lowStockThreshold: 8,
    warehouseLocation: 'Main Warehouse A1',
    lastUpdated: now
  });

  return formatProduct_(record);
}

function updateProduct_(body) {
  var productId = body.productId;
  if (!productId) throw createError_('productId is required.', 400);
  var existing = findByKey_(SHEET_NAMES.PRODUCTS, 'productId', productId);
  if (!existing) throw createError_('Product not found.', 404);

  var originalPrice = body.originalPrice !== undefined ? Number(body.originalPrice) : Number(existing.originalPrice);
  var sellingPrice = body.sellingPrice !== undefined ? Number(body.sellingPrice) : Number(existing.sellingPrice);
  var discount = originalPrice > sellingPrice ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100) : 0;
  var now = new Date().toISOString();

  var updates = {
    name: body.name !== undefined ? String(body.name).trim() : existing.name,
    category: body.category !== undefined ? String(body.category).trim() : existing.category,
    description: body.description !== undefined ? String(body.description).trim() : existing.description,
    images: body.images !== undefined ? JSON.stringify(body.images) : existing.images,
    originalPrice: originalPrice,
    sellingPrice: sellingPrice,
    discountPercentage: discount,
    availableSizes: body.availableSizes !== undefined ? (Array.isArray(body.availableSizes) ? body.availableSizes.join(',') : String(body.availableSizes)) : existing.availableSizes,
    availableColors: body.availableColors !== undefined ? (Array.isArray(body.availableColors) ? body.availableColors.join(',') : String(body.availableColors)) : existing.availableColors,
    stockQuantity: body.stockQuantity !== undefined ? Number(body.stockQuantity) : Number(existing.stockQuantity),
    status: body.status !== undefined ? body.status : existing.status,
    tags: body.tags !== undefined ? (Array.isArray(body.tags) ? body.tags.join(',') : String(body.tags)) : existing.tags,
    updatedAt: now
  };
  updateByKey_(SHEET_NAMES.PRODUCTS, 'productId', productId, updates);

  if (body.stockQuantity !== undefined || body.name !== undefined) {
    updateByKey_(SHEET_NAMES.INVENTORY, 'productId', productId, {
      productName: updates.name,
      stockQuantity: updates.stockQuantity,
      lastUpdated: now
    });
  }

  return formatProduct_(findByKey_(SHEET_NAMES.PRODUCTS, 'productId', productId));
}

function deleteProduct_(productId) {
  if (!productId) throw createError_('productId is required.', 400);
  deleteByKey_(SHEET_NAMES.PRODUCTS, 'productId', productId);
  deleteByKey_(SHEET_NAMES.INVENTORY, 'productId', productId);
  return { deleted: true, productId: productId };
}

function getCategories_() {
  return readObjects_(SHEET_NAMES.CATEGORIES).sort(function(a, b) {
    return Number(a.displayOrder || 99) - Number(b.displayOrder || 99);
  });
}

function saveCategory_(body) {
  if (!body.name) throw createError_('Category name is required.', 400);
  var categoryId = body.categoryId || ('CAT-' + new Date().getTime());
  var existing = findByKey_(SHEET_NAMES.CATEGORIES, 'categoryId', categoryId);
  var record = {
    categoryId: categoryId,
    name: String(body.name).trim(),
    slug: String(body.slug || body.name).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    description: String(body.description || ''),
    imageUrl: String(body.imageUrl || ''),
    displayOrder: Number(body.displayOrder || 99),
    status: body.status || 'Active'
  };
  if (existing) {
    updateByKey_(SHEET_NAMES.CATEGORIES, 'categoryId', categoryId, record);
  } else {
    appendObject_(SHEET_NAMES.CATEGORIES, record);
  }
  return record;
}

function deleteCategory_(categoryId) {
  if (!categoryId) throw createError_('categoryId is required.', 400);
  return deleteByKey_(SHEET_NAMES.CATEGORIES, 'categoryId', categoryId);
}

/**
 * ============================================================================
 * COUPONS & PRICING
 * ============================================================================
 */
function applyCoupon_(body) {
  var code = String(body.code || '').trim().toUpperCase();
  var subtotal = Number(body.subtotal || 0);
  if (!code) throw createError_('Please enter a coupon code.', 400);

  var coupons = readObjects_(SHEET_NAMES.COUPONS);
  var found = null;
  for (var i = 0; i < coupons.length; i++) {
    if (String(coupons[i].code).toUpperCase() === code) {
      found = coupons[i];
      break;
    }
  }
  if (!found || (found.active !== true && String(found.active).toLowerCase() !== 'true')) {
    throw createError_('Coupon code is invalid or inactive.', 404);
  }
  if (found.expiresAt && new Date().getTime() > new Date(found.expiresAt + 'T23:59:59Z').getTime()) {
    throw createError_('This coupon has expired.', 400);
  }
  var minOrder = Number(found.minOrderAmount || 0);
  if (subtotal < minOrder) {
    throw createError_('Minimum order amount of $' + minOrder + ' required for this coupon.', 400);
  }

  var discount = 0;
  if (found.discountType === 'percentage') {
    discount = (subtotal * Number(found.discountValue || 0)) / 100;
    var maxD = Number(found.maxDiscount || 0);
    if (maxD > 0 && discount > maxD) discount = maxD;
  } else {
    discount = Number(found.discountValue || 0);
  }
  discount = Math.min(subtotal, Math.round(discount * 100) / 100);

  return {
    code: found.code,
    discountType: found.discountType,
    discountValue: Number(found.discountValue),
    discountAmount: discount
  };
}

function saveCoupon_(body) {
  if (!body.code) throw createError_('Coupon code is required.', 400);
  var couponId = body.couponId || ('CPN-' + new Date().getTime());
  var existing = findByKey_(SHEET_NAMES.COUPONS, 'couponId', couponId);
  var record = {
    couponId: couponId,
    code: String(body.code).trim().toUpperCase(),
    discountType: body.discountType === 'fixed' ? 'fixed' : 'percentage',
    discountValue: Number(body.discountValue || 0),
    minOrderAmount: Number(body.minOrderAmount || 0),
    maxDiscount: Number(body.maxDiscount || 0),
    expiresAt: String(body.expiresAt || '2028-12-31'),
    active: body.active !== false && String(body.active) !== 'false',
    usageCount: existing ? Number(existing.usageCount || 0) : 0
  };
  if (existing) {
    updateByKey_(SHEET_NAMES.COUPONS, 'couponId', couponId, record);
  } else {
    appendObject_(SHEET_NAMES.COUPONS, record);
  }
  return record;
}

/**
 * ============================================================================
 * ORDERS, STOCK DEDUCTION & TRACKING
 * ============================================================================
 */
function createOrder_(body, token) {
  var session = verifyToken_(token);
  var customerName = String(body.customerName || '').trim();
  var mobile = String(body.mobile || '').trim();
  var email = String(body.email || '').trim().toLowerCase();
  var address = String(body.address || '').trim();
  var state = String(body.state || '').trim();
  var city = String(body.city || '').trim();
  var pinCode = String(body.pinCode || '').trim();
  var paymentMethod = String(body.paymentMethod || 'Cash on Delivery');
  var items = Array.isArray(body.items) ? body.items : [];
  var idempotencyKey = String(body.idempotencyKey || '');

  if (!customerName || !mobile || !isValidEmail_(email) || !address || !state || !city || !pinCode) {
    throw createError_('Please complete all required delivery address and contact fields.', 400);
  }
  if (items.length === 0) {
    throw createError_('Your shopping bag is empty.', 400);
  }

  var settings = getWebsiteSettingsMap_();
  if (paymentMethod === 'Online Payment' && settings.onlinePaymentEnabled !== 'true') {
    throw createError_('Online payment gateway is not configured. Please choose Cash on Delivery.', 400);
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    // Duplicate submission protection
    if (idempotencyKey) {
      var existingOrders = readObjects_(SHEET_NAMES.ORDERS);
      for (var k = 0; k < existingOrders.length; k++) {
        if (existingOrders[k].idempotencyKey === idempotencyKey) {
          return {
            order: existingOrders[k],
            items: readObjects_(SHEET_NAMES.ORDER_ITEMS).filter(function(it) { return it.orderId === existingOrders[k].orderId; }),
            deduplicated: true
          };
        }
      }
    }

    var products = readObjects_(SHEET_NAMES.PRODUCTS);
    var productMap = {};
    for (var i = 0; i < products.length; i++) {
      productMap[products[i].productId] = products[i];
    }

    var subtotal = 0;
    var validatedItems = [];
    for (var j = 0; j < items.length; j++) {
      var reqItem = items[j];
      var prod = productMap[reqItem.productId];
      if (!prod) throw createError_('Product unavailable: ' + reqItem.productId, 400);
      var qty = Math.max(1, parseInt(reqItem.quantity, 10) || 1);
      var currentStock = Number(prod.stockQuantity || 0);
      if (currentStock < qty) {
        throw createError_('Insufficient stock for ' + prod.name + ' (' + currentStock + ' remaining).', 400);
      }
      var unitPrice = Number(prod.sellingPrice);
      var lineTotal = Math.round(unitPrice * qty * 100) / 100;
      subtotal += lineTotal;
      validatedItems.push({
        productId: prod.productId,
        productName: prod.name,
        selectedSize: String(reqItem.selectedSize || 'Standard'),
        selectedColor: String(reqItem.selectedColor || 'Default'),
        quantity: qty,
        unitPrice: unitPrice,
        lineTotal: lineTotal,
        remainingStock: currentStock - qty
      });
    }

    subtotal = Math.round(subtotal * 100) / 100;
    var discount = 0;
    var appliedCoupon = '';
    if (body.couponCode) {
      var couponRes = applyCoupon_({ code: body.couponCode, subtotal: subtotal });
      discount = couponRes.discountAmount;
      appliedCoupon = couponRes.code;
      var cpn = findByKey_(SHEET_NAMES.COUPONS, 'code', appliedCoupon);
      if (cpn) {
        updateByKey_(SHEET_NAMES.COUPONS, 'couponId', cpn.couponId, {
          usageCount: Number(cpn.usageCount || 0) + 1
        });
      }
    }

    var freeThreshold = Number(settings.freeShippingThreshold || 120);
    var shippingFee = Number(settings.standardShippingFee || 12);
    var deliveryCharge = (subtotal - discount) >= freeThreshold ? 0 : shippingFee;
    var totalAmount = Math.max(0, Math.round((subtotal - discount + deliveryCharge) * 100) / 100);

    var now = new Date().toISOString();
    var orderId = 'ORD-' + Math.floor(100000 + Math.random() * 900000);

    var orderRecord = {
      orderId: orderId,
      userId: session ? session.userId : 'GUEST',
      customerName: customerName,
      mobile: mobile,
      email: email,
      address: address,
      state: state,
      city: city,
      pinCode: pinCode,
      subtotal: subtotal,
      discount: discount,
      couponCode: appliedCoupon,
      deliveryCharge: deliveryCharge,
      totalAmount: totalAmount,
      paymentMethod: paymentMethod,
      paymentStatus: paymentMethod === 'Cash on Delivery' ? 'Pending on Delivery' : 'Paid',
      orderStatus: 'Pending',
      idempotencyKey: idempotencyKey,
      createdAt: now,
      updatedAt: now
    };
    appendObject_(SHEET_NAMES.ORDERS, orderRecord);

    var savedItems = [];
    for (var m = 0; m < validatedItems.length; m++) {
      var vi = validatedItems[m];
      var oi = {
        orderItemId: 'OI-' + new Date().getTime() + '-' + m,
        orderId: orderId,
        productId: vi.productId,
        productName: vi.productName,
        selectedSize: vi.selectedSize,
        selectedColor: vi.selectedColor,
        quantity: vi.quantity,
        unitPrice: vi.unitPrice,
        lineTotal: vi.lineTotal
      };
      appendObject_(SHEET_NAMES.ORDER_ITEMS, oi);
      savedItems.push(oi);

      // Deduct stock from Products and Inventory sheets
      updateByKey_(SHEET_NAMES.PRODUCTS, 'productId', vi.productId, {
        stockQuantity: vi.remainingStock,
        updatedAt: now
      });
      updateByKey_(SHEET_NAMES.INVENTORY, 'productId', vi.productId, {
        stockQuantity: vi.remainingStock,
        lastUpdated: now
      });
    }

    // Upsert Customer record
    var existingCustomer = findByKey_(SHEET_NAMES.CUSTOMERS, 'email', email);
    if (existingCustomer) {
      updateByKey_(SHEET_NAMES.CUSTOMERS, 'customerId', existingCustomer.customerId, {
        name: customerName,
        phone: mobile,
        city: city,
        state: state,
        totalOrders: Number(existingCustomer.totalOrders || 0) + 1,
        totalSpent: Math.round((Number(existingCustomer.totalSpent || 0) + totalAmount) * 100) / 100,
        lastOrderAt: now
      });
    } else {
      appendObject_(SHEET_NAMES.CUSTOMERS, {
        customerId: 'CUS-' + new Date().getTime(),
        userId: session ? session.userId : 'GUEST',
        name: customerName,
        email: email,
        phone: mobile,
        city: city,
        state: state,
        totalOrders: 1,
        totalSpent: totalAmount,
        lastOrderAt: now,
        createdAt: now
      });
    }

    return { order: orderRecord, items: savedItems };
  } finally {
    lock.releaseLock();
  }
}

function getOrders_(session, params, body) {
  var orders = readObjects_(SHEET_NAMES.ORDERS);
  var items = readObjects_(SHEET_NAMES.ORDER_ITEMS);
  var isAdmin = String(session.role).toLowerCase() === 'admin';

  var filtered = isAdmin
    ? orders
    : orders.filter(function(o) {
        return o.userId === session.userId || String(o.email).toLowerCase() === String(session.email).toLowerCase();
      });

  return filtered.sort(function(a, b) {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  }).map(function(o) {
    o.items = items.filter(function(it) { return it.orderId === o.orderId; });
    return o;
  });
}

function trackOrder_(params, body) {
  var orderId = String((params && params.orderId) || (body && body.orderId) || '').trim().toUpperCase();
  var contact = String((params && params.contact) || (body && body.contact) || '').trim().toLowerCase();
  if (!orderId || !contact) {
    throw createError_('Order ID and Email or Mobile Number are required to track an order.', 400);
  }
  var order = findByKey_(SHEET_NAMES.ORDERS, 'orderId', orderId);
  if (!order) throw createError_('Order not found. Please check your Order ID.', 404);
  var matchesEmail = String(order.email).toLowerCase() === contact;
  var matchesMobile = String(order.mobile).replace(/\D/g, '') === contact.replace(/\D/g, '') && contact.replace(/\D/g, '').length >= 6;
  if (!matchesEmail && !matchesMobile) {
    throw createError_('Order verification failed. Email or mobile does not match this Order ID.', 403);
  }
  var items = readObjects_(SHEET_NAMES.ORDER_ITEMS).filter(function(it) { return it.orderId === order.orderId; });
  return {
    orderId: order.orderId,
    customerName: order.customerName,
    city: order.city,
    state: order.state,
    subtotal: Number(order.subtotal),
    discount: Number(order.discount),
    deliveryCharge: Number(order.deliveryCharge),
    totalAmount: Number(order.totalAmount),
    paymentMethod: order.paymentMethod,
    orderStatus: order.orderStatus,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: items
  };
}

function updateOrderStatus_(body) {
  var orderId = body.orderId;
  var status = body.orderStatus;
  if (!orderId || ALLOWED_ORDER_STATUSES.indexOf(status) === -1) {
    throw createError_('Valid orderId and orderStatus are required.', 400);
  }
  updateByKey_(SHEET_NAMES.ORDERS, 'orderId', orderId, {
    orderStatus: status,
    updatedAt: new Date().toISOString()
  });
  return findByKey_(SHEET_NAMES.ORDERS, 'orderId', orderId);
}

/**
 * ============================================================================
 * REVIEWS, INVENTORY, SETTINGS, SUPPORT & DASHBOARD
 * ============================================================================
 */
function getReviews_(productId) {
  var rows = readObjects_(SHEET_NAMES.REVIEWS);
  if (productId) {
    return rows.filter(function(r) { return r.productId === productId && r.status === 'Approved'; });
  }
  return rows;
}

function addReview_(body, token) {
  var session = verifyToken_(token);
  var productId = String(body.productId || '').trim();
  var customerName = String(body.customerName || (session ? session.name : '')).trim();
  var rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
  var title = String(body.title || '').trim();
  var comment = String(body.comment || '').trim();

  if (!productId || !customerName || !comment) {
    throw createError_('Product, name, and review comment are required.', 400);
  }

  var product = findByKey_(SHEET_NAMES.PRODUCTS, 'productId', productId);
  var now = new Date().toISOString();
  var review = {
    reviewId: 'REV-' + new Date().getTime(),
    productId: productId,
    productName: product ? product.name : '',
    userId: session ? session.userId : 'GUEST',
    customerName: customerName,
    rating: rating,
    title: title || 'Verified Buyer Review',
    comment: comment,
    verifiedPurchase: session ? true : false,
    status: 'Approved',
    createdAt: now
  };
  appendObject_(SHEET_NAMES.REVIEWS, review);

  // Recalculate product rating
  if (product) {
    var allProdReviews = readObjects_(SHEET_NAMES.REVIEWS).filter(function(r) {
      return r.productId === productId && r.status === 'Approved';
    });
    var sum = 0;
    for (var i = 0; i < allProdReviews.length; i++) sum += Number(allProdReviews[i].rating || 5);
    var avg = allProdReviews.length > 0 ? Math.round((sum / allProdReviews.length) * 10) / 10 : rating;
    updateByKey_(SHEET_NAMES.PRODUCTS, 'productId', productId, {
      rating: avg,
      reviewCount: allProdReviews.length,
      updatedAt: now
    });
  }

  return review;
}

function updateReviewStatus_(body) {
  if (!body.reviewId || !body.status) throw createError_('reviewId and status are required.', 400);
  return updateByKey_(SHEET_NAMES.REVIEWS, 'reviewId', body.reviewId, { status: body.status });
}

function deleteReview_(reviewId) {
  return deleteByKey_(SHEET_NAMES.REVIEWS, 'reviewId', reviewId);
}

function updateInventory_(body) {
  var productId = body.productId;
  var stockQuantity = Math.max(0, parseInt(body.stockQuantity, 10) || 0);
  var threshold = Math.max(1, parseInt(body.lowStockThreshold, 10) || 8);
  var now = new Date().toISOString();
  updateByKey_(SHEET_NAMES.INVENTORY, 'productId', productId, {
    stockQuantity: stockQuantity,
    lowStockThreshold: threshold,
    warehouseLocation: String(body.warehouseLocation || 'Main Warehouse A1'),
    lastUpdated: now
  });
  updateByKey_(SHEET_NAMES.PRODUCTS, 'productId', productId, {
    stockQuantity: stockQuantity,
    updatedAt: now
  });
  return { updated: true, productId: productId, stockQuantity: stockQuantity };
}

function getWebsiteSettingsMap_() {
  var rows = readObjects_(SHEET_NAMES.SETTINGS);
  var map = {};
  for (var i = 0; i < rows.length; i++) {
    map[rows[i].settingKey] = String(rows[i].settingValue);
  }
  return map;
}

function getWebsiteSettings_() {
  return getWebsiteSettingsMap_();
}

function updateWebsiteSettings_(body) {
  var now = new Date().toISOString();
  var allowedKeys = [
    'storeName', 'tagline', 'supportEmail', 'whatsappNumber',
    'freeShippingThreshold', 'standardShippingFee',
    'codEnabled', 'onlinePaymentEnabled', 'promoBannerText'
  ];
  for (var i = 0; i < allowedKeys.length; i++) {
    var k = allowedKeys[i];
    if (body[k] !== undefined) {
      var existing = findByKey_(SHEET_NAMES.SETTINGS, 'settingKey', k);
      if (existing) {
        updateByKey_(SHEET_NAMES.SETTINGS, 'settingKey', k, {
          settingValue: String(body[k]),
          updatedAt: now
        });
      } else {
        appendObject_(SHEET_NAMES.SETTINGS, {
          settingKey: k,
          settingValue: String(body[k]),
          updatedAt: now
        });
      }
    }
  }
  return getWebsiteSettingsMap_();
}

function submitContactMessage_(body) {
  var name = String(body.name || '').trim();
  var email = String(body.email || '').trim().toLowerCase();
  var message = String(body.message || '').trim();
  if (!name || !isValidEmail_(email) || !message) {
    throw createError_('Name, valid email, and message are required.', 400);
  }
  var record = {
    messageId: 'MSG-' + new Date().getTime(),
    name: name,
    email: email,
    phone: String(body.phone || ''),
    subject: String(body.subject || 'Customer Enquiry'),
    orderId: String(body.orderId || ''),
    message: message,
    type: 'Enquiry',
    status: 'Open',
    createdAt: new Date().toISOString()
  };
  appendObject_(SHEET_NAMES.CONTACT, record);
  return record;
}

function updateContactStatus_(body) {
  return updateByKey_(SHEET_NAMES.CONTACT, 'messageId', body.messageId, { status: body.status || 'Resolved' });
}

function subscribeNewsletter_(body) {
  var email = String(body.email || '').trim().toLowerCase();
  if (!isValidEmail_(email)) throw createError_('Please enter a valid email address.', 400);
  var record = {
    messageId: 'SUB-' + new Date().getTime(),
    name: 'Newsletter Subscriber',
    email: email,
    phone: '',
    subject: 'Newsletter Subscription',
    orderId: '',
    message: 'Subscribed to MERIDIAN Menswear newsletter updates.',
    type: 'Newsletter',
    status: 'Active',
    createdAt: new Date().toISOString()
  };
  appendObject_(SHEET_NAMES.CONTACT, record);
  return { subscribed: true, email: email };
}

function getDashboardStats_() {
  var orders = readObjects_(SHEET_NAMES.ORDERS);
  var products = readObjects_(SHEET_NAMES.PRODUCTS);
  var customers = readObjects_(SHEET_NAMES.CUSTOMERS);
  var orderItems = readObjects_(SHEET_NAMES.ORDER_ITEMS);

  var totalRevenue = 0;
  var pendingOrders = 0;
  var statusCounts = {};
  var revenueByDayMap = {};

  for (var i = 0; i < orders.length; i++) {
    var o = orders[i];
    if (o.orderStatus !== 'Cancelled') {
      totalRevenue += Number(o.totalAmount || 0);
    }
    if (o.orderStatus === 'Pending' || o.orderStatus === 'Confirmed' || o.orderStatus === 'Processing') {
      pendingOrders++;
    }
    statusCounts[o.orderStatus] = (statusCounts[o.orderStatus] || 0) + 1;

    var day = String(o.createdAt || '').slice(0, 10);
    if (day && o.orderStatus !== 'Cancelled') {
      revenueByDayMap[day] = (revenueByDayMap[day] || 0) + Number(o.totalAmount || 0);
    }
  }

  var revenueSeries = Object.keys(revenueByDayMap).sort().slice(-7).map(function(d) {
    return { date: d, revenue: Math.round(revenueByDayMap[d] * 100) / 100 };
  });

  var recentOrders = orders.sort(function(a, b) {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  }).slice(0, 8).map(function(o) {
    o.items = orderItems.filter(function(it) { return it.orderId === o.orderId; });
    return o;
  });

  var categoryCounts = {};
  for (var p = 0; p < products.length; p++) {
    var cat = products[p].category || 'Other';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  }

  return {
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    totalOrders: orders.length,
    totalProducts: products.length,
    totalCustomers: customers.length,
    pendingOrders: pendingOrders,
    lowStockCount: products.filter(function(p) { return Number(p.stockQuantity || 0) <= 8; }).length,
    recentOrders: recentOrders,
    revenueSeries: revenueSeries,
    statusCounts: statusCounts,
    categoryCounts: categoryCounts
  };
}

/**
 * ============================================================================
 * GENERIC GOOGLE SHEETS CRUD HELPERS
 * ============================================================================
 */
function readObjects_(sheetName) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) return [];
  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0];
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var obj = {};
    var empty = true;
    for (var c = 0; c < headers.length; c++) {
      var val = values[r][c];
      if (val !== '' && val !== null && val !== undefined) empty = false;
      obj[headers[c]] = val;
    }
    if (!empty) rows.push(obj);
  }
  return rows;
}

function appendObject_(sheetName, obj) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw createError_('Missing sheet: ' + sheetName + '. Run setupDatabase first.', 500);
  var headers = HEADERS[sheetName];
  var row = headers.map(function(h) { return obj[h] !== undefined ? obj[h] : ''; });
  sheet.appendRow(row);
  return obj;
}

function findByKey_(sheetName, keyField, keyValue) {
  var rows = readObjects_(sheetName);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][keyField]) === String(keyValue)) return rows[i];
  }
  return null;
}

function updateByKey_(sheetName, keyField, keyValue, updates) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return null;
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var keyIndex = headers.indexOf(keyField);
  if (keyIndex === -1) return null;

  for (var r = 1; r < values.length; r++) {
    if (String(values[r][keyIndex]) === String(keyValue)) {
      var updatedObj = {};
      for (var c = 0; c < headers.length; c++) {
        var colName = headers[c];
        if (updates[colName] !== undefined) {
          values[r][c] = updates[colName];
        }
        updatedObj[colName] = values[r][c];
      }
      sheet.getRange(r + 1, 1, 1, headers.length).setValues([values[r]]);
      return updatedObj;
    }
  }
  return null;
}

function deleteByKey_(sheetName, keyField, keyValue) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return { deleted: false };
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var keyIndex = headers.indexOf(keyField);
  if (keyIndex === -1) return { deleted: false };

  for (var r = values.length - 1; r >= 1; r--) {
    if (String(values[r][keyIndex]) === String(keyValue)) {
      sheet.deleteRow(r + 1);
      return { deleted: true };
    }
  }
  return { deleted: false };
}

function parseJsonSafe_(val, fallback) {
  if (!val) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch (e) {
    return fallback;
  }
}

function isValidEmail_(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''));
}

function createError_(message, code) {
  var err = new Error(message);
  err.code = code || 400;
  return err;
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}
