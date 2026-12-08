import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { useAuth } from '../context/AuthContext.jsx';

export default function Hero() {
  const { user } = useAuth();
  const rootRef = useRef(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      const reveals = gsap.utils.toArray('.hero-reveal__inner', root);
      const fades = gsap.utils.toArray('[data-hero-fade]', root);
      const navItems = gsap.utils.toArray('.hero-nav > *', root);
      const ruleBar = root.querySelector('.hero-rule__bar');

      if (reduced) return;

      /* initial states (JS-only, so no-JS users still see the page) */
      gsap.set(reveals, { yPercent: 115 });
      gsap.set(fades, { opacity: 0, y: 22 });
      gsap.set(navItems, { opacity: 0, y: -16 });
      gsap.set(ruleBar, { scaleX: 0 });

      /* load choreography — masked slide-up reveals */
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' }, delay: 0.3 });
      tl.to(navItems, { opacity: 1, y: 0, duration: 0.9, stagger: 0.12 })
        .to(reveals, { yPercent: 0, duration: 1.25, stagger: 0.14 }, 0.55)
        .to(ruleBar, { scaleX: 1, duration: 0.9, ease: 'power3.inOut' }, 1.25)
        .to(fades, { opacity: 1, y: 0, duration: 1, stagger: 0.1 }, 1.35);

    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section className="awww-hero" ref={rootRef} aria-labelledby="hero-title">
      {/* sky, sheen */}
      <div className="awww-hero__sky" aria-hidden="true" />
      <div className="awww-hero__sheen" aria-hidden="true" />
      <div className="awww-hero__vignette" aria-hidden="true" />

      {/* transparent nav */}
      <header className="hero-nav">
        <ul className="hero-nav__links">
          <li>
            <a href="#categories">
              <span className="hero-nav__burger" aria-hidden="true">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="0" y="0" width="10.4" height="10.4" rx="1.5" />
                  <rect x="13.6" y="0" width="10.4" height="10.4" rx="1.5" />
                  <rect x="0" y="13.6" width="10.4" height="10.4" rx="1.5" />
                  <rect x="13.6" y="13.6" width="10.4" height="10.4" rx="1.5" />
                </svg>
              </span>
              Categories
            </a>
          </li>
          <li><Link to="/nominate">Nominate</Link></li>
          <li><Link to="/my-nominations">My nominations</Link></li>
        </ul>

        <Link className="hero-logo" to="/">OCAI Awards.</Link>

        <div className="hero-nav__side">
          <span className="hero-nav__ended">Nominations open</span>
          <Link className="hero-nav__login" to={user ? '/nominate' : '/login?from=/nominate'}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {user ? 'Nominate someone' : 'Login to nominate'}
          </Link>
        </div>
      </header>

      {/* headline */}
      <div className="hero-stage">
        <h1 className="hero-title" id="hero-title">
          <span className="hero-reveal">
            <span className="hero-reveal__inner hero-title__line1">The 2026</span>
          </span>
          <span className="hero-reveal">
            <span className="hero-reveal__inner hero-title__line2">HONOURS</span>
          </span>
        </h1>

        <div className="hero-rule" aria-hidden="true">
          <span className="hero-rule__bar" />
        </div>

        <p className="hero-year">
          <span className="hero-reveal">
            <span className="hero-reveal__inner hero-year__inner">OCAI</span>
          </span>
        </p>
      </div>

      {/* side notes */}
      <p className="hero-note hero-note--left" data-hero-fade>
        A programme for the people building, teaching, and changing the
        culture around them. Browse the categories, then put a name forward
        for the room.
      </p>
      <p className="hero-note hero-note--right" data-hero-fade>
        Every entry is read by the programme committee. Two nominations
        per account, four age groups.
      </p>

      {/* CTA */}
      <div className="hero-cta" data-hero-fade>
        <a className="hero-cta__btn" href="#categories">
          <span className="hero-cta__start">Start</span>
          <span className="hero-cta__voting">NOMINATING</span>
        </a>
      </div>

      {/* footer details */}
      <p className="hero-credit hero-credit--left" data-hero-fade>OCAI Awards — the 2026 honours</p>
      <p className="hero-credit hero-credit--right" data-hero-fade>Reviewed by the programme committee</p>
    </section>
  );
}
