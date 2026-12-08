import { z } from 'zod'
import { CODES, badRequest } from '../utils/http.js'

/**
 * Validates and REPLACES req.body with the parsed result, so controllers can
 * only ever see fields the schema declares. Unknown keys are stripped, which is
 * what stops a client smuggling `role`, `total` or `status` into a payload.
 */
export const validateBody = (schema) => (req, _res, next) => {
  const parsed = schema.safeParse(req.body ?? {})
  if (!parsed.success) {
    const fields = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.') || '_'
      if (!fields[key]) fields[key] = issue.message
    }
    return next(badRequest('Please check the highlighted fields', { code: CODES.VALIDATION_FAILED, fields }))
  }
  req.body = parsed.data
  next()
}

export const validateQuery = (schema) => (req, _res, next) => {
  const parsed = schema.safeParse(req.query ?? {})
  if (!parsed.success) return next(badRequest('Invalid query parameters', { code: CODES.VALIDATION_FAILED }))
  req.validatedQuery = parsed.data
  next()
}

// ------------------------------------------------------------------ shared --
const trimmed = (max) => z.string().trim().max(max)

/** Which language the client is reading, for messages we send outward. */
const lang = z.enum(['en', 'ar']).optional().default('en')

export const schemas = {
  login: z.object({
    email: trimmed(200).email('Enter a valid email address'),
    password: z.string().min(1, 'Enter your password').max(200),
    lang,
  }),

  reauth: z.object({
    password: z.string().min(1).max(200),
    lang,
  }),

  otp: z.object({
    // The challenge id ties the code to a specific login attempt.
    challenge: trimmed(100).min(1),
    code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code'),
  }),

  // Slug: also the public URL segment, so keep it strict.
  productId: trimmed(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes only'),

  // The full set of live product ids, in the order they should appear.
  productOrder: z.object({
    ids: z.array(trimmed(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)).min(1).max(500),
  }),

  product: z.object({
    id: trimmed(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes only').optional(),
    name: trimmed(120).min(1, 'Name is required'),
    // Arabic copy is optional: blank means the Arabic site shows the English.
    nameAr: trimmed(120).default(''),
    subtitle: trimmed(160).default(''),
    subtitleAr: trimmed(160).default(''),
    price: z.coerce.number().finite().min(0, 'Price cannot be negative').max(1_000_000),
    oldPrice: z.coerce.number().finite().min(0).max(1_000_000).nullable().optional(),
    badge: trimmed(40).default(''),
    badgeAr: trimmed(40).default(''),
    description: trimmed(4000).default(''),
    descriptionAr: trimmed(4000).default(''),
    details: z.array(trimmed(200)).max(20).default([]),
    detailsAr: z.array(trimmed(200)).max(20).default([]),
    // Relative paths only — an absolute URL here would let an admin inject a
    // third-party host into the storefront.
    images: z.array(
      trimmed(300).regex(/^images\/[A-Za-z0-9._\/-]+\.(png|jpe?g|webp|svg)$/i, 'Use a path like images/products/x.png')
    ).min(1, 'At least one image is required').max(12),
    featured: z.boolean().default(false),
    inStock: z.boolean().default(true),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
  }),

  hero: z.object({
    title: trimmed(80).min(1, 'A title is required'),
    // Arabic copy is optional: blank means the Arabic site shows the English.
    titleAr: trimmed(80).default(''),
    description: trimmed(600).default(''),
    descriptionAr: trimmed(600).default(''),
    ctaLabel: trimmed(30).default('Shop Now'),
    ctaLabelAr: trimmed(30).default(''),
    // Empty string means "no button".
    ctaProductId: z.union([
      trimmed(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes'),
      z.literal(''),
    ]).default(''),
    // Same rule as product images: relative paths only, so an admin cannot
    // point the storefront at a third-party host.
    images: z.array(
      trimmed(300).regex(/^images\/[A-Za-z0-9._\/-]+\.(png|jpe?g|webp|svg)$/i, 'Use a path like images/products/x.jpeg')
    ).min(1, 'At least one image is required').max(8),
    autoplayMs: z.coerce.number().int().min(2000, 'At least 2 seconds').max(20000, 'At most 20 seconds').default(5200),
  }),

  orderStatus: z.object({
    status: z.enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED']),
  }),

  paymentStatus: z.object({
    paymentStatus: z.enum(['UNPAID', 'PAID', 'REFUNDED']),
  }),

  // Customer checkout. Note there is no `total` and no `price` — those are
  // computed server-side from the product table.
  createOrder: z.object({
    customer: z.object({
      name: trimmed(120).min(2, 'Enter your full name'),
      phone: trimmed(30).regex(/^(?:\+?20)?0?1[0-9]{9}$/, 'Enter a valid Egyptian mobile number'),
      email: z.union([trimmed(200).email(), z.literal('')]).default(''),
      governorate: trimmed(60).default(''),
      address: trimmed(500).min(5, 'Enter your delivery address'),
    }),
    notes: trimmed(1000).default(''),
    items: z.array(z.object({
      productId: trimmed(60),
      quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(20, 'Maximum 20 per item'),
    })).min(1, 'Your cart is empty').max(30),
  }),

  changePassword: z.object({
    currentPassword: z.string().min(1, 'Enter your current password').max(200),
    newPassword: z.string().min(1).max(200),
    confirmPassword: z.string().min(1).max(200),
  }).refine((d) => d.newPassword === d.confirmPassword, {
    message: 'The two new passwords do not match', path: ['confirmPassword'],
  }).refine((d) => d.newPassword !== d.currentPassword, {
    message: 'Choose a password you have not used here before', path: ['newPassword'],
  }),

  profile: z.object({
    name: trimmed(120).min(2, 'Name is required'),
    phone: z.union([trimmed(30).regex(/^(?:\+?20)?0?1[0-9]{9}$/, 'Enter a valid Egyptian mobile number'), z.literal('')]).default(''),
  }),

  orderQuery: z.object({
    q: z.string().trim().max(100).optional().default(''),
    status: z.enum(['', 'PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED']).optional().default(''),
    from: z.string().trim().max(20).optional().default(''),
    to: z.string().trim().max(20).optional().default(''),
    minTotal: z.coerce.number().min(0).optional(),
    maxTotal: z.coerce.number().min(0).optional(),
    includeDeleted: z.enum(['0', '1']).optional().default('0'),
    sort: z.enum(['newest', 'oldest', 'highest', 'lowest']).optional().default('newest'),
    page: z.coerce.number().int().min(1).optional().default(1),
    pageSize: z.coerce.number().int().min(1).max(100).optional().default(20),
  }),
}
