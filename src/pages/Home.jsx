import ProjectVisual from '../components/ProjectVisual';
import ExternalLink from '../components/ExternalLink';
import ContributionIsland from '../components/ContributionIsland';
import PointWaveField from '../components/PointWaveField';
import SiteFooter from '../components/SiteFooter';
import { PROJECTS } from '../data/projects';
import { EMAIL } from '../data/site';
import useCopy from '../hooks/useCopy';

export default function Home({ theme }) {
  const [copyStatus, copy] = useCopy();

  return (
    <>
      <section className="hero section-shell" aria-labelledby="hero-title">
        <PointWaveField theme={theme} />
        <h1 id="hero-title">
          Charlie Conner
        </h1>
        <div className="hero__bottom">
          <p>
            Based in the Bay Area. Building useful software.
          </p>
        </div>
      </section>

      <section className="work section-shell" id="work" aria-labelledby="work-title">
        <div className="section-heading">
          <h2 className="section-title" id="work-title">Work</h2>
        </div>
        <div className="project-list">
          {PROJECTS.filter((project) => project.featured).map((project) => (
            <article className={project.status ? 'project project--retired' : 'project'} key={project.name}>
              <div className="project__copy">
                <h3>
                  <a href={project.url} target="_blank" rel="noreferrer">
                    {project.name}
                  </a>
                  {project.status && <span className="project__status">{project.status}</span>}
                </h3>
                <p>
                  <span className="project__outcome">{project.outcome}</span>{' '}
                  {project.description}
                </p>
              </div>
              {/* The title links to the same place; this larger target stays out of the tab order and accessibility tree. */}
              <a className="project__visual-link" href={project.url} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden="true">
                <ProjectVisual kind={project.visual} />
              </a>
            </article>
          ))}
        </div>
        <div className="more-work">
          <h3>More things I’ve made</h3>
          <div className="more-work__grid">
            {PROJECTS.filter((project) => !project.featured).map((project) => (
              <article key={project.name}>
                <h4><ExternalLink href={project.url}>{project.name}</ExternalLink></h4>
                <p>{project.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="about section-shell" id="about" aria-labelledby="about-title">
        <h2 className="section-title" id="about-title">Me</h2>

        <div className="about__grid">
          <img
            className="portrait"
            src="/assets/charles-conner-680-bb2fe49f.webp"
            srcSet="/assets/charles-conner-360-a64ac758.webp 360w, /assets/charles-conner-680-bb2fe49f.webp 680w, /assets/charles-conner-900-3c40c59a.webp 900w"
            sizes="(max-width: 720px) 240px, (max-width: 980px) 32vw, 332px"
            alt="Charles Conner"
            width="900"
            height="1117"
            loading="lazy"
            decoding="async"
          />
          <div className="about__body">
            <p className="about__lead">
              I’m currently building{' '}
              <a href="https://tryharbor.dev" target="_blank" rel="noreferrer">Harbor</a>.
            </p>
            <ContributionIsland />
          </div>
        </div>
      </section>

      <section className="contact section-shell" id="contact" aria-labelledby="contact-title">
        <h2 id="contact-title">Contact</h2>
        <div className="email-row">
          <a href={`mailto:${EMAIL}`}>{EMAIL}<span aria-hidden="true"> ↗</span></a>
          <button className="email-button" type="button" onClick={() => copy(EMAIL)} aria-live="polite" aria-atomic="true">
            {copyStatus === 'copied' ? 'Copied!' : copyStatus === 'error' ? 'Couldn’t copy' : 'Copy email'}
          </button>
        </div>
        <SiteFooter />
      </section>
    </>
  );
}
