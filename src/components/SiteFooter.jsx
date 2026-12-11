import ExternalLink from './ExternalLink';
import { SOCIALS } from '../data/site';

export default function SiteFooter() {
  return (
    <footer className="contact__footer">
      <div className="social-links">
        {SOCIALS.map((social) => (
          <ExternalLink href={social.href} key={social.label}>{social.label}</ExternalLink>
        ))}
      </div>
      <p>© Charles Conner</p>
    </footer>
  );
}
