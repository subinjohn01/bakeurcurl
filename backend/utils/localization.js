/**
 * BakeUrCurls (BUC) — Backend Centralized Indian Localization Standards (BUC-UI-002)
 *
 * Locale: en-IN
 * Currency: INR (₹)
 * Time Zone: Asia/Kolkata (IST)
 */

const LOCALIZATION_CONFIG = {
  locale: 'en-IN',
  currency: 'INR',
  currencySymbol: '₹',
  timeZone: 'Asia/Kolkata',
  defaultCountryCode: '+91',
  taxDisclaimer: 'Inclusive of all taxes',
};

/**
 * Formats monetary amounts in Indian Rupee format
 * @param {number|string} amount
 * @param {object} options
 * @returns {string} e.g. "₹1,499" or "₹1,499.50"
 */
function formatINR(amount, options = {}) {
  const { showSymbol = true, decimals = 0 } = options;
  const num = Number(amount) || 0;

  try {
    const formatted = new Intl.NumberFormat(LOCALIZATION_CONFIG.locale, {
      style: 'currency',
      currency: LOCALIZATION_CONFIG.currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(num);

    return showSymbol ? formatted : formatted.replace(/^[^\d-]+/, '').trim();
  } catch (e) {
    const fixed = num.toFixed(decimals);
    return showSymbol ? `₹${fixed}` : fixed;
  }
}

/**
 * Converts INR rupees to paise (integer) for payment gateways (Stripe, Razorpay, etc.)
 * Prevents floating-point rounding errors.
 *
 * @param {number|string} rupees
 * @returns {number} Integer paise (e.g., 1499 -> 149900)
 */
function rupeesToPaise(rupees) {
  const num = Number(rupees) || 0;
  return Math.round((num + Number.EPSILON) * 100);
}

/**
 * Converts paise (integer) back to INR rupees
 *
 * @param {number} paise
 * @returns {number}
 */
function paiseToRupees(paise) {
  const num = Number(paise) || 0;
  return parseFloat((num / 100).toFixed(2));
}

/**
 * Formats a Date object into DD/MM/YYYY or readable Indian Standard Time date
 *
 * @param {Date|string} dateInput
 * @param {'short'|'medium'|'long'} [format='short']
 * @returns {string}
 */
function formatIndianDate(dateInput, format = 'short') {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return String(dateInput);

  if (format === 'short') {
    const d = String(date.getDate()).padStart(2, '0');
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const y = date.getFullYear();
    return `${d}/${m}/${y}`;
  }

  return date.toLocaleDateString(LOCALIZATION_CONFIG.locale, {
    timeZone: LOCALIZATION_CONFIG.timeZone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Validates and normalizes Indian mobile numbers
 * @param {string} phone
 * @returns {{ isValid: boolean, normalized: string, digitsOnly: string, waNumber: string, isIndian: boolean }}
 */
function validateAndFormatPhone(phone) {
  if (!phone) return { isValid: false, normalized: '', digitsOnly: '', waNumber: '', isIndian: false };

  const raw = String(phone).trim();
  const hasPlus = raw.startsWith('+');
  const digits = raw.replace(/\D/g, '');

  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return {
      isValid: true,
      normalized: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`,
      digitsOnly: digits,
      waNumber: `91${digits}`,
      isIndian: true,
    };
  }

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

  return {
    isValid: hasPlus && digits.length >= 7 && digits.length <= 15,
    normalized: hasPlus ? `+${digits}` : raw,
    digitsOnly: digits,
    waNumber: digits,
    isIndian: false,
  };
}

module.exports = {
  LOCALIZATION_CONFIG,
  formatINR,
  rupeesToPaise,
  paiseToRupees,
  formatIndianDate,
  validateAndFormatPhone,
};
