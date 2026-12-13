import { Link } from 'react-router-dom';

export default function Footer() {
  return <footer className="footer"><div className="footer-container"><div><h3>Tourist Heart</h3><p>Local stays. Home-cooked meals. Real connections.</p></div><nav aria-label="Footer navigation"><h4>Explore</h4><Link to="/">Home</Link><Link to="/meals">Find meals and stays</Link><Link to="/trip-planner">Trip Planner</Link></nav><div><h4>For hosts</h4><Link to="/become-host">Become a host</Link></div></div><div className="footer-bottom">© {new Date().getFullYear()} Tourist Heart</div></footer>;
}
