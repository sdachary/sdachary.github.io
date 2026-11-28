import { useState } from 'react'
import { motion } from 'motion/react'
import { CONFIG } from '../config'
import { ArrowRight, ExternalLink } from 'lucide-react'

const links = [
  { href: 'mailto:deepakachary246@gmail.com', label: 'deepakachary246@gmail.com', wide: true },
  { href: 'https://www.linkedin.com/in/sdeepakachary/', label: 'LinkedIn' },
  { href: 'https://x.com/sdeepakachary', label: 'Twitter/X' },
  { href: 'https://github.com/sdachary', label: 'GitHub' },
  { href: '/privacy.html', label: 'Privacy Policy' },
  { href: '/terms.html', label: 'Terms of Service' },
]

const ease = [0.32, 0.72, 0, 1] as const

export default function Contact() {
  const year = new Date().getFullYear()
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle')

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setStatus('sending')
    const form = e.currentTarget
    const data = new FormData(form)
    // Honeypot: bots fill the hidden #website field — fake success, skip the request.
    if (String(data.get('website') ?? '').length > 0) {
      setStatus('success')
      form.reset()
      return
    }
    try {
      const body = Object.fromEntries(data.entries())
      const res = await fetch(CONFIG.contactEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) { setStatus('success'); form.reset() }
      else setStatus('error')
    } catch { setStatus('error') }
  }

  return (
    <section id="contact" className="section section-alt section-divider contact-section">
      <div className="contact-bg-text" aria-hidden="true">DEEPAK</div>

      <div className="contact-inner">
        <div className="contact-grid">
          <div>
            <motion.h2
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease }}
              className="contact-headline"
            >
              Let's build<br />something<br />worth keeping.
            </motion.h2>

            <nav className="contact-links" aria-label="Contact links">
              {links.map((l, i) => (
                <motion.a
                  key={i}
                  href={l.href}
                  target={l.href.startsWith('http') ? '_blank' : undefined}
                  rel={l.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: 0.2 + i * 0.08, ease }}
                  className={`contact-link${l.wide ? ' contact-link-email' : ''}`}
                >
                  {l.href.startsWith('http') ? (
                    <ExternalLink aria-hidden="true" size={14} strokeWidth={1.5} />
                  ) : (
                    <ArrowRight aria-hidden="true" size={14} strokeWidth={1.5} />
                  )}
                  <span className="contact-link-label">{l.label}</span>
                </motion.a>
              ))}
            </nav>
          </div>

          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.2, ease }}
            className="contact-form"
            aria-label="Contact form"
            noValidate={false}
          >
            <div className="contact-form-label">Send a message</div>
            <div className="contact-form-fields">
              <input
                type="text"
                name="website"
                autoComplete="off"
                tabIndex={-1}
                aria-hidden="true"
                className="contact-honeypot"
              />
              <div className="contact-field">
                <label htmlFor="c-name" className="contact-form-label contact-form-label-inline">Name</label>
                <input id="c-name" name="name" placeholder="Your Name" aria-label="Your Name" required className="contact-input" autoComplete="name" />
              </div>
              <div className="contact-field">
                <label htmlFor="c-email" className="contact-form-label contact-form-label-inline">Email</label>
                <input id="c-email" name="email" type="email" placeholder="Your Email" aria-label="Your Email" required className="contact-input" autoComplete="email" />
              </div>
              <div className="contact-field">
                <label htmlFor="c-msg" className="contact-form-label contact-form-label-inline">Message</label>
                <textarea id="c-msg" name="message" placeholder="Tell me about your project..." aria-label="Your Message" required rows={4} className="contact-input contact-textarea" />
              </div>
              <button type="submit" disabled={status === 'sending'} className="contact-btn">
                {status === 'sending' ? 'Sending…' : 'Send Message →'}
              </button>
              <div aria-live="polite" className="contact-status">
                {status === 'success' && (
                  <p className="contact-success">✓ Message sent. I'll get back to you soon.</p>
                )}
                {status === 'error' && (
                  <p className="contact-error">✗ Something went wrong. Try emailing directly at deepakachary246@gmail.com</p>
                )}
              </div>
            </div>
          </motion.form>
        </div>

        <footer className="contact-footer">
          <div className="contact-footer-text">© {year} S Deepak Achary</div>
          <div className="contact-footer-text">Hyderabad, India — Built with intent.</div>
        </footer>
      </div>
    </section>
  )
}
