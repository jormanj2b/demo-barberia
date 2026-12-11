'use strict';

const services = [
  { id: 'corte-clasico', groups: ['cut'], duration: 30, price: 18, photo: 'leo-corte-tijera.webp' },
  { id: 'degradado', groups: ['cut'], duration: 40, price: 20, photo: 'service-fade.webp' },
  { id: 'corte-barba', groups: ['cut', 'beard', 'rituals'], duration: 50, price: 28, photo: 'service-hot-towel.webp' },
  { id: 'arreglo-barba', groups: ['beard'], duration: 25, price: 14, photo: 'service-beard.webp' },
  { id: 'afeitado-navaja', groups: ['shave', 'rituals'], duration: 30, price: 18, photo: 'andres-barba-ritual.webp' },
  { id: 'rapado-contorno', groups: ['cut'], duration: 20, price: 12, photo: 'service-buzz.webp' },
];
const barbers = [
  { id: 'cualquiera' },
  { id: 'andres', photo: 'barbero-1-800.webp?v=natural' },
  { id: 'leo', photo: 'barbero-2-800.webp?v=natural' },
  { id: 'nuria', photo: 'barbero-3-800.webp?v=natural' },
];
const zone = 'America/New_York';
const validLang = (value) => value === 'es' || value === 'en';
const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const getService = () => services.find(({ id }) => id === booking.service);
const getBarber = () => copy.barbers[booking.barber][0];
const isSpanish = () => lang === 'es';
const noDate = '—';
const slotOptions = {
  weekday: ['10:00', '11:00', '12:00', '13:00', '16:30', '17:30', '18:30', '19:15'],
  saturday: ['09:30', '10:30', '11:30', '12:30', '13:30', '14:15'],
};
let lang;
let copy;
let filter = 'all';
let confirmation = null;
let objectUrl;
let booking = { service: services[0].id, barber: barbers[0].id, day: '', time: '', turn: 7 };
const dialog = $('booking-dialog');
const form = $('booking');
const errors = new Set();

function initialLanguage() {
  if (validLang(params.get('lang'))) return params.get('lang');
  try {
    for (const key of ['barber_lang', 'jb_lang']) {
      const selection = localStorage.getItem(key);
      if (validLang(selection)) return selection;
    }
  } catch {
    // The URL and the current document remain available when storage is blocked.
  }
  if (document.referrer && new URL(document.referrer).origin === location.origin &&
      new URL(document.referrer).pathname.startsWith('/en/')) return 'en';
  return 'es';
}

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function button(label, className) {
  const element = node('button', className, label);
  element.type = 'button';
  return element;
}

function imageFor(file) {
  const image = node('img');
  image.src = `img/${file}`;
  image.alt = '';
  image.loading = 'lazy';
  image.decoding = 'async';
  return image;
}

function priceOf(value) {
  return new Intl.NumberFormat(lang, {
    style: 'currency', currency: 'EUR', maximumFractionDigits: 0,
  }).format(value);
}

function dayKey(date) {
  return date.toISOString().slice(0, 10);
}

const dateFor = (key) => new Date(`${key}T12:00:00Z`);
function displayDate(key, options = { dateStyle: 'full' }) {
  return new Intl.DateTimeFormat(lang, { ...options, timeZone: 'UTC' }).format(dateFor(key));
}

function displayTime(time) {
  return new Intl.DateTimeFormat(lang, {
    hour: 'numeric', minute: '2-digit', timeZone: 'UTC', hour12: !isSpanish(),
  }).format(new Date(`2000-01-01T${time}:00Z`));
}

function nextDays() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const date = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const cursor = dateFor(`${date.year}-${date.month}-${date.day}`);
  const days = [];
  while (days.length < 6) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (cursor.getUTCDay() > 1) days.push(dayKey(cursor));
  }
  return days;
}

function slotsFor(day = booking.day) {
  const date = dateFor(day);
  const hours = date.getUTCDay() === 6 ? slotOptions.saturday : slotOptions.weekday;
  return hours.map((time, index) => ({ time, busy: (index + date.getUTCDate() + booking.barber.length) % 4 === 0 }));
}

function writeTranslations() {
  const attributes = [
    ['data-i18n', null], ['data-i18n-aria', 'aria-label'],
    ['data-i18n-alt', 'alt'], ['data-i18n-placeholder', 'placeholder'],
  ];
  for (const [selector, attribute] of attributes) {
    for (const element of document.querySelectorAll(`[${selector}]`)) {
      const text = element.getAttribute(selector).split('.').reduce((value, key) => value[key], copy);
      if (attribute) element.setAttribute(attribute, text);
      else element.textContent = text;
    }
  }
  for (const option of document.querySelectorAll('[data-lang]')) {
    option.setAttribute('aria-pressed', String(option.dataset.lang === lang));
  }
}

function renderPageLanguage(locale, focusFilter = false) {
  lang = locale;
  copy = barberI18n[locale];
  document.documentElement.lang = lang;
  writeTranslations();
  $('header-turn').textContent = copy.nav.turn(booking.turn);
  renderFilters(focusFilter);
  renderServices();
  renderBarbers();
}

// Use the Spanish page's measured section sizes at this viewport, so shorter
// translations leave the existing photo frames and sections in place.
const stableBlocks = '.header-inner, .hero-copy, .section-heading, .service-toolbar, .service-card, .barber-card, .reserve-section, .craft, .site-footer';
function renderPage(next, focusFilter = false) {
  const heroCopy = document.querySelector('.hero-copy');
  heroCopy.style.removeProperty('min-inline-size');
  for (const block of document.querySelectorAll(stableBlocks)) block.style.removeProperty('min-block-size');
  if (next === 'es') return renderPageLanguage('es', focusFilter);

  renderPageLanguage('es');
  const heroWidth = heroCopy.getBoundingClientRect().width;
  const sizes = Array.from(document.querySelectorAll(stableBlocks), (block) => block.getBoundingClientRect().height);
  renderPageLanguage('en', focusFilter);
  heroCopy.style.minInlineSize = `${heroWidth}px`;
  document.querySelectorAll(stableBlocks).forEach((block, index) => {
    block.style.minBlockSize = `${sizes[index]}px`;
  });
}

function applyBarberLanguage(next, replaceUrl = true) {
  if (!validLang(next)) return;
  renderPage(next);
  document.title = copy.meta.title;
  document.querySelector('meta[name="description"]').content = copy.meta.description;
  $('privacy-link').href = isSpanish() ? 'privacidad.html' : 'en/privacy.html';
  $('cookies-link').href = isSpanish() ? 'cookies.html' : 'en/cookies.html';
  try { localStorage.setItem('barber_lang', lang); } catch {}
  if (replaceUrl) {
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    history.replaceState(history.state, '', url);
  }
  renderBooking();
}

function renderFilters(focus = false) {
  $('filters').replaceChildren(...Object.entries(copy.servicesSection.filters).map(([id, label]) => {
    const option = button(label, 'filter-button');
    option.setAttribute('aria-pressed', String(filter === id));
    option.setAttribute('aria-controls', 'price-list');
    option.addEventListener('click', () => {
      filter = id;
      renderPage(lang, true);
    });
    return option;
  }));
  if (focus) $('filters').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
}

function renderServices() {
  const list = filter === 'all' ? services : services.filter(({ groups }) => groups.includes(filter));
  $('price-list').replaceChildren(...list.map((service) => {
    const [name, desc] = copy.services[service.id];
    const card = node('article', 'service-card');
    const photo = node('div', 'photo service-photo');
    const image = imageFor(service.photo);
    image.className = `service-image service-image--${service.id}`;
    photo.append(image);
    const action = button(copy.servicesSection.bookBtn, 'button button-outline');
    action.setAttribute('aria-label', `${copy.servicesSection.bookBtn} · ${name}`);
    action.setAttribute('aria-haspopup', 'dialog');
    action.addEventListener('click', () => openBooking({ service: service.id }));
    const bottom = node('div', 'service-bottom');
    bottom.append(node('strong', '', priceOf(service.price)), action);
    card.append(photo, node('p', 'card-meta', `${copy.servicesSection.filters[service.groups[0]]} · ${service.duration} min`),
      node('h3', '', name), node('p', 'service-description', desc), bottom);
    return card;
  }));
}

function renderBarbers() {
  $('barber-cards').replaceChildren(...barbers.filter(({ photo }) => photo).map(({ id, photo }) => {
    const [name, specialty] = copy.barbers[id];
    const card = node('article', 'barber-card');
    const frame = node('div', 'photo portrait');
    const action = button(`${copy.barbersSection.choose} ${name.split(' ')[0]}`, 'text-button');
    action.setAttribute('aria-haspopup', 'dialog');
    action.addEventListener('click', () => openBooking({ barber: id }));
    frame.append(imageFor(photo));
    card.append(frame, node('h3', '', name), node('p', '', specialty), action);
    return card;
  }));
}

function renderRadios(container, kind, items, labelFor) {
  container.replaceChildren(...items.map(({ id }) => {
    const label = node('label', 'choice');
    const radio = node('input');
    radio.type = 'radio';
    radio.name = kind;
    radio.value = id;
    radio.checked = booking[kind] === id;
    label.append(radio, node('span', '', labelFor(id)));
    return label;
  }));
}

function dateAndTime() {
  $('days').replaceChildren(...nextDays().map((key) => {
    const option = button('', 'day-option');
    option.dataset.day = key;
    option.setAttribute('aria-pressed', String(booking.day === key));
    option.title = displayDate(key);
    option.append(node('span', '', displayDate(key, { weekday: 'short' })),
      node('strong', '', String(dateFor(key).getUTCDate())),
      node('span', '', displayDate(key, { month: 'short' })));
    return option;
  }));
  $('slots-hint').textContent = booking.day ? copy.reserve.hoursFor(displayDate(booking.day)) : copy.reserve.timeHint;
  const slots = booking.day ? slotsFor() : [];
  $('slots').replaceChildren(...slots.map(({ time, busy }) => {
    const option = button(displayTime(time), 'slot-option');
    option.dataset.time = time;
    option.disabled = busy;
    option.setAttribute('aria-pressed', String(booking.time === time));
    if (busy) option.setAttribute('aria-label', `${displayTime(time)} · ${copy.reserve.unavailable}`);
    return option;
  }));
}

function whatsAppHref() {
  const [service] = copy.services[booking.service];
  const text = copy.reserve.message(booking.turn, service, getBarber(), displayDate(booking.day), displayTime(booking.time));
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function updateSummary() {
  const service = getService();
  $('summary-service').textContent = `${copy.services[service.id][0]} · ${getBarber()}`;
  $('summary-time').textContent = booking.day
    ? `${displayDate(booking.day)} · ${booking.time ? displayTime(booking.time) : copy.reserve.chooseTime}`
    : noDate;
  $('summary-price').textContent = priceOf(service.price);
  $('header-turn').textContent = $('drawer-turn').textContent = copy.nav.turn(booking.turn);
  const label = copy.waFloating(booking.turn);
  $('wa-label').textContent = label;
  const floating = $('floating-wa');
  floating.setAttribute('aria-label', copy.aria.wa(label));
  floating.href = booking.day && booking.time ? whatsAppHref() : '#reservar';
  floating.target = booking.day && booking.time ? '_blank' : '_self';
  floating.rel = 'noopener noreferrer';
}

function updateErrors() {
  for (const key of ['name', 'phone', 'date']) {
    const message = $(`error-${key}`);
    const active = errors.has(key);
    message.hidden = !active;
    message.textContent = active ? copy.reserve[`${key}Error`] : '';
    const input = $(`booking-${key}`);
    if (input) input.setAttribute('aria-invalid', String(active));
  }
}

function renderBooking() {
  renderRadios($('service-choices'), 'service', services, (id) => {
    const service = services.find((entry) => entry.id === id);
    return `${copy.services[id][0]} · ${priceOf(service.price)}`;
  });
  renderRadios($('barber-choices'), 'barber', barbers, (id) => copy.barbers[id][0]);
  dateAndTime();
  updateErrors();
  updateSummary();
  if (confirmation) renderConfirmation();
}

function openBooking(selection = {}) {
  if (confirmation && Object.keys(selection).length) resetBooking();
  if (selection.barber && selection.barber !== booking.barber) booking.time = '';
  Object.assign(booking, selection);
  renderBooking();
  if (!dialog.open) dialog.showModal();
}

function resetBooking() {
  confirmation = null;
  booking.turn += 1;
  booking.time = '';
  errors.clear();
  form.reset();
  $('confirmation').hidden = true;
  form.hidden = $('booking-checkout').hidden = false;
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = undefined;
}

function calendarDate(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
}

function calendarStart() {
  const approximate = Date.parse(`${booking.day}T${booking.time}:00Z`);
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: zone, timeZoneName: 'longOffset',
  }).formatToParts(approximate);
  const offset = parts.find(({ type }) => type === 'timeZoneName').value.match(/GMT([+-])(\d{2}):(\d{2})/);
  const minutes = (Number(offset[2]) * 60 + Number(offset[3])) * (offset[1] === '-' ? -1 : 1);
  return new Date(approximate - minutes * 60000);
}

function calendarText(value) {
  return value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([;,])/g, '\\$1');
}

function renderConfirmation() {
  const service = getService();
  const serviceName = copy.services[service.id][0];
  const cost = priceOf(service.price);
  const barber = getBarber();
  $('confirm-badge').textContent = copy.turnBadge(booking.turn);
  $('confirm-title').textContent = copy.reserve.ready(confirmation.name);
  $('confirm-detail').textContent = copy.reserve.recorded(serviceName, barber, displayDate(booking.day), displayTime(booking.time), cost);
  $('confirmation-wa').href = whatsAppHref();

  const start = calendarStart();
  const end = new Date(start.getTime() + service.duration * 60000);
  const content = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'CALSCALE:GREGORIAN', 'PRODID:-//Corte & Estilo//Demo//EN',
    'BEGIN:VEVENT', `UID:${confirmation.uid}`, `DTSTAMP:${calendarDate(confirmation.created)}`,
    `DTSTART:${calendarDate(start)}`, `DTEND:${calendarDate(end)}`,
    `SUMMARY:${calendarText(`${serviceName} · Corte & Estilo`)}`,
    `DESCRIPTION:${calendarText(copy.reserve.calendarDescription(booking.turn, barber, cost))}`,
    'LOCATION:Little Havana\\, Miami', 'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  $('calendar').href = objectUrl;
}

document.addEventListener('click', (event) => {
  const language = event.target.closest('[data-lang]');
  if (language) applyBarberLanguage(language.dataset.lang);
  if (event.target.closest('[data-open-booking]')) {
    event.preventDefault();
    openBooking();
  }
});
$('floating-wa').addEventListener('click', (event) => {
  if (booking.day && booking.time) return;
  event.preventDefault();
  openBooking();
});
$('booking-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right) dialog.close();
});
$('days').addEventListener('click', (event) => {
  const option = event.target.closest('[data-day]');
  if (!option) return;
  booking.day = option.dataset.day;
  booking.time = '';
  dateAndTime();
  $('days').querySelector('[aria-pressed="true"]').focus();
  updateSummary();
});
$('slots').addEventListener('click', (event) => {
  const option = event.target.closest('[data-time]');
  if (!option || option.disabled) return;
  booking.time = option.dataset.time;
  errors.delete('date');
  for (const slot of $('slots').children) slot.setAttribute('aria-pressed', String(slot === option));
  updateErrors();
  updateSummary();
});
form.addEventListener('change', (event) => {
  const { name, value } = event.target;
  if (name === 'service') booking.service = value;
  if (name === 'barber') {
    booking.barber = value;
    if (slotsFor().find(({ time, busy }) => time === booking.time && busy)) booking.time = '';
    dateAndTime();
  }
  updateSummary();
});
form.addEventListener('input', (event) => {
  if (errors.delete(event.target.name)) updateErrors();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = $('booking-name').value.trim();
  const phone = $('booking-phone').value.trim().replace(/[ ()-]/g, '');
  errors.clear();
  if (name.length < 2) errors.add('name');
  if (!/^\+?\d{9,15}$/.test(phone)) errors.add('phone');
  if (!nextDays().includes(booking.day) || !slotsFor().some(({ time, busy }) => !busy && time === booking.time)) errors.add('date');
  updateErrors();
  if (errors.size) {
    const first = errors.has('date') ? $('days').querySelector('button') : $(`booking-${[...errors][0]}`);
    first?.focus();
    return;
  }

  confirmation = { name, uid: `${crypto.randomUUID()}@jormanbravo.com`, created: new Date() };
  renderConfirmation();
  form.hidden = $('booking-checkout').hidden = true;
  $('confirmation').hidden = false;
  $('confirmation').focus();
});
$('new-booking').addEventListener('click', () => {
  resetBooking();
  renderBooking();
  $('service-choices').querySelector('input:checked').focus();
});
booking.day = nextDays()[0];
applyBarberLanguage(initialLanguage(), false);
let layoutFrame;
let layoutWidth = document.documentElement.clientWidth;
window.addEventListener('resize', () => {
  const width = document.documentElement.clientWidth;
  if (width === layoutWidth) return;
  layoutWidth = width;
  cancelAnimationFrame(layoutFrame);
  layoutFrame = requestAnimationFrame(() => {
    if (!isSpanish()) renderPage(lang);
  });
});
document.fonts.ready.then(() => {
  if (!isSpanish()) renderPage(lang);
});
if (location.hash === '#reservar') openBooking();
window.addEventListener('hashchange', () => {
  if (location.hash === '#reservar') openBooking();
});
