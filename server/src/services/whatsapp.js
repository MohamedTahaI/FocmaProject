import fs from 'node:fs'
import path from 'node:path'
import { env, ROOT } from '../config/env.js'

/**
 * Delivery abstraction for the second authentication factor.
 *
 *   sendOtp(phone, code, lang) -> Promise<{ delivered, provider }>
 *
 * Authentication depends on this interface, not on any one vendor, so swapping
 * provider is a config change rather than a code change.
 *
 * `lang` is 'en' or 'ar' — the language the admin is signing in with — so the
 * code arrives in the language they are reading. Anything else falls back to
 * English rather than requesting a locale the template may not have.
 */

/** WhatsApp template locales, keyed by our language code. */
const TEMPLATE_LOCALE = { en: 'en', ar: 'ar' }
const localeFor = (lang) => TEMPLATE_LOCALE[lang] || 'en'

/** Development only: writes the code to a local file instead of sending it. */
const devProvider = {
  name: 'dev',
  async sendOtp(phone, code, lang = 'en') {
    if (env.isProd) {
      // Belt and braces — assertConfig() already refuses this combination.
      throw new Error('The dev OTP provider must never run in production')
    }
    const file = path.join(path.dirname(env.databaseUrl), 'dev-otp.log')
    fs.mkdirSync(path.dirname(file), { recursive: true })
    const line = `[${new Date().toISOString()}] to=${phone} lang=${localeFor(lang)} code=${code}\n`
    fs.appendFileSync(file, line)
    // Printed only outside production, so a real code never reaches prod logs.
    console.log(`[otp:dev] code for ${phone} written to ${file}`)
    return { delivered: true, provider: 'dev' }
  },
}

/** Meta WhatsApp Cloud API. Ready for production; needs credentials in .env. */
const cloudProvider = {
  name: 'cloud',
  async sendOtp(phone, code, lang = 'en') {
    const to = String(phone).replace(/[^\d]/g, '')
    const url = `https://graph.facebook.com/v21.0/${env.whatsapp.phoneId}/messages`

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.whatsapp.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: env.whatsapp.template,
          language: { code: localeFor(lang) },
          components: [
            { type: 'body', parameters: [{ type: 'text', text: code }] },
            // Copy-code button, if the approved template has one.
            { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: code }] },
          ],
        },
      }),
    })

    if (!res.ok) {
      // Body may echo the code back; log only the status.
      throw new Error(`WhatsApp Cloud API responded ${res.status}`)
    }
    return { delivered: true, provider: 'cloud' }
  },
}

const PROVIDERS = { dev: devProvider, cloud: cloudProvider }

export function getProvider() {
  const chosen = PROVIDERS[env.otp.provider]
  if (!chosen) throw new Error(`Unknown OTP_PROVIDER "${env.otp.provider}"`)
  return chosen
}

export const sendOtp = (phone, code, lang) => getProvider().sendOtp(phone, code, lang)
