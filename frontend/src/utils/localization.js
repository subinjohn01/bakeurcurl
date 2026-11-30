/**
 * BakeUrCurls (BUC) — Centralized Indian Localization Standards (BUC-UI-002)
 *
 * Locale: en-IN
 * Currency: INR (₹)
 * Time Zone: Asia/Kolkata (IST)
 * Date Format: DD/MM/YYYY
 * Time Format: 12-hour AM/PM
 * Country Code: +91
 */

export const LOCALIZATION_CONFIG = {
  locale: 'en-IN',
  currency: 'INR',
  currencySymbol: '₹',
  timeZone: 'Asia/Kolkata',
  defaultCountryCode: '+91',
  taxDisclaimer: 'Inclusive of all taxes',
};

/**
 * Formats a monetary number into Indian Rupee standard format (e.g., ₹1,499 or ₹1,499.50)
 * Handles zero, decimals, negative values safely.
 *
 * @param {number|string} amount - The amount to format
 * @param {object} options
 * @param {boolean} [options.showSymbol=true] - Whether to prepend ₹ symbol
 * @param {number} [options.decimals=0] - Number of decimal places (default 0 for whole rupees)
 * @param {boolean} [options.autoDecimals=false] - Show decimals only if fractional paise exists
 * @returns {string} Formatted Indian Rupee string
 */
export function formatINR(amount, options = {}) {
  const {
    showSymbol = true,
    decimals = 0,
    autoDecimals = false,
  } = options;

  if (amount === undefined || amount === null || amount === '') {
    return showSymbol ? '₹0' : '0';
  }

  const num = Number(amount);
  if (isNaN(num)) {
    return showSymbol ? '₹0' : '0';
  }

  // Determine decimal places
  let fractionDigits = decimals;
  if (autoDecimals) {
    fractionDigits = num % 1 !== 0 ? 2 : 0;
  }

  try {
    const formatted = new Intl.NumberFormat(LOCALIZATION_CONFIG.locale, {
      style: 'currency',
      currency: LOCALIZATION_CONFIG.currency,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(num);

    if (!showSymbol) {
      // Remove currency symbol and leading whitespace if not wanted
      return formatted.replace(/^[^\d-]+/, '').trim();
    }
    return formatted;
  } catch (err) {
    // Fallback if Intl fails
    const fixed = num.toFixed(fractionDigits);
    return showSymbol ? `₹${fixed}` : fixed;
  }
}

/**
 * Formats large amounts into the Indian numbering system (Lakhs and Crores)
 * e.g., 150000 -> "₹1.5 Lakh", 12500000 -> "₹1.25 Cr"
 *
 * @param {number|string} amount
 * @param {boolean} [showSymbol=true]
 * @returns {string}
 */
export function formatINRLakhCrore(amount, showSymbol = true) {
  const num = Number(amount) || 0;
  const sym = showSymbol ? '₹' : '';

  if (Math.abs(num) >= 10000000) {
    const cr = (num / 10000000).toFixed(2).replace(/\.00$/, '');
    return `${sym}${cr} Cr`;
  }
  if (Math.abs(num) >= 100000) {
    const lakh = (num / 100000).toFixed(2).replace(/\.00$/, '');
    return `${sym}${lakh} Lakh`;
  }
  return formatINR(num, { showSymbol });
}

/**
 * Formats date into DD/MM/YYYY or readable Indian standard format (IST)
 *
 * @param {Date|string|number} dateInput
 * @param {object} options
 * @param {'short'|'medium'|'long'|'full'} [options.format='short']
 * @returns {string}
 */
export function formatIndianDate(dateInput, options = {}) {
  if (!dateInput) return '—';
  const { format = 'short' } = options;

  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return String(dateInput);

  if (format === 'short') {
    // Standard DD/MM/YYYY
    const d = String(date.getDate()).padStart(2, '0');
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const y = date.getFullYear();
    return `${d}/${m}/${y}`;
  }

  if (format === 'medium') {
    // e.g. 15 Oct 2026
    return date.toLocaleDateString(LOCALIZATION_CONFIG.locale, {
      timeZone: LOCALIZATION_CONFIG.timeZone,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  if (format === 'long') {
    // e.g. Thursday, 15 October 2026
    return date.toLocaleDateString(LOCALIZATION_CONFIG.locale, {
      timeZone: LOCALIZATION_CONFIG.timeZone,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  return date.toLocaleDateString(LOCALIZATION_CONFIG.locale, {
    timeZone: LOCALIZATION_CONFIG.timeZone,
  });
}

/**
 * Formats time string or Date into 12-hour Indian Standard Time with AM/PM
 *
 * @param {string|Date} timeInput - e.g. "14:30" or Date or "02:30 PM"
 * @returns {string}
 */
export function formatIndianTime(timeInput) {
  if (!timeInput) return '—';

  // If already in 12-hour format like "10:30 AM"
  if (typeof timeInput === 'string' && /^(0?[1-9]|1[0-2]):[0-5][0-9]\s*(AM|PM)$/i.test(timeInput.trim())) {
    return timeInput.trim().toUpperCase();
  }

  // If 24-hr format like "14:30"
  if (typeof timeInput === 'string' && /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(timeInput.trim())) {
    const [h, m] = timeInput.trim().split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  }

  const date = new Date(timeInput);
  if (!isNaN(date.getTime())) {
    return date.toLocaleTimeString(LOCALIZATION_CONFIG.locale, {
      timeZone: LOCALIZATION_CONFIG.timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }

  return String(timeInput);
}

/**
 * Validates and normalizes Indian mobile numbers (+91 XXXXX XXXXX or 10 digits)
 * Supports international numbers if prefixed with '+'
 *
 * @param {string} phone
 * @returns {{ isValid: boolean, normalized: string, isIndian: boolean }}
 */
export function validateAndFormatPhone(phone) {
  if (!phone) return { isValid: false, normalized: '', isIndian: false };

  const raw = String(phone).trim();
  // Strip non-digit characters except leading '+'
  const hasPlus = raw.startsWith('+');
  const digits = raw.replace(/\D/g, '');

  // 10-digit standard Indian mobile starting with 6, 7, 8, or 9
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return {
      isValid: true,
      normalized: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`,
      digitsOnly: digits,
      waNumber: `91${digits}`,
      isIndian: true,
    };
  }

  // 12-digit Indian mobile starting with 91
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) {
    const pure = digits.slice(2);
    return {
      isValid: true,
      normalized: `+91 ${pure.slice(0, 5)} ${pure.slice(5)}`,
      digitsOnly: pure,
      waNumber: digits,
      isIndian: true,
    };
  }

  // International format
  if (hasPlus && digits.length >= 7 && digits.length <= 15) {
    return {
      isValid: true,
      normalized: `+${digits}`,
      digitsOnly: digits,
      waNumber: digits,
      isIndian: false,
    };
  }

  return {
    isValid: false,
    normalized: raw,
    digitsOnly: digits,
    waNumber: digits,
    isIndian: false,
  };
}

export default {
  LOCALIZATION_CONFIG,
  formatINR,
  formatINRLakhCrore,
  formatIndianDate,
  formatIndianTime,
  validateAndFormatPhone,
};
