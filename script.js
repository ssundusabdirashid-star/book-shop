'use strict';
/* =====================================================
   1. CONFIG  - change shop name, currency and defaults here
   ===================================================== */
const CONFIG = {
  shopName: '[Shop Name]',                 // <- put your shop name here
  tagline: 'Your trusted online bookstore in Somalia',
  logoUrl: '',                             // optional: paste a logo image URL (leave '' to use the icon)
  currency: '$',                           // currency symbol (USD)
  pageSize: 8,                             // books per page in the catalog ("Load more")
  lowStockLimit: 5,                        // stock <= this = "Low Stock"
  dataVersion: 'v1',                       // change this to force a fresh reset of sample data
  defaults: {                              // default shop settings (editable later in Admin > Settings)
    shopName: '',
    phone: '+252 61 000 0000',
    email: 'info@yourshop.com',
    address: 'Maka Al-Mukarama Road, Mogadishu, Somalia',
    whatsapp: '252610000000',
    hours: 'Sat - Thu: 8:00 AM - 8:00 PM | Fri: 3:00 PM - 8:00 PM',
    deliveryFee: 2.5,
    mapQuery: 'Mogadishu, Somalia',        // any place name or address - used for the Google Map
    facebook: 'https://facebook.com', instagram: 'https://instagram.com',
    tiktok: 'https://tiktok.com', x: 'https://x.com', telegram: 'https://t.me'
  }
};
CONFIG.defaults.shopName = CONFIG.shopName;

const CITIES = ['Mogadishu','Hargeisa','Bosaso','Kismayo','Baidoa','Garowe','Galkayo','Berbera','Beledweyne','Burao','Other'];
const PAY = { cod:'Cash on Delivery', evc:'EVC Plus', zaad:'Zaad', edahab:'eDahab' };
const PAYICON = { cod:'cash-coin', evc:'phone', zaad:'wallet2', edahab:'credit-card-2-front' };
const STATUSES = ['Pending','Processing','Shipped','Delivered','Cancelled'];
const FLOW = ['Pending','Processing','Shipped','Delivered'];

/* =====================================================
   2. HELPERS
   ===================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => CONFIG.currency + Number(n || 0).toFixed(2);
const fmtDate = d => new Date(d).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' });
const nextId = a => a.reduce((m, x) => Math.max(m, x.id), 0) + 1;
const waDigits = s => String(s).replace(/\D/g, '');
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString(); };

/* =====================================================
   3. STORAGE  (all data lives in Local Storage, prefix "bs_")
   ===================================================== */
const DB = {
  get(k, d = null) { try { const v = localStorage.getItem('bs_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('bs_' + k, JSON.stringify(v)); } catch (e) { console.warn(e); toast('Could not save data (storage blocked or full)', 'danger'); } }
};
const getSettings = () => ({ ...CONFIG.defaults, ...DB.get('settings', {}) });
const me = () => { const id = DB.get('session'); return id ? DB.get('users', []).find(u => u.id === id) || null : null; };
const isAdmin = () => { const u = me(); return !!u && u.role === 'admin'; };
const findBook = id => DB.get('books', []).find(b => b.id === id);
const reviewsFor = id => DB.get('reviews', []).filter(r => r.bookId === id);
const avg = id => { const r = reviewsFor(id); return r.length ? r.reduce((s, x) => s + x.rating, 0) / r.length : 0; };
const stockInfo = b => b.stock <= 0 ? { t:'Out of Stock', c:'danger' } : b.stock <= CONFIG.lowStockLimit ? { t:'Low Stock', c:'warning' } : { t:'In Stock', c:'success' };

/* =====================================================
   4. SAMPLE DATA  (loaded once on first visit)
   ===================================================== */
const cover = isbn => `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`;
const SEED_CATS = [
  [1,'Islamic','bi-moon-stars'],[2,'Novels','bi-journal-richtext'],[3,'Education','bi-mortarboard'],
  [4,'Business','bi-briefcase'],[5,'Science','bi-rocket-takeoff'],[6,'Children','bi-balloon'],[7,'Self-Development','bi-lightbulb']
];
// title, author, categoryId, price, oldPrice, stock, isbn, pages, language, description, featured, bestSeller, addedDaysAgo
const BOOK_ROWS = [
 ['Atomic Habits','James Clear',7,14.99,18.99,25,'9780735211292',320,'English','A practical guide to building good habits and breaking bad ones through small, consistent changes that add up over time.',1,1,5],
 ['Rich Dad Poor Dad','Robert T. Kiyosaki',4,11.50,14.00,30,'9781612680194',336,'English','Lessons on money, assets and financial independence, told through the contrasting views of two father figures.',0,1,40],
 ['The Alchemist','Paulo Coelho',2,10.99,0,18,'9780062315007',208,'English','A shepherd boy follows his dream across the desert in this timeless story about destiny and listening to your heart.',1,1,60],
 ['Sapiens','Yuval Noah Harari',5,16.99,20.00,12,'9780062316097',464,'English','A bold history of humankind, from early hunter-gatherers to the modern age of technology and globalisation.',1,0,20],
 ['Things Fall Apart','Chinua Achebe',2,9.99,0,4,'9780385474542',209,'English','A classic African novel about a proud village leader and the arrival of colonial change in Igbo society.',0,0,90],
 ['The 7 Habits of Highly Effective People','Stephen R. Covey',7,15.50,19.00,15,'9781982137274',432,'English','A principle-centred approach to personal and professional effectiveness, with seven habits for lasting success.',0,1,70],
 ['A Brief History of Time','Stephen Hawking',5,13.99,0,9,'9780553380163',212,'English','Stephen Hawking explains black holes, the Big Bang and the nature of time in clear language for general readers.',0,0,100],
 ['The Little Prince','Antoine de Saint-Exupery',6,8.99,0,40,'9780156012195',96,'English','A poetic tale of a young prince who travels between planets, teaching grown-ups what truly matters.',1,0,3],
 ['Thinking, Fast and Slow','Daniel Kahneman',7,15.99,18.00,0,'9780374533557',499,'English','A Nobel laureate explores the two systems of thought that shape our judgements and decisions.',0,0,120],
 ['Zero to One','Peter Thiel',4,13.50,0,22,'9780804139298',224,'English','Notes on startups and how to build companies that create something new instead of copying what already exists.',1,0,15],
 ['The Lean Startup','Eric Ries',4,14.25,17.00,14,'9780307887894',336,'English','A step-by-step method for launching products faster by testing ideas early and learning from customers.',0,0,30],
 ['Matilda','Roald Dahl',6,7.99,0,35,'9780142410370',240,'English','A gifted girl with a love of books stands up to her unkind family and headmistress in this funny classic.',0,1,12],
 ['The Sealed Nectar','Safiur Rahman al-Mubarakpuri',1,12.00,0,20,'9789960899558',536,'English','An award-winning biography of Prophet Muhammad (peace be upon him), covering his life from birth to his final days.',0,1,50],
 ['In the Footsteps of the Prophet','Tariq Ramadan',1,13.00,16.00,11,'9780195177824',248,'English','A reflective look at the life of the Prophet and the lessons it offers for Muslims living today.',1,0,25],
 ['1984','George Orwell',2,9.50,0,27,'9780451524935',328,'English','A chilling dystopian novel about surveillance, propaganda and the struggle to keep the truth alive.',0,1,80],
 ['Make It Stick','Peter C. Brown',3,14.00,0,16,'9780674729018',336,'English','Research-based learning strategies that help students and teachers remember more and study smarter.',0,0,35],
 ['Mindset','Carol S. Dweck',3,13.25,15.50,3,'9780345472328',288,'English','How believing that abilities can grow leads to greater learning, resilience and achievement.',1,0,8],
 ['The Giving Tree','Shel Silverstein',6,10.00,0,19,'9780060256654',64,'English','A touching, simple story about giving, love and friendship between a tree and a boy.',0,0,45],
 ['Cosmos','Carl Sagan',5,15.00,0,10,'9780345539434',432,'English','A beautiful journey through space and time that explores the universe and our place within it.',0,0,110],
 ['Think and Grow Rich','Napoleon Hill',7,9.99,0,33,'9781585424337',238,'English','A classic on goals, persistence and the mindset behind wealth, based on studies of successful people.',0,1,65]
];
const REVIEW_TEXT = {
  5:['Excellent book, arrived quickly and in perfect condition.','Very inspiring. I learned a lot and recommend it to everyone.'],
  4:['Good quality print and fast delivery. Worth the price.','Great read, easy to follow and well written.'],
  3:['Nice book, but I expected a little more depth.']
};

function seedAll() {
  const settings = { ...CONFIG.defaults };
  const books = BOOK_ROWS.map((r, i) => ({ id:i+1, title:r[0], author:r[1], cat:r[2], price:r[3], oldPrice:r[4], stock:r[5], isbn:r[6], pages:r[7], lang:r[8], desc:r[9], featured:!!r[10], best:!!r[11], added:daysAgo(r[12]), cover:cover(r[6]) }));
  const users = [
    { id:1, name:'Administrator', username:'admin', email:'admin@shop.com', phone:'+252 61 000 0000', password:'admin123', role:'admin', address:'', city:'Mogadishu', district:'', joined:daysAgo(200) },
    { id:2, name:'Ahmed Ali', email:'ahmed@example.com', phone:'+252 61 555 1001', password:'user1234', role:'customer', address:'House 12, Maka Al-Mukarama Road', city:'Mogadishu', district:'Hodan', joined:daysAgo(90) },
    { id:3, name:'Hodan Yusuf', email:'hodan@example.com', phone:'+252 63 555 2002', password:'user1234', role:'customer', address:'Street 5, near the central market', city:'Hargeisa', district:'Ahmed Dhagah', joined:daysAgo(60) },
    { id:4, name:'Mohamed Farah', email:'mohamed@example.com', phone:'+252 90 555 3003', password:'user1234', role:'customer', address:'Main road, next to the port', city:'Bosaso', district:'Central', joined:daysAgo(30) },
    { id:5, name:'Fadumo Warsame', email:'fadumo@example.com', phone:'+252 61 555 4004', password:'user1234', role:'customer', address:'Building 3, Airport road', city:'Kismayo', district:'Farjano', joined:daysAgo(14) }
  ];
  const coupons = [
    { code:'WELCOME10', type:'percent', value:10, minOrder:0 },
    { code:'SAVE5', type:'fixed', value:5, minOrder:30 },
    { code:'BOOKS20', type:'percent', value:20, minOrder:50 }
  ];
  const mk = (n, uId, days, lines, status, pay, coupon) => {
    const u = users.find(x => x.id === uId);
    const items = lines.map(([bid, q]) => { const b = books.find(x => x.id === bid); return { id:b.id, title:b.title, price:b.price, qty:q, cover:b.cover }; });
    const subtotal = +items.reduce((s, i) => s + i.price * i.qty, 0).toFixed(2);
    const c = coupon ? coupons.find(x => x.code === coupon) : null;
    const discount = c ? +(c.type === 'percent' ? subtotal * c.value / 100 : Math.min(c.value, subtotal)).toFixed(2) : 0;
    const delivery = settings.deliveryFee;
    return { id:'ORD-' + n, userId:uId, customer:{ name:u.name, phone:u.phone, email:u.email, city:u.city, district:u.district, address:u.address, notes:'' }, items, subtotal, discount, delivery, total:+(subtotal - discount + delivery).toFixed(2), coupon:coupon || '', payment:pay, status, date:daysAgo(days) };
  };
  const orders = [
    mk(1001,2,9,[[1,1],[3,2]],'Delivered','cod','WELCOME10'), mk(1002,3,7,[[4,1]],'Delivered','evc',''),
    mk(1003,4,5,[[10,1],[11,1],[2,1]],'Shipped','zaad','SAVE5'), mk(1004,2,3,[[8,2],[12,1]],'Processing','edahab',''),
    mk(1005,5,1,[[13,1],[14,1]],'Pending','cod',''), mk(1006,3,0,[[6,1]],'Pending','evc',''), mk(1007,4,2,[[15,1]],'Cancelled','cod','')
  ];
  const reviews = []; const rUsers = [2,3,4,5]; let rid = 1;
  books.forEach(b => { for (let k = 0; k < 2 + (b.id % 2); k++) {
    const u = users.find(x => x.id === rUsers[(b.id + k) % 4]);
    const rating = [5,4,5,4,3,5,4][(b.id + k * 2) % 7]; const pool = REVIEW_TEXT[rating];
    reviews.push({ id:rid++, bookId:b.id, userId:u.id, name:u.name, rating, text:pool[(b.id + k) % pool.length], date:daysAgo(k * 5 + (b.id % 9) + 1) });
  } });
  const messages = [
    { id:1, name:'Abdi Hassan', email:'abdi@example.com', phone:'+252 61 777 1234', subject:'Bulk order for a school', message:'Hello, we would like to order 40 copies of Make It Stick for our school library. Do you offer a discount?', date:daysAgo(2), read:false },
    { id:2, name:'Sagal Omar', email:'sagal@example.com', phone:'+252 63 888 9999', subject:'Delivery to Garowe', message:'Do you deliver to Garowe and how many days does it take?', date:daysAgo(6), read:true }
  ];
  DB.set('settings', settings); DB.set('cats', SEED_CATS.map(c => ({ id:c[0], name:c[1], icon:c[2] })));
  DB.set('books', books); DB.set('users', users); DB.set('coupons', coupons); DB.set('orders', orders);
  DB.set('reviews', reviews); DB.set('messages', messages); DB.set('cart', []); DB.set('wishlist', []); DB.set('newsletter', []);
  DB.set('seeded', CONFIG.dataVersion);
}

/* =====================================================
   5. UI HELPERS  (toast, modal, confirm, forms, validation)
   ===================================================== */
function toast(msg, type = 'success') {
  const icon = { success:'check-circle-fill', danger:'x-circle-fill', warning:'exclamation-triangle-fill', info:'info-circle-fill' }[type] || 'info-circle-fill';
  const el = document.createElement('div');
  el.className = `toast align-items-center text-bg-${type} border-0`; el.setAttribute('role', 'alert');
  el.innerHTML = `<div class="d-flex"><div class="toast-body"><i class="bi bi-${icon} me-2"></i>${esc(msg)}</div><button type="button" class="btn-close ${type === 'warning' ? '' : 'btn-close-white'} me-2 m-auto" data-bs-dismiss="toast"></button></div>`;
  $('#toasts').appendChild(el);
  new bootstrap.Toast(el, { delay: 3200 }).show();
  el.addEventListener('hidden.bs.toast', () => el.remove());
}
let modalInst, confirmInst, confirmCb;
function showModal(title, body, { size = '', footer = '' } = {}) {
  $('#appModalTitle').innerHTML = title; $('#appModalBody').innerHTML = body;
  const f = $('#appModalFooter'); f.innerHTML = footer; f.classList.toggle('d-none', !footer);
  $('#appModalDialog').className = 'modal-dialog modal-dialog-centered modal-dialog-scrollable ' + size;
  modalInst = modalInst || new bootstrap.Modal('#appModal'); modalInst.show();
}
const closeModal = () => modalInst && modalInst.hide();
function confirmBox(msg, cb, okText = 'Delete') {
  $('#confirmMsg').textContent = msg; $('#confirmOk').textContent = okText; confirmCb = cb;
  confirmInst = confirmInst || new bootstrap.Modal('#confirmModal'); confirmInst.show();
}
$('#confirmOk').addEventListener('click', () => { confirmInst.hide(); const cb = confirmCb; confirmCb = null; cb && cb(); });

// ---- validators ----
const V = {
  req: (m = 'This field is required') => v => v ? null : m,
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? null : 'Enter a valid email address',
  phone: v => /^\+?[0-9][0-9\s-]{6,16}$/.test(v) ? null : 'Enter a valid phone number (e.g. +252 61 000 0000)',
  min: (n, m) => v => v.length >= n ? null : (m || `At least ${n} characters required`),
  pos: m => v => v !== '' && !isNaN(v) && +v > 0 ? null : (m || 'Enter a number greater than 0'),
  int0: m => v => /^\d+$/.test(v) ? null : (m || 'Enter a whole number (0 or more)'),
  intPos: m => v => /^\d+$/.test(v) && +v > 0 ? null : (m || 'Enter a whole number greater than 0'),
  url: v => /^https?:\/\/\S+$/i.test(v) ? null : 'Enter a valid URL starting with http:// or https://',
  opt: fn => (v, d) => v === '' ? null : fn(v, d)
};
function readForm(f, rules) {
  let ok = true; const data = {};
  [...f.elements].forEach(el => {
    if (!el.name) return;
    if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; }
    else if (el.type === 'checkbox') data[el.name] = el.checked;
    else { data[el.name] = String(el.value).trim(); el.classList.remove('is-invalid'); }
  });
  for (const [name, fns] of Object.entries(rules)) {
    const el = f.elements[name]; if (!el) continue;
    for (const fn of fns) {
      const err = fn(data[name], data);
      if (err) { ok = false; setErr(f, name, err); break; }
    }
  }
  if (!ok) { const first = f.querySelector('.is-invalid'); first && first.focus && first.focus(); }
  return ok ? data : null;
}
function setErr(f, name, msg) {
  const el = f.elements[name]; if (!el) return;
  el.classList.add('is-invalid');
  const fb = el.closest('.fgroup') && el.closest('.fgroup').querySelector('.invalid-feedback');
  if (fb) fb.textContent = msg;
}
function fld({ label, name, type = 'text', value = '', ph = '', col = 'col-12', opts = [], rows = 3, attrs = '', help = '' }) {
  let input;
  if (type === 'textarea') input = `<textarea class="form-control" name="${name}" rows="${rows}" placeholder="${esc(ph)}" ${attrs}>${esc(value)}</textarea>`;
  else if (type === 'select') input = `<select class="form-select" name="${name}" ${attrs}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  else input = `<input class="form-control" type="${type}" name="${name}" value="${esc(value)}" placeholder="${esc(ph)}" ${attrs}>`;
  return `<div class="${col} fgroup"><label class="form-label small fw-semibold">${label}</label>${input}<div class="invalid-feedback"></div>${help ? `<div class="form-text">${help}</div>` : ''}</div>`;
}
const chk = (name, label, on) => `<div class="form-check form-switch"><input class="form-check-input" type="checkbox" name="${name}" id="chk_${name}" ${on ? 'checked' : ''}><label class="form-check-label" for="chk_${name}">${label}</label></div>`;

function stars(r, size = '') {
  let h = '';
  for (let i = 1; i <= 5; i++) h += r >= i ? '<i class="bi bi-star-fill"></i>' : r >= i - .5 ? '<i class="bi bi-star-half"></i>' : '<i class="bi bi-star"></i>';
  return `<span class="stars ${size}">${h}</span>`;
}
function ph(t) {
  const colors = ['#0f766e','#b45309','#1d4ed8','#9d174d','#4d7c0f','#6d28d9'];
  const raw = String(t || 'Book').slice(0, 36); const col = colors[raw.length % colors.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="${col}"/><rect x="20" y="20" width="260" height="360" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/><text x="150" y="190" fill="#fff" font-family="Georgia,serif" font-size="24" text-anchor="middle">${esc(raw.slice(0, 18))}</text><text x="150" y="225" fill="#fff" font-family="Georgia,serif" font-size="24" text-anchor="middle">${esc(raw.slice(18))}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function imgFail(img) { img.onerror = null; img.src = ph(img.alt || 'Book'); }
const coverSrc = b => b.cover || ph(b.title);
const statusBadge = s => `<span class="badge bg-${{Pending:'warning text-dark',Processing:'info text-dark',Shipped:'primary',Delivered:'success',Cancelled:'danger'}[s] || 'secondary'}">${s}</span>`;
const empty = (icon, t, sub, href, btn) => `<div class="container py-5 text-center"><div class="py-4"><i class="bi ${icon} display-1 text-muted"></i><h3 class="mt-3">${t}</h3><p class="text-muted">${sub}</p>${href ? `<a href="${href}" class="btn btn-primary">${btn}</a>` : ''}</div></div>`;
const notFound = (msg = 'Page not found') => empty('bi-emoji-frown', '404 - ' + msg, 'The page you are looking for does not exist or was moved.', '#/home', 'Back to Home');

/* =====================================================
   6. CART, WISHLIST & TOTALS
   ===================================================== */
const getCart = () => DB.get('cart', []);
function updateBadges() {
  const c = getCart().reduce((s, i) => s + i.qty, 0), w = DB.get('wishlist', []).length;
  [['#cartBadge', c], ['#wishBadge', w]].forEach(([sel, n]) => { const e = $(sel); if (e) { e.textContent = n; e.classList.toggle('d-none', !n); } });
}
function cartAdd(id, q = 1) {
  const b = findBook(id); if (!b) return;
  if (b.stock <= 0) return toast('Sorry, this book is out of stock', 'danger');
  const cart = getCart(); let it = cart.find(x => x.id === id);
  const want = (it ? it.qty : 0) + q, qty = Math.min(want, b.stock);
  if (it) it.qty = qty; else cart.push({ id, qty });
  DB.set('cart', cart); updateBadges();
  if (qty < want) toast(`Only ${b.stock} copies available - quantity adjusted`, 'warning');
  else toast(`"${b.title}" added to cart`);
}
function cartSetQty(id, q) {
  const b = findBook(id); let cart = getCart();
  if (!b) cart = cart.filter(x => x.id !== id);
  else { if (q > b.stock) { q = b.stock; toast(`Only ${b.stock} copies available`, 'warning'); } q = Math.max(1, q); cart.find(x => x.id === id).qty = q; }
  DB.set('cart', cart); updateBadges(); route(true);
}
function toggleWish(id) {
  let w = DB.get('wishlist', []); const had = w.includes(id);
  w = had ? w.filter(x => x !== id) : [...w, id]; DB.set('wishlist', w); updateBadges();
  $$(`[data-act="wish"][data-id="${id}"]`).forEach(b => { b.innerHTML = `<i class="bi ${had ? 'bi-heart' : 'bi-heart-fill'}"></i>`; });
  toast(had ? 'Removed from wishlist' : 'Added to wishlist', had ? 'info' : 'success');
  if (location.hash.startsWith('#/wishlist')) route(true);
}
function calcTotals() {
  const books = DB.get('books', []);
  const items = getCart().map(x => ({ ...x, book: books.find(b => b.id === x.id) })).filter(x => x.book);
  const subtotal = items.reduce((s, i) => s + i.book.price * i.qty, 0);
  const code = DB.get('coupon', ''); const c = code ? DB.get('coupons', []).find(x => x.code === code) : null;
  let discount = 0;
  if (c && subtotal >= (c.minOrder || 0)) discount = c.type === 'percent' ? subtotal * c.value / 100 : Math.min(c.value, subtotal);
  discount = +discount.toFixed(2);
  const delivery = items.length ? +getSettings().deliveryFee : 0;
  return { items, subtotal:+subtotal.toFixed(2), discount, delivery, total:+(subtotal - discount + delivery).toFixed(2), coupon: c && discount > 0 ? c : null };
}
function summaryBox(t, withCoupon) {
  const code = DB.get('coupon', '');
  return `<div class="card p-4"><h5 class="mb-3">Order Summary</h5>
    ${t.items.map(i => `<div class="d-flex justify-content-between small mb-1"><span class="text-truncate me-2">${esc(i.book.title)} x ${i.qty}</span><span>${money(i.book.price * i.qty)}</span></div>`).join('')}
    <hr><div class="d-flex justify-content-between"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
    <div class="d-flex justify-content-between text-success"><span>Discount${t.coupon ? ' (' + esc(t.coupon.code) + ')' : ''}</span><span>-${money(t.discount)}</span></div>
    <div class="d-flex justify-content-between"><span>Delivery fee</span><span>${money(t.delivery)}</span></div>
    <hr><div class="d-flex justify-content-between h5"><span>Total</span><span class="text-primary">${money(t.total)}</span></div>
    ${withCoupon ? `<div class="mt-3"><label class="form-label small fw-semibold">Coupon code</label>
      ${t.coupon ? `<div class="alert alert-success py-2 d-flex justify-content-between align-items-center mb-0"><span><i class="bi bi-tag-fill me-1"></i>${esc(t.coupon.code)} applied</span><button class="btn btn-sm btn-link text-danger p-0" data-act="coupon-remove">Remove</button></div>`
      : `<div class="input-group"><input class="form-control" id="couponInput" placeholder="e.g. WELCOME10" value="${esc(code)}"><button class="btn btn-outline-primary" data-act="coupon-apply">Apply</button></div>`}</div>` : ''}
  </div>`;
}

/* =====================================================
   7. ROUTER  (hash based: #/home, #/books, #/book/3 ...)
   ===================================================== */
const pages = {}, acts = {}, forms = {}, changes = {}, adminViews = {};
const S = { returnTo: null };
let CAT_PAGE = 1;
function parseHash() {
  const [p, q = ''] = location.hash.replace(/^#\/?/, '').split('?');
  return { parts: p.split('/').filter(Boolean).map(decodeURIComponent), q: Object.fromEntries(new URLSearchParams(q)) };
}
function go(h) { if (location.hash === h) route(); else location.hash = h; }
function route(keep) {
  const { parts, q } = parseHash(); const page = parts[0] || 'home';
  if (!keep) CAT_PAGE = 1;
  if (page === 'admin' && !isAdmin()) {
    if (me()) { toast('Access denied: admin only', 'danger'); go('#/home'); }
    else { S.returnTo = location.hash; toast('Please log in as admin', 'warning'); go('#/login'); }
    return;
  }
  if (['checkout', 'profile', 'orders'].includes(page) && !me()) { S.returnTo = location.hash; toast('Please log in first', 'warning'); go('#/login'); return; }
  if (['login', 'register'].includes(page) && me()) { go('#/home'); return; }
  document.body.classList.toggle('admin-mode', page === 'admin');
  const y = window.scrollY; let html;
  try { html = pages[page] ? pages[page](parts.slice(1), q) : notFound(); }
  catch (err) { console.error(err); html = notFound('Something went wrong'); }
  $('#app').innerHTML = `<div class="${keep ? '' : 'page-enter'}">${html}</div>`;
  window.scrollTo(0, keep ? y : 0);
  $$('#nav [data-page]').forEach(a => a.classList.toggle('active', a.dataset.page === page));
  const c = $('#navMenu'); if (c && c.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(c).hide();
  updateBadges();
}
window.addEventListener('hashchange', () => route());

/* =====================================================
   8. LAYOUT  (navbar, footer, WhatsApp button)
   ===================================================== */
const logoHtml = () => CONFIG.logoUrl ? `<img src="${esc(CONFIG.logoUrl)}" alt="logo" height="38">` : '<span class="logo"><i class="bi bi-book-half"></i></span>';
function socials(s, cls = 'social') {
  return [['facebook','facebook'],['instagram','instagram'],['tiktok','tiktok'],['x','twitter-x'],['whatsapp','whatsapp'],['telegram','telegram']].map(([k, i]) => {
    const href = k === 'whatsapp' ? 'https://wa.me/' + waDigits(s.whatsapp) : s[k];
    return href ? `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener" aria-label="${k}"><i class="bi bi-${i}"></i></a>` : '';
  }).join(' ');
}
function renderNav() {
  const s = getSettings(), u = me(), dark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
  $('#nav').innerHTML = `<nav class="navbar navbar-expand-lg sticky-top glass"><div class="container">
    <a class="navbar-brand d-flex align-items-center gap-2 fw-bold" href="#/home">${logoHtml()}<span class="font-display">${esc(s.shopName)}</span></a>
    <div class="d-flex align-items-center gap-2 order-lg-last">
      <a class="icon-btn" href="#/wishlist" title="Wishlist"><i class="bi bi-heart"></i><span id="wishBadge" class="badge rounded-pill bg-danger d-none">0</span></a>
      <a class="icon-btn" href="#/cart" title="Cart"><i class="bi bi-bag"></i><span id="cartBadge" class="badge rounded-pill bg-danger d-none">0</span></a>
      <button class="icon-btn" data-act="theme" title="Dark / light mode"><i id="themeIcon" class="bi ${dark ? 'bi-sun' : 'bi-moon-stars'}"></i></button>
      <button class="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#navMenu" aria-label="Menu"><span class="navbar-toggler-icon"></span></button>
    </div>
    <div class="collapse navbar-collapse" id="navMenu">
      <ul class="navbar-nav me-auto mb-2 mb-lg-0 ms-lg-3">${[['home','Home'],['books','Books'],['about','About'],['contact','Contact']].map(([k, l]) => `<li class="nav-item"><a class="nav-link" data-page="${k}" href="#/${k}">${l}</a></li>`).join('')}</ul>
      <form class="me-lg-3 mb-2 mb-lg-0" data-form="navsearch" novalidate><div class="input-group"><input class="form-control" name="q" placeholder="Search title or author..." aria-label="Search"><button class="btn btn-primary" type="submit" aria-label="Search"><i class="bi bi-search"></i></button></div></form>
      ${u ? `<div class="dropdown"><button class="btn btn-outline-primary d-flex align-items-center gap-2" data-bs-toggle="dropdown"><i class="bi bi-person-circle"></i> ${esc(u.name.split(' ')[0])}</button>
        <ul class="dropdown-menu dropdown-menu-end shadow">
          ${u.role === 'admin' ? '<li><a class="dropdown-item" href="#/admin"><i class="bi bi-speedometer2 me-2"></i>Admin Panel</a></li>' : ''}
          <li><a class="dropdown-item" href="#/profile"><i class="bi bi-person me-2"></i>My Profile</a></li>
          <li><a class="dropdown-item" href="#/orders"><i class="bi bi-box-seam me-2"></i>My Orders</a></li>
          <li><a class="dropdown-item" href="#/wishlist"><i class="bi bi-heart me-2"></i>Wishlist</a></li>
          <li><hr class="dropdown-divider"></li>
          <li><button class="dropdown-item text-danger" data-act="logout"><i class="bi bi-box-arrow-right me-2"></i>Logout</button></li>
        </ul></div>`
      : '<div class="d-flex gap-2"><a class="btn btn-outline-primary" href="#/login">Login</a><a class="btn btn-primary" href="#/register">Register</a></div>'}
    </div></div></nav>`;
  updateBadges();
}
function renderFooter() {
  const s = getSettings(), cats = DB.get('cats', []);
  $('#footer').innerHTML = `<div class="container pt-5 pb-3"><div class="row g-4">
    <div class="col-lg-4"><div class="d-flex align-items-center gap-2 mb-3">${logoHtml()}<h5 class="text-white mb-0 font-display">${esc(s.shopName)}</h5></div>
      <p class="small">${esc(CONFIG.tagline)}. Original books, fast delivery and friendly support.</p><div>${socials(s)}</div></div>
    <div class="col-6 col-lg-2"><h6 class="mb-3">Quick Links</h6><ul class="list-unstyled small d-grid gap-2">
      <li><a href="#/home">Home</a></li><li><a href="#/books">Books</a></li><li><a href="#/about">About Us</a></li><li><a href="#/contact">Contact</a></li><li><a href="#/faq">FAQ</a></li><li><a href="#/track">Track Order</a></li>
      <li><a href="#/policy/shipping">Shipping &amp; Delivery</a></li><li><a href="#/policy/returns">Return &amp; Refund</a></li><li><a href="#/policy/privacy">Privacy Policy</a></li><li><a href="#/policy/terms">Terms &amp; Conditions</a></li></ul></div>
    <div class="col-6 col-lg-2"><h6 class="mb-3">Categories</h6><ul class="list-unstyled small d-grid gap-2">${cats.slice(0, 8).map(c => `<li><a href="#/books?cat=${c.id}">${esc(c.name)}</a></li>`).join('')}</ul></div>
    <div class="col-lg-4"><h6 class="mb-3">Contact</h6><ul class="list-unstyled small d-grid gap-2">
      <li><i class="bi bi-geo-alt me-2"></i>${esc(s.address)}</li><li><i class="bi bi-telephone me-2"></i>${esc(s.phone)}</li><li><i class="bi bi-envelope me-2"></i>${esc(s.email)}</li></ul>
      <h6 class="mt-3 mb-2">Newsletter</h6>
      <form data-form="newsletter" novalidate><div class="input-group fgroup"><input class="form-control" name="email" placeholder="Your email"><button class="btn btn-warning" type="submit">Join</button><div class="invalid-feedback"></div></div></form>
      <div class="mt-3"><span class="small d-block mb-1">We accept:</span>${Object.entries(PAY).map(([k, l]) => `<span class="pay-chip"><i class="bi bi-${PAYICON[k]}"></i>${l}</span>`).join('')}</div></div>
  </div><hr class="border-secondary mt-4"><p class="text-center small mb-0 pb-2">&copy; ${new Date().getFullYear()} ${esc(s.shopName)}. All rights reserved.</p></div>`;
}
function renderChrome() {
  const s = getSettings(); renderNav(); renderFooter();
  $('#waFloat').href = 'https://wa.me/' + waDigits(s.whatsapp) + '?text=' + encodeURIComponent('Hello ' + s.shopName + ', I need help with a book.');
  document.title = s.shopName + ' - Online Book Shop';
}

/* =====================================================
   9. PUBLIC PAGES
   ===================================================== */
// ---------- book card ----------
function bookCard(b) {
  const r = avg(b.id), n = reviewsFor(b.id).length, st = stockInfo(b), wl = DB.get('wishlist', []).includes(b.id);
  const off = b.oldPrice > b.price ? Math.round((1 - b.price / b.oldPrice) * 100) : 0;
  const cat = DB.get('cats', []).find(c => c.id === b.cat);
  return `<div class="col-6 col-md-4 col-lg-3"><div class="card book-card h-100">
    <a href="#/book/${b.id}" class="cover-wrap"><img src="${esc(coverSrc(b))}" alt="${esc(b.title)}" loading="lazy" onerror="imgFail(this)">${off ? `<span class="badge bg-danger sale">-${off}%</span>` : ''}</a>
    <button class="wish-btn" data-act="wish" data-id="${b.id}" title="Add to wishlist"><i class="bi ${wl ? 'bi-heart-fill' : 'bi-heart'}"></i></button>
    <div class="card-body d-flex flex-column p-3">
      <div class="small text-muted mb-1">${esc(cat ? cat.name : '')}</div>
      <a href="#/book/${b.id}" class="book-title">${esc(b.title)}</a>
      <div class="small text-muted mb-1">${esc(b.author)}</div>
      <div class="small mb-2">${stars(r)} <span class="text-muted">${r ? r.toFixed(1) : '-'} (${n})</span></div>
      <div class="mt-auto"><div class="d-flex align-items-baseline gap-2 mb-2"><span class="fw-bold text-primary fs-5">${money(b.price)}</span>${off ? `<del class="small text-muted">${money(b.oldPrice)}</del>` : ''}</div>
      <button class="btn btn-primary btn-sm w-100" data-act="add" data-id="${b.id}" ${b.stock <= 0 ? 'disabled' : ''}><i class="bi bi-cart-plus me-1"></i>${b.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}</button></div>
    </div></div></div>`;
}

// ---------- HOME ----------
pages.home = () => {
  const books = DB.get('books', []), cats = DB.get('cats', []), s = getSettings();
  const feat = books.filter(b => b.featured).slice(0, 4);
  const fresh = [...books].sort((a, b) => b.added.localeCompare(a.added)).slice(0, 4);
  const best = books.filter(b => b.best).slice(0, 4);
  const sec = (t, sub, l, more) => `<section class="container py-4"><div class="d-flex justify-content-between align-items-end mb-3"><div><h2 class="h3 mb-0">${t}</h2><p class="text-muted small mb-0">${sub}</p></div><a href="${more}" class="btn btn-sm btn-outline-primary">View all</a></div><div class="row g-3 g-lg-4">${l.map(bookCard).join('')}</div></section>`;
  const why = [['truck','Fast Delivery','Quick delivery to the main cities across Somalia.'],['shield-check','Secure Payment','Pay with cash on delivery or mobile money.'],['patch-check','Original Books','100% genuine books from trusted publishers.'],['headset','Friendly Support','Chat with us on WhatsApp or call us any time.']];
  const tests = [['Ahmed Ali','Mogadishu','My books arrived in two days and in perfect condition. Highly recommended!',5],['Hodan Yusuf','Hargeisa','Easy ordering, fair prices and very helpful support on WhatsApp.',5],['Mohamed Farah','Bosaso','Good selection of business books. I will order again soon.',4]];
  return `<section class="hero text-white"><div class="container py-5 position-relative" style="z-index:2"><div class="row align-items-center g-4 py-lg-4">
      <div class="col-lg-6"><span class="badge bg-warning text-dark mb-3 px-3 py-2"><i class="bi bi-stars me-1"></i>${esc(CONFIG.tagline)}</span>
        <h1 class="display-4 mb-3">Discover your next favourite book at <span class="text-warning">${esc(s.shopName)}</span></h1>
        <p class="lead opacity-75 mb-4">Browse Islamic, educational, business and inspiring books. Order online and get them delivered to your door.</p>
        <a href="#/books" class="btn btn-warning btn-lg me-2 mb-2"><i class="bi bi-bag-heart me-2"></i>Shop Now</a><a href="#/track" class="btn btn-outline-light btn-lg mb-2">Track Order</a></div>
      <div class="col-lg-6"><div class="hero-stack">${feat.slice(0, 3).map((b, i) => `<img class="c${i + 1}" src="${esc(coverSrc(b))}" alt="${esc(b.title)}" onerror="imgFail(this)">`).join('')}</div></div>
    </div></div></section>
  <section class="container py-5"><div class="text-center mb-4"><h2 class="h3">Browse by Category</h2><p class="text-muted">Find books that match your interests</p></div>
    <div class="row g-3 justify-content-center">${cats.map(c => `<div class="col-6 col-md-4 col-lg-3 col-xl"><a class="card cat-card" href="#/books?cat=${c.id}"><span class="ci"><i class="bi ${esc(c.icon || 'bi-book')}"></i></span><div class="fw-semibold">${esc(c.name)}</div><div class="small text-muted">${books.filter(b => b.cat === c.id).length} books</div></a></div>`).join('')}</div></section>
  ${sec('Featured Books', 'Hand-picked by our team', feat, '#/books')}
  ${sec('New Arrivals', 'Fresh on our shelves', fresh, '#/books?sort=new')}
  ${sec('Best Sellers', 'Most loved by our customers', best, '#/books')}
  <section class="bg-soft py-5 mt-4"><div class="container"><div class="text-center mb-4"><h2 class="h3">Why Choose Us</h2></div><div class="row g-4">${why.map(w => `<div class="col-6 col-lg-3 text-center"><span class="feature-ico mb-3"><i class="bi bi-${w[0]}"></i></span><h6>${w[1]}</h6><p class="small text-muted mb-0">${w[2]}</p></div>`).join('')}</div></div></section>
  <section class="container py-5"><div class="text-center mb-4"><h2 class="h3">What Our Customers Say</h2></div><div class="row g-4">${tests.map(t => `<div class="col-md-4"><div class="card p-4 h-100"><i class="bi bi-quote display-5 text-primary"></i>${stars(t[3])}<p class="my-3">${t[2]}</p><div class="mt-auto"><div class="fw-semibold">${t[0]}</div><div class="small text-muted">${t[1]}</div></div></div></div>`).join('')}</div></section>
  <section class="container pb-5"><div class="card p-4 p-lg-5 text-white text-center border-0" style="background:linear-gradient(135deg,#0f766e,#134e4a)"><h3>Subscribe to our Newsletter</h3><p class="opacity-75">Get news about new books and special offers.</p>
    <form class="mx-auto w-100" style="max-width:480px" data-form="newsletter" novalidate><div class="input-group fgroup"><input class="form-control form-control-lg" name="email" placeholder="Enter your email"><button class="btn btn-warning" type="submit">Subscribe</button><div class="invalid-feedback"></div></div></form></div></section>`;
};

// ---------- CATALOG ----------
pages.books = (p, q) => {
  const books = DB.get('books', []), cats = DB.get('cats', []);
  const f = { q: q.q || '', cat: q.cat || '', min: q.min || '', max: q.max || '', rating: q.rating || '0', sort: q.sort || 'new' };
  let list = books.filter(b => {
    const t = (b.title + ' ' + b.author).toLowerCase();
    return (!f.q || t.includes(f.q.toLowerCase())) && (!f.cat || String(b.cat) === f.cat) && (f.min === '' || b.price >= +f.min) && (f.max === '' || b.price <= +f.max) && avg(b.id) >= +f.rating;
  });
  const sorters = { new:(a, b) => b.added.localeCompare(a.added), priceAsc:(a, b) => a.price - b.price, priceDesc:(a, b) => b.price - a.price, nameAsc:(a, b) => a.title.localeCompare(b.title), nameDesc:(a, b) => b.title.localeCompare(a.title), rating:(a, b) => avg(b.id) - avg(a.id) };
  list.sort(sorters[f.sort] || sorters.new);
  const shown = list.slice(0, CAT_PAGE * CONFIG.pageSize), cat = cats.find(c => String(c.id) === f.cat);
  return `<div class="bg-soft py-4"><div class="container"><h1 class="h2 mb-1">${cat ? esc(cat.name) + ' Books' : 'All Books'}</h1><nav class="small text-muted"><a href="#/home">Home</a> / Books</nav></div></div>
  <div class="container py-4">
    <form class="card p-3 mb-4" data-form="filter" novalidate><div class="row g-2 align-items-end">
      <div class="col-12 col-lg-3"><label class="form-label small fw-semibold">Search</label><input class="form-control" name="q" value="${esc(f.q)}" placeholder="Title or author"></div>
      <div class="col-6 col-lg-2"><label class="form-label small fw-semibold">Category</label><select class="form-select" name="cat" data-auto><option value="">All</option>${cats.map(c => `<option value="${c.id}" ${String(c.id) === f.cat ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      <div class="col-3 col-lg-1"><label class="form-label small fw-semibold">Min $</label><input class="form-control" type="number" min="0" step="0.5" name="min" value="${esc(f.min)}"></div>
      <div class="col-3 col-lg-1"><label class="form-label small fw-semibold">Max $</label><input class="form-control" type="number" min="0" step="0.5" name="max" value="${esc(f.max)}"></div>
      <div class="col-6 col-lg-2"><label class="form-label small fw-semibold">Rating</label><select class="form-select" name="rating" data-auto>${[['0','Any rating'],['4','4 stars &amp; up'],['3','3 stars &amp; up'],['2','2 stars &amp; up']].map(([v, l]) => `<option value="${v}" ${v === f.rating ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="col-6 col-lg-2"><label class="form-label small fw-semibold">Sort by</label><select class="form-select" name="sort" data-auto>${[['new','Newest'],['priceAsc','Price: low to high'],['priceDesc','Price: high to low'],['nameAsc','Name: A to Z'],['nameDesc','Name: Z to A'],['rating','Top rated']].map(([v, l]) => `<option value="${v}" ${v === f.sort ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="col-6 col-lg-1 d-flex gap-1"><button class="btn btn-primary flex-fill" type="submit" title="Apply"><i class="bi bi-funnel"></i></button><a class="btn btn-outline-secondary" href="#/books" title="Reset"><i class="bi bi-x-lg"></i></a></div>
    </div></form>
    <p class="text-muted small">${list.length} book${list.length === 1 ? '' : 's'} found</p>
    ${list.length ? `<div class="row g-3 g-lg-4">${shown.map(bookCard).join('')}</div>${shown.length < list.length ? `<div class="text-center mt-4"><button class="btn btn-outline-primary px-4" data-act="more">Load more (${list.length - shown.length} left)</button></div>` : ''}`
      : empty('bi-search', 'No books found', 'Try different keywords or clear the filters.', '#/books', 'Clear filters')}
  </div>`;
};

// ---------- BOOK DETAILS ----------
pages.book = ([id]) => {
  const b = findBook(+id); if (!b) return notFound('Book not found');
  const cat = DB.get('cats', []).find(c => c.id === b.cat), st = stockInfo(b), r = avg(b.id);
  const revs = reviewsFor(b.id).sort((x, y) => y.date.localeCompare(x.date));
  const related = DB.get('books', []).filter(x => x.cat === b.cat && x.id !== b.id).slice(0, 4);
  const u = me(), wl = DB.get('wishlist', []).includes(b.id);
  const off = b.oldPrice > b.price ? Math.round((1 - b.price / b.oldPrice) * 100) : 0;
  const mine = u ? revs.find(x => x.userId === u.id) : null;
  return `<div class="container py-4"><nav class="small text-muted mb-3"><a href="#/home">Home</a> / <a href="#/books">Books</a> / ${cat ? `<a href="#/books?cat=${cat.id}">${esc(cat.name)}</a> / ` : ''}${esc(b.title)}</nav>
  <div class="row g-4 g-lg-5">
    <div class="col-md-5 col-lg-4"><div class="card overflow-hidden"><img src="${esc(coverSrc(b))}" alt="${esc(b.title)}" class="w-100" onerror="imgFail(this)"></div></div>
    <div class="col-md-7 col-lg-8">
      <span class="badge bg-${st.c} ${st.c === 'warning' ? 'text-dark' : ''} mb-2">${st.t}${b.stock > 0 && b.stock <= CONFIG.lowStockLimit ? ' - only ' + b.stock + ' left' : ''}</span>
      <h1 class="h2">${esc(b.title)}</h1><p class="text-muted mb-2">by <strong>${esc(b.author)}</strong></p>
      <div class="mb-3">${stars(r, 'lg')} <span class="ms-1">${r ? r.toFixed(1) : 'No ratings yet'}</span> <span class="text-muted small">(${revs.length} review${revs.length === 1 ? '' : 's'})</span></div>
      <div class="d-flex align-items-baseline gap-3 mb-3"><span class="display-6 fw-bold text-primary">${money(b.price)}</span>${off ? `<del class="text-muted fs-5">${money(b.oldPrice)}</del><span class="badge bg-danger">Save ${off}%</span>` : ''}</div>
      <p>${esc(b.desc)}</p>
      <div class="row g-2 small mb-4">
        <div class="col-6 col-md-4"><span class="text-muted">Category:</span> <a href="#/books?cat=${b.cat}">${esc(cat ? cat.name : '-')}</a></div>
        <div class="col-6 col-md-4"><span class="text-muted">ISBN:</span> ${esc(b.isbn)}</div>
        <div class="col-6 col-md-4"><span class="text-muted">Pages:</span> ${b.pages}</div>
        <div class="col-6 col-md-4"><span class="text-muted">Language:</span> ${esc(b.lang)}</div>
        <div class="col-6 col-md-4"><span class="text-muted">Author:</span> ${esc(b.author)}</div>
        <div class="col-6 col-md-4"><span class="text-muted">Availability:</span> ${st.t}</div></div>
      <div class="d-flex flex-wrap gap-3 align-items-center">
        <div class="input-group qty" style="width:150px"><button class="btn btn-outline-secondary" data-act="qty-dec">-</button><input class="form-control text-center" id="qty" value="1" data-max="${b.stock}" inputmode="numeric"><button class="btn btn-outline-secondary" data-act="qty-inc">+</button></div>
        <button class="btn btn-primary btn-lg" data-act="add-detail" data-id="${b.id}" ${b.stock <= 0 ? 'disabled' : ''}><i class="bi bi-cart-plus me-2"></i>${b.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}</button>
        <button class="btn btn-outline-danger btn-lg" data-act="wish" data-id="${b.id}"><i class="bi ${wl ? 'bi-heart-fill' : 'bi-heart'}"></i></button></div>
    </div></div>
  <hr class="my-5"><div class="row g-4"><div class="col-lg-7"><h3 class="h4 mb-3">Customer Reviews</h3>
    ${revs.length ? revs.map(x => `<div class="card p-3 mb-3"><div class="d-flex justify-content-between flex-wrap"><strong>${esc(x.name)}</strong><span class="small text-muted">${fmtDate(x.date)}</span></div>${stars(x.rating)}<p class="mb-0 mt-2">${esc(x.text)}</p></div>`).join('') : '<p class="text-muted">No reviews yet. Be the first to review this book!</p>'}</div>
    <div class="col-lg-5"><div class="card p-4"><h5>Write a Review</h5>
      ${u ? `<form data-form="review" data-id="${b.id}" novalidate>${mine ? '<div class="alert alert-info py-2 small">You already reviewed this book. Submitting will update your review.</div>' : ''}
        <div class="fgroup mb-2"><label class="form-label small fw-semibold">Your rating</label><div class="star-pick">${[1,2,3,4,5].map(i => `<i class="bi bi-star" data-act="pick" data-v="${i}"></i>`).join('')}</div><input type="hidden" name="rating" value=""><div class="invalid-feedback"></div></div>
        <div class="row g-2">${fld({ label:'Your review', name:'text', type:'textarea', rows:4, ph:'Share your thoughts about this book...' })}</div>
        <button class="btn btn-primary mt-3" type="submit">Submit Review</button></form>`
      : `<p class="text-muted mb-3">Please log in to rate and review this book.</p><a class="btn btn-primary" href="#/login" data-act="login-return">Login to review</a>`}</div></div></div>
  ${related.length ? `<h3 class="h4 mt-5 mb-3">Related Books</h3><div class="row g-3 g-lg-4">${related.map(bookCard).join('')}</div>` : ''}</div>`;
};

// ---------- CART ----------
pages.cart = () => {
  const t = calcTotals();
  if (!t.items.length) return empty('bi-cart-x', 'Your cart is empty', 'Looks like you have not added any books yet.', '#/books', 'Browse Books');
  return `<div class="container py-4"><h1 class="h3 mb-4">Shopping Cart</h1><div class="row g-4"><div class="col-lg-8">
    ${t.items.map(({ book: b, qty }) => `<div class="card mb-3"><div class="card-body"><div class="row align-items-center g-3">
      <div class="col-3 col-md-2"><a href="#/book/${b.id}"><img src="${esc(coverSrc(b))}" alt="${esc(b.title)}" class="img-fluid rounded" onerror="imgFail(this)"></a></div>
      <div class="col-9 col-md-4"><a class="fw-semibold text-decoration-none" href="#/book/${b.id}">${esc(b.title)}</a><div class="small text-muted">${esc(b.author)}</div><div class="small">${money(b.price)} each</div></div>
      <div class="col-6 col-md-3"><div class="input-group input-group-sm qty"><button class="btn btn-outline-secondary" data-act="cart-dec" data-id="${b.id}">-</button><input class="form-control text-center" value="${qty}" data-change="cart-qty" data-id="${b.id}" inputmode="numeric"><button class="btn btn-outline-secondary" data-act="cart-inc" data-id="${b.id}">+</button></div><div class="small text-muted mt-1">${b.stock} available</div></div>
      <div class="col-4 col-md-2 fw-bold text-end">${money(b.price * qty)}</div>
      <div class="col-2 col-md-1 text-end"><button class="btn btn-sm btn-outline-danger" data-act="cart-del" data-id="${b.id}" title="Remove"><i class="bi bi-trash"></i></button></div></div></div></div>`).join('')}
    <div class="d-flex justify-content-between"><a href="#/books" class="btn btn-outline-primary"><i class="bi bi-arrow-left me-1"></i>Continue shopping</a><button class="btn btn-outline-danger" data-act="cart-clear">Clear cart</button></div></div>
    <div class="col-lg-4">${summaryBox(t, true)}<a href="#/checkout" class="btn btn-primary btn-lg w-100 mt-3">Proceed to Checkout <i class="bi bi-arrow-right ms-1"></i></a></div></div></div>`;
};

// ---------- CHECKOUT ----------
pages.checkout = () => {
  const t = calcTotals(), u = me();
  if (!t.items.length) return empty('bi-cart-x', 'Your cart is empty', 'Add some books before checking out.', '#/books', 'Browse Books');
  return `<div class="container py-4"><h1 class="h3 mb-4">Checkout</h1><form data-form="checkout" novalidate><div class="row g-4"><div class="col-lg-7">
    <div class="card p-4 mb-4"><h5 class="mb-3">Delivery Details</h5><div class="row g-3">
      ${fld({ label:'Full name *', name:'name', value:u.name, col:'col-md-6' })}
      ${fld({ label:'Phone number *', name:'phone', type:'tel', value:u.phone, col:'col-md-6', ph:'+252 61 000 0000' })}
      ${fld({ label:'City *', name:'city', type:'select', value:u.city, col:'col-md-6', opts:[['', 'Select city'], ...CITIES.map(c => [c, c])] })}
      ${fld({ label:'District *', name:'district', value:u.district, col:'col-md-6' })}
      ${fld({ label:'Full address *', name:'address', value:u.address, ph:'Street, building, landmark...' })}
      ${fld({ label:'Order notes (optional)', name:'notes', type:'textarea', rows:2, ph:'Anything we should know about your delivery?' })}</div></div>
    <div class="card p-4"><h5 class="mb-3">Payment Method</h5>
      ${Object.entries(PAY).map(([k, l], i) => `<label class="pay-opt"><input type="radio" name="payment" value="${k}" ${i === 0 ? 'checked' : ''}><i class="bi bi-${PAYICON[k]} fs-5"></i><span>${l}</span></label>`).join('')}
      <div class="small text-muted mt-2">For EVC Plus, Zaad and eDahab you will see the payment instructions after placing your order.</div></div></div>
    <div class="col-lg-5">${summaryBox(t, false)}<button class="btn btn-primary btn-lg w-100 mt-3" type="submit"><i class="bi bi-lock me-2"></i>Place Order - ${money(t.total)}</button></div></div></form></div>`;
};
pages.confirmation = ([id]) => {
  const o = DB.get('orders', []).find(x => x.id === id), u = me();
  if (!o || !u || (o.userId !== u.id && !isAdmin())) return notFound('Order not found');
  const s = getSettings();
  return `<div class="container py-5" style="max-width:760px"><div class="card p-4 p-md-5 text-center"><i class="bi bi-check-circle-fill text-success display-1"></i>
    <h2 class="mt-2">Thank you for your order!</h2><p class="text-muted">Your order has been received. Keep your order number to track it.</p>
    <div class="display-6 fw-bold text-primary my-2">${esc(o.id)}</div><div class="mb-3">${statusBadge(o.status)}</div>
    ${o.payment !== 'cod' ? `<div class="alert alert-info text-start"><strong>Payment instructions (${PAY[o.payment]}):</strong> please send <strong>${money(o.total)}</strong> to <strong>${esc(s.phone)}</strong> and message us your order number on WhatsApp so we can confirm your payment.</div>` : '<div class="alert alert-info">Please keep <strong>' + money(o.total) + '</strong> ready to pay the courier when your books arrive.</div>'}
    <div class="text-start">${orderDoc(o, true)}</div>
    <div class="d-flex flex-wrap gap-2 justify-content-center mt-4"><a class="btn btn-primary" href="#/track?o=${esc(o.id)}">Track this order</a><a class="btn btn-outline-primary" href="#/books">Continue shopping</a></div></div></div>`;
};

// ---------- ORDER TRACKING ----------
function stepper(status) {
  if (status === 'Cancelled') return '<div class="alert alert-danger my-3"><i class="bi bi-x-octagon me-2"></i>This order was cancelled.</div>';
  const idx = FLOW.indexOf(status), icons = ['hourglass-split', 'box-seam', 'truck', 'check2-circle'];
  return `<div class="track">${FLOW.map((s, i) => `<div class="step ${i <= idx ? 'done' : ''} ${i === idx ? 'current' : ''}"><div class="dot"><i class="bi bi-${icons[i]}"></i></div><div class="small fw-semibold mt-1">${s}</div></div>`).join('')}</div>`;
}
pages.track = (p, q) => {
  let res = '';
  if (q.o) {
    let id = q.o.trim().toUpperCase(); if (/^\d+$/.test(id)) id = 'ORD-' + id;
    const o = DB.get('orders', []).find(x => x.id === id);
    res = o ? `<div class="card p-4 mt-4"><div class="d-flex justify-content-between flex-wrap"><div><div class="text-muted small">Order number</div><h4 class="mb-0">${esc(o.id)}</h4></div><div class="text-end"><div class="text-muted small">Placed on ${fmtDate(o.date)}</div>${statusBadge(o.status)}</div></div>
      ${stepper(o.status)}<hr><div class="small">${o.items.map(i => `<div class="d-flex justify-content-between"><span>${esc(i.title)} x ${i.qty}</span><span>${money(i.price * i.qty)}</span></div>`).join('')}</div>
      <hr><div class="d-flex justify-content-between fw-bold"><span>Total</span><span>${money(o.total)}</span></div><div class="small text-muted mt-1">Delivery to ${esc(o.customer.city)} - ${PAY[o.payment]}</div></div>`
      : `<div class="alert alert-warning mt-4"><i class="bi bi-exclamation-triangle me-2"></i>No order found with number <strong>${esc(id)}</strong>. Please check it and try again.</div>`;
  }
  return `<div class="container py-5" style="max-width:760px"><div class="text-center mb-4"><i class="bi bi-geo-alt display-3 text-primary"></i><h1 class="h2 mt-2">Track Your Order</h1><p class="text-muted">Enter your order number (for example ORD-1001).</p></div>
    <form data-form="track" novalidate class="card p-3"><div class="input-group fgroup"><input class="form-control form-control-lg" name="o" value="${esc(q.o || '')}" placeholder="ORD-1001"><button class="btn btn-primary" type="submit">Track</button><div class="invalid-feedback"></div></div></form>${res}</div>`;
};

// ---------- ACCOUNT ----------
const authBox = (title, sub, body) => `<div class="container py-5"><div class="row justify-content-center"><div class="col-md-8 col-lg-5"><div class="card p-4 p-md-5"><div class="text-center mb-4"><i class="bi bi-person-circle display-3 text-primary"></i><h1 class="h3 mt-2">${title}</h1><p class="text-muted small">${sub}</p></div>${body}</div></div></div></div>`;
pages.login = () => authBox('Welcome back', 'Log in to your account', `<form data-form="login" novalidate><div class="row g-3">
  ${fld({ label:'Email or username', name:'ident', ph:'you@example.com' })}${fld({ label:'Password', name:'password', type:'password' })}</div>
  <button class="btn btn-primary w-100 mt-4" type="submit">Login</button></form>
  <p class="text-center small mt-3 mb-1">New here? <a href="#/register">Create an account</a></p>
  <p class="text-center text-muted small mb-0">Demo customer: ahmed@example.com / user1234</p>`);
pages.register = () => authBox('Create account', 'Join us and start shopping', `<form data-form="register" novalidate><div class="row g-3">
  ${fld({ label:'Full name', name:'name' })}${fld({ label:'Email', name:'email', type:'email' })}${fld({ label:'Phone', name:'phone', type:'tel', ph:'+252 61 000 0000' })}
  ${fld({ label:'Password', name:'password', type:'password', help:'At least 6 characters' })}${fld({ label:'Confirm password', name:'confirm', type:'password' })}</div>
  <button class="btn btn-primary w-100 mt-4" type="submit">Register</button></form><p class="text-center small mt-3 mb-0">Already have an account? <a href="#/login">Login</a></p>`);
const accNav = a => `<div class="d-flex gap-2 mb-4 flex-wrap"><a class="btn btn-${a === 'profile' ? 'primary' : 'outline-primary'}" href="#/profile"><i class="bi bi-person me-1"></i>Profile</a><a class="btn btn-${a === 'orders' ? 'primary' : 'outline-primary'}" href="#/orders"><i class="bi bi-box-seam me-1"></i>My Orders</a><a class="btn btn-outline-primary" href="#/wishlist"><i class="bi bi-heart me-1"></i>Wishlist</a></div>`;
pages.profile = () => {
  const u = me();
  return `<div class="container py-4" style="max-width:820px"><h1 class="h3 mb-3">My Account</h1>${accNav('profile')}<form data-form="profile" novalidate><div class="card p-4 mb-4"><h5 class="mb-3">Personal Information</h5><div class="row g-3">
    ${fld({ label:'Full name', name:'name', value:u.name, col:'col-md-6' })}
    <div class="col-md-6"><label class="form-label small fw-semibold">Email</label><input class="form-control" value="${esc(u.email)}" disabled></div>
    ${fld({ label:'Phone', name:'phone', type:'tel', value:u.phone, col:'col-md-6' })}
    ${fld({ label:'City', name:'city', type:'select', value:u.city, col:'col-md-6', opts:CITIES.map(c => [c, c]) })}
    ${fld({ label:'District', name:'district', value:u.district, col:'col-md-6' })}${fld({ label:'Address', name:'address', value:u.address, col:'col-md-6' })}</div></div>
    <div class="card p-4"><h5 class="mb-1">Change Password</h5><p class="small text-muted">Leave empty to keep your current password.</p><div class="row g-3">
    ${fld({ label:'Current password', name:'current', type:'password', col:'col-md-4' })}${fld({ label:'New password', name:'newpass', type:'password', col:'col-md-4' })}${fld({ label:'Confirm new password', name:'confirm', type:'password', col:'col-md-4' })}</div></div>
    <button class="btn btn-primary mt-3" type="submit">Save changes</button></form></div>`;
};
pages.orders = () => {
  const u = me(), list = DB.get('orders', []).filter(o => o.userId === u.id).sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="container py-4"><h1 class="h3 mb-3">My Account</h1>${accNav('orders')}
    ${list.length ? `<div class="card"><div class="table-responsive"><table class="table align-middle mb-0"><thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>
    ${list.map(o => `<tr><td class="fw-semibold">${esc(o.id)}</td><td>${fmtDate(o.date)}</td><td>${o.items.reduce((s, i) => s + i.qty, 0)}</td><td>${money(o.total)}</td><td>${statusBadge(o.status)}</td>
      <td class="text-end text-nowrap"><button class="btn btn-sm btn-outline-primary" data-act="order-view" data-id="${esc(o.id)}">Details</button> <a class="btn btn-sm btn-outline-secondary" href="#/track?o=${esc(o.id)}">Track</a></td></tr>`).join('')}</tbody></table></div></div>`
    : empty('bi-box', 'No orders yet', 'When you place an order it will appear here.', '#/books', 'Start shopping')}</div>`;
};
pages.wishlist = () => {
  const ids = DB.get('wishlist', []), books = ids.map(findBook).filter(Boolean);
  if (!books.length) return empty('bi-heart', 'Your wishlist is empty', 'Tap the heart on any book to save it here.', '#/books', 'Browse Books');
  return `<div class="container py-4"><h1 class="h3 mb-4">My Wishlist <span class="text-muted fs-6">(${books.length})</span></h1><div class="row g-3">${books.map(b => `<div class="col-12 col-lg-6"><div class="card"><div class="card-body"><div class="row g-3 align-items-center">
    <div class="col-3"><a href="#/book/${b.id}"><img src="${esc(coverSrc(b))}" class="img-fluid rounded" alt="${esc(b.title)}" onerror="imgFail(this)"></a></div>
    <div class="col-9"><a href="#/book/${b.id}" class="fw-semibold text-decoration-none">${esc(b.title)}</a><div class="small text-muted">${esc(b.author)}</div><div class="fw-bold text-primary my-1">${money(b.price)}</div>
      <div class="d-flex gap-2 flex-wrap"><button class="btn btn-sm btn-primary" data-act="wish-cart" data-id="${b.id}" ${b.stock <= 0 ? 'disabled' : ''}><i class="bi bi-cart-plus me-1"></i>${b.stock <= 0 ? 'Out of stock' : 'Move to cart'}</button><button class="btn btn-sm btn-outline-danger" data-act="wish" data-id="${b.id}"><i class="bi bi-trash me-1"></i>Remove</button></div></div></div></div></div></div>`).join('')}</div></div>`;
};

// ---------- ABOUT ----------
pages.about = () => {
  const s = getSettings(), team = [['Founder Name','Founder & CEO'],['Manager Name','Operations Manager'],['Editor Name','Book Curator'],['Support Name','Customer Support']];
  return `<div class="bg-soft py-5"><div class="container text-center"><h1>About ${esc(s.shopName)}</h1><p class="text-muted mb-0">Bringing quality books closer to every home in Somalia.</p></div></div>
  <div class="container py-5"><div class="row g-4 align-items-center mb-5"><div class="col-lg-6"><h2 class="h3">Our Story</h2><p>${esc(s.shopName)} started with a simple idea: everyone in Somalia should be able to buy good books easily and safely. We noticed that finding original books was hard, so we built an online shop that brings them to your door.</p><p class="mb-0">Today we offer Islamic, educational, business, science, children and self-development books, with simple ordering and local payment methods.</p></div>
    <div class="col-lg-6"><div class="row g-3 text-center">${[['book','1000+','Books delivered'],['people','500+','Happy customers'],['geo-alt','10+','Cities served'],['star','4.8','Average rating']].map(x => `<div class="col-6"><div class="card p-3"><i class="bi bi-${x[0]} fs-2 text-primary"></i><div class="h3 mb-0">${x[1]}</div><div class="small text-muted">${x[2]}</div></div></div>`).join('')}</div></div></div>
    <div class="row g-4 mb-5"><div class="col-md-6"><div class="card p-4 h-100"><h4><i class="bi bi-bullseye text-primary me-2"></i>Our Mission</h4><p class="mb-0">To make reading simple, affordable and trustworthy by delivering original books quickly and supporting every customer with care.</p></div></div>
      <div class="col-md-6"><div class="card p-4 h-100"><h4><i class="bi bi-eye text-primary me-2"></i>Our Vision</h4><p class="mb-0">To become the most trusted bookshop in the Horn of Africa and to help build a generation that loves to read and learn.</p></div></div></div>
    <h2 class="h3 text-center mb-4">Meet Our Team</h2><div class="row g-4 justify-content-center">${team.map((t, i) => `<div class="col-6 col-md-3 text-center"><div class="card p-4"><div class="mx-auto mb-3 rounded-circle d-flex align-items-center justify-content-center text-white fs-2 fw-bold" style="width:84px;height:84px;background:${['#0f766e','#b45309','#1d4ed8','#9d174d'][i]}">${t[0][0]}</div><div class="fw-semibold">${t[0]}</div><div class="small text-muted">${t[1]}</div></div></div>`).join('')}</div></div>`;
};

// ---------- CONTACT ----------
pages.contact = () => {
  const s = getSettings(), u = me();
  const item = (ico, t, v) => `<div class="d-flex gap-3 mb-3"><span class="feature-ico" style="width:46px;height:46px;font-size:1.2rem;flex:none"><i class="bi bi-${ico}"></i></span><div><div class="fw-semibold">${t}</div><div class="text-muted small">${v}</div></div></div>`;
  return `<div class="bg-soft py-5"><div class="container text-center"><h1>Contact Us</h1><p class="text-muted mb-0">We would love to hear from you. Send us a message any time.</p></div></div>
  <div class="container py-5"><div class="row g-4"><div class="col-lg-5"><div class="card p-4 h-100"><h5 class="mb-4">Shop Details</h5>
    ${item('geo-alt', 'Address', esc(s.address))}${item('telephone', 'Phone', `<a href="tel:${esc(waDigits(s.phone))}">${esc(s.phone)}</a>`)}
    ${item('whatsapp', 'WhatsApp', `<a target="_blank" rel="noopener" href="https://wa.me/${waDigits(s.whatsapp)}">+${esc(waDigits(s.whatsapp))}</a>`)}
    ${item('envelope', 'Email', `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`)}${item('clock', 'Working hours', esc(s.hours))}
    <div class="mt-2"><div class="fw-semibold mb-2">Follow us</div>${socials(s, 'social social-dark')}</div></div></div>
    <div class="col-lg-7"><div class="card p-4"><h5 class="mb-3">Send us a message</h5><form data-form="contact" novalidate><div class="row g-3">
      ${fld({ label:'Your name *', name:'name', value:u ? u.name : '', col:'col-md-6' })}${fld({ label:'Email *', name:'email', type:'email', value:u ? u.email : '', col:'col-md-6' })}
      ${fld({ label:'Phone *', name:'phone', type:'tel', value:u ? u.phone : '', col:'col-md-6', ph:'+252 61 000 0000' })}${fld({ label:'Subject *', name:'subject', col:'col-md-6' })}
      ${fld({ label:'Message *', name:'message', type:'textarea', rows:5 })}</div><button class="btn btn-primary mt-3 px-4" type="submit"><i class="bi bi-send me-2"></i>Send message</button></form></div></div></div>
    <div class="card mt-4 overflow-hidden"><iframe title="Shop location" src="https://www.google.com/maps?q=${encodeURIComponent(s.mapQuery)}&output=embed" width="100%" height="360" style="border:0" allowfullscreen loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div></div>`;
};

// ---------- FAQ ----------
const FAQS = [
  ['How long does delivery take?', 'Delivery takes 1-3 days inside major cities and 3-7 days for other regions. You can follow your order on the Track Order page.'],
  ['How much is the delivery fee?', 'The delivery fee is shown in your cart and at checkout before you pay. Coupon codes may give you a discount on your books.'],
  ['Which payment methods do you accept?', 'We accept Cash on Delivery, EVC Plus, Zaad and eDahab.'],
  ['How do I pay with EVC Plus, Zaad or eDahab?', 'Choose your wallet at checkout. After placing the order you will see the number to send the payment to. Then message us your order number on WhatsApp.'],
  ['How do I place an order?', 'Add books to your cart, click Checkout, log in or register, fill in your delivery details, choose a payment method and place the order.'],
  ['Can I return a book?', 'Yes. You can return a book within 7 days if it is damaged, wrong or not as described. See our Return & Refund policy.'],
  ['Are your books original?', 'Yes. We only sell original books from trusted publishers and distributors.'],
  ['How can I track my order?', 'Open the Track Order page and enter your order number (for example ORD-1001). You will see whether it is Pending, Processing, Shipped or Delivered.'],
  ['Can I cancel my order?', 'You can cancel while the order is still Pending or Processing. Contact us by phone or WhatsApp with your order number.'],
  ['How can I contact customer support?', 'Use the Contact page, call us, or tap the green WhatsApp button on any page.']
];
pages.faq = () => `<div class="bg-soft py-5"><div class="container text-center"><h1>Frequently Asked Questions</h1><p class="text-muted mb-0">Quick answers to common questions.</p></div></div>
  <div class="container py-5" style="max-width:820px"><div class="accordion" id="faqAcc">${FAQS.map((f, i) => `<div class="accordion-item"><h2 class="accordion-header"><button class="accordion-button ${i ? 'collapsed' : ''}" type="button" data-bs-toggle="collapse" data-bs-target="#faq${i}">${f[0]}</button></h2><div id="faq${i}" class="accordion-collapse collapse ${i ? '' : 'show'}" data-bs-parent="#faqAcc"><div class="accordion-body">${f[1]}</div></div></div>`).join('')}</div>
  <div class="text-center mt-4"><p class="text-muted">Still need help?</p><a href="#/contact" class="btn btn-primary">Contact us</a></div></div>`;

// ---------- POLICIES ----------
const POLICIES = {
  shipping: ['Shipping & Delivery', ['We deliver to major cities in Somalia including Mogadishu, Hargeisa, Bosaso, Kismayo, Baidoa and Garowe.', 'Orders are processed within 24 hours. Delivery usually takes 1-3 days in major cities and 3-7 days for other regions.', 'The delivery fee is calculated at checkout. Please make sure your phone number and address are correct so our courier can reach you.']],
  returns: ['Return & Refund', ['You may return a book within 7 days of delivery if it is damaged, defective or different from what you ordered.', 'The book must be unused and in its original condition. Contact us with your order number and photos of the problem.', 'Approved refunds are sent using the same payment method, or we can send you a replacement copy.']],
  privacy: ['Privacy Policy', ['We collect only the information needed to process your orders: your name, phone, address and email.', 'We never sell your personal information. It is used only to deliver your order and to contact you about it.', 'You can update your details at any time from your profile page, or ask us to delete your account.']],
  terms: ['Terms & Conditions', ['By using this website and placing an order you agree to these terms.', 'Prices are shown in US dollars and may change without notice. An order is confirmed once we accept it and contact you if needed.', 'We reserve the right to cancel an order if an item is out of stock or if the information provided is incorrect.']]
};
pages.policy = ([key = 'shipping']) => {
  const p = POLICIES[key]; if (!p) return notFound('Policy not found');
  return `<div class="bg-soft py-5"><div class="container text-center"><h1>${p[0]}</h1></div></div><div class="container py-5"><div class="row g-4"><div class="col-lg-3"><div class="list-group shadow-sm">${Object.entries(POLICIES).map(([k, v]) => `<a class="list-group-item list-group-item-action ${k === key ? 'active' : ''}" href="#/policy/${k}">${v[0]}</a>`).join('')}</div></div>
    <div class="col-lg-9"><div class="card p-4">${p[1].map(t => `<p>${t.replace(/\{shop\}/g, esc(getSettings().shopName))}</p>`).join('')}<p class="text-muted small mb-0">This is short sample text. Replace it with your own official policy before going live.</p></div></div></div></div>`;
};

/* =====================================================
   10. INVOICE / ORDER DOCUMENT
   ===================================================== */
function orderDoc(o) {
  const s = getSettings(), c = o.customer;
  return `<div id="invoiceArea" class="p-2">
    <div class="d-flex justify-content-between flex-wrap gap-2 border-bottom pb-3 mb-3"><div><h4 class="mb-1">${esc(s.shopName)}</h4><div class="small text-muted">${esc(s.address)}<br>${esc(s.phone)} - ${esc(s.email)}</div></div>
      <div class="text-end"><h5 class="mb-1">INVOICE</h5><div class="fw-semibold">${esc(o.id)}</div><div class="small text-muted">${fmtDate(o.date)}</div>${statusBadge(o.status)}</div></div>
    <div class="row small mb-3"><div class="col-sm-6"><div class="fw-semibold">Bill to</div>${esc(c.name)}<br>${esc(c.phone)}<br>${esc(c.address)}, ${esc(c.district)}, ${esc(c.city)}${c.notes ? '<br><em>Note: ' + esc(c.notes) + '</em>' : ''}</div>
      <div class="col-sm-6 text-sm-end"><div class="fw-semibold">Payment method</div>${PAY[o.payment] || esc(o.payment)}${o.coupon ? '<br>Coupon: ' + esc(o.coupon) : ''}</div></div>
    <table class="table table-sm align-middle"><thead><tr><th>Book</th><th class="text-center">Qty</th><th class="text-end">Price</th><th class="text-end">Total</th></tr></thead><tbody>
      ${o.items.map(i => `<tr><td>${esc(i.title)}</td><td class="text-center">${i.qty}</td><td class="text-end">${money(i.price)}</td><td class="text-end">${money(i.price * i.qty)}</td></tr>`).join('')}</tbody></table>
    <div class="ms-auto" style="max-width:260px"><div class="d-flex justify-content-between"><span>Subtotal</span><span>${money(o.subtotal)}</span></div>
      <div class="d-flex justify-content-between"><span>Discount</span><span>-${money(o.discount)}</span></div><div class="d-flex justify-content-between"><span>Delivery</span><span>${money(o.delivery)}</span></div>
      <hr class="my-1"><div class="d-flex justify-content-between fw-bold fs-5"><span>Total</span><span>${money(o.total)}</span></div></div>
    <p class="text-center text-muted small mt-4 mb-0">Thank you for shopping with ${esc(s.shopName)}!</p></div>`;
}
function openOrder(id) {
  const o = DB.get('orders', []).find(x => x.id === id), u = me();
  if (!o || !u || (o.userId !== u.id && u.role !== 'admin')) return;
  showModal('Order ' + esc(o.id), orderDoc(o), { size:'modal-lg', footer:'<button class="btn btn-primary" data-act="print"><i class="bi bi-printer me-1"></i>Print invoice</button><button class="btn btn-secondary" data-bs-dismiss="modal">Close</button>' });
}

/* =====================================================
   11. ADMIN PANEL
   ===================================================== */
pages.admin = ([sub = 'dashboard'], q) => {
  const view = adminViews[sub]; if (!view) return notFound();
  const unread = DB.get('messages', []).filter(m => !m.read).length;
  const items = [['dashboard','speedometer2','Dashboard'],['books','book','Books'],['categories','tags','Categories'],['orders','receipt','Orders'],['customers','people','Customers'],['messages','envelope','Messages'],['coupons','ticket-perforated','Coupons'],['settings','gear','Settings']];
  return `<div class="container-fluid px-lg-4 py-4"><div class="row g-4"><aside class="col-lg-2"><div class="card p-2 sticky-lg-top" style="top:80px"><div class="d-flex flex-lg-column flex-wrap gap-1">
    ${items.map(([k, i, l]) => `<a class="adm-link ${k === sub ? 'active' : ''}" href="#/admin/${k}"><i class="bi bi-${i} me-2"></i>${l}${k === 'messages' && unread ? `<span class="badge bg-danger ms-2">${unread}</span>` : ''}</a>`).join('')}</div></div></aside>
    <section class="col-lg-10">${view(q)}</section></div></div>`;
};
const admHead = (title, right = '') => `<div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3"><h1 class="h3 mb-0">${title}</h1>${right}</div>`;
const admSearch = (sub, q, extra = '') => `<form class="d-flex gap-2 flex-wrap" data-form="adm-filter" data-sub="${sub}" novalidate>${extra}<input class="form-control" style="max-width:240px" name="q" value="${esc(q.q || '')}" placeholder="Search..."><button class="btn btn-outline-primary" type="submit"><i class="bi bi-search"></i></button></form>`;

adminViews.dashboard = () => {
  const books = DB.get('books', []), orders = DB.get('orders', []), custs = DB.get('users', []).filter(u => u.role === 'customer'), msgs = DB.get('messages', []);
  const revenue = orders.filter(o => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0);
  const low = books.filter(b => b.stock <= CONFIG.lowStockLimit).sort((a, b) => a.stock - b.stock);
  const recent = [...orders].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  const sums = days.map(d => orders.filter(o => o.status !== 'Cancelled' && new Date(o.date).toDateString() === d.toDateString()).reduce((s, o) => s + o.total, 0));
  const max = Math.max(...sums, 1);
  const stat = (ico, col, label, val) => `<div class="col-6 col-xl-3"><div class="card p-3 h-100"><div class="stat"><div class="ico" style="background:${col}"><i class="bi bi-${ico}"></i></div><div><div class="text-muted small">${label}</div><div class="h4 mb-0">${val}</div></div></div></div></div>`;
  return `${admHead('Dashboard')}<div class="row g-3 mb-4">${stat('book', '#0f766e', 'Total books', books.length)}${stat('receipt', '#1d4ed8', 'Total orders', orders.length)}${stat('people', '#b45309', 'Customers', custs.length)}${stat('cash-stack', '#15803d', 'Sales (revenue)', money(revenue))}</div>
  <div class="row g-3 mb-4"><div class="col-lg-7"><div class="card p-4 h-100"><h5 class="mb-3">Sales - last 7 days</h5><div class="bars">${days.map((d, i) => `<div class="bar-col"><div class="small text-muted">${CONFIG.currency}${Math.round(sums[i])}</div><div class="bar-wrap"><div class="bar" style="height:${Math.max(sums[i] / max * 100, 3)}%" title="${money(sums[i])}"></div></div><div class="small">${d.toLocaleDateString('en-GB', { weekday: 'short' })}</div></div>`).join('')}</div></div></div>
    <div class="col-lg-5"><div class="card p-4 h-100"><h5 class="mb-3"><i class="bi bi-exclamation-triangle text-warning me-2"></i>Low stock alerts</h5>
      ${low.length ? low.map(b => `<div class="d-flex justify-content-between align-items-center border-bottom py-2"><span class="small text-truncate me-2">${esc(b.title)}</span><span class="badge bg-${b.stock === 0 ? 'danger' : 'warning text-dark'}">${b.stock === 0 ? 'Out of stock' : b.stock + ' left'}</span></div>`).join('') : '<p class="text-muted mb-0">All books are well stocked.</p>'}</div></div></div>
  <div class="card p-4"><div class="d-flex justify-content-between mb-3"><h5 class="mb-0">Recent orders</h5><a href="#/admin/orders" class="small">View all</a></div><div class="table-responsive"><table class="table align-middle mb-0"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>
    ${recent.map(o => `<tr><td class="fw-semibold">${esc(o.id)}</td><td>${esc(o.customer.name)}</td><td>${fmtDate(o.date)}</td><td>${money(o.total)}</td><td>${statusBadge(o.status)}</td><td><button class="btn btn-sm btn-outline-primary" data-act="order-view" data-id="${esc(o.id)}">View</button></td></tr>`).join('') || '<tr><td colspan="6" class="text-muted text-center">No orders yet</td></tr>'}</tbody></table></div></div>
  <p class="small text-muted mt-3 mb-0">Unread messages: ${msgs.filter(m => !m.read).length}</p>`;
};

// ----- books -----
adminViews.books = q => {
  const cats = DB.get('cats', []); let list = DB.get('books', []);
  if (q.q) list = list.filter(b => (b.title + ' ' + b.author + ' ' + b.isbn).toLowerCase().includes(q.q.toLowerCase()));
  return `${admHead('Book Management', `<div class="d-flex gap-2 flex-wrap">${admSearch('books', q)}<button class="btn btn-primary" data-act="adm-book"><i class="bi bi-plus-lg me-1"></i>Add book</button></div>`)}
  <div class="card"><div class="table-responsive"><table class="table align-middle mb-0"><thead><tr><th></th><th>Title</th><th>Category</th><th>Price</th><th>Stock</th><th>Flags</th><th class="text-end">Actions</th></tr></thead><tbody>
    ${list.map(b => { const st = stockInfo(b), c = cats.find(x => x.id === b.cat); return `<tr><td><img class="thumb" src="${esc(coverSrc(b))}" alt="" onerror="imgFail(this)"></td><td><div class="fw-semibold">${esc(b.title)}</div><div class="small text-muted">${esc(b.author)}</div></td><td>${esc(c ? c.name : '-')}</td><td>${money(b.price)}${b.oldPrice > b.price ? `<div class="small text-muted"><del>${money(b.oldPrice)}</del></div>` : ''}</td>
      <td><span class="badge bg-${st.c} ${st.c === 'warning' ? 'text-dark' : ''}">${b.stock}</span></td><td>${b.featured ? '<span class="badge bg-info text-dark me-1">Featured</span>' : ''}${b.best ? '<span class="badge bg-success">Best seller</span>' : ''}</td>
      <td class="text-end text-nowrap"><button class="btn btn-sm btn-outline-primary" data-act="adm-book" data-id="${b.id}" title="Edit"><i class="bi bi-pencil"></i></button> <button class="btn btn-sm btn-outline-danger" data-act="adm-book-del" data-id="${b.id}" title="Delete"><i class="bi bi-trash"></i></button></td></tr>`; }).join('') || '<tr><td colspan="7" class="text-center text-muted py-4">No books found</td></tr>'}</tbody></table></div></div>`;
};
function bookForm(id) {
  const b = id ? findBook(id) : { title:'', author:'', cat:'', price:'', oldPrice:'', stock:'', isbn:'', pages:'', lang:'English', cover:'', desc:'', featured:false, best:false };
  const cats = DB.get('cats', []);
  const body = `<form data-form="adm-book" data-id="${id || ''}" novalidate><div class="row g-3">
    ${fld({ label:'Title *', name:'title', value:b.title, col:'col-md-8' })}${fld({ label:'Author *', name:'author', value:b.author, col:'col-md-4' })}
    ${fld({ label:'Category *', name:'cat', type:'select', value:b.cat, col:'col-md-4', opts:[['', 'Select category'], ...cats.map(c => [c.id, c.name])] })}
    ${fld({ label:'Price ($) *', name:'price', type:'number', value:b.price, col:'col-md-2', attrs:'step="0.01" min="0"' })}${fld({ label:'Old price', name:'oldPrice', type:'number', value:b.oldPrice || '', col:'col-md-2', attrs:'step="0.01" min="0"' })}
    ${fld({ label:'Stock *', name:'stock', type:'number', value:b.stock, col:'col-md-2', attrs:'min="0"' })}${fld({ label:'Language', name:'lang', value:b.lang, col:'col-md-2' })}
    ${fld({ label:'ISBN *', name:'isbn', value:b.isbn, col:'col-md-4' })}${fld({ label:'Pages *', name:'pages', type:'number', value:b.pages, col:'col-md-2', attrs:'min="1"' })}
    ${fld({ label:'Cover image URL', name:'cover', value:b.cover, col:'col-md-6', ph:'https://...', help:'Leave empty to use an automatic cover' })}
    ${fld({ label:'Description *', name:'desc', type:'textarea', value:b.desc, rows:4 })}
    <div class="col-md-6">${chk('featured', 'Featured book', b.featured)}</div><div class="col-md-6">${chk('best', 'Best seller', b.best)}</div></div>
    <div class="text-end mt-4"><button type="button" class="btn btn-secondary me-2" data-bs-dismiss="modal">Cancel</button><button class="btn btn-primary" type="submit">${id ? 'Save changes' : 'Add book'}</button></div></form>`;
  showModal(id ? 'Edit book' : 'Add new book', body, { size:'modal-lg' });
}
// ----- categories -----
adminViews.categories = () => {
  const cats = DB.get('cats', []), books = DB.get('books', []);
  return `${admHead('Category Management', '<button class="btn btn-primary" data-act="adm-cat"><i class="bi bi-plus-lg me-1"></i>Add category</button>')}
  <div class="card"><div class="table-responsive"><table class="table align-middle mb-0"><thead><tr><th>Icon</th><th>Name</th><th>Books</th><th class="text-end">Actions</th></tr></thead><tbody>
  ${cats.map(c => `<tr><td><i class="bi ${esc(c.icon || 'bi-book')} fs-4 text-primary"></i></td><td class="fw-semibold">${esc(c.name)}</td><td>${books.filter(b => b.cat === c.id).length}</td>
    <td class="text-end text-nowrap"><button class="btn btn-sm btn-outline-primary" data-act="adm-cat" data-id="${c.id}"><i class="bi bi-pencil"></i></button> <button class="btn btn-sm btn-outline-danger" data-act="adm-cat-del" data-id="${c.id}"><i class="bi bi-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="4" class="text-center text-muted py-4">No categories</td></tr>'}</tbody></table></div></div>`;
};
function catForm(id) {
  const c = id ? DB.get('cats', []).find(x => x.id === id) : { name:'', icon:'bi-book' };
  showModal(id ? 'Edit category' : 'Add category', `<form data-form="adm-cat" data-id="${id || ''}" novalidate><div class="row g-3">
    ${fld({ label:'Category name *', name:'name', value:c.name })}${fld({ label:'Bootstrap icon class', name:'icon', value:c.icon, ph:'bi-book', help:'Example: bi-book, bi-lightbulb, bi-moon-stars' })}</div>
    <div class="text-end mt-4"><button type="button" class="btn btn-secondary me-2" data-bs-dismiss="modal">Cancel</button><button class="btn btn-primary" type="submit">Save</button></div></form>`);
}
// ----- orders -----
adminViews.orders = q => {
  let list = [...DB.get('orders', [])].sort((a, b) => b.date.localeCompare(a.date));
  if (q.status) list = list.filter(o => o.status === q.status);
  if (q.q) list = list.filter(o => (o.id + ' ' + o.customer.name + ' ' + o.customer.phone).toLowerCase().includes(q.q.toLowerCase()));
  const sel = `<select class="form-select" style="max-width:170px" name="status" data-auto><option value="">All statuses</option>${STATUSES.map(s => `<option ${q.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>`;
  return `${admHead('Order Management', admSearch('orders', q, sel))}<div class="card"><div class="table-responsive"><table class="table align-middle mb-0"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th><th></th></tr></thead><tbody>
  ${list.map(o => `<tr><td class="fw-semibold">${esc(o.id)}</td><td>${esc(o.customer.name)}<div class="small text-muted">${esc(o.customer.phone)}</div></td><td>${fmtDate(o.date)}</td><td>${money(o.total)}</td><td class="small">${PAY[o.payment] || ''}</td>
    <td><select class="form-select form-select-sm" style="min-width:130px" data-change="adm-status" data-id="${esc(o.id)}">${STATUSES.map(s => `<option ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
    <td class="text-end text-nowrap"><button class="btn btn-sm btn-outline-primary" data-act="order-view" data-id="${esc(o.id)}"><i class="bi bi-eye me-1"></i>View / Invoice</button></td></tr>`).join('') || '<tr><td colspan="7" class="text-center text-muted py-4">No orders found</td></tr>'}</tbody></table></div></div>`;
};
function setOrderStatus(id, status) {
  const orders = DB.get('orders', []), o = orders.find(x => x.id === id); if (!o || o.status === status) return;
  const books = DB.get('books', []), was = o.status === 'Cancelled', now = status === 'Cancelled';
  if (!was && now) o.items.forEach(i => { const b = books.find(x => x.id === i.id); if (b) b.stock += i.qty; });
  if (was && !now) o.items.forEach(i => { const b = books.find(x => x.id === i.id); if (b) b.stock = Math.max(0, b.stock - i.qty); });
  o.status = status; DB.set('orders', orders); DB.set('books', books);
  toast(`Order ${id} is now ${status}`); route(true);
}
// ----- customers -----
adminViews.customers = () => {
  const users = DB.get('users', []).filter(u => u.role === 'customer'), orders = DB.get('orders', []);
  return `${admHead('Customers')}<div class="card"><div class="table-responsive"><table class="table align-middle mb-0"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>City</th><th>Joined</th><th>Orders</th><th>Spent</th><th></th></tr></thead><tbody>
  ${users.map(u => { const os = orders.filter(o => o.userId === u.id); return `<tr><td class="fw-semibold">${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.phone)}</td><td>${esc(u.city)}</td><td>${fmtDate(u.joined)}</td><td>${os.length}</td><td>${money(os.filter(o => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0))}</td>
    <td class="text-end"><button class="btn btn-sm btn-outline-primary" data-act="adm-cust" data-id="${u.id}">Orders</button></td></tr>`; }).join('') || '<tr><td colspan="8" class="text-center text-muted py-4">No customers yet</td></tr>'}</tbody></table></div></div>`;
};
// ----- messages -----
adminViews.messages = () => {
  const list = [...DB.get('messages', [])].sort((a, b) => b.date.localeCompare(a.date));
  return `${admHead('Messages Inbox')}<div class="card"><div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead><tr><th></th><th>From</th><th>Subject</th><th>Date</th><th class="text-end">Actions</th></tr></thead><tbody>
  ${list.map(m => `<tr class="${m.read ? '' : 'msg-unread'}"><td>${m.read ? '<i class="bi bi-envelope-open text-muted"></i>' : '<i class="bi bi-envelope-fill text-primary"></i>'}</td><td>${esc(m.name)}<div class="small text-muted">${esc(m.email)}</div></td><td>${esc(m.subject)}</td><td>${fmtDate(m.date)}</td>
    <td class="text-end text-nowrap"><button class="btn btn-sm btn-outline-primary" data-act="adm-msg-open" data-id="${m.id}" title="Read"><i class="bi bi-eye"></i></button> <button class="btn btn-sm btn-outline-secondary" data-act="adm-msg-toggle" data-id="${m.id}" title="${m.read ? 'Mark as unread' : 'Mark as read'}"><i class="bi bi-${m.read ? 'envelope' : 'check2'}"></i></button> <button class="btn btn-sm btn-outline-danger" data-act="adm-msg-del" data-id="${m.id}" title="Delete"><i class="bi bi-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="5" class="text-center text-muted py-4"><i class="bi bi-inbox display-6 d-block"></i>No messages yet</td></tr>'}</tbody></table></div></div>`;
};
// ----- coupons -----
adminViews.coupons = () => {
  const list = DB.get('coupons', []);
  return `${admHead('Coupons')}<div class="card p-4 mb-4"><h5 class="mb-3">Create coupon</h5><form data-form="adm-coupon" novalidate><div class="row g-3 align-items-start">
    ${fld({ label:'Code *', name:'code', col:'col-md-3', ph:'SUMMER15' })}${fld({ label:'Type', name:'type', type:'select', col:'col-md-3', opts:[['percent', 'Percent (%)'], ['fixed', 'Fixed amount ($)']] })}
    ${fld({ label:'Value *', name:'value', type:'number', col:'col-md-2', attrs:'step="0.01" min="0"' })}${fld({ label:'Min. order ($)', name:'minOrder', type:'number', col:'col-md-2', attrs:'step="0.01" min="0"', value:0 })}
    <div class="col-md-2"><label class="form-label small d-block">&nbsp;</label><button class="btn btn-primary w-100" type="submit">Add</button></div></div></form></div>
  <div class="card"><div class="table-responsive"><table class="table align-middle mb-0"><thead><tr><th>Code</th><th>Discount</th><th>Min. order</th><th class="text-end">Action</th></tr></thead><tbody>
  ${list.map(c => `<tr><td class="fw-semibold"><i class="bi bi-tag me-2 text-primary"></i>${esc(c.code)}</td><td>${c.type === 'percent' ? c.value + '% off' : money(c.value) + ' off'}</td><td>${money(c.minOrder || 0)}</td><td class="text-end"><button class="btn btn-sm btn-outline-danger" data-act="adm-coupon-del" data-code="${esc(c.code)}"><i class="bi bi-trash"></i></button></td></tr>`).join('') || '<tr><td colspan="4" class="text-center text-muted py-4">No coupons</td></tr>'}</tbody></table></div></div>`;
};
// ----- settings -----
adminViews.settings = () => {
  const s = getSettings();
  return `${admHead('Shop Settings')}<form data-form="adm-settings" novalidate><div class="card p-4 mb-4"><h5 class="mb-3">General</h5><div class="row g-3">
    ${fld({ label:'Shop name *', name:'shopName', value:s.shopName, col:'col-md-6' })}${fld({ label:'Email *', name:'email', type:'email', value:s.email, col:'col-md-6' })}
    ${fld({ label:'Phone *', name:'phone', value:s.phone, col:'col-md-4' })}${fld({ label:'WhatsApp number * (digits with country code)', name:'whatsapp', value:s.whatsapp, col:'col-md-4', ph:'252610000000' })}${fld({ label:'Delivery fee ($) *', name:'deliveryFee', type:'number', value:s.deliveryFee, col:'col-md-4', attrs:'step="0.01" min="0"' })}
    ${fld({ label:'Address *', name:'address', value:s.address, col:'col-md-6' })}${fld({ label:'Working hours', name:'hours', value:s.hours, col:'col-md-6' })}
    ${fld({ label:'Google Map location *', name:'mapQuery', value:s.mapQuery, help:'Type a place name or address (for example: Bosaso, Somalia). The map on the Contact page uses it.' })}</div></div>
  <div class="card p-4"><h5 class="mb-3">Social links</h5><div class="row g-3">${[['facebook', 'Facebook'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['x', 'X (Twitter)'], ['telegram', 'Telegram']].map(([k, l]) => fld({ label:l, name:k, value:s[k], col:'col-md-6', ph:'https://...' })).join('')}</div></div>
  <div class="d-flex flex-wrap gap-2 mt-3"><button class="btn btn-primary" type="submit"><i class="bi bi-check2 me-1"></i>Save settings</button><button type="button" class="btn btn-outline-danger" data-act="adm-reset"><i class="bi bi-arrow-counterclockwise me-1"></i>Reset demo data</button></div></form>`;
};

/* =====================================================
   12. ACTIONS  (button clicks via data-act)
   ===================================================== */
acts.add = el => cartAdd(+el.dataset.id);
acts.wish = el => toggleWish(+el.dataset.id);
acts['wish-cart'] = el => { cartAdd(+el.dataset.id); };
acts.theme = () => {
  const dark = document.documentElement.getAttribute('data-bs-theme') !== 'dark';
  document.documentElement.setAttribute('data-bs-theme', dark ? 'dark' : 'light'); DB.set('theme', dark ? 'dark' : 'light');
  const i = $('#themeIcon'); if (i) i.className = 'bi ' + (dark ? 'bi-sun' : 'bi-moon-stars');
};
acts.logout = () => { DB.set('session', null); renderNav(); toast('You have been logged out', 'info'); go('#/home'); };
acts.more = () => { CAT_PAGE++; route(true); };
acts['login-return'] = () => { S.returnTo = location.hash; };
acts['qty-inc'] = () => { const i = $('#qty'), m = +i.dataset.max; i.value = Math.min((+i.value || 1) + 1, Math.max(m, 1)); };
acts['qty-dec'] = () => { const i = $('#qty'); i.value = Math.max((+i.value || 1) - 1, 1); };
acts['add-detail'] = el => { const i = $('#qty'); let q = parseInt(i.value, 10); if (!q || q < 1) q = 1; cartAdd(+el.dataset.id, q); };
acts.pick = el => {
  const box = el.closest('.fgroup'), v = +el.dataset.v;
  box.querySelector('input[name=rating]').value = v; box.querySelector('input[name=rating]').classList.remove('is-invalid');
  $$('.star-pick i', box).forEach((i, ix) => { i.className = 'bi ' + (ix < v ? 'bi-star-fill on' : 'bi-star'); });
};
acts['cart-inc'] = el => { const it = getCart().find(x => x.id === +el.dataset.id); cartSetQty(+el.dataset.id, it.qty + 1); };
acts['cart-dec'] = el => { const it = getCart().find(x => x.id === +el.dataset.id); cartSetQty(+el.dataset.id, it.qty - 1); };
acts['cart-del'] = el => { DB.set('cart', getCart().filter(x => x.id !== +el.dataset.id)); updateBadges(); toast('Item removed from cart', 'info'); route(true); };
acts['cart-clear'] = () => confirmBox('Remove all books from your cart?', () => { DB.set('cart', []); DB.set('coupon', ''); updateBadges(); route(true); }, 'Clear cart');
acts['coupon-apply'] = () => {
  const code = $('#couponInput').value.trim().toUpperCase(); if (!code) return toast('Please enter a coupon code', 'warning');
  const c = DB.get('coupons', []).find(x => x.code === code); if (!c) return toast('Invalid coupon code', 'danger');
  const t = calcTotals(); if (t.subtotal < (c.minOrder || 0)) return toast(`This coupon needs a minimum order of ${money(c.minOrder)}`, 'warning');
  DB.set('coupon', code); toast(`Coupon ${code} applied!`); route(true);
};
acts['coupon-remove'] = () => { DB.set('coupon', ''); toast('Coupon removed', 'info'); route(true); };
acts['order-view'] = el => openOrder(el.dataset.id);
acts.print = () => window.print();
// ---- admin actions ----
acts['adm-book'] = el => bookForm(el.dataset.id ? +el.dataset.id : null);
acts['adm-book-del'] = el => { const b = findBook(+el.dataset.id); if (!b) return; confirmBox(`Delete "${b.title}"? This cannot be undone.`, () => {
  DB.set('books', DB.get('books', []).filter(x => x.id !== b.id)); DB.set('cart', getCart().filter(x => x.id !== b.id));
  DB.set('wishlist', DB.get('wishlist', []).filter(x => x !== b.id)); DB.set('reviews', DB.get('reviews', []).filter(x => x.bookId !== b.id));
  updateBadges(); toast('Book deleted'); route(true); }); };
acts['adm-cat'] = el => catForm(el.dataset.id ? +el.dataset.id : null);
acts['adm-cat-del'] = el => { const id = +el.dataset.id, c = DB.get('cats', []).find(x => x.id === id); if (!c) return;
  if (DB.get('books', []).some(b => b.cat === id)) return toast('This category still has books. Move or delete them first.', 'warning');
  confirmBox(`Delete category "${c.name}"?`, () => { DB.set('cats', DB.get('cats', []).filter(x => x.id !== id)); renderFooter(); toast('Category deleted'); route(true); }); };
acts['adm-cust'] = el => {
  const u = DB.get('users', []).find(x => x.id === +el.dataset.id), os = DB.get('orders', []).filter(o => o.userId === u.id);
  showModal('Orders of ' + esc(u.name), os.length ? `<div class="table-responsive"><table class="table align-middle"><thead><tr><th>Order</th><th>Date</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>${os.map(o => `<tr><td>${esc(o.id)}</td><td>${fmtDate(o.date)}</td><td>${money(o.total)}</td><td>${statusBadge(o.status)}</td><td><button class="btn btn-sm btn-outline-primary" data-act="order-view" data-id="${esc(o.id)}">View</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="text-muted mb-0">This customer has no orders yet.</p>', { size:'modal-lg' });
};
acts['adm-msg-open'] = el => {
  const msgs = DB.get('messages', []), m = msgs.find(x => x.id === +el.dataset.id); if (!m) return;
  m.read = true; DB.set('messages', msgs);
  showModal(esc(m.subject), `<div class="small text-muted mb-3">From <strong>${esc(m.name)}</strong> &lt;${esc(m.email)}&gt; - ${esc(m.phone)}<br>${fmtDate(m.date)}</div><p style="white-space:pre-wrap">${esc(m.message)}</p>`,
    { footer:`<a class="btn btn-primary" href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Re: ' + m.subject)}"><i class="bi bi-reply me-1"></i>Reply by email</a><button class="btn btn-secondary" data-bs-dismiss="modal">Close</button>` });
  route(true);
};
acts['adm-msg-toggle'] = el => { const msgs = DB.get('messages', []), m = msgs.find(x => x.id === +el.dataset.id); if (m) { m.read = !m.read; DB.set('messages', msgs); route(true); } };
acts['adm-msg-del'] = el => confirmBox('Delete this message?', () => { DB.set('messages', DB.get('messages', []).filter(x => x.id !== +el.dataset.id)); toast('Message deleted'); route(true); });
acts['adm-coupon-del'] = el => confirmBox(`Delete coupon ${el.dataset.code}?`, () => { DB.set('coupons', DB.get('coupons', []).filter(c => c.code !== el.dataset.code)); toast('Coupon deleted'); route(true); });
acts['adm-reset'] = () => confirmBox('This will erase ALL data (books, orders, users, settings) and reload the sample data.', () => {
  Object.keys(localStorage).filter(k => k.startsWith('bs_')).forEach(k => localStorage.removeItem(k));
  location.hash = '#/home'; location.reload(); }, 'Reset everything');

changes['cart-qty'] = el => cartSetQty(+el.dataset.id, parseInt(el.value, 10) || 1);
changes['adm-status'] = el => setOrderStatus(el.dataset.id, el.value);

/* =====================================================
   13. FORM HANDLERS  (validation + saving)
   ===================================================== */
forms.navsearch = f => { const q = f.elements.q.value.trim(); go('#/books' + (q ? '?q=' + encodeURIComponent(q) : '')); f.reset(); };
forms.filter = f => {
  const d = Object.fromEntries(new FormData(f)), qs = new URLSearchParams();
  if (d.min !== '' && d.max !== '' && +d.min > +d.max) return toast('Minimum price cannot be higher than the maximum', 'warning');
  Object.entries(d).forEach(([k, v]) => { v = String(v).trim(); if (v && !(k === 'rating' && v === '0') && !(k === 'sort' && v === 'new')) qs.set(k, v); });
  go('#/books' + (qs.toString() ? '?' + qs : ''));
};
forms.newsletter = f => {
  const d = readForm(f, { email: [V.req('Please enter your email'), V.email] }); if (!d) return;
  const l = DB.get('newsletter', []); if (!l.includes(d.email.toLowerCase())) { l.push(d.email.toLowerCase()); DB.set('newsletter', l); }
  f.reset(); toast('Thanks for subscribing!');
};
forms.contact = f => {
  const d = readForm(f, { name:[V.req('Please enter your name'), V.min(2)], email:[V.req('Please enter your email'), V.email], phone:[V.req('Please enter your phone number'), V.phone], subject:[V.req('Please enter a subject'), V.min(3)], message:[V.req('Please write your message'), V.min(10, 'Message must be at least 10 characters')] });
  if (!d) return;
  const msgs = DB.get('messages', []); msgs.push({ id:nextId(msgs), name:d.name, email:d.email, phone:d.phone, subject:d.subject, message:d.message, date:new Date().toISOString(), read:false });
  DB.set('messages', msgs); f.reset(); toast('Message sent! We will get back to you soon.');
};
forms.login = f => {
  const d = readForm(f, { ident:[V.req('Enter your email or username')], password:[V.req('Enter your password')] }); if (!d) return;
  const idv = d.ident.toLowerCase(), u = DB.get('users', []).find(x => (x.email.toLowerCase() === idv || x.username === idv) && x.password === d.password);
  if (!u) { setErr(f, 'password', 'Incorrect email/username or password'); return toast('Login failed', 'danger'); }
  DB.set('session', u.id); renderNav(); toast(`Welcome back, ${u.name.split(' ')[0]}!`);
  const to = S.returnTo || (u.role === 'admin' ? '#/admin' : '#/home'); S.returnTo = null; go(to);
};
forms.register = f => {
  const users = DB.get('users', []);
  const d = readForm(f, { name:[V.req('Please enter your full name'), V.min(2)], email:[V.req('Please enter your email'), V.email, v => users.some(u => u.email.toLowerCase() === v.toLowerCase()) ? 'This email is already registered' : null], phone:[V.req('Please enter your phone number'), V.phone], password:[V.req('Please choose a password'), V.min(6, 'Password must be at least 6 characters')], confirm:[V.req('Please confirm your password'), (v, x) => v === x.password ? null : 'Passwords do not match'] });
  if (!d) return;
  const u = { id:nextId(users), name:d.name, email:d.email, phone:d.phone, password:d.password, role:'customer', address:'', city:'Mogadishu', district:'', joined:new Date().toISOString() };
  users.push(u); DB.set('users', users); DB.set('session', u.id); renderNav(); toast('Account created. Welcome!');
  const to = S.returnTo || '#/home'; S.returnTo = null; go(to);
};
forms.profile = f => {
  const u = me();
  const d = readForm(f, { name:[V.req('Please enter your name'), V.min(2)], phone:[V.req('Please enter your phone'), V.phone],
    current:[(v, x) => x.newpass && v !== u.password ? 'Current password is incorrect' : null],
    newpass:[V.opt(V.min(6, 'New password must be at least 6 characters'))], confirm:[(v, x) => x.newpass && v !== x.newpass ? 'Passwords do not match' : null] });
  if (!d) return;
  const users = DB.get('users', []), x = users.find(y => y.id === u.id);
  Object.assign(x, { name:d.name, phone:d.phone, city:d.city, district:d.district, address:d.address }); if (d.newpass) x.password = d.newpass;
  DB.set('users', users); renderNav(); toast('Profile updated'); route(true);
};
forms.review = f => {
  const u = me(); if (!u) return toast('Please log in first', 'warning');
  const d = readForm(f, { rating:[V.req('Please select a star rating')], text:[V.req('Please write your review'), V.min(10, 'Review must be at least 10 characters')] }); if (!d) return;
  const id = +f.dataset.id, revs = DB.get('reviews', []), old = revs.find(r => r.bookId === id && r.userId === u.id);
  if (old) Object.assign(old, { rating:+d.rating, text:d.text, date:new Date().toISOString() });
  else revs.push({ id:nextId(revs), bookId:id, userId:u.id, name:u.name, rating:+d.rating, text:d.text, date:new Date().toISOString() });
  DB.set('reviews', revs); toast('Thank you for your review!'); route(true);
};
forms.checkout = f => {
  const d = readForm(f, { name:[V.req('Full name is required'), V.min(2)], phone:[V.req('Phone number is required'), V.phone], city:[V.req('Please select your city')], district:[V.req('District is required')], address:[V.req('Address is required'), V.min(8, 'Please enter a full address (at least 8 characters)')] });
  if (!d) return;
  const t = calcTotals(); if (!t.items.length) return toast('Your cart is empty', 'warning');
  for (const it of t.items) if (it.qty > it.book.stock) return toast(`Only ${it.book.stock} left of "${it.book.title}". Please update your cart.`, 'danger');
  const orders = DB.get('orders', []), books = DB.get('books', []), u = me();
  const num = orders.reduce((m, o) => Math.max(m, parseInt(o.id.replace(/\D/g, ''), 10) || 0), 1000) + 1;
  const order = { id:'ORD-' + num, userId:u.id, customer:{ name:d.name, phone:d.phone, email:u.email, city:d.city, district:d.district, address:d.address, notes:d.notes }, items:t.items.map(i => ({ id:i.book.id, title:i.book.title, price:i.book.price, qty:i.qty, cover:i.book.cover })), subtotal:t.subtotal, discount:t.discount, delivery:t.delivery, total:t.total, coupon:t.coupon ? t.coupon.code : '', payment:d.payment || 'cod', status:'Pending', date:new Date().toISOString() };
  t.items.forEach(i => { const b = books.find(x => x.id === i.book.id); b.stock -= i.qty; });
  orders.push(order); DB.set('orders', orders); DB.set('books', books); DB.set('cart', []); DB.set('coupon', ''); updateBadges();
  toast('Order placed successfully!'); go('#/confirmation/' + order.id);
};
forms.track = f => { const d = readForm(f, { o:[V.req('Please enter an order number')] }); if (d) go('#/track?o=' + encodeURIComponent(d.o)); };
// ---- admin forms ----
forms['adm-filter'] = f => { const qs = new URLSearchParams(); [...new FormData(f)].forEach(([k, v]) => { v = String(v).trim(); if (v) qs.set(k, v); }); go(`#/admin/${f.dataset.sub}` + (qs.toString() ? '?' + qs : '')); };
forms['adm-book'] = f => {
  const d = readForm(f, { title:[V.req('Title is required')], author:[V.req('Author is required')], cat:[V.req('Please choose a category')], price:[V.pos('Price must be a positive number')],
    oldPrice:[V.opt(v => !isNaN(v) && +v >= 0 ? null : 'Old price must be 0 or more')], stock:[V.int0('Stock must be a whole number (0 or more)')], isbn:[V.req('ISBN is required'), V.min(10, 'ISBN must have at least 10 characters')],
    pages:[V.intPos('Pages must be a positive whole number')], cover:[V.opt(V.url)], desc:[V.req('Description is required'), V.min(20, 'Description must be at least 20 characters')] });
  if (!d) return;
  const books = DB.get('books', []), id = f.dataset.id ? +f.dataset.id : null;
  const rec = { title:d.title, author:d.author, cat:+d.cat, price:+(+d.price).toFixed(2), oldPrice:d.oldPrice === '' ? 0 : +d.oldPrice, stock:+d.stock, isbn:d.isbn, pages:+d.pages, lang:d.lang || 'English', cover:d.cover, desc:d.desc, featured:d.featured, best:d.best };
  if (id) Object.assign(books.find(b => b.id === id), rec); else books.push({ id:nextId(books), added:new Date().toISOString(), ...rec });
  DB.set('books', books); closeModal(); toast(id ? 'Book updated' : 'Book added'); route(true);
};
forms['adm-cat'] = f => {
  const d = readForm(f, { name:[V.req('Category name is required'), V.min(2)] }); if (!d) return;
  const cats = DB.get('cats', []), id = f.dataset.id ? +f.dataset.id : null;
  if (cats.some(c => c.name.toLowerCase() === d.name.toLowerCase() && c.id !== id)) return setErr(f, 'name', 'This category already exists');
  const icon = d.icon || 'bi-book';
  if (id) Object.assign(cats.find(c => c.id === id), { name:d.name, icon }); else cats.push({ id:nextId(cats), name:d.name, icon });
  DB.set('cats', cats); closeModal(); renderFooter(); toast(id ? 'Category updated' : 'Category added'); route(true);
};
forms['adm-coupon'] = f => {
  const coupons = DB.get('coupons', []);
  const d = readForm(f, { code:[V.req('Code is required'), V.min(3), v => /^[A-Za-z0-9]+$/.test(v) ? null : 'Use letters and numbers only', v => coupons.some(c => c.code === v.toUpperCase()) ? 'This code already exists' : null],
    value:[V.pos('Value must be greater than 0'), (v, x) => x.type === 'percent' && +v > 100 ? 'Percent cannot be more than 100' : null], minOrder:[V.opt(v => !isNaN(v) && +v >= 0 ? null : 'Must be 0 or more')] });
  if (!d) return;
  coupons.push({ code:d.code.toUpperCase(), type:d.type, value:+d.value, minOrder:+(d.minOrder || 0) }); DB.set('coupons', coupons); toast('Coupon created'); route(true);
};
forms['adm-settings'] = f => {
  const d = readForm(f, { shopName:[V.req('Shop name is required')], email:[V.req('Email is required'), V.email], phone:[V.req('Phone is required'), V.phone], whatsapp:[V.req('WhatsApp number is required'), v => waDigits(v).length >= 8 ? null : 'Enter the number with country code, digits only'],
    deliveryFee:[v => v !== '' && !isNaN(v) && +v >= 0 ? null : 'Delivery fee must be 0 or more'], address:[V.req('Address is required')], mapQuery:[V.req('Map location is required')],
    facebook:[V.opt(V.url)], instagram:[V.opt(V.url)], tiktok:[V.opt(V.url)], x:[V.opt(V.url)], telegram:[V.opt(V.url)] });
  if (!d) return;
  DB.set('settings', { shopName:d.shopName, email:d.email, phone:d.phone, whatsapp:waDigits(d.whatsapp), deliveryFee:+d.deliveryFee, address:d.address, hours:d.hours, mapQuery:d.mapQuery, facebook:d.facebook, instagram:d.instagram, tiktok:d.tiktok, x:d.x, telegram:d.telegram });
  renderChrome(); toast('Settings saved - the whole website is updated'); route(true);
};

/* =====================================================
   14. EVENTS (one listener for every button / form)
   ===================================================== */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act;
  if (a.startsWith('adm') && !isAdmin()) { toast('Admin access only', 'danger'); return; }
  if (acts[a]) { if (el.tagName !== 'A') e.preventDefault(); acts[a](el); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault();
  const n = f.dataset.form;
  if (n.startsWith('adm') && !isAdmin()) { toast('Admin access only', 'danger'); return; }
  if (forms[n]) forms[n](f);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset && el.dataset.change) { if (el.dataset.change.startsWith('adm') && !isAdmin()) return; changes[el.dataset.change] && changes[el.dataset.change](el); }
  if (el.hasAttribute && el.hasAttribute('data-auto') && el.form) el.form.requestSubmit();
});

/* =====================================================
   15. START
   ===================================================== */
(function init() {
  if (DB.get('seeded') !== CONFIG.dataVersion) seedAll();
  document.documentElement.setAttribute('data-bs-theme', DB.get('theme', 'light'));
  renderChrome(); route();
})();