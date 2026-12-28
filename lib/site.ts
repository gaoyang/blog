import siteConfig from '../site.config'

export const site = siteConfig
export const domain = site.domain
export const terminalHost = site.terminalHost
export const promptIdentity = `${site.author}@${site.terminalHost}`
export const host = `https://${site.domain}`
export const isDev = process.env.NODE_ENV === 'development'

export const socialLinks = {
  github: `https://github.com/${site.github}`,
  twitter: `https://x.com/${site.twitter}`
} as const
