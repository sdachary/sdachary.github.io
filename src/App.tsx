/** ============================================================================
 *  MAIN APP — Portfolio composition
 *  ============================================================================ */

import Hero from './components/Hero';
import TechRadar from './components/TechRadar';
import ProjectsSection from './components/Projects';
import ExperienceSection from './components/Experience';
import Footer from './components/Footer';
import './styles/globals.css';

function App() {
  return (
    <>
      <nav className="navbar" role="navigation" aria-label="Main navigation">
        <div className="container-wide navbar-inner">
          <a href="/" className="navbar-brand" aria-label="Home">
            <span className="navbar-logo">SDA</span>
            <span className="navbar-name">Deepak Achary</span>
          </a>
          <div className="navbar-links">
            <a href="#tech-radar" className="navbar-link">Skills</a>
            <a href="#projects" className="navbar-link">Projects</a>
            <a href="#experience" className="navbar-link">Experience</a>
            <a href="/manacitra.html" target="_blank" rel="noopener noreferrer" className="navbar-link navbar-cta">
              Live Map
            </a>
          </div>
        </div>
      </nav>

      <main id="main-content" tabIndex={-1}>
        <Hero />
        <TechRadar />
        <ProjectsSection />
        <ExperienceSection />
      </main>

      <Footer />
    </>
  );
}

export default App;